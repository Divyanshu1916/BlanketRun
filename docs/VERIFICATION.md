# Verification record

20 December 2026 · Node.js 24.24.0 · Cedar 4.16.0 · Sample data

## Reproduce

Run `npm ci`, `npm test`, `npm run race` and `npm run build`. The test suite uses disposable data. The standalone contention check starts a loopback HTTP server on a temporary port, sends 32 requests with distinct IDs and checks both the response counts and final inventory.

## Observed local result

```text
> blanket-run@1.0.0 race
> node scripts/race.mjs

Cedar 4.16.0  /  Node 24.24.0  /  SQLite
Concurrent HTTP claims       32
Successful reservations      1
Rejected duplicate claims    31
Blankets reserved            12
Inventory accounted for      48 of 48
```

The input to this test is one specific 12-blanket bundle. It does not measure real volunteer turnout, application capacity, geographical accuracy, trips saved or delivery time.

## Automated tests

All 16 passed. These names come from the Node test runner.

- Cedar evaluates stock and need from the transaction snapshot
- Two different hubs cannot over-promise the same need
- Need reduction before loading releases stock, rejects stale pickup and supports cancellation
- 12 become 5 + 7 in transit, two independent receipts, zero stock drift
- An out-of-date split is rejected when another runner fills its target
- No matching request leaves cargo on the road until a physical return
- Idempotent donation retries, conflicting key reuse and stale reset
- Negative, fractional and oversized quantities cannot alter the drive
- Cedar confines loading to owner and donations to coordinator
- Stale request edits fail and another shelter cannot edit this one
- Multiple holds respect existing cargo when a request shrinks
- Two database connections share committed results across restarts
- 32 concurrent HTTP claims reserve exactly one identical bundle
- Key mode derives the actor from the key and disables demo reset
- A new team can start empty and supply accurate counts without sample stock
- All application assets and Cedar metadata are served by the Node app

## Additional checks

- A clean install from the lockfile rebuilt a byte-identical standalone HTML file.
- The setup command initialized a separate team database with zero stock. A request authenticated with the generated coordinator key returned the expected identity.
- An isolated UI test using fixture responses rejected a bad key and accepted a corrected one. The HTTP authentication enforcement was tested separately against the real server.
- The offline edition ran the full 12 to 5 + 7 scenario in Chromium at desktop and mobile sizes. The mobile check also read the Hindi handoff text, verified the stock equation, and reset the sample data.
- The demonstration MP4 contains H.264 video at 1920 by 1080 and AAC audio. The Indian English demo runs for 2 minutes 41 seconds, rounded to the nearest second. The English caption file uses the same timeline.

This record covers the shipped prototype. There was no live shelter pilot, external infrastructure load test, AWS cloud deployment or judging result.
