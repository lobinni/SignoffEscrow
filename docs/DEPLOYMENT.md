# Deployment

## Current deployment

| Field | Value |
| --- | --- |
| Network | Studio Next, chain 61997 |
| RPC | `https://studio-next.genlayer.com/api` |
| Address | `0xF417dA2E88FB5Ebe590889Ad970eFC602c1eea05` |
| Explorer | `https://explorer-studio-next.genlayer.com/address/0xF417dA2E88FB5Ebe590889Ad970eFC602c1eea05` |
| Version read back | `signoffdesk.v1.0.consensus-signoff` |
| Source match | verified, sha256 `d33573fcf82e1b646c93dcd53d4046e351a3a5bd1d74d13ff6797bfb8d685ea4` |
| Status | `FINALIZED` — awaiting a proven funded workflow |

The record lives in `deployments/studio-next.json`. `fundedWorkflowVerified`
stays `false` until `docs/LIVE_TESTING.md` completes on this address.

## 1. Prepare the source

- Contract: `contracts/signoff_escrow.py`
- Expected marker: `signoffdesk.v1.0.consensus-signoff`
- Runner: GenVM 0.4

Run the local checks first:

```sh
node tests/run.mjs
python tests/direct_smoke.py     # requires genlayer-test 0.30.0
```

The Direct Mode smoke test deploys the source into the official VM context and
drives one task through create, accept, deliver, assess and finalize. Its LLM
answer is mocked, so it proves GenVM compatibility of the contract methods
rather than live validator consensus.

## 2. Deploy

Deploy the contract source through the GenLayer Studio console or through
Direct Mode:

```sh
pip install genlayer-test==0.30.0
genlayer deploy contracts/signoff_escrow.py
```

Direct Mode is the reproducible path. The Studio console is the interactive
path. Both produce a contract address on the Studio Next network.

## 3. Record the address

Copy `templates/deployment.template.json` to
`deployments/<network>.json` and fill in the address, the deployer, the
deployment time and the runner. Set `deployments/studio-next.json` as the active
record when that is the network the web client uses.

The web client reads the address in this order:

1. `NEXT_PUBLIC_CONTRACT_ADDRESS` at build time
2. the `address` field of the active deployment record
3. an address saved in the console by the operator for that browser

Samples and the verification script follow the same order. Changing the
deployment therefore never requires an edit to a component.

## 4. Verify the source match

```sh
node tests/verify_deployment.mjs
```

The script is read-only. It compares the deployed bytecode source against the
submitted file after normalising CRLF to LF and ignoring terminal newlines,
records the sha256 of the normalised source, reads the version marker from
finalized state and checks any finalized receipts listed in the deployment
record. It never creates an account, requests faucet funds or sends a
transaction. When `address` is empty the script reports that no live
deployment is recorded and exits without contacting the network.

## 5. Prove a funded workflow

Follow `docs/LIVE_TESTING.md`. It drives the samples through funding,
acceptance, delivery, assessment, the challenge window, settlement and the
sponsored credit release, then fills `templates/live-test-report.template.md`
with the observed receipts.

## 6. Promote the record

Only after every step in the report is backed by a finalized receipt:

- set `status` to `FINALIZED`
- set `versionReadback` to the value returned by `get_version`
- set `deployedSourceMatch.verified` to `true` with the source sha256
- set `fundedWorkflowVerified` to `true`
- store the task record, its transactions and the payout balance delta under
  `liveTask`

Never promote a record from a network you did not test, and never reuse a
transaction hash from another project.

## Checklist

- [ ] Local contract and frontend checks pass
- [ ] Source deployed on the intended network
- [ ] Address recorded in a deployment record
- [ ] Version marker read back from finalized state
- [ ] Source match verified and hashed
- [ ] Funded workflow proven end to end with finalized receipts
- [ ] Challenge window ordering proven (settlement at or after the deadline)
- [ ] Credit released to its owner only, credit reads zero afterwards
- [ ] Web client pointed at the new address and smoke-tested
- [ ] Production build published to a Node host (the watch list needs the API)
