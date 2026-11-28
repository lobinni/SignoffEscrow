// Live sample: read a task from finalized state and print a human summary.
// Read-only: it never creates accounts, requests funds or sends transactions.
//
//   export CONTRACT_ADDRESS=0x...           (optional, otherwise deployments/studio-next.json)
//   node samples/live-read-task.mjs task_...
import { loadAddress, assertVersion, readFinal } from "./env.mjs";

const address = await loadAddress();
await assertVersion(address);

const taskId = process.argv[2] ?? process.env.TASK_ID;
if (!/^task_[a-f0-9]{64}$/.test(taskId ?? "")) {
  throw new Error("Pass a task identifier as the first argument or export TASK_ID.");
}

const raw = await readFinal(address, "get_task", [taskId]);
if (!raw) throw new Error("No finalized record found for that task identifier.");
const record = JSON.parse(raw);
if (record.id !== taskId) throw new Error("Task readback mismatch.");

const credit = await readFinal(address, "credit_of", [record.baseline.worker]);
const ids = JSON.parse(await readFinal(address, "list_tasks", [0, 50]));

console.log(`State            ${record.state}`);
console.log(`Buyer            ${record.baseline.buyer}`);
console.log(`Worker           ${record.baseline.worker}`);
console.log(`Criteria         ${record.baseline.criteria.length}`);
console.log(`Deposit (wei)    ${record.baseline.deposit_wei}`);
console.log(`Baseline hash    ${record.baseline_hash}`);
console.log(`Assessment       ${record.assessment ? record.assessment.decision : "pending"}`);
console.log(`Challenge ends   ${record.challenge_deadline ?? "not reached"}`);
console.log(
  `Settlement       ${
    record.settlement
      ? `${record.settlement.reason} to ${record.settlement.recipient} at ${record.settlement.time}`
      : "not settled"
  }`
);
console.log(`Worker credit    ${credit}`);
console.log(`Indexed tasks    ${ids.length} in the first page`);
