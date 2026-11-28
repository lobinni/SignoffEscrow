import test from "node:test";
import assert from "node:assert/strict";
import { assertFinalizedExecution, waitForFinalizedExecution } from "../src/lib/finality.ts";

const good = {
  statusName: "FINALIZED",
  lifecycle: { state: "finalized", outcome: "accepted" },
  txExecutionResultName: "FINISHED_WITH_RETURN",
};

test("a finalized accepted execution is accepted", () => {
  assert.doesNotThrow(() => assertFinalizedExecution(good));
});

test("a non-finalized or rejected execution is refused", () => {
  assert.throws(() => assertFinalizedExecution(null), /not verified/);
  assert.throws(
    () => assertFinalizedExecution({ ...good, statusName: "PENDING" }),
    /not verified/
  );
  assert.throws(
    () => assertFinalizedExecution({ ...good, lifecycle: { state: "finalized", outcome: "rejected" } }),
    /not verified/
  );
  assert.throws(
    () => assertFinalizedExecution({ ...good, txExecutionResultName: "REVERTED" }),
    /not verified/
  );
});

test("waiting forwards finality options and returns the receipt", async () => {
  const seen = [];
  const client = {
    waitForTransactionReceipt: async (args) => {
      seen.push(args);
      return good;
    },
  };
  const receipt = await waitForFinalizedExecution(client, "0xabc");
  assert.equal(receipt.statusName, "FINALIZED");
  assert.equal(seen[0].hash, "0xabc");
  assert.equal(seen[0].waitUntil, "finalized");
  assert.equal(seen[0].fullTransaction, true);
});
