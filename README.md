# Signoff Desk

Signoff Desk is a text-deliverable escrow on GenLayer. A buyer funds up to one
test GEN with one to eight acceptance criteria, a named worker and a deadline.
The worker confirms the baseline, delivers once, validators classify every
criterion, and only a passing verdict after the one-hour challenge window pays
the worker. Every other outcome refunds the buyer.

Live deployment: `0xF417dA2E88FB5Ebe590889Ad970eFC602c1eea05` on Studio Next
(chain 61997) — see `deployments/studio-next.json`.

## Links

- Repository: https://github.com/lobinni/SignoffEscrow
- X: https://x.com/dendadamda

## How it works

1. **Fund.** The buyer calls `create_task` with the worker wallet, a JSON list
   of 1-8 criteria, a deadline between five minutes and thirty days away, a
   fresh nonce and an explicit canonical wei amount exactly equal to the
   transaction value. The deposit must be greater than zero and at most one
   test GEN. The task id is derived from buyer and nonce and can be previewed
   before signing. State: `offered`.
2. **Confirm.** Only the named worker may call `accept_task`, and only with the
   stored baseline hash. State: `working`.
3. **Deliver.** The worker submits one UTF-8 artifact up to 16,000 characters.
   It is stored once and can never be replaced. An assessment deadline of 24
   hours is set. State: `submitted`.
4. **Assess.** Anyone may request consensus. Validators classify each criterion
   as `met`, `unmet` or `unknown` against a canonical context that binds the
   baseline, the delivery hash and any objection. Missing information and
   redirection attempts are `unknown`. One `unknown` makes the verdict
   inconclusive, one `unmet` makes it a failure, all `met` makes it a pass. A
   one-hour challenge window opens. State: `reviewed`.
5. **Challenge.** Either named party may challenge once inside the window. The
   objection is added to the context and the review runs again for 24 hours.
   States: `disputed`, then `resolved`.
6. **Settle.** `finalize` is single-shot. A pass credits the worker after the
   window closes; a failure, an inconclusive verdict or any timeout refunds the
   buyer. State: `settled`.
7. **Release.** Credit accrues per account. `withdraw()` pays the sender only;
   `withdraw_for(account)` lets a sponsor pay the protocol fee while the credit
   still goes to its owner, using an exact-recipient external transfer
   allowance with a 100,000 gas limit and a price cap taken from the live fee
   policy.

Trust scope: the review judges whether the text addresses the agreed criteria.
It does not verify outside facts and links are never accepted as evidence.

## What the steward should see after following the instructions

**After `node tests/run.mjs`** — twelve frontend unit tests report `pass 12`,
then the Python harness reports `Ran 18 tests` and `OK`. Both suites execute
the real submitted contract methods, not a second implementation.

**After `node tests/verify_deployment.mjs`** — a JSON report with
`"sourceMatch": true`, the version marker, the network and address, and
`"liveTask": "not recorded yet"` until a funded workflow has been proven.

**After `python tests/direct_smoke.py`** (with `genlayer-test==0.30.0`) — the
line `Direct Mode create/accept/deliver/assess/finalize passed`.

**After loading a sample brief** — the *Samples* section fills the create form
with a deposit, a delivery deadline and a set of acceptance criteria, then
opens that tab. The worker wallet is left empty on purpose: paste your second
wallet, press *Connect wallet and fund*, approve the confirmation panel, and
the record reads back with the buyer, worker and deposit exactly as sent.

**After opening the console** — a dark network hero, a task hub that reads
finalized state and currently reports *No tasks have been funded on this
deployment yet*, six lifecycle cards, and a console whose contract panel shows
the address resolved from the deployment record, the network
`Studio Next · 61997` and the contract version.

**After funding a task** — the status line moves from *Estimating protocol
fees* to *Waiting for your wallet signature* and then to *Waiting for finalized
execution*, a *View transaction* link appears, and the record re-reads with the
worker, deposit and criteria exactly as sent. A mismatch stops the session.

**After settlement** — the settlement tab shows the timeline with the challenge
window marked closed, the record panel shows the settlement reason and
recipient, and `Read credit` returns the balance before release.

## Layout

```
contracts/signoff_escrow.py   the submitted contract
deployments/                  one record per live deployment
docs/                         architecture, contract, deployment, live testing, manual testing, hosting
samples/                      runnable scripts against a real deployment
templates/                    blank deployment, criteria, task and report records
tests/                        host-mocked contract tests, frontend tests, verifier, Direct Mode smoke
src/                          web console and its shared client modules
```

## Local checks

```sh
npm install
node tests/run.mjs
npm run build
node tests/verify_deployment.mjs
```

Set `PYTHON` to a Python 3.12 executable when it is not on `python3`.
`tests/direct_smoke.py` needs `pip install genlayer-test==0.30.0`.

## Changing the contract address

`src/lib/config.ts` is the only place that decides which address and network
are used. In order of precedence:

1. `NEXT_PUBLIC_CONTRACT_ADDRESS`
2. the `address` field of `deployments/studio-next.json`
3. an address saved in the console for the current browser

`samples/env.mjs` and `tests/verify_deployment.mjs` follow the same order, so
one environment variable moves the whole toolchain. The network itself is the
`CHAIN` object in the same file.

## Documentation

- `docs/ARCHITECTURE.md` — how the repository fits together
- `docs/CONTRACT.md` — functions, states, finalization rules, trust scope
- `docs/DEPLOYMENT.md` — deploy, record, verify, promote
- `docs/LIVE_TESTING.md` — end-to-end run against a real deployment
- `docs/MANUAL_TESTING.md` — browser walkthrough a steward can follow by hand
- `docs/GITHUB_VERCEL.md` — pushing to GitHub and building on Vercel
- `docs/FRONTEND.md` — console modules, write flow, styling tokens
