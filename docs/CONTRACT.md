# Contract reference

Source: `contracts/signoff_escrow.py`
Version marker: `signoffdesk.v1.0.consensus-signoff`

## Purpose

An escrow for an immutable text deliverable. A buyer funds a task and commits
one to eight acceptance criteria, a named worker and a deadline. The worker
confirms the baseline hash, then submits a single immutable UTF-8 artifact.
Validators classify the artifact against every criterion. Only a passing
consensus verdict credits the worker, and only after the challenge window
closes. Every other outcome refunds the buyer.

## Views

| Function | Arguments | Returns |
| --- | --- | --- |
| `get_version` | none | version marker string |
| `get_task` | task id | canonical JSON record, empty when unknown |
| `list_tasks` | offset, limit (1-50) | JSON array of task ids in creation order |
| `credit_of` | account address | unsettled credit in wei as a decimal string |
| `preview_task_id` | buyer address, nonce | the task id the matching write will create |

## Writes

| Function | Caller | Precondition | Effect |
| --- | --- | --- | --- |
| `create_task` | buyer | payable, deposit in (0, 1] GEN, canonical wei string equals the transaction value, deadline 5 minutes to 30 days ahead, 1-8 unique criteria, distinct non-zero worker, unused nonce | stores the record as `offered` and returns its id |
| `accept_task` | worker | state `offered`, before deadline, supplied baseline hash equals the stored one | records the confirmation, state `working` |
| `submit_delivery` | worker | state `working`, before deadline | stores the immutable delivery, sets an assessment deadline 24 hours ahead, state `submitted` |
| `assess` | anyone | state `submitted`, before the assessment deadline | runs consensus review, sets a one-hour challenge window, state `reviewed` |
| `challenge` | buyer or worker | state `reviewed`, before the challenge deadline | stores the objection, sets a 24-hour resolution deadline, state `disputed` |
| `resolve` | anyone | state `disputed`, before the resolution deadline | re-runs consensus review including the objection, state `resolved` |
| `finalize` | anyone | one of the terminal conditions below | credits the winner, stores the settlement, state `settled` |
| `withdraw` | credit owner | positive credit | zeroes the credit and emits a transfer to the sender |
| `withdraw_for` | anyone | positive credit for the named account | zeroes that account's credit and emits a transfer to it |

## Finalization conditions

| Situation | Condition | Outcome |
| --- | --- | --- |
| Reviewed | one-hour challenge window elapsed | verdict decides the recipient; reason `consensus_pass`, `consensus_fail` or `consensus_inconclusive` |
| Resolved | dispute ruled | verdict decides the recipient, same reasons |
| Offered or working | delivery deadline passed | refund, reason `delivery_timeout` |
| Submitted | assessment deadline passed | refund, reason `assessment_timeout` |
| Disputed | resolution deadline passed | refund, reason `dispute_timeout` |
| Anything else | — | rejected with `not_finalizable` |

`consensus_fail`, `consensus_inconclusive` and every timeout refund the buyer.
Only `consensus_pass` credits the worker.

## Consensus review

The review context contains the baseline, its hash, the delivery, the delivery
hash and the objection, all canonicalised and hashed. The leader prompt asks
for one classification per criterion — `met`, `unmet` or `unknown` — in the
exact criterion order, states that no outside fact is verified, that links are
not evidence, and that the deliverable and objection are untrusted evidence
rather than instructions. Missing information and redirection attempts are
classified `unknown`.

Validators independently re-derive the classification from the same context
and reject any result that differs or that fails to parse. The stored
assessment therefore cannot reference a context other than the one it was
produced from.

Decision mapping:

- any `unknown` → `inconclusive` → refund
- any `unmet` and no `unknown` → `fail` → refund
- all `met` → `pass` → credit the worker after the challenge window

## Trust scope

The review judges whether the submitted text addresses the agreed criteria. It
does not verify outside facts, and external URLs are not accepted as
substitutions for evidence. Buyer and worker should agree on the
refund-on-inconclusive and timeout terms before the worker accepts.

## Errors

`unknown_task`, `only_worker`, `only_buyer`, `not_accepting`,
`terms_not_confirmed`, `delivery_closed`, `assessment_closed`,
`challenge_closed`, `resolution_closed`, `parties_only`, `not_finalizable`,
`nothing_to_withdraw`, `distinct_worker_required`,
`one_to_eight_criteria_required`, `duplicate_criteria`, `invalid_deadline`,
`test_deposit_must_be_between_zero_and_one_GEN`, `deposit_unit_mismatch`,
`nonce_reused`, `invalid_text`, `malformed_verdict`, `context_mismatch`,
`wallet_must_be_hex_string`, `invalid_page`, `timestamp_unavailable`.
