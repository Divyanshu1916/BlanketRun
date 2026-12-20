# Blanket Run

**One pickup. Two shelters. Every blanket counted.**

Winter Hacks 2026 · Divyanshu Kumar · Solo participant and team leader

A small winter drive needs to know what is still at the collection point, who has collected it and what a shelter actually received. Blanket Run tracks blankets and winter jackets through those handoffs.

Try the difficult case. Two people claim the same 12 blankets. After pickup the first shelter needs only five. The driver still has all 12. A second shelter can receive the extra seven without a second collection trip.

The sample is set in North Delhi. All people, locations, requests and outcomes are fictional. This is a working prototype for Winter Hacks 2026, with no connection to a government agency or shelter operator.

## Run it

Use Node.js 24 and npm. No AWS account, access keys or paid APIs are required.

```sh
npm ci
npm test
npm run race
npm start
```

Open [localhost on port 3000](http://127.0.0.1:3000). The sample server binds to loopback. It stores the demo drive in `var/demo.sqlite`. Demo mode lets you impersonate the example users. Keep it on your own machine.

**Offline edition.** Run `npm run build` and open `dist/BlanketRun.html` in a recent desktop browser with IndexedDB enabled. The single file embeds the Cedar engine and fonts. If the browser blocks storage for local files, use the Node server. The generated `dist/index.html` and `dist/cedar.wasm` can also be served together over HTTPS. Both browser editions keep a separate sample drive per browser storage origin. They do not coordinate separate phones.

## Reproduce the demo

1. From **Demo guide**, reset the sample drive if it already has activity. Reset affects everyone on that sample drive.
2. Select **Try double claim** for the 12 blankets at Kamla Nagar. Send both claims. The application submits two requests with different request IDs. Neither winner is preassigned.
3. Select the denied entry to inspect the Cedar rules and counts. Close the dialog. On **Active**, confirm the winner’s pickup.
4. Under Yamuna House, choose **Edit need**. Replace 12 with 5 and save. All 12 remain in transit, seven awaiting reassignment.
5. **Review route** and apply the new route. Kashmere Gate gets seven. Open the handoff note and toggle हिन्दी.
6. Choose **Receive** at Yamuna House. **Test volunteer self-sign** must be denied. Close the result. Try **Receive** again and confirm as the caretaker. Five are received and seven remain in transit.
7. Confirm the second stop as its caretaker. Print the handoff record or download its JSON. Check **Activity** and the ledger. The sample drive has 36 available and 12 received out of 48.

**Try a different outcome.** Reduce the request before pickup and the excess becomes available immediately. Change every blanket request to zero after pickup and the driver must confirm a physical return. A stale proposal is rejected if another run took its open demand.

## Run a separate team drive

```sh
npm run setup
# Edit var/drive.json before the first team start.
npm run team
```

- Setup writes private random bearer keys to `var/access.json`. It refuses to overwrite that file. Never upload, commit or screenshot keys. Use one key per person and a separate browser session per identity.
- Start with three collection points, four shelters and zero quantities. Set public-facing names, handoff points, opening stock, requests, and priority in `var/drive.json`. Priorities range from 1 (standard) to 3 (urgent). Keep the identifiers fixed. Use letters, numbers, spaces, parentheses, commas, periods, middle dots or hyphens. No beneficiary details are needed.
- The first team start records the setup in `var/team.sqlite`. Later restarts keep the stored drive. Use the UI to change quantities. To start a different drive, stop the server and archive the entire private var directory first.
- The map remains illustrative. The fixed layout is suited to a pilot or rehearsal. Verify addresses and travel routes separately.
- The default is local-only. For a controlled multi-device pilot use one shared instance behind an HTTPS reverse proxy, forwarding the original Host header. Do not expose the sample server, bearer keys, plain HTTP or database to the public internet. The browser needs a secure context for request IDs. Test locally with separate sessions before any pilot.

## Where AWS fits

AWS open-sourced [Cedar](https://aws.amazon.com/about-aws/whats-new/2023/05/cedar-open-source-language-access-control/). This project uses the official `@cedar-policy/cedar-wasm` package pinned to 4.16.0. Every inventory operation is evaluated by Cedar. A failure in the engine aborts the transaction. The Activity view shows results returned by the authorizer. The app runs locally without AWS-managed services.

| File | Responsibility |
| --- | --- |
| [src/policy.js](src/policy.js) | Named Cedar permits and forbids, entity construction and response checks |
| [src/core.js](src/core.js) | Matching, stock transitions, idempotency, route proposals and balance checks |
| [src/store.js](src/store.js) | SQLite write transaction around the current state, Cedar call, stock update and history |
| [src/server.js](src/server.js) | HTTP API, local sample and server-side identity for team mode |
| [src/browser.js](src/browser.js) | IndexedDB transaction for the independent offline demo |
| [public/app.js](public/app.js) | Dispatch, requests, handoff notes, receipts and activity |
| [tests/drive.test.js](tests/drive.test.js) | Automated behavior and HTTP tests |

## Evidence and limits

In the included local HTTP test, 32 simultaneous claims for one 12-unit bundle produced one reservation and 31 conflicts. Run `npm run race` to repeat the experiment in an isolated in-memory drive. This is a correctness check, not a throughput benchmark. No real-world delivery impact or adoption has been measured.

A single serialized drive is a deliberate small-team tradeoff. The server sends the whole drive to authorized participants and the history grows with use. There is no live GPS, navigation, automated identity verification or offline synchronization between devices. Browser-only mode demonstrates policy behavior but is not a security boundary against its operator. See [technical notes](docs/ENGINEERING.md) for details.

- [Problem research and comparison of the six ideas](docs/RESEARCH.md)
- [Verification record](docs/VERIFICATION.md)
- [Indian English demo captions](docs/BlanketRun.srt)
- [Credits and disclosure](CREDITS.md)

OpenAI ChatGPT/Codex assisted with research, design, implementation, tests, documentation and demo production. The video uses synthetic narration. See the credits for third-party licenses.
