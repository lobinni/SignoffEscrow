# Deployment records

One JSON file per live deployment. The active record for the web client, the
samples and the verifier is `studio-next.json`.

## Record lifecycle

| Status | Meaning |
| --- | --- |
| `AWAITING_LIVE_DEPLOY` | Source is ready, no address exists yet. The `address` field stays empty on purpose. |
| `FINALIZED` | Address recorded, version read back, source match verified. |
| `PROVEN` | A funded workflow has been completed with finalized receipts under `liveTask`. |
| `DEPRECATED` | The record must not be used as evidence any more. Keep it for history, point the client at a newer file. |

Never copy an address, a transaction hash or a task record from another
network or another project into a file here. Every field is written from a
receipt you observed.

## Filling a record

1. Deploy `contracts/signoff_escrow.py` — see `docs/DEPLOYMENT.md`.
2. Copy `templates/deployment.template.json` to the active record and fill in the address,
   deployer, timestamps and runner.
3. Run `node tests/verify_deployment.mjs`. It checks the source match, the
   version marker and any receipts already listed, and it refuses to guess.
4. Complete `docs/LIVE_TESTING.md`, then store the task, its transactions and
   the payout balance delta under `liveTask`.

## Superseding a record

When a contract is redeployed, create a new file, mark the old one
`DEPRECATED`, and move the client to the new address with
`NEXT_PUBLIC_CONTRACT_ADDRESS` or by editing the active record. Keep the old
file: historical receipts are the audit trail for tasks that settled on it.
