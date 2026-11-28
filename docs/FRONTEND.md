# Web client

The console is a Next.js application that speaks to the contract through the
GenLayer JavaScript SDK. It shows finalized state only, asks for an explicit
confirmation before every write and reads the record back after finality.

## Modules

| Path | Role |
| --- | --- |
| `src/lib/config.ts` | address, chain and version marker resolution |
| `src/lib/finality.ts` | finalized-receipt assertion and waiting |
| `src/lib/wallet-provider.ts` | injected wallet selection |
| `src/lib/withdrawal-fees.ts` | exact-recipient transfer allowance |
| `src/lib/sdk.ts` | read client, write client, fee estimation, confirmation |
| `src/lib/desk.ts` | record typing, state labels, timeline |
| `src/components/*` | header, hero, task hub, lifecycle, sample briefs, console, watch list, footer |

## Changing the contract address

`src/lib/config.ts` is the only place that decides which address is used.

Resolution order:

1. `NEXT_PUBLIC_CONTRACT_ADDRESS` — set it in `.env.local` for a fixed build
2. the active deployment record in `deployments/studio-next.json`
3. an address saved in the console for the current browser

To move to a new deployment, either rebuild with the environment variable set
or write the new address into the deployment record. Operators can also paste
an address into the console field, which stores it for that browser only and
validates it against the on-chain version marker before any action.

The same order applies to `samples/env.mjs` and `tests/verify_deployment.mjs`,
so one environment variable moves every tool at once.

## Sample briefs

`templates/task-samples.json` holds editable task briefs: a deposit, a
deadline offset and one to eight criteria. `src/lib/samples.ts` exposes them,
and loading one fills the shared create draft in `src/components/desk-context.tsx`
and switches the console to the *New task* tab. The worker wallet is never
filled in — the steward supplies it and signs the funding call themselves, so
no sample ever becomes an on-chain record by accident.

## Wallet handling

The console supports the OKX Wallet injection and the browser default. The
selected provider is retained across connection, chain checks and signing; it
is never re-read from a competing global injection. If the account or chain
changes mid-session the action stops and asks for a reconnection.

## Write flow

1. validate the connected account and chain
2. read the version marker from finalized state
3. estimate protocol fees, attaching an exact-recipient allowance for credit releases
4. show a confirmation panel with the human-readable action, network, escrow and fee
5. re-check account, chain and address after confirmation
6. submit and wait for finalized execution
7. read the task and credit back and compare against what was sent

A mismatch at step 7 stops the session instead of continuing on stale state.

## Styling

Design tokens live in `src/app/globals.css`: a bone-white paper surface, ink
night panels, a mint accent, hairline rules, square corners, Syne for display
type, Manrope for body copy and DM Mono for small uppercase labels. Motion is
limited to slow drift on the hero network and small hover lifts on cards, and
it is disabled under `prefers-reduced-motion`.
