"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { parseEther } from "viem";
import {
  CHAIN,
  CHAIN_ID,
  CHAIN_NAME,
  EXPLORER_URL,
  NETWORK_LABEL,
  ESCROW_CAP_WEI,
  STORAGE_KEYS,
  isAddress,
  resolveContractAddress,
  txUrl,
  type ContractAddressSource,
} from "@/lib/config";
import {
  assertVersion,
  createReadClient,
  createWriteClient,
  fetchCredit,
  readFinalized,
  runWrite,
  type DeskClient,
  type WriteSummary,
} from "@/lib/sdk";
import { selectWalletProvider, type RequestingProvider, type WalletChoice } from "@/lib/wallet-provider";
import { withdrawalFeeOptions } from "@/lib/withdrawal-fees";
import type { TaskRecord } from "@/lib/desk";
import { humanizeError } from "@/lib/errors";
import {
  draftFromSample,
  getSample,
  type CreateDraft,
} from "@/lib/samples";

type Tone = "ok" | "error" | "quiet";

/** Tabs of the operator console. */
export type ConsoleTab = "new" | "review" | "settle";


interface Status {
  tone: Tone;
  text: string;
}

interface HubState {
  tasks: TaskRecord[];
  phase: "idle" | "loading" | "ready" | "empty" | "error";
  message: string;
}

export interface ActionPayload {
  taskId?: string;
  worker?: string;
  criteria?: string;
  deadline?: string;
  deposit?: string;
  delivery?: string;
  objection?: string;
  recipient?: string;
}

interface DeskContextValue {
  account: string | null;
  walletChoice: WalletChoice;
  setWalletChoice: (choice: WalletChoice) => void;
  connect: () => Promise<void>;
  connected: boolean;
  busy: boolean;
  status: Status;
  contractAddress: string;
  contractSource: ContractAddressSource;
  saveContractAddress: (value: string) => void;
  task: TaskRecord | null;
  credit: bigint;
  hub: HubState;
  loadTask: (id?: string) => Promise<void>;
  refreshHub: () => Promise<void>;
  readCredit: (owner?: string) => Promise<void>;
  runAction: (functionName: string, payload?: ActionPayload) => Promise<void>;
  confirmation: WriteSummary | null;
  resolveConfirmation: (approved: boolean) => void;
  lastTx: string;
  draft: CreateDraft;
  updateDraft: (patch: Partial<CreateDraft>) => void;
  consoleTab: ConsoleTab;
  setConsoleTab: (tab: ConsoleTab) => void;
  loadSample: (id: string) => void;
  opening: string | null;
}

const DeskContext = createContext<DeskContextValue | null>(null);

const EMPTY_HUB: HubState = { tasks: [], phase: "idle", message: "" };

export function DeskProvider({ children }: { children: ReactNode }) {
  const reader = useRef<DeskClient | null>(null);
  if (reader.current === null) reader.current = createReadClient();

  const [walletChoice, setWalletChoiceState] = useState<WalletChoice>("default");
  const [provider, setProvider] = useState<RequestingProvider | null>(null);
  const [account, setAccount] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<Status>({
    tone: "quiet",
    text: "Set a contract address, then connect a wallet.",
  });
  const [contract, setContract] = useState(() => resolveContractAddress());
  const [task, setTask] = useState<TaskRecord | null>(null);
  const [credit, setCredit] = useState(0n);
  const [hub, setHub] = useState<HubState>(EMPTY_HUB);
  const [confirmation, setConfirmation] = useState<WriteSummary | null>(null);
  const [lastTx, setLastTx] = useState("");
  const [consoleTab, setConsoleTab] = useState<ConsoleTab>("new");
  const [opening, setOpening] = useState<string | null>(null);
  const [draft, setDraft] = useState<CreateDraft>({
    worker: "",
    deposit: "0.01",
    deadline: "",
    criteria: "",
  });
  const confirmationResolver = useRef<((approved: boolean) => void) | null>(null);
  const busyRef = useRef(false);

  // Adopt a saved address once the browser is available, without changing the
  // server-rendered first paint.
  useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEYS.contract);
    if (isAddress(saved) && !isAddress(contract.address)) {
      setContract({ address: (saved as string).trim(), source: "browser" });
    }
  }, [contract.address]);

  const note = useCallback((text: string, tone: Tone = "ok") => {
    setStatus({ tone, text });
  }, []);

  const guard = useCallback(
    async (task: () => Promise<void>, quiet = false) => {
      if (busyRef.current) {
        // Never swallow a click silently: say why nothing is happening.
        note("Another action is still running. One moment.", "quiet");
        return;
      }
      busyRef.current = true;
      setBusy(true);
      try {
        await task();
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        note(humanizeError(message), "error");
      } finally {
        busyRef.current = false;
        setBusy(false);
        if (quiet) return;
      }
    },
    [note]
  );

  const setWalletChoice = useCallback((choice: WalletChoice) => {
    setWalletChoiceState(choice);
    setProvider(null);
    setAccount(null);
    note("Reconnect the selected wallet.", "quiet");
  }, [note]);

  const saveContractAddress = useCallback(
    (value: string) => {
      const trimmed = value.trim();
      if (!isAddress(trimmed)) {
        note("Enter a contract address in the form 0x followed by 40 characters.", "error");
        return;
      }
      window.localStorage.setItem(STORAGE_KEYS.contract, trimmed);
      setContract({ address: trimmed, source: "browser" });
      setTask(null);
      setCredit(0n);
      setHub(EMPTY_HUB);
      note("Contract address saved for this browser.", "ok");
    },
    [note]
  );

  /** Ask the wallet to move networks, adding it first when it is unknown. */
  const switchChain = useCallback(
    async (target: RequestingProvider) => {
      const chainId = `0x${CHAIN_ID.toString(16)}`;
      try {
        await target.request({ method: "wallet_switchEthereumChain", params: [{ chainId }] });
      } catch (error) {
        const code = (error as { code?: number } | null)?.code;
        if (code !== 4902 && code !== -32603) throw error;
        await target.request({
          method: "wallet_addEthereumChain",
          params: [
            {
              chainId,
              chainName: CHAIN_NAME,
              nativeCurrency: { name: CHAIN.nativeCurrency.name, symbol: CHAIN.nativeCurrency.symbol, decimals: CHAIN.nativeCurrency.decimals },
              rpcUrls: [CHAIN.rpcUrls.default.http[0]],
              blockExplorerUrls: [EXPLORER_URL],
            },
          ],
        });
      }
    },
    []
  );

  const connect = useCallback(async () => {
    await guard(async () => {
      const selected = selectWalletProvider(window as never, walletChoice);
      const accounts = (await selected.request({ method: "eth_requestAccounts" })) as string[];
      const first = accounts?.[0];
      if (!isAddress(first)) {
        throw new Error("The wallet did not return a valid account.");
      }
      const chainIdHex = (await selected.request({ method: "eth_chainId" })) as string;
      if (Number(chainIdHex) !== CHAIN_ID) {
        await switchChain(selected);
      }
      setProvider(selected);
      setAccount(first);
      note(`Connected on ${NETWORK_LABEL}`, "ok");
      if (isAddress(contract.address)) {
        try {
          await assertVersion(reader.current as DeskClient, contract.address);
          note(`Connected on ${NETWORK_LABEL} · contract confirmed`, "ok");
        } catch (error) {
          note(humanizeError(error instanceof Error ? error.message : String(error)), "error");
        }
      }
    });
  }, [contract.address, guard, note, walletChoice]);

  const currentClient = useCallback((): DeskClient => {
    if (!provider || !account) throw new Error("Connect a wallet first.");
    return createWriteClient(provider, account as `0x${string}`);
  }, [account, provider]);

  const requireContract = useCallback(() => {
    if (!isAddress(contract.address)) {
      throw new Error("Set a deployed contract address first.");
    }
    return contract.address;
  }, [contract.address]);

  const requireIdentity = useCallback(async () => {
    if (!provider || !account) throw new Error("Connect a wallet first.");
    const [current] = (await provider.request({ method: "eth_accounts" })) as string[];
    if (!current || current.toLowerCase() !== account.toLowerCase()) {
      throw new Error("The wallet account changed. Reconnect.");
    }
    const chainIdHex = (await provider.request({ method: "eth_chainId" })) as string;
    if (Number(chainIdHex) !== CHAIN_ID) {
      throw new Error(`Switch the wallet to ${NETWORK_LABEL}.`);
    }
  }, [account, provider]);

  const refreshHub = useCallback(async () => {
    const address = contract.address;
    if (!isAddress(address)) {
      setHub({ tasks: [], phase: "idle", message: "" });
      return;
    }
    setHub((prev) => ({ ...prev, phase: "loading", message: "" }));
    try {
      const client = reader.current as DeskClient;
      await assertVersion(client, address);
      const raw = await readFinalized(client, address, "list_tasks", [0, 50]);
      const ids = JSON.parse(raw || "[]") as string[];
      if (!Array.isArray(ids) || ids.length === 0) {
        setHub({ tasks: [], phase: "empty", message: "" });
        return;
      }
      const records: TaskRecord[] = [];
      for (const id of ids.slice(0, 24)) {
        const recordRaw = await readFinalized(client, address, "get_task", [id]);
        if (!recordRaw) continue;
        const parsed = JSON.parse(recordRaw) as TaskRecord;
        if (parsed?.id === id) records.push(parsed);
      }
      setHub({ tasks: records, phase: "ready", message: "" });
    } catch (error) {
      setHub({
        tasks: [],
        phase: "error",
        message: humanizeError(error instanceof Error ? error.message : String(error)),
      });
    }
  }, [contract.address]);

  /** Reads one record; safe to call while the guard is already held. */
  const loadRecord = useCallback(
    async (taskId: string) => {
      const address = requireContract();
      const client = reader.current as DeskClient;
      await assertVersion(client, address);
      const raw = await readFinalized(client, address, "get_task", [taskId]);
      if (!raw) throw new Error("No finalized record found for that task.");
      const parsed = JSON.parse(raw) as TaskRecord;
      if (parsed.id !== taskId) throw new Error("The record read back does not match.");
      setTask(parsed);
      window.localStorage.setItem(STORAGE_KEYS.task, taskId);
      if (account) {
        setCredit(await fetchCredit(client, address, account));
      }
      note(`Loaded a task in the "${parsed.state}" state.`, "ok");
      return parsed;
    },
    [account, note, requireContract]
  );

  const loadTask = useCallback(
    (id?: string) =>
      guard(async () => {
        const taskId = (id ?? "").trim();
        if (!/^task_[0-9a-f]{64}$/.test(taskId)) {
          throw new Error("Enter a task identifier in the expected format.");
        }
        // Open the record where it is actually shown before the read starts, so
        // the status line and the summary are in view while it loads.
        setOpening(taskId);
        setConsoleTab("review");
        document.getElementById("console")?.scrollIntoView({ behavior: "smooth", block: "start" });
        try {
          await loadRecord(taskId);
        } finally {
          setOpening(null);
        }
      }),
    [guard, loadRecord, setConsoleTab]
  );

  /** Reads the credit held by a wallet; used by the settlement panel and samples. */
  const readCredit = useCallback(
    (owner?: string) =>
      guard(async () => {
        const address = requireContract();
        const target = (owner || account || "").trim();
        if (!isAddress(target)) throw new Error("Enter a credit owner address.");
        const value = await fetchCredit(reader.current as DeskClient, address, target);
        setCredit(value);
        note(
          value > 0n
            ? "Credit available for release."
            : "No credit is available for that wallet.",
          value > 0n ? "ok" : "quiet"
        );
      }),
    [account, guard, note, requireContract]
  );

  const updateDraft = useCallback((patch: Partial<CreateDraft>) => {
    setDraft((current) => ({ ...current, ...patch }));
  }, []);

  /** Fills the create form with a sample brief and opens that tab. */
  const loadSample = useCallback(
    (id: string) => {
      const sample = getSample(id);
      if (!sample) {
        note("That sample is not available.", "error");
        return;
      }
      setDraft(draftFromSample(sample));
      setConsoleTab("new");
      note(
        `${sample.title} loaded. Review it, paste the worker wallet, then connect and fund.`,
        "ok"
      );
    },
    [note]
  );

  const confirmRequest = useCallback((summary: WriteSummary) => {
    setConfirmation(summary);
    return new Promise<boolean>((resolve) => {
      confirmationResolver.current = resolve;
    });
  }, []);

  const resolveConfirmation = useCallback(
    (approved: boolean) => {
      setConfirmation(null);
      confirmationResolver.current?.(approved);
      confirmationResolver.current = null;
    },
    []
  );

  const readBackCredit = useCallback(async (address: string, owner: string) => {
    if (!account) return;
    try {
      setCredit(await fetchCredit(reader.current as DeskClient, address, owner || account));
    } catch {
      /* credit display is advisory; state read-back already succeeded */
    }
  }, [account]);

  const runAction = useCallback(
    (functionName: string, payload: ActionPayload = {}) =>
      guard(async () => {
        const address = requireContract();
        await requireIdentity();
        const client = currentClient();
        await assertVersion(reader.current as DeskClient, address);

        let request = {
          address: address as `0x${string}`,
          functionName,
          args: [] as never[],
          value: 0n,
        };
        let transfer;
        let verify: ((record: TaskRecord) => void) | null = null;

        if (functionName === "create_task") {
          const worker = (payload.worker ?? "").trim();
          if (!isAddress(worker)) throw new Error("Enter the worker wallet address.");
          if (worker.toLowerCase() === account?.toLowerCase()) {
            throw new Error("Choose a worker wallet different from yours.");
          }
          const criteria = (payload.criteria ?? "")
            .split("\n")
            .map((line) => line.trim())
            .filter(Boolean);
          if (criteria.length < 1 || criteria.length > 8) {
            throw new Error("Provide between one and eight acceptance criteria.");
          }
          const deadline = Math.floor(new Date(payload.deadline ?? "").getTime() / 1000);
          if (!Number.isFinite(deadline)) throw new Error("Choose a delivery deadline.");
          const amount = parseEther(payload.deposit ?? "0");
          if (amount <= 0n || amount > ESCROW_CAP_WEI) {
            throw new Error("The deposit must be greater than zero and at most 1 test GEN.");
          }
          const nonce = crypto.randomUUID();
          const preview = await readFinalized(reader.current as DeskClient, address, "preview_task_id", [
            account as string,
            nonce,
          ]);
          request = {
            address: address as `0x${string}`,
            functionName,
            args: [worker, JSON.stringify(criteria), deadline, nonce, amount.toString()] as never[],
            value: amount,
          };
          verify = (record) => {
            if (record.id !== preview) throw new Error("The task identifier read back differently.");
            if (record.baseline.buyer.toLowerCase() !== account?.toLowerCase()) {
              throw new Error("The buyer recorded on chain is not this wallet.");
            }
            if (record.baseline.worker.toLowerCase() !== worker.toLowerCase()) {
              throw new Error("The worker recorded on chain does not match.");
            }
            if (record.baseline.deposit_wei !== amount.toString()) {
              throw new Error("The deposit recorded on chain does not match. Stop here.");
            }
          };
          setTask(null);
          window.localStorage.setItem(STORAGE_KEYS.task, preview);
        } else {
          const taskId = (payload.taskId ?? "").trim();
          if (!/^task_[0-9a-f]{64}$/.test(taskId)) {
            throw new Error("Load a task first.");
          }
          if (functionName === "accept_task") {
            if (!task) throw new Error("Load a task first.");
            request.args = [taskId, task.baseline_hash] as never[];
          } else if (functionName === "submit_delivery") {
            request.args = [taskId, payload.delivery ?? ""] as never[];
          } else if (functionName === "challenge") {
            request.args = [taskId, payload.objection ?? ""] as never[];
          } else if (functionName === "withdraw_for") {
            const recipient = (payload.recipient ?? account ?? "").trim();
            if (!isAddress(recipient)) throw new Error("Enter the credit owner address.");
            const policy = await client.getCurrentFeePolicy();
            transfer = withdrawalFeeOptions(recipient as `0x${string}`, policy);
            request.args = [recipient] as never[];
          } else {
            request.args = [taskId] as never[];
          }
        }

        await runWrite({
          client,
          request,
          transfer,
          confirm: confirmRequest,
          summarize: (quote): WriteSummary => ({
            title: functionName === "create_task" ? "Fund a new task" : "Confirm this action",
            note: "The wallet signs only after you approve. Finalized execution is required.",
            rows: [
              { label: "Network", value: `${NETWORK_LABEL} · ${CHAIN_ID}` },
              { label: "Action", value: methodNameLabel(functionName) },
              { label: "Escrow", value: functionName === "create_task" ? `${payload.deposit ?? "0"} test GEN` : "None" },
              { label: "Protocol fee", value: formatWei(quote.feeValue) },
            ],
          }),
          onStatus: (message) => note(message, "quiet"),
          revalidate: async () => {
            await requireIdentity();
            const current = resolveContractAddress(
              window.localStorage.getItem(STORAGE_KEYS.contract)
            );
            if (current.address.toLowerCase() !== address.toLowerCase()) {
              throw new Error("The contract address changed during confirmation.");
            }
          },
          onSubmitted: (hash) => setLastTx(hash),
        });
        const after = await readFinalized(reader.current as DeskClient, address, "get_task", [
          functionName === "create_task"
            ? window.localStorage.getItem(STORAGE_KEYS.task) ?? ""
            : (payload.taskId ?? "").trim(),
        ]);
        if (!after) throw new Error("The task could not be read back after execution.");
        const record = JSON.parse(after) as TaskRecord;
        verify?.(record);
        setTask(record);
        await readBackCredit(address, record.settlement?.recipient ?? record.baseline.worker);
        await refreshHub();
        note(methodNameLabel(functionName) + " finalized, state read back.", "ok");
      }),
    [
      account,
      confirmRequest,
      currentClient,
      guard,
      note,
      readBackCredit,
      refreshHub,
      requireContract,
      requireIdentity,
      task,
    ]
  );

  const value = useMemo<DeskContextValue>(
    () => ({
      account,
      walletChoice,
      setWalletChoice,
      connect,
      connected: Boolean(account),
      busy,
      status,
      contractAddress: contract.address,
      contractSource: contract.source,
      saveContractAddress,
      task,
      credit,
      hub,
      loadTask,
      refreshHub,
      readCredit,
      runAction,
      confirmation,
      resolveConfirmation,
      lastTx,
      draft,
      updateDraft,
      consoleTab,
      setConsoleTab,
      loadSample,
      opening,
    }),
    [
      account,
      busy,
      confirmation,
      connect,
      contract.address,
      contract.source,
      credit,
      hub,
      lastTx,
      loadTask,
      refreshHub,
      readCredit,
      resolveConfirmation,
      runAction,
      draft,
      updateDraft,
      consoleTab,
      setConsoleTab,
      loadSample,
      saveContractAddress,
      status,
      task,
      walletChoice,
      setWalletChoice,
    ]
  );

  return <DeskContext.Provider value={value}>{children}</DeskContext.Provider>;
}

export function useDesk(): DeskContextValue {
  const context = useContext(DeskContext);
  if (!context) throw new Error("useDesk must be used inside DeskProvider.");
  return context;
}

function methodNameLabel(functionName: string): string {
  const labels: Record<string, string> = {
    create_task: "Fund a new task",
    accept_task: "Confirm the baseline",
    submit_delivery: "Submit the delivery",
    assess: "Request consensus sign-off",
    challenge: "Challenge the ruling",
    resolve: "Reopen the review",
    finalize: "Settle the task",
    withdraw_for: "Release the credit",
  };
  return labels[functionName] ?? "Confirm this action";
}

function formatWei(value: unknown): string {
  try {
    const asBig = BigInt(String(value ?? 0));
    const whole = asBig / 10n ** 18n;
    const frac = (asBig % 10n ** 18n).toString().padStart(18, "0").slice(0, 4);
    return `${whole}.${frac}`.replace(/\.?0+$/, "") || "0";
  } catch {
    return "0";
  }
}

export { txUrl };
