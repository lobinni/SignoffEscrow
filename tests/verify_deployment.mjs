// Read-only public verification of a recorded deployment.
// Never creates accounts, requests faucet funds or sends transactions.
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { createClient } from "genlayer-js";
import { deskChain } from "../samples/env.mjs";
import { waitForFinalizedExecution } from "../src/lib/finality.ts";

const deployment = JSON.parse(
  await readFile(new URL("../deployments/studio-next.json", import.meta.url), "utf8")
);

if (!deployment.address) {
  console.log(
    "SKIPPED: no live address recorded in deployments/studio-next.json. Deploy contracts/signoff_escrow.py first (docs/DEPLOYMENT.md)."
  );
  process.exit(0);
}

if (!/^0x[0-9a-fA-F]{40}$/.test(deployment.address)) {
  throw new Error("Recorded address is not a 0x hex address.");
}

const normalize = (source) => source.replace(/\r\n/g, "\n").replace(/\n+$/, "");
const submitted = normalize(
  await readFile(new URL("../contracts/signoff_escrow.py", import.meta.url), "utf8")
);
const reader = createClient({ chain: deskChain });

let source = null;
for (let attempt = 0; attempt < 3 && !source; attempt += 1) {
  try {
    source = normalize(await reader.getContractCode(deployment.address));
  } catch (error) {
    if (attempt === 2) throw error;
    await new Promise((resolve) => setTimeout(resolve, 1500));
  }
}

assert.equal(source, submitted, "Deployed and submitted source differ.");
assert.equal(
  createHash("sha256").update(source).digest("hex"),
  deployment.deployedSourceMatch.sha256,
  "Recorded source hash does not match the deployed source."
);

const read = (functionName, args) =>
  reader.readContract({
    address: deployment.address,
    functionName,
    args,
    transactionHashVariant: "latest-final",
  });

assert.equal(await read("get_version", []), deployment.version);
assert.equal(deployment.versionReadback, deployment.version);

if (!deployment.liveTask) {
  console.log(
    JSON.stringify(
      {
        sourceMatch: true,
        version: deployment.version,
        address: deployment.address,
        network: deployment.network,
        liveTask: "not recorded yet",
        note: "Run docs/LIVE_TESTING.md and record the finalized receipts.",
      },
      null,
      2
    )
  );
  process.exit(0);
}

for (const step of ["create", "accept", "deliver", "assess", "finalize"]) {
  const hash = deployment.liveTask[step];
  if (!hash) throw new Error(`Missing ${step} transaction in the deployment record.`);
  await waitForFinalizedExecution(reader, hash);
}

const record = JSON.parse(await read("get_task", [deployment.liveTask.id]));
assert.equal(record.id, deployment.liveTask.id);
assert.equal(record.state, "settled");
assert.equal(record.baseline.deposit_wei, deployment.liveTask.depositWei);
assert(record.settlement.time >= record.challenge_deadline, "Settlement bypassed the challenge window.");

const payout = deployment.liveTask.payout;
if (payout?.verified) {
  const paid = await waitForFinalizedExecution(reader, payout.transaction);
  assert.equal(String(paid.statusName), "FINALIZED");
  assert.equal(String(paid.lifecycle?.outcome), "accepted");
  assert.equal(paid.messages?.length, 1, "Expected exactly one external transfer.");
  const transfer = paid.messages[0];
  assert.equal(transfer.recipient.toLowerCase(), record.settlement.recipient.toLowerCase());
  assert.equal(BigInt(transfer.value), BigInt(record.settlement.amount_wei));
  assert.equal(BigInt(payout.afterWei) - BigInt(payout.beforeWei), BigInt(record.settlement.amount_wei));
  assert.equal(await read("credit_of", [record.settlement.recipient]), payout.creditAfterWei);
}

console.log(
  JSON.stringify(
    {
      sourceMatch: true,
      version: deployment.version,
      address: deployment.address,
      task: record.id,
      state: record.state,
      settlementReason: record.settlement.reason,
      payoutVerified: Boolean(payout?.verified),
    },
    null,
    2
  )
);
