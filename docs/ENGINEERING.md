# Custody, authorization and consistency

## One command from the queue to the ledger

1. The UI proposes a bundle using the visible drive. A proposal does not reserve stock. Each new command contains a fresh ID and the drive epoch.
2. The locked server maps the bearer key to a participant. The actor field in the body cannot override that mapping. Only demo mode accepts a selected identity.
3. SQLite takes a write transaction with `BEGIN IMMEDIATE` before reading the aggregate. This orders writers even across connections. The offline adapter opens one IndexedDB readwrite transaction over the drive store. The read, policy call and write happen inside that one transaction.
4. The domain logic rejects the wrong epoch, malformed quantities and unknown sites. An existing command ID for this actor returns the prior outcome when its payload matches. Reusing it for a different payload is a conflict. A user clicking again creates a different command. An API retry should preserve the original ID.
5. The service builds the Cedar entities from the roster and the latest state. It calls `isAuthorized` with principal, action, resource, context, entities and named policies. Engine exceptions or evaluation errors abort the write. An ordinary denial records the reason and leaves stock unchanged.
6. Action-specific checks cover phase, expected quantity or the proposed reroute. A Cedar permit can still end in a business conflict. Before persistence the application checks stock conservation and shelter capacity. A thrown error rolls back the transaction.
7. A committed command returns the result and its state. Other active browser views poll periodically. The command path always rechecks current state even when a form remained open during a change.

## Authority

| Operation | Cedar permit | Additional guard |
| --- | --- | --- |
| Claim | Volunteer | Explicit forbids for insufficient stock or open need |
| Pick up or release | Assigned volunteer | Current reservation and quantity must match |
| Edit need | Coordinator or the matching caretaker | Current outstanding request must match |
| Reroute or return | Assigned volunteer | Run is in transit, proposal or return count is current |
| Confirm receipt | Matching caretaker on an active trip | Owner self-sign is forbidden and the stop quantity must match |
| Register usable stock | Coordinator | Known hub, known item and positive integer quantity |

The Activity tab displays the engine version, decision, policy IDs and policy text. A denied request can have no determining permit or forbid. That is Cedar’s default deny. Cedar handles permission decisions. Serializing the write and testing domain conditions are separate database and application responsibilities.

## Custody rules

For each item type, the initial count plus accepted donations always equals available stock plus uncollected reservations plus stock in transit plus confirmed receipts. A return restores available stock without increasing intake. The core checks the equation independently for blankets and jackets.

| Moment in the demo | Available | Reserved | In transit | Received | Total |
| --- | ---: | ---: | ---: | ---: | ---: |
| Start | 48 | 0 | 0 | 0 | 48 |
| Two claims committed or declined | 36 | 12 | 0 | 0 | 48 |
| Loaded | 36 | 0 | 12 | 0 | 48 |
| Need reduced and new stop accepted | 36 | 0 | 12 | 0 | 48 |
| First receipt | 36 | 0 | 7 | 5 | 48 |
| Second receipt | 36 | 0 | 0 | 12 | 48 |

A shelter’s open request is its outstanding physical need minus items already assigned. The outstanding number and its assigned portion decrease together on receipt. When requests shrink, newer uncollected holds are trimmed before items in transit. Any loaded excess stays with the driver, even if no matching shelter exists.

## Matching and limits

Suggestions use a scratch copy of supply, prioritise urgent requests, and choose the nearest compatible hub using schematic coordinates. If a driver needs a new stop, the planner keeps existing allocations and adds stops by priority and then estimated distance from the last planned point. The server recomputes the proposal on acceptance. Stale proposals fail without moving stock. The approach is deterministic and greedy. It does not solve a fleet-wide optimisation problem.

The single-row JSON drive makes the consistency boundary explicit. A command scans a small history and writes one aggregate. With larger teams, move to independently versioned records and indexed command IDs, add authenticated membership and retention controls, and measure contention before expanding. An abandoned uncollected hold currently needs a manual release. There is no automatic expiry or distributed sync across offline devices. A receipt records the caretaker’s assertion, without physical verification.

## Technical references

- [AWS announcement of the open-source Cedar engine](https://aws.amazon.com/about-aws/whats-new/2023/05/cedar-open-source-language-access-control/)
- [Cedar evaluation, explicit forbids and diagnostics](https://docs.cedarpolicy.com/auth/authorization.html)
- [Official JavaScript bindings](https://github.com/cedar-policy/cedar/tree/main/cedar-wasm)
- [SQLite isolation](https://sqlite.org/isolation.html) and [transaction semantics](https://www.sqlite.org/lang_transaction.html)
- [Node.js SQLite API](https://nodejs.org/docs/latest-v24.x/api/sqlite.html)
- [IndexedDB transaction scheduling](https://www.w3.org/TR/IndexedDB-3/#transaction-scheduling)
