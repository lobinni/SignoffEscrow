import { createClient } from "genlayer-js";
import type { CalldataEncodable, TransactionHashVariant } from "genlayer-js/types";
import { CHAIN, EXPECTED_VERSION } from "./config";
import { waitForFinalizedExecution, type FinalizedReceipt } from "./finality";
import type { RequestingProvider } from "./wallet-provider";
import type { WithdrawalFeeOptions } from "./withdrawal-fees";

type Hex = `0x${string}`;

export type DeskClient = ReturnType<typeof buildRead>;

export interface WriteRequest {
  address: Hex;
  functionName: string;
  args: CalldataEncodable[];
  value: bigint;
}

export interface FeeQuote {
  distribution: unknown;
  feeValue: string | number | bigint;
  messageAllocations?: unknown[];
}

export interface WriteSummary {
  title: string;
  note: string;
  rows: { label: string; value: string }[];
}

const FINAL = "latest-final" as TransactionHashVariant;

/** Default ceiling for a single contract read. */
export const READ_TIMEOUT_MS = 20_000;

/**
 * Rejects when a call does not answer in time. Without this a hanging RPC
 * would keep the console locked in its busy state and every action button
 * would stay unclickable.
 */
export function withTimeout<T>(
  promise: Promise<T>,
  ms: number = READ_TIMEOUT_MS,
  label = "The network"
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`${label} did not respond. Try again.`));
    }, ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      }
    );
  });
}

function buildRead() {
  return createClient({ chain: CHAIN });
}

/** Read-only client: no wallet, finalized state only. */
export function createReadClient(): DeskClient {
  return buildRead();
}

/** Write client bound to the provider chosen at connection time. */
export function createWriteClient(provider: RequestingProvider, account: Hex): DeskClient {
  return createClient({
    chain: CHAIN,
    provider: provider as never,
    account: account as never,
  }) as DeskClient;
}

export function asHex(value: string): Hex {
  if (!/^0x[0-9a-fA-F]{40}$/.test(value)) {
    throw new Error("Expected a 0x address.");
  }
  return value as Hex;
}

export async function readFinalized(
  client: DeskClient,
  address: string,
  functionName: string,
  args: CalldataEncodable[] = []
): Promise<string> {
  const value = await withTimeout(
    client.readContract({
      address: asHex(address),
      functionName,
      args,
      transactionHashVariant: FINAL,
    }),
    READ_TIMEOUT_MS,
    "The contract read"
  );
  return typeof value === "string" ? value : String(value ?? "");
}

export async function readVersion(client: DeskClient, address: string): Promise<string> {
  return readFinalized(client, address, "get_version", []);
}

export async function assertVersion(client: DeskClient, address: string): Promise<void> {
  const version = await readVersion(client, address);
  if (!version) {
    throw new Error("No contract found at that address.");
  }
  if (version !== EXPECTED_VERSION) {
    throw new Error("This address runs a different contract version.");
  }
}

export async function fetchCredit(
  client: DeskClient,
  address: string,
  account: string
): Promise<bigint> {
  const raw = await readFinalized(client, address, "credit_of", [account]);
  try {
    return BigInt(raw || "0");
  } catch {
    return 0n;
  }
}

export async function estimateWrite(
  client: DeskClient,
  request: WriteRequest,
  transfer?: WithdrawalFeeOptions
): Promise<FeeQuote> {
  const estimate = await withTimeout(
    client.estimateTransactionFeesForWrite({
      ...request,
      ...(transfer ? { messageAllocations: transfer.messageAllocations } : {}),
    }),
    45_000,
    "The fee estimator"
  );
  return estimate as FeeQuote;
}

export async function submitWrite(
  client: DeskClient,
  request: WriteRequest,
  quote: FeeQuote,
  transfer?: WithdrawalFeeOptions
): Promise<string> {
  const hash = await client.writeContract({
    ...request,
    fees: {
      distribution: quote.distribution,
      feeValue: quote.feeValue,
      messageAllocations: quote.messageAllocations ?? transfer?.messageAllocations,
    },
  } as never);
  return String(hash);
}

export interface WriteFlowOptions {
  client: DeskClient;
  request: WriteRequest;
  transfer?: WithdrawalFeeOptions;
  confirm: (summary: WriteSummary) => Promise<boolean>;
  summarize: (quote: FeeQuote) => WriteSummary;
  onStatus: (message: string) => void;
  /** Runs again after confirmation, immediately before the wallet is asked to sign. */
  revalidate?: () => Promise<void>;
  /** Reports the transaction hash as soon as the wallet returns it. */
  onSubmitted?: (hash: string) => void;
}

/**
 * estimate -> explicit confirmation -> submit -> finalized receipt.
 * The caller reads state back afterwards and compares it with what it sent.
 */
export async function runWrite(options: WriteFlowOptions): Promise<FinalizedReceipt> {
  const { client, request, transfer, confirm, summarize, onStatus, revalidate, onSubmitted } =
    options;
  onStatus("Estimating protocol fees");
  const quote = await estimateWrite(client, request, transfer);
  const approved = await confirm(summarize(quote));
  if (!approved) {
    throw new Error("Cancelled before signing.");
  }
  // The confirmation dialog is user time: account, chain and address may have
  // moved while it was open, so everything is checked once more before signing.
  if (revalidate) {
    onStatus("Re-checking account, network and address");
    await revalidate();
  }
  onStatus("Waiting for your wallet signature");
  const hash = await submitWrite(client, request, quote, transfer);
  onSubmitted?.(hash);
  onStatus("Waiting for finalized execution");
  return waitForFinalizedExecution(client, hash);
}
