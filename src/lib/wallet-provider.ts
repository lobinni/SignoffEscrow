export interface RequestingProvider {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
}

export interface InjectedWindow {
  okxwallet?: Partial<RequestingProvider>;
  ethereum?: Partial<RequestingProvider>;
}

export type WalletChoice = "okx" | "default";

const CHOICES: WalletChoice[] = ["okx", "default"];

/**
 * Picks the requested injected wallet. The chosen provider is returned once and
 * reused for connection, chain checks and signing, so a competing global
 * injection can never replace it mid-session.
 */
export function selectWalletProvider(injected: InjectedWindow, choice: string): RequestingProvider {
  if (!CHOICES.includes(choice as WalletChoice)) {
    throw new Error("Unknown wallet choice.");
  }
  const provider = choice === "okx" ? injected.okxwallet : injected.ethereum;
  if (typeof provider?.request !== "function") {
    throw new Error("Selected wallet is not available.");
  }
  return provider as RequestingProvider;
}
