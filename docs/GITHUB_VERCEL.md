# Publishing: GitHub and Vercel

This file is deliberately separate from the README. It covers pushing the
repository to GitHub and building it on Vercel **without a `DATABASE_URL`**.

The console does not need a database to run. The database is used only by the
operator watch list, and every other feature — reading finalized tasks, funding,
delivering, assessment, settlement and credit release — talks directly to the
contract.

## 1. Push to GitHub

From the repository root:

```sh
git init
git add .
git commit -m "Signoff Desk: contract, console, docs and tests"
git branch -M main
git remote add origin https://github.com/lobinni/SignoffEscrow.git
git push -u origin main
```

If the remote already exists:

```sh
git remote set-url origin https://github.com/lobinni/SignoffEscrow.git
git push -u origin main
```

With the GitHub CLI the whole sequence is one command:

```sh
gh repo create lobinni/SignoffEscrow --private --source=. --remote=origin --push
```

Before pushing, confirm nothing sensitive is staged:

```sh
git status
git diff --cached --stat
```

`.env`, `.env.local`, `node_modules/`, `.next/` and `__pycache__/` are ignored.

## 2. Build on Vercel without a database URL

### Option A — Vercel CLI

```sh
npm install -g vercel
vercel login
vercel                      # preview deployment
vercel --prod               # production deployment
```

When prompted, accept the defaults: framework **Next.js**, build command
`next build`, output directory left as generated.

### Option B — Vercel dashboard

1. Import `github.com/lobinni/SignoffEscrow`.
2. Framework preset: **Next.js**.
3. Build command: `next build`. Install command: `npm ci`.
4. Leave **all environment variables empty**. In particular do not add
   `DATABASE_URL`.
5. Deploy.

### Optional environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_CONTRACT_ADDRESS` | no | Overrides the address recorded in `deployments/studio-next.json` for every build |
| `DATABASE_URL` | no | Enables the operator watch list only |

Do not put private keys or wallet secrets in Vercel. Signing always happens in
the steward's own wallet.

## 3. What to expect without `DATABASE_URL`

- The build succeeds. `src/db/index.ts` creates no connection pool when the
  variable is absent, so nothing at build time or request time depends on it.
- `GET /api/health` returns `{"ok":true,"database":"not-configured"}`.
- `GET /api/watchlist` returns `{"entries":[],"available":false}` with status
  503, and the watch-list panel shows its empty state. Every other panel is
  unaffected.
- The console still reads and writes the contract exactly as it does locally.

If the watch list is wanted later: attach a Postgres instance, set
`DATABASE_URL` in the project environment variables, then run
`npx drizzle-kit push` once to create the table. Redeploy.

## 4. Verifying a deployed site

1. Open the site and confirm the hero, hub, lifecycle cards and console render.
2. Confirm the contract panel shows the recorded address and `Studio Next · 61997`.
3. Run `node tests/verify_deployment.mjs` from the repository: it must report
   `sourceMatch: true`.
4. Fund a task from the deployed site and follow `docs/MANUAL_TESTING.md`.

## 5. Updating the contract address later

Change one of the following, then rebuild:

- `NEXT_PUBLIC_CONTRACT_ADDRESS` in the Vercel project settings, or
- the `address` field in `deployments/studio-next.json`, or
- the address field in the console (stored per browser).

The samples and the verifier resolve the address in the same order, so the
whole toolchain moves together.
