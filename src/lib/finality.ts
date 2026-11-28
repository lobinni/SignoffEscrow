export interface FinalizedReceipt {
  statusName?: string;
  lifecycle?: { state?: string; outcome?: string };
  txExecutionResultName?: string;
}

export interface FinalityClient {
  waitForTransactionReceipt(args: {
    hash: `0x${string}`;
    waitUntil?: string;
    fullTransaction?: boolean;
    retries?: number;
    interval?: number;
  }): Promise<FinalizedReceipt>;
}

export function assertFinalizedExecution(receipt: FinalizedReceipt | null | undefined): void {
  if (
    receipt?.statusName !== "FINALIZED" ||
    receipt.lifecycle?.state !== "finalized" ||
    receipt.lifecycle?.outcome !== "accepted" ||
    receipt.txExecutionResultName !== "FINISHED_WITH_RETURN"
  ) {
    throw new Error("Execution not verified. Inspect the transaction before retrying.");
  }
}

export async function waitForFinalizedExecution(
  client: FinalityClient,
  hash: string
): Promise<FinalizedReceipt> {
  const receipt = await client.waitForTransactionReceipt({
    hash: hash as `0x${string}`,
    waitUntil: "finalized",
    fullTransaction: true,
    retries: 180,
    interval: 3000,
  });
  assertFinalizedExecution(receipt);
  return receipt;
}
