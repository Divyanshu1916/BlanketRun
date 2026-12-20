// Reproduce the contention case over HTTP without touching any drive data.
import { once } from 'node:events';
import { strict as assert } from 'node:assert';
import { openStore } from '../src/store.js';
import { makeServer } from '../src/server.js';
import { counts, offers, check } from '../src/core.js';
const store = openStore(':memory:');
const server = makeServer(store).listen(0, '127.0.0.1');
await once(server, 'listening');
try {
  const s = store.read(),
    bundle = offers(s)[0],
    endpoint = 'http://127.0.0.1:' + server.address().port + '/api/dispatch';
  const requests = Array.from({ length: 32 }, (_, i) => ({
    actor: i % 2 ? 'asha' : 'kabir',
    command: {
      epoch: s.epoch,
      action: 'claim',
      key: crypto.randomUUID(),
      ...bundle,
    },
  }));
  const replies = await Promise.all(
    requests.map(async (data) => {
      const r = await fetch(endpoint, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(data),
      });
      return (await r.json()).result;
    }),
  );
  const accepted = replies.filter((r) => r.ok).length;
  const refused = replies.filter((r) => r.status === 409 && r.auth.decision === 'deny').length;
  const final = store.read(),
    n = counts(final);
  assert.equal(accepted, 1);
  assert.equal(refused, 31);
  assert.equal(n.reserved, bundle.qty);
  check(final);
  console.log('Cedar ' + store.version + '  /  Node ' + process.versions.node + '  /  SQLite');
  console.log('Concurrent HTTP claims       ' + requests.length);
  console.log('Successful reservations      ' + accepted);
  console.log('Rejected duplicate claims    ' + refused);
  console.log('Blankets reserved            ' + n.reserved);
  console.log(
    'Inventory accounted for      ' +
      (n.available + n.reserved + n.travelling + n.received) +
      ' of ' +
      n.intake,
  );
} finally {
  server.close();
  store.close();
}
