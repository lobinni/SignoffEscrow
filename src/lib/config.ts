// Single source of truth for the contract address, chain and version marker.
// Every tool resolves the address in the same order:
//   1. NEXT_PUBLIC_CONTRACT_ADDRESS (fixed builds)
//   2. the active deployment record in deployments/*.json
//   3. a value the operator saved in the console for this browser
import { studioDevnet } from "genlayer-js/chains";
import deploymentRecord from "../../deployments/studio-next.json";

export const EXPECTED_VERSION = "signoffdesk.v1.0.consensus-signoff";

/**
 * Network the desk operates on. It inherits the Studio flags, consensus and
 * fee-policy metadata from the SDK chain definition and only overrides the
 * endpoint, the display name and the explorer. Change this object to move the
 * whole toolchain to another chain.
 */
export const CHAIN = {
  ...studioDevnet,
  id: 61997,
  name: "GenLayer Studio Next",
  rpcUrls: { default: { http: ["https://studio-next.genlayer.com/api"] } },
  nativeCurrency: { name: "GEN Token", symbol: "GEN", decimals: 18 },
  blockExplorers: {
    default: {
      name: "GenLayer Studio Next Explorer",
      url: "https://explorer-studio-next.genlayer.com",
    },
  },
};

export const CHAIN_ID = CHAIN.id;

export const CHAIN_NAME = CHAIN.name;

/** Short label used in headings and status lines. */
export const NETWORK_LABEL = "Studio Next";

/** Human-readable version wording; the marker itself is only checked in code. */
export const VERSION_LABEL = "Signoff Desk v1.0 · consensus sign-off";

export const EXPLORER_URL = CHAIN.blockExplorers.default.url;

export const DEPLOYMENT = deploymentRecord as {
  network: string;
  chainId: number;
  version: string;
  address: string;
  status: string;
  sourcePath: string;
  runner: string;
  rpcUrl: string;
  explorerUrl: string;
  deployedAt: string;
  deployedBy: string;
  versionReadback: string;
  deployedSourceMatch: { verified: boolean; normalization: string; sha256: string };
  fundedWorkflowVerified: boolean;
  liveTask: unknown;
};

export const STORAGE_KEYS = {
  contract: "signoffdesk.contract",
  task: "signoffdesk.task",
} as const;

export const ESCROW_CAP_WEI = 10n ** 18n;

export const ADDRESS_PATTERN = /^0x[0-9a-fA-F]{40}$/;

export const TASK_ID_PATTERN = /^task_[0-9a-f]{64}$/;

export type ContractAddressSource = "environment" | "deployment-record" | "browser" | "none";

export interface ResolvedContract {
  address: string;
  source: ContractAddressSource;
}

export function isAddress(value: string | null | undefined): value is string {
  return typeof value === "string" && ADDRESS_PATTERN.test(value.trim());
}

export function normalizeAddress(value: string | null | undefined): string {
  return (value ?? "").trim();
}

/** Resolve the address without touching browser storage; safe on the server. */
export function resolveContractAddress(saved?: string | null): ResolvedContract {
  const fromEnv = normalizeAddress(process.env.NEXT_PUBLIC_CONTRACT_ADDRESS);
  if (isAddress(fromEnv)) return { address: fromEnv, source: "environment" };

  const fromRecord = normalizeAddress(DEPLOYMENT.address);
  if (isAddress(fromRecord)) return { address: fromRecord, source: "deployment-record" };

  const fromBrowser = normalizeAddress(saved);
  if (isAddress(fromBrowser)) return { address: fromBrowser, source: "browser" };

  return { address: "", source: "none" };
}

export function txUrl(hash: string): string {
  if (!EXPLORER_URL || !hash) return "";
  return `${EXPLORER_URL.replace(/\/$/, "")}/tx/${hash}`;
}
