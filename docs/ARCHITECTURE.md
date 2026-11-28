# Architecture

## Shape of the project

```
contracts/     Python contract submitted to the GenVM runner
deployments/   One JSON record per live deployment, written from real receipts
docs/          Contract reference, deployment, live testing and frontend guides
samples/       Runnable scripts that drive a real deployment
templates/     Blank records and reports you fill in from observed evidence
tests/         Host-mocked contract tests, frontend unit tests, read-only verifier
src/           Web client (App Router) plus the shared client modules
public/        Static assets served by the web client
```

The folder layout mirrors a small protocol repository: the contract is the
source of truth, the web client is a thin operator console over it, and every
claim about a deployment lives in a file that a verification script can check.

## Contract layer

`contracts/signoff_escrow.py` holds three pieces of state:

| State | Type | Purpose |
| --- | --- | --- |
| `tasks` | map of task id to canonical JSON record | the full escrow record |
| `ids` | ordered list of task ids | pagination for listings |
| `credits` | map of account to amount in wei | unsettled balance owed to an owner |

A record moves through a fixed lifecycle:

```
offered -> working -> submitted -> reviewed -> settled
                      disputed -> resolved -> settled
```

Writes are guarded by three independent checks: the caller must be the named
party for party actions, the state must permit the action, and the relevant
deadline must not have passed. Settlement is single-shot — the record leaves
`settled` behind and a second settlement attempt fails.

Consensus review runs inside the validator set. The leader produces a
criterion-by-criterion classification, every validator re-derives it against
the same canonical context, and a mismatching validator rejects the result.
The context hash binds the baseline, the delivery and any objection, so a
review cannot be replayed against different inputs.

## Client layer

| Module | Responsibility |
| --- | --- |
| `src/lib/config.ts` | Resolves the contract address, chain and version marker in one place |
| `src/lib/finality.ts` | Waits for finalized execution and asserts the receipt outcome |
| `src/lib/wallet-provider.ts` | Picks the requested injected wallet and rejects missing ones |
| `src/lib/withdrawal-fees.ts` | Builds the exact-recipient external transfer allowance |
| `src/lib/sdk.ts` | Read clients, write clients, fee estimation and confirmation flow |
| `src/lib/desk.ts` | Task record typing, state labels and timeline derivation |
| `src/lib/watchlist.ts` | Server-side helpers for the persisted watch list |

Reads always use `transactionHashVariant: "latest-final"` so the console only
ever shows finalized state. Writes estimate fees first, ask for an explicit
confirmation, re-check the account, chain and address, then wait for finality
and read the record back.

## Data layer

PostgreSQL stores the operator watch list only: task identifiers an operator
chooses to follow, with the network they belong to. Escrow state never lives in
the database — it is read from the contract, which is the single source of
truth.

## Swapping the contract address

One module owns the address: `src/lib/config.ts`. Resolution order is
`NEXT_PUBLIC_CONTRACT_ADDRESS`, then `deployments/studio-next.json`, then the
value an operator saved in the console for the current browser. Samples and
verification scripts follow the same order through `samples/env.mjs`. Changing
the deployment therefore means changing one environment variable or one JSON
file, never a component.
