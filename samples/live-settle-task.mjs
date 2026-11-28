// Live sample: advance one task through its remaining lifecycle and, when the
// credit exists, release it to its owner with an exact-recipient allowance.
//
//   export OPERATOR_PRIVATE_KEY=0x...       (worker for accept/deliver, buyer for assess)
//   export CONTRACT_ADDRESS=0x...           (optional, otherwise deployments/studio-next.json)
//   node samples/live-settle-task.mjs task_... [accept|deliver|assess|challenge|resolve|finalize|withdraw]
//
// Every write waits for finalized execution and reads the record back, so a
// mismatch stops the run instead of continuing on stale state.
import { MessageType, encodeExternalMessageFeeParams } from "genlayer-js";
import { waitForFinalizedExecution } from "../src/lib/finality.ts";
import { withdrawalFeeOptions } from "../src/lib/withdrawal-fees.ts";
import { loadAddress, assertVersion, writeClient, readFinal, explorerTxUrl } from "./env.mjs";

const address = await loadAddress();
await assertVersion(address);

const action = process.argv[3] ?? process.env.ACTION;
const allowed = ["accept", "deliver", "assess", "challenge", "resolve", "finalize", "withdraw"];
if (!allowed.includes(action)) {
  throw new Error(`Choose one of: ${allowed.join(", ")}.`);
}

const taskId = process.argv[2] ?? process.env.TASK_ID;
if (!/^task_[a-f0-9]{64}$/.test(taskId ?? "")) {
  throw new Error("Pass a task identifier as the first argument.");
}

const { account, client } = writeClient();
const record = JSON.parse(await readFinal(address, "get_task", [taskId]));
if (!record || record.id !== taskId) throw new Error("Task not found in finalized state.");

const mapping = {
  accept: ["accept_task", [taskId, record.baseline_hash]],
  deliver: ["submit_delivery", [taskId, requiredInput("DELIVERY_TEXT", "immutable text deliverable")]],
  assess: ["assess", [taskId]],
  challenge: ["challenge", [taskId, requiredInput("OBJECTION_TEXT", "objection")]],
  resolve: ["resolve", [taskId]],
  finalize: ["finalize", [taskId]],
  withdraw: ["withdraw_for", [requiredInput("CREDIT_RECIPIENT", "credit owner address")]],
};

const [functionName, args] = mapping[action];

const request = { address, functionName, args, value: 0n };
let feeOptions = {};
if (functionName === "withdraw_for") {
  const recipient = args[0];
  if (!/^0x[0-9a-fA-F]{40}$/.test(recipient)) throw new Error("Credit recipient must be a 0x address.");
  feeOptions = withdrawalFeeOptions(recipient, await client.getCurrentFeePolicy());
}

const estimate = await client.estimateTransactionFeesForWrite({ ...request, ...feeOptions });
const hash = await client.writeContract({
  ...request,
  fees: {
    distribution: estimate.distribution,
    feeValue: estimate.feeValue,
    messageAllocations: estimate.messageAllocations ?? feeOptions.messageAllocations,
  },
});

console.log(`Submitted ${functionName} ${hash}`);
console.log(`Explorer ${explorerTxUrl(hash)}`);

await waitForFinalizedExecution(client, hash);

if (functionName === "withdraw_for") {
  const credit = await readFinal(address, "credit_of", [args[0]]);
  if (credit !== "0") throw new Error(`Credit is still ${credit}; verify the transfer separately.`);
  console.log(`Credit for ${args[0]} is now zero. Confirm the balance change in a wallet.`);
} else {
  const after = JSON.parse(await readFinal(address, "get_task", [taskId]));
  if (after.id !== taskId) throw new Error("Task readback mismatch after the write.");
  console.log(`Task is now in state "${after.state}".`);
  if (after.settlement) {
    console.log(
      `Settlement ${after.settlement.reason} of ${after.settlement.amount_wei} wei to ${after.settlement.recipient}.`
    );
  }
}

function requiredInput(name, label) {
  const value = process.env[name];
  if (!value) throw new Error(`Export ${name} with the ${label}.`);
  return value;
}

// Keep the message type import referenced so fee allocation stays explicit.
void MessageType;
