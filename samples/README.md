# Live samples

These scripts talk to a real deployment. They contain no preset addresses, no
preset keys and no preset task records: every value comes from the environment
or from a deployment record you produced yourself.

## Prerequisites

1. A deployed contract. The active one is already recorded:
   `0xF417dA2E88FB5Ebe590889Ad970eFC602c1eea05` on Studio Next, so
   `CONTRACT_ADDRESS` is optional unless you point at another deployment.
2. The address recorded in `deployments/studio-next.json`, or exported as
   `CONTRACT_ADDRESS`.
3. A funded test account for writes, exported as `OPERATOR_PRIVATE_KEY`.
4. Dependencies installed with `npm install`.

Every sample starts by reading the contract version from finalized state and
refusing to continue when the marker does not match
`signoffdesk.v1.0.consensus-signoff`.

## Read a task (no wallet, no funds)

```sh
node samples/live-read-task.mjs task_<64 hex characters>
```

Prints the state, parties, criteria count, deposit, assessment decision,
challenge deadline, settlement and the worker credit. It never sends a
transaction.

## Fund a task

```sh
export OPERATOR_PRIVATE_KEY=0x...          # buyer wallet
export WORKER_ADDRESS=0x...                # named worker
export CRITERIA='State the first requirement|State the second requirement'
export DEPOSIT_GEN=0.01
export DEADLINE_SECONDS=86400
node samples/live-create-task.mjs
```

Criteria can also be supplied as a JSON array through `CRITERIA_FILE`. The
sample previews the task identifier first, then funds the task, waits for
finalized execution and reads back buyer, worker and deposit; any mismatch
stops the run.

## Advance a task

```sh
export OPERATOR_PRIVATE_KEY=0x...          # worker for accept/deliver, buyer for assess
node samples/live-settle-task.mjs task_<id> accept
node samples/live-settle-task.mjs task_<id> deliver     # needs DELIVERY_TEXT
node samples/live-settle-task.mjs task_<id> assess
node samples/live-settle-task.mjs task_<id> finalize
```

`challenge` needs `OBJECTION_TEXT`. `withdraw_for` needs `CREDIT_RECIPIENT`
and attaches an exact-recipient external transfer allowance derived from the
live fee policy; the credit owner must still be verified separately.

## Full walkthrough

`docs/LIVE_TESTING.md` sequences these samples into one end-to-end run and
lists the evidence to capture for `templates/live-test-report.template.md`.
