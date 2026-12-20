import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { openStore } from '../src/store.js';
import { makeServer } from '../src/server.js';
import { check, offers, counts, plan, gap, unplaced } from '../src/core.js';

function drive(t, path = ':memory:') {
  const db = openStore(path);
  t.after(() => db.close());
  const first = offers(db.read())[0];
  const make = (action, params) => ({
    action,
    epoch: db.read().epoch,
    key: crypto.randomUUID(),
    ...params,
  });
  const doIt = (a, action, params) => db.run(a, make(action, params)).result;
  const hold = () => doIt('asha', 'claim', first).run;
  const load = () => {
    const run = hold();
    assert.ok(doIt('asha', 'pick', { run, expected: 12 }).ok);
    return run;
  };
  const change = (qty, site = 'yh') =>
    doIt('care-' + site, 'need', {
      site,
      kind: 'blankets',
      qty,
      expected: db.read().needs[site].blankets,
    });
  const proposal = () => plan(db.read(), db.read().runs[0]);
  return { db, first, make, doIt, hold, load, change, proposal };
}
test('Cedar evaluates stock and need from the transaction snapshot', (t) => {
  const { hold, first, doIt, db } = drive(t);
  hold();
  const result = doIt('kabir', 'claim', first);
  assert.equal(result.status, 409);
  assert.equal(result.auth.decision, 'deny');
  assert.deepEqual(result.auth.diagnostics.reason.sort(), ['need-covered', 'stock-short']);
  assert.equal(counts(db.read()).reserved, 12);
});
test('Two different hubs cannot over-promise the same need', (t) => {
  const { hold, first, doIt } = drive(t);
  hold();
  assert.deepEqual(doIt('kabir', 'claim', { ...first, hub: 'dg' }).auth.diagnostics.reason, [
    'need-covered',
  ]);
});
test('Need reduction before loading releases stock, rejects stale pickup and supports cancellation', (t) => {
  const { db, hold, doIt, change } = drive(t);
  const run = hold();
  change(5);
  assert.equal(db.read().stock.kn.blankets, 7);
  assert.equal(doIt('asha', 'pick', { run, expected: 12 }).status, 409);
  assert.ok(doIt('asha', 'release', { run, expected: 5 }).ok);
  assert.equal(db.read().stock.kn.blankets, 12);
});
test('12 become 5 + 7 in transit, two independent receipts, zero stock drift', (t) => {
  const { load, db, doIt, change, proposal } = drive(t),
    run = load();
  assert.ok(change(5).ok);
  assert.equal(unplaced(db.read().runs[0]), 7);
  assert.equal(db.read().stock.kn.blankets, 0);
  assert.equal(proposal().additions[0].site, 'kg');
  assert.ok(doIt('asha', 'split', { run, proposal: proposal() }).ok);
  assert.equal(gap(db.read(), 'kg', 'blankets'), 0);
  assert.equal(doIt('asha', 'receive', { run, site: 'yh', qty: 5 }).auth.decision, 'deny');
  assert.equal(doIt('care-kg', 'receive', { run, site: 'yh', qty: 5 }).status, 403);
  assert.ok(doIt('care-yh', 'receive', { run, site: 'yh', qty: 5 }).ok);
  assert.equal(doIt('care-yh', 'receive', { run, site: 'yh', qty: 5 }).status, 409);
  assert.equal(counts(db.read()).travelling, 7);
  assert.ok(doIt('care-kg', 'receive', { run, site: 'kg', qty: 7 }).ok);
  assert.equal(counts(db.read()).received, 12);
  assert.equal(db.read().runs[0].stage, 'done');
  assert.ok(check(db.read()));
});
test('An out-of-date split is rejected when another runner fills its target', (t) => {
  const { load, db, doIt, change, proposal } = drive(t),
    run = load();
  change(5);
  const old = proposal();
  doIt('kabir', 'claim', { hub: 'dg', site: 'kg', qty: 7, kind: 'blankets' });
  assert.equal(doIt('asha', 'split', { run, proposal: old }).status, 409);
  assert.equal(unplaced(db.read().runs[0]), 7);
  assert.equal(proposal().additions[0].site, 'ch');
});
test('No matching request leaves cargo on the road until a physical return', (t) => {
  const { load, db, doIt, change, proposal } = drive(t),
    run = load();
  for (const site of ['yh', 'kg', 'ch']) change(0, site);
  assert.equal(proposal().extra, 12);
  assert.equal(counts(db.read()).travelling, 12);
  assert.ok(doIt('asha', 'return', { run, expected: 12 }).ok);
  assert.equal(counts(db.read()).available, 48);
  assert.equal(counts(db.read()).received, 0);
});
test('Idempotent donation retries, conflicting key reuse and stale reset', (t) => {
  const { db, make } = drive(t),
    c = make('donate', { hub: 'kb', kind: 'jackets', qty: 4 });
  db.run('tara', c);
  assert.ok(db.run('tara', c).result.replayed);
  assert.equal(db.run('tara', { ...c, qty: 9 }).result.status, 409);
  assert.equal(counts(db.read()).intake, 52);
  db.reset();
  assert.equal(db.run('tara', c).result.status, 409);
});
test('Negative, fractional and oversized quantities cannot alter the drive', (t) => {
  const { db, doIt, first } = drive(t);
  for (const qty of [-1, 0, 2.5, '7', 10001, null])
    assert.equal(doIt('asha', 'claim', { ...first, qty }).status, 400);
  assert.equal(db.read().version, 0);
});
test('Cedar confines loading to owner and donations to coordinator', (t) => {
  const { hold, doIt } = drive(t),
    run = hold();
  assert.equal(doIt('kabir', 'pick', { run, expected: 12 }).status, 403);
  assert.equal(doIt('asha', 'donate', { hub: 'kn', kind: 'jackets', qty: 2 }).status, 403);
});
test('Stale request edits fail and another shelter cannot edit this one', (t) => {
  const { doIt, change } = drive(t);
  change(3);
  const cmd = { site: 'yh', kind: 'blankets', expected: 12, qty: 15 };
  assert.equal(doIt('care-yh', 'need', cmd).status, 409);
  assert.equal(doIt('care-kg', 'need', cmd).status, 403);
});
test('Multiple holds respect existing cargo when a request shrinks', (t) => {
  const { doIt, first, change, db } = drive(t);
  const run = doIt('asha', 'claim', { ...first, qty: 8 }).run;
  doIt('asha', 'pick', { run, expected: 8 });
  doIt('kabir', 'claim', { ...first, qty: 4 });
  change(6);
  assert.equal(counts(db.read()).reserved, 0);
  assert.equal(unplaced(db.read().runs[0]), 2);
  assert.equal(db.read().stock.kn.blankets, 4);
});
test('Two database connections share committed results across restarts', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'blanket-'));
  const path = join(dir, 'test.sqlite');
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const a = drive(t, path),
    b = drive(t, path);
  a.load();
  assert.equal(b.doIt('kabir', 'claim', b.first).status, 409);
  const other = openStore(path);
  assert.equal(counts(other.read()).travelling, 12);
  other.close();
});
async function listen(t, db, keys) {
  const server = makeServer(db, keys).listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  return (payload, key, path = 'dispatch') =>
    fetch('http://127.0.0.1:' + server.address().port + '/api/' + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
      body: JSON.stringify(payload),
    });
}
test('32 concurrent HTTP claims reserve exactly one identical bundle', async (t) => {
  const { db, first, make } = drive(t);
  const send = await listen(t, db);
  const commands = Array.from({ length: 32 }, (_, i) => ({
    actor: i % 2 ? 'asha' : 'kabir',
    command: make('claim', first),
  }));
  const responses = await Promise.all(commands.map((c) => send(c)));
  const bodies = await Promise.all(responses.map((r) => r.json()));
  assert.equal(bodies.filter((b) => b.result.ok).length, 1);
  assert.equal(bodies.filter((b) => b.result.status === 409).length, 31);
  assert.equal(db.read().runs.length, 1);
  assert.equal(counts(db.read()).reserved, 12);
});
test('Key mode derives the actor from the key and disables demo reset', async (t) => {
  const { db, first, make } = drive(t),
    key = crypto.randomUUID(),
    send = await listen(t, db, { asha: key });
  assert.equal((await send({})).status, 401);
  const c = { actor: 'tara', command: make('donate', first) };
  assert.equal((await send(c, key)).status, 403);
  assert.equal((await send({}, key, 'reset')).status, 404);
  assert.equal((await send({ actor: 'kabir', command: make('claim', first) }, key)).status, 200);
  assert.equal(db.read().runs[0].owner, 'asha');
});
import { template, prepareDrive } from '../src/kit.js';
test('A new team can start empty and supply accurate counts without sample stock', () => {
  const t = template();
  assert.equal(counts(prepareDrive(t)).intake, 0);
  t.openingStock.kn.blankets = 18;
  t.outstanding.yh.blankets = 4;
  const state = prepareDrive(t);
  assert.equal(offers(state)[0].qty, 4);
  assert.ok(check(state));
  t.roster.asha = '<script>';
  assert.throws(() => prepareDrive(t));
});
test('All application assets and Cedar metadata are served by the Node app', async (t) => {
  const { db } = drive(t);
  const server = makeServer(db).listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  const base = 'http://127.0.0.1:' + server.address().port;
  for (const file of [
    '/',
    '/app.js',
    '/icons.js',
    '/core.js',
    '/map.js',
    '/policy.js',
    '/adapter.js',
    '/style.css',
    '/logo.svg',
    '/dm.woff2',
    '/hindi.woff2',
  ]) {
    const r = await fetch(base + file);
    assert.equal(r.status, 200, file);
    assert.ok((await r.arrayBuffer()).byteLength > 0);
  }
  assert.equal((await (await fetch(base + '/api/state')).json()).engine, db.version);
  assert.equal((await fetch(base + '/var/access.json')).status, 404);
});
