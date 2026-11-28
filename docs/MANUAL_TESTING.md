# Manual testing

A browser walkthrough for a steward with two funded wallets. It uses the live
deployment recorded in `deployments/studio-next.json` and no pre-existing
records: every task you see is one you created.

Network: Studio Next, chain 61997
Address: `0xF417dA2E88FB5Ebe590889Ad970eFC602c1eea05`
Explorer: `https://explorer-studio-next.genlayer.com`

## Before you start

- Two wallets holding test GEN for Studio Next, plus an optional sponsor wallet
- The console running locally: `npm run dev`, or a built server: `npm run build && npm start`
- A browser with the selected wallet extension enabled

## 1. Boot and read state (no wallet needed)

1. Open the console.
2. Expect the hero headline, three proof lines, and the header showing
   `Studio Next · 61997`.
3. Expect the task hub to read finalized records. With no task funded yet it
   reports *No tasks have been funded on this deployment yet*; once you fund
   one in step 3 it appears as a card.
4. Expect the console contract panel to show the address resolved from the
   deployment record, `Source · deployment record`, and the contract version.

Failure to meet any of these means the address or network is wrong — fix
`deployments/studio-next.json` before continuing.

## 2. Connection

1. Pick a wallet in the selector and press **Connect wallet**.
2. Approve the connection. If the wallet is on another network, approve the
   switch, or approve the add-network prompt when the wallet does not know
   Studio Next yet.
3. Expect the header to show the short address and `Studio Next`.
4. Switch the wallet to another network and press any action: expect the status
   line to ask you to switch back rather than signing.

## 3. Fund a task (buyer wallet)

1. Open the **New task** tab.
2. Paste the worker wallet, set an escrow such as `0.01`, a deadline at least
   five minutes ahead, and two or three criteria on separate lines.
3. Press **Fund task**.
4. Expect an estimation status, then a confirmation panel listing network,
   action, escrow and protocol fee. Press **Cancel** first: nothing should be
   signed and the status reports the cancellation.
5. Repeat and press **Confirm and sign**, then approve in the wallet.
6. Expect the status to move through *Waiting for finalized execution*, a
   *View transaction* link to appear, and the final message to confirm the
   state was read back.
7. Open the task in the hub: expect state **Terms awaiting a worker**, your
   deposit, your criteria count and a shortened identifier.

## 4. Worker confirms and delivers

1. Switch to the worker wallet and reconnect.
2. Open **Delivery & sign-off**, paste the task identifier, press **Load record**.
3. Press **Accept terms** and approve. Expect the state to become **In progress**.
4. Type the deliverable and press **Submit delivery**. Expect the state
   **Delivered** and a challenge deadline one hour after assessment.
5. Press **Accept terms** again: expect a refusal — the offer is closed.

## 5. Assessment and challenge window

1. Either wallet presses **Request sign-off**.
2. Expect the state **Awaiting sign-off**, an assessment decision in the side
   panel, and the timeline step *Challenge window* marked open until a time.
3. Press **Settle task** before the window closes: expect a refusal telling you
   a window is still open.
4. Optional: fill the challenge explanation and press **Challenge ruling**,
   then **Reopen review**. Expect the state to move **In dispute** then
   **Ruled**.

## 6. Settlement and credit

1. After the challenge deadline passes, press **Settle task**.
2. Expect state **Settled**, a settlement reason and recipient in the side
   panel, and the timeline fully marked.
3. Press **Settle task** again: expect a refusal — settlement is single-shot.
4. Press **Read credit** for the credited wallet: expect a non-zero balance.
5. Press **Release credit** with that wallet as owner. Expect the status to
   confirm the credit reads zero afterwards.
6. Release again: expect *There is no credit to release for that wallet.*

## 7. Watch list (only when the database is configured)

1. Paste a task identifier into the watch list and press **Add to watch list**.
2. Expect it to appear with **Open** and **Remove** controls, and to survive a
   page reload.
3. Without `DATABASE_URL` the list stays empty and the API reports itself
   unavailable; the rest of the console is unaffected.

## Recording the results

Copy `templates/manual-test-checklist.md`, fill in the identifiers, transaction
links and observed states, then store the receipts under `liveTask` in the
deployment record as described in `docs/DEPLOYMENT.md`.
