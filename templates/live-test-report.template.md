# Live Test Report — <network>

Fill this template only from receipts you observed on the network. Leave a
field empty when it has not been proven; do not guess and do not reuse values
from another report.

## Environment

- Network: <network-slug> (chain <chain-id>)
- Contract address: <0x-address>
- Contract version readback: signoffdesk.v1.0.consensus-signoff
- Source match: <yes / no>
- Test run date (UTC): <iso-8601-utc>
- Operator wallets: <buyer> / <worker> / <sponsor>

## Steps

| Step | Action | Transaction | Finality | Observed result |
| --- | --- | --- | --- | --- |
| 1 | Fund a task | | | |
| 2 | Worker accepts baseline | | | |
| 3 | Worker submits delivery | | | |
| 4 | Consensus assessment | | | |
| 5 | Challenge window elapsed | | | |
| 6 | Settlement | | | |
| 7 | Sponsored credit release | | | |

## Evidence

- Task identifier:
- Deposit in wei (canonical decimal):
- Assessment decision:
- Settlement reason:
- Settlement recipient:
- Challenge window ordering (settlement time >= challenge deadline):
- Payout balance delta in wei:
- Credit after payout:

## Verdict

- [ ] Every step above reached finalized execution
- [ ] Task state read back as settled
- [ ] Settlement happened at or after the challenge deadline
- [ ] Payout went to the credited owner only
- [ ] Credit balance is zero after the payout

Notes:
