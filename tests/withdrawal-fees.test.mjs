import test from "node:test";
import assert from "node:assert/strict";
import { withdrawalFeeOptions, WITHDRAWAL_GAS_LIMIT } from "../src/lib/withdrawal-fees.ts";

const recipient = "0x2222222222222222222222222222222222222222";
const policy = { receiptGasPrice: "1000000000" };

test("the allowance is bound to the exact recipient", () => {
  const options = withdrawalFeeOptions(recipient, policy);
  assert.equal(options.messageAllocations.length, 1);
  assert.equal(options.messageAllocations[0].recipient, recipient);
  assert.equal(options.messageAllocations[0].onAcceptance, false);
});

test("the budget uses the fixed gas limit and a capped price", () => {
  const options = withdrawalFeeOptions(recipient, policy);
  const capped = (BigInt(policy.receiptGasPrice) * 12000n + 9999n) / 10000n;
  assert.equal(options.totalMessageFees, WITHDRAWAL_GAS_LIMIT * capped);
  assert.equal(options.totalMessageFees > 0n, true);
});

test("invalid recipients and unusable prices fail closed", () => {
  assert.throws(() => withdrawalFeeOptions("not-an-address", policy), /Invalid credit recipient/);
  assert.throws(
    () => withdrawalFeeOptions(recipient, { receiptGasPrice: "0" }),
    /price unavailable/
  );
});
