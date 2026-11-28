# Live contract testing

This walkthrough drives a real deployment. It uses no demo data: every
address, key, criterion and task identifier comes from your own environment,
and every claim is backed by a finalized receipt.

## Before you start

The active deployment is already recorded, so `CONTRACT_ADDRESS` is optional:

- Network: Studio Next, chain 61997
- Address: `0xF417dA2E88FB5Ebe590889Ad970eFC602c1eea05`
- Explorer: `https://explorer-studio-next.genlayer.com`
- Record: `deployments/studio-next.json` (see `docs/DEPLOYMENT.md`)
- Two funded test wallets: a buyer and a worker, plus an optional sponsor
- Test GEN for the deposit and for protocol fees
- `npm install` completed

Export the inputs once per shell:

```sh
export CONTRACT_ADDRESS=0x...              # optional: the record already holds the address
export BUYER_PRIVATE_KEY=0x...
export WORKER_PRIVATE_KEY=0x...
export SPONSOR_PRIVATE_KEY=0x...           # optional, for the sponsored release
```

Never commit these values.

## Optional preflight at the VM level

```sh
pip install genlayer-test==0.30.0
python tests/direct_smoke.py
```

This proves the submitted source runs on the official runner before you spend
funds. It mocks the model answer, so it is not evidence of live consensus.

## Step 0 — read-only preflight

```sh
node samples/live-read-task.mjs
```

Without a task identifier it fails with an instruction rather than inventing
one. Confirm the deployment record instead:

```sh
node tests/verify_deployment.mjs
```

Expected: version marker matched, source match reported, and a note that no
live task is recorded yet. Neither command signs anything.

## Step 1 — fund a task

```sh
export OPERATOR_PRIVATE_KEY=$BUYER_PRIVATE_KEY
export WORKER_ADDRESS=0x...               # the worker wallet
export CRITERIA='Names a measurable outcome|Names an owner for the outcome'
export DEPOSIT_GEN=0.01
export DEADLINE_SECONDS=86400
node samples/live-create-task.mjs
```

Capture: the task identifier, the baseline hash, the transaction hash and the
finalized receipt status. The sample aborts if buyer, worker or deposit do not
read back exactly.

## Step 2 — worker accepts the baseline

```sh
export OPERATOR_PRIVATE_KEY=$WORKER_PRIVATE_KEY
node samples/live-settle-task.mjs task_<id> accept
```

Capture the transaction hash. A wrong baseline hash fails with
`terms_not_confirmed`; that is expected and proves the confirmation is
binding.

## Step 3 — submit the delivery

```sh
export DELIVERY_TEXT='The delivered text, exactly as agreed.'
node samples/live-settle-task.mjs task_<id> deliver
```

The artifact is immutable: repeating the command fails with `delivery_closed`
once the state has moved on. Capture the transaction hash.

## Step 4 — consensus assessment

```sh
export OPERATOR_PRIVATE_KEY=$BUYER_PRIVATE_KEY
node samples/live-settle-task.mjs task_<id> assess
node samples/live-read-task.mjs task_<id>
```

Capture the assessment decision, the classification list and the challenge
deadline. The record must now read `reviewed`.

## Step 5 — challenge window

Wait until the challenge deadline passes, then re-read the task. Either party
may challenge once before the deadline:

```sh
export OBJECTION_TEXT='Why the ruling should be revisited.'
node samples/live-settle-task.mjs task_<id> challenge
node samples/live-settle-task.mjs task_<id> resolve
```

For the happy path, skip the challenge and let the window elapse.

## Step 6 — settlement

```sh
node samples/live-settle-task.mjs task_<id> finalize
node samples/live-read-task.mjs task_<id>
```

Confirm all of the following from the readback:

- state is `settled`
- settlement reason matches the expected verdict
- settlement recipient equals the worker for a pass, or the buyer otherwise
- settlement time is at or after the challenge deadline
- calling `finalize` again fails with `not_finalizable`

## Step 7 — release the credit

```sh
export OPERATOR_PRIVATE_KEY=$SPONSOR_PRIVATE_KEY     # fee payer may differ
export CREDIT_RECIPIENT=0x...                       # the credited owner
node samples/live-settle-task.mjs task_<id> withdraw
```

The allowance is exact-recipient with a 100,000 gas limit and a price cap
derived from the live fee policy. Confirm afterwards that the credit reads
`0` and that the owner's balance rose by the settlement amount. A fee paid by
a different wallet keeps the recipient delta clean.

## Step 8 — record the evidence

Copy `templates/live-test-report.template.md`, paste the observed
transactions and tick the verdict boxes. Then promote the deployment record
as described in `docs/DEPLOYMENT.md`.

## Negative checks worth running

- `create_task` with a deposit above 1 test GEN → rejected
- `create_task` with a wei string that does not equal the transaction value → rejected
- `accept_task` from a wallet that is not the named worker → rejected
- `challenge` from a third wallet → rejected
- `withdraw_for` naming a different recipient than the allowance → rejected
- `finalize` before any deadline or window has passed → rejected

Each rejection is a finalized failure, not a silent no-op; record the receipt.
