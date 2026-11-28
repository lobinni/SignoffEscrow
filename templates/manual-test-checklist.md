# Manual test checklist — <site or local url>

Fill this in while walking `docs/MANUAL_TESTING.md`. Leave a cell empty when it
was not observed. Never paste a value you did not see yourself.

- Network: Studio Next (chain 61997)
- Contract: <0x-address-as-deployed>
- Site url: <url>
- Operator wallets: <buyer> / <worker> / <sponsor>
- Date (UTC): <iso-8601-utc>

| # | Step | Expected | Observed | Evidence |
| --- | --- | --- | --- | --- |
| 1 | Open the console | Hub reads finalized state, contract panel shows the recorded address | | |
| 2 | Connect wallet | Short address and Studio Next shown in the header | | |
| 3 | Cancel a confirmation | Nothing is signed, status reports the cancellation | | |
| 4 | Fund a task | Status reaches finalized execution, transaction link appears, record reads back | | |
| 5 | Load the record | State is Terms awaiting a worker with the correct deposit | | |
| 6 | Accept terms as worker | State becomes In progress | | |
| 7 | Accept again | Refused: the offer is closed | | |
| 8 | Submit delivery | State becomes Delivered, challenge deadline set | | |
| 9 | Request sign-off | Assessment decision shown, challenge window open | | |
| 10 | Settle early | Refused: a window is still open | | |
| 11 | Settle after the window | State becomes Settled with a reason and recipient | | |
| 12 | Settle again | Refused: settlement is single-shot | | |
| 13 | Read credit | Non-zero balance for the credited wallet | | |
| 14 | Release credit | Credit reads zero afterwards, transfer goes to the owner only | | |
| 15 | Release again | Refused: no credit to release | | |

Notes:
