// Live sample: fund a new escrow task on the network.
//
//   export OPERATOR_PRIVATE_KEY=0x...        (buyer wallet, holds test GEN)
//   export CONTRACT_ADDRESS=0x...            (optional, otherwise deployments/studio-next.json)
//   node samples/live-create-task.mjs
//
// Optional inputs are read from the environment so no sample data ships here:
//   WORKER_ADDRESS, CRITERIA_FILE, DEADLINE_SECONDS, DEPOSIT_GEN
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { parseEther } from "viem";
import { waitForFinalizedExecution } from "../src/lib/finality.ts";
import { loadAddress, assertVersion, writeClient, readFinal, explorerTxUrl } from "./env.mjs";

const address = await loadAddress();
await assertVersion(address);

const { account, client } = writeClient();
const worker = process.env.WORKER_ADDRESS?.trim();
if (!worker || !/^0x[0-9a-fA-F]{40}$/.test(worker)) {
  throw new Error("Export WORKER_ADDRESS with the named worker's 0x address.");
}
if (worker.toLowerCase() === account.address.toLowerCase()) {
  throw new Error("Buyer and worker must be different wallets.");
}

const criteriaPath = process.env.CRITERIA_FILE;
const criteria = criteriaPath
  ? JSON.parse(await readFile(criteriaPath, "utf8"))
  : (process.env.CRITERIA?.split("\n").map((line) => line.trim()).filter(Boolean) ?? []);
if (criteria.length < 1 || criteria.length > 8) {
  throw new Error("Provide 1-8 acceptance criteria through CRITERIA or CRITERIA_FILE.");
}

const depositWei = parseEther(process.env.DEPOSIT_GEN ?? "0.01");
if (depositWei <= 0n || depositWei > 10n ** 18n) {
  throw new Error("Deposit must be greater than zero and at most 1 test GEN.");
}

const seconds = Number(process.env.DEADLINE_SECONDS ?? "86400");
if (!Number.isFinite(seconds) || seconds < 300 || seconds > 2592000) {
  throw new Error("DEADLINE_SECONDS must be between 300 and 2592000.");
}

const nonce = randomUUID();
const deadline = Math.floor(Date.now() / 1000) + seconds;
const preview = await readFinal(address, "preview_task_id", [account.address, nonce]);
const criteriaJson = JSON.stringify(criteria);

const estimate = await client.estimateTransactionFeesForWrite({
  address,
  functionName: "create_task",
  args: [worker, criteriaJson, deadline, nonce, depositWei.toString()],
  value: depositWei,
});

const hash = await client.writeContract({
  address,
  functionName: "create_task",
  args: [worker, criteriaJson, deadline, nonce, depositWei.toString()],
  value: depositWei,
  fees: {
    distribution: estimate.distribution,
    feeValue: estimate.feeValue,
    messageAllocations: estimate.messageAllocations,
  },
});

console.log(`Submitted funding transaction ${hash}`);
console.log(`Explorer ${explorerTxUrl(hash)}`);

const receipt = await waitForFinalizedExecution(client, hash);
const record = JSON.parse(await readFinal(address, "get_task", [preview]));

if (record.id !== preview) throw new Error("Task identifier readback mismatch.");
if (record.baseline.buyer.toLowerCase() !== account.address.toLowerCase()) {
  throw new Error("Buyer readback mismatch.");
}
if (record.baseline.worker.toLowerCase() !== worker.toLowerCase()) {
  throw new Error("Worker readback mismatch.");
}
if (record.baseline.deposit_wei !== depositWei.toString()) {
  throw new Error("Deposit readback mismatch.");
}

console.log(`Task ${record.id} is live in state "${record.state}".`);
console.log(`Baseline hash ${record.baseline_hash}`);
console.log(`Receipt status ${receipt.statusName}`);
