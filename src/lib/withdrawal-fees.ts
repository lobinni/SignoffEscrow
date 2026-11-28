import { MessageType, encodeExternalMessageFeeParams } from "genlayer-js";
import type { MessageFeeAllocationInput } from "genlayer-js/types";

export const WITHDRAWAL_GAS_LIMIT = 100_000n;

/** Basis-points multiplier applied to the observed receipt gas price (20% headroom). */
export const PRICE_HEADROOM_BPS = 12_000n;

const BPS_BASE = 10_000n;

export interface FeePolicyLike {
  receiptGasPrice: string | number | bigint;
}

export interface WithdrawalFeeOptions {
  totalMessageFees: bigint;
  messageAllocations: MessageFeeAllocationInput[];
}

/**
 * Builds an external transfer allowance that can only pay the named recipient.
 * The gas limit is fixed and the price cap comes from the live fee policy, so a
 * stale quote can never overpay and the destination can never drift.
 */
export function withdrawalFeeOptions(
  recipient: `0x${string}`,
  policy: FeePolicyLike
): WithdrawalFeeOptions {
  if (!/^0x[0-9a-fA-F]{40}$/.test(recipient)) {
    throw new Error("Invalid credit recipient.");
  }
  const price = BigInt(policy.receiptGasPrice);
  if (price <= 0n) {
    throw new Error("External transfer gas price unavailable.");
  }
  const maxGasPrice = (price * PRICE_HEADROOM_BPS + BPS_BASE - 1n) / BPS_BASE;
  const budget = WITHDRAWAL_GAS_LIMIT * maxGasPrice;
  return {
    totalMessageFees: budget,
    messageAllocations: [
      {
        messageType: MessageType.External,
        onAcceptance: false,
        recipient,
        budget,
        feeParams: encodeExternalMessageFeeParams({
          gasLimit: WITHDRAWAL_GAS_LIMIT,
          maxGasPrice,
        }),
      },
    ],
  };
}
