import { authorize } from './policy.js';

export const hubs = [
  { id: 'kn', name: 'Kamla Nagar', x: 32, y: 31, point: 'Student centre · Gate 2' },
  { id: 'kb', name: 'Karol Bagh', x: 18, y: 68, point: 'Community hall · Desk 1' },
  { id: 'dg', name: 'Daryaganj', x: 72, y: 76, point: 'Library · East entrance' },
];
export const shelters = [
  { id: 'yh', name: 'Yamuna House', x: 63, y: 23, point: 'Reception · Main gate', priority: 3 },
  { id: 'kg', name: 'Kashmere Gate', x: 55, y: 53, point: 'Caretaker desk · Gate 3', priority: 2 },
  { id: 'pg', name: 'Paharganj', x: 38, y: 75, point: 'Reception · West wing', priority: 2 },
  { id: 'ch', name: 'Chandni Chowk', x: 80, y: 56, point: 'Courtyard · Desk 2', priority: 1 },
];
export const people = [
  { id: 'asha', name: 'Asha Rao', role: 'volunteer' },
  { id: 'kabir', name: 'Kabir Sen', role: 'volunteer' },
  { id: 'tara', name: 'Tara Singh', role: 'coordinator' },
  ...shelters.map((s, i) => ({
    id: 'care-' + s.id,
    name: ['Meera Das', 'Ishaan Roy', 'Ravi Kumar', 'Nina Bose'][i],
    role: 'keeper',
    site: s.id,
  })),
];
export const kinds = ['blankets', 'jackets'];
export const places = [...hubs, ...shelters];
export const place = (id) => places.find((s) => s.id === id);
export const person = (id) => people.find((p) => p.id === id);
export const keeper = (site) => people.find((p) => p.site === site);
export const units = (qty, kind) => qty + ' ' + (qty === 1 ? kind.slice(0, -1) : kind);
export const sum = (arr, f) => arr.reduce((a, b) => a + f(b), 0);
export const dist = (a, b) =>
  Math.hypot((place(a).x - place(b).x) * 0.087, (place(a).y - place(b).y) * 0.062);
export const openRuns = (s) => s.runs.filter((r) => ['held', 'road'].includes(r.stage));
export const allocated = (s, site, kind) =>
  sum(
    openRuns(s).filter((r) => r.kind === kind),
    (r) => r.drops[site] || 0,
  );
export const gap = (s, site, kind) => s.needs[site][kind] - allocated(s, site, kind);
export const unplaced = (r) =>
  r.qty - r.returned - sum(Object.values(r.drops), (n) => n) - sum(r.slips, (d) => d.qty);
export const priority = (n) => ['', 'Standard', 'High', 'Urgent'][n];

export function initial(epoch = crypto.randomUUID()) {
  return {
    epoch,
    version: 0,
    stock: {
      kn: { blankets: 12, jackets: 4 },
      kb: { blankets: 0, jackets: 8 },
      dg: { blankets: 16, jackets: 8 },
    },
    needs: {
      yh: { blankets: 12, jackets: 0 },
      kg: { blankets: 7, jackets: 0 },
      pg: { blankets: 0, jackets: 8 },
      ch: { blankets: 9, jackets: 6 },
    },
    intake: { blankets: 28, jackets: 20 },
    runs: [],
    log: [],
  };
}
export function counts(s, kind = null) {
  const runs = s.runs.filter((r) => !kind || r.kind === kind);
  const total = (rows) =>
    sum(Object.values(rows), (row) => (kind ? row[kind] : row.blankets + row.jackets));
  const received = sum(runs, (r) => sum(r.slips, (d) => d.qty));
  const travelling = sum(
    runs.filter((r) => r.stage === 'road'),
    (r) => r.qty - r.returned - sum(r.slips, (d) => d.qty),
  );
  const reserved = sum(
    runs.filter((r) => r.stage === 'held'),
    (r) => r.qty,
  );
  const open = sum(shelters, (t) => sum(kind ? [kind] : kinds, (k) => gap(s, t.id, k)));
  return {
    available: total(s.stock),
    reserved,
    travelling,
    received,
    open,
    requested: total(s.needs),
    intake: kind ? s.intake[kind] : s.intake.blankets + s.intake.jackets,
  };
}

// A preview never holds stock. Proposals consume a scratch copy, urgent first,
// nearest collection point next. Each accepted claim rechecks both balances.
export function offers(s) {
  const stock = structuredClone(s.stock),
    out = [];
  for (const t of [...shelters].sort((a, b) => b.priority - a.priority)) {
    for (const kind of kinds) {
      let need = gap(s, t.id, kind);
      for (const h of [...hubs].sort((a, b) => dist(a.id, t.id) - dist(b.id, t.id))) {
        const qty = Math.min(stock[h.id][kind], need);
        if (qty > 0) {
          stock[h.id][kind] -= qty;
          need -= qty;
          out.push({
            hub: h.id,
            site: t.id,
            kind,
            qty,
            id: [h.id, t.id, kind].join('-'),
            km: dist(h.id, t.id),
          });
        }
      }
    }
  }
  return out;
}

// Preserve each existing stop. Route only the loose units to compatible
// outstanding requests. No shelter is assigned more than its current gap.
export function plan(s, r) {
  let extra = unplaced(r),
    prev = Object.keys(r.drops).at(-1) || r.slips.at(-1)?.site || r.hub;
  const choices = shelters.filter((t) => gap(s, t.id, r.kind) > 0),
    additions = [];
  while (extra > 0 && choices.length) {
    choices.sort((a, b) => b.priority - a.priority || dist(prev, a.id) - dist(prev, b.id));
    const t = choices.shift();
    const qty = Math.min(extra, gap(s, t.id, r.kind));
    additions.push({ site: t.id, qty, km: +dist(prev, t.id).toFixed(1) });
    prev = t.id;
    extra -= qty;
  }
  return { additions, extra };
}

export function check(s) {
  for (const kind of kinds) {
    const t = counts(s, kind);
    if (t.available + t.reserved + t.travelling + t.received !== t.intake)
      throw Error('Inventory does not balance');
    for (const h of hubs)
      if (!Number.isSafeInteger(s.stock[h.id][kind]) || s.stock[h.id][kind] < 0)
        throw Error('Invalid balance');
    for (const h of shelters) if (gap(s, h.id, kind) < 0) throw Error('Request overbooked');
  }
  for (const r of s.runs) {
    if (unplaced(r) < 0 || (['done', 'released'].includes(r.stage) && unplaced(r) !== 0))
      throw Error('Run quantity mismatch');
    if (Object.values(r.drops).some((n) => !Number.isSafeInteger(n) || n < 1)) throw Error('Bad stop');
    if (r.stage === 'held' && (unplaced(r) !== 0 || r.slips.length)) throw Error('Invalid hold');
  }
  return true;
}
function trim(s, t, k) {
  let excess = -gap(s, t, k);
  // Keep cargo already on the road ahead of reservations. Newer holds lose
  // capacity first. A loaded item can only return on physical confirmation.
  const queue = openRuns(s)
    .filter((r) => r.kind === k && r.drops[t])
    .reverse()
    .sort((a, b) => Number(a.stage === 'road') - Number(b.stage === 'road'));
  for (const r of queue) {
    if (excess <= 0) break;
    const cut = Math.min(r.drops[t], excess);
    r.drops[t] -= cut;
    if (!r.drops[t]) delete r.drops[t];
    if (r.stage === 'held') {
      s.stock[r.hub][k] += cut;
      r.qty -= cut;
      if (!r.qty) r.stage = 'released';
    }
    excess -= cut;
  }
}
const fail = (msg, status = 400) => ({ ok: false, status, msg });
const validQty = (q, min = 1) => Number.isSafeInteger(q) && q >= min && q <= 10000;
export function execute(s, actor, c, cedar, now = new Date().toISOString()) {
  const u = person(actor);
  if (!u || !c || typeof c !== 'object') return fail('Unknown identity or command.');
  if (c.epoch !== s.epoch) return fail('The drive was reset. Refresh the board.', 409);
  if (typeof c.key !== 'string' || !/^[a-zA-Z0-9_-]{6,80}$/.test(c.key))
    return fail('A request ID is required.');
  const { action, qty, site, kind, hub, run } = c;
  const signature = JSON.stringify([action, qty, site, kind, hub, run, c.expected, c.proposal]);
  const prior = s.log.find((e) => e.key === c.key && e.actor === u.id);
  if (prior)
    return prior.signature === signature
      ? { ...prior.result, replayed: true }
      : fail('Request ID was already used.', 409);
  if (!['donate', 'need', 'claim', 'pick', 'release', 'receive', 'return', 'split'].includes(action))
    return fail('Unknown action.');
  const byRun = ['pick', 'release', 'receive', 'return', 'split'].includes(action);
  const r = byRun && s.runs.find((x) => x.id === run);
  if (byRun && !r) return fail('Run not found.', 404);
  if (!byRun && !kinds.includes(kind)) return fail('Choose blankets or jackets.');
  if (['need', 'claim', 'receive'].includes(action) && !shelters.some((t) => t.id === site))
    return fail('Choose a shelter.');
  if (['donate', 'claim'].includes(action) && !hubs.some((h) => h.id === hub))
    return fail('Choose a collection point.');
  if ((!byRun || action === 'receive') && !validQty(qty, action === 'need' ? 0 : 1))
    return fail('Enter a valid whole quantity.');
  if (byRun && action !== 'receive' && qty !== undefined) return fail('Unexpected quantity.');
  const k = r ? r.kind : kind;
  const auth = authorize(cedar, u, c, {
    site: site || '-',
    owner: r ? r.owner : '',
    onRoad: r?.stage === 'road',
    available: action === 'claim' ? s.stock[hub][k] : 0,
    open: action === 'claim' ? gap(s, site, k) : 0,
  });
  let rid = r?.id,
    slip;
  function finish(msg, status = 200) {
    check(s);
    const result = { ok: status === 200, status, msg, run: rid, slip, number: ++s.version, auth };
    s.log.push({ actor: u.id, key: c.key, signature, action, at: now, result });
    return result;
  }
  if (auth.decision !== 'allow') {
    const conflict = action === 'claim' && auth.diagnostics.reason.length > 0;
    return finish(
      conflict
        ? 'Stock or need already reserved. No second pickup.'
        : 'Cedar denied this action for ' + u.name + '.',
      conflict ? 409 : 403,
    );
  }
  if (action === 'claim') {
    rid = 'BR-' + (101 + s.runs.length);
    s.stock[hub][kind] -= qty;
    s.runs.push({
      id: rid,
      stage: 'held',
      kind,
      qty,
      hub,
      owner: actor,
      drops: { [site]: qty },
      slips: [],
      returned: 0,
      origin: site,
    });
    return finish('Reserved ' + units(qty, kind) + ' for ' + place(site).name + '.');
  }
  if (action === 'donate') {
    s.stock[hub][kind] += qty;
    s.intake[kind] += qty;
    return finish('Added ' + units(qty, kind) + ' at ' + place(hub).name + '.');
  }
  if (action === 'need') {
    const old = s.needs[site][kind];
    if (c.expected !== old)
      return finish('Request changed. Reopen the form to see the new quantity.', 409);
    s.needs[site][kind] = qty;
    trim(s, site, kind);
    return finish(place(site).name + ' updated ' + kind + ' from ' + old + ' to ' + qty + '.');
  }
  if (['pick', 'release'].includes(action)) {
    if (r.stage !== 'held' || c.expected !== r.qty)
      return finish('This reservation changed. Review it again.', 409);
    if (action === 'release') {
      s.stock[r.hub][k] += r.qty;
      r.returned += r.qty;
      r.drops = {};
      r.stage = 'released';
      return finish('Released ' + units(r.qty, k) + ' to ' + place(r.hub).name + '.');
    }
    r.stage = 'road';
    return finish('Picked up ' + units(r.qty, k) + ' at ' + place(r.hub).name + '.');
  }
  if (r.stage !== 'road') return finish('This run is no longer in transit.', 409);
  if (action === 'split') {
    const p = plan(s, r);
    if (!p.additions.length || JSON.stringify(p) !== JSON.stringify(c.proposal))
      return finish('The plan changed. Review the latest requests.', 409);
    for (const d of p.additions) r.drops[d.site] = (r.drops[d.site] || 0) + d.qty;
    return finish(
      'Rerouted ' +
        p.additions.map((d) => units(d.qty, k) + ' to ' + place(d.site).name).join(', ') +
        '.',
    );
  }
  if (action === 'return') {
    const n = unplaced(r);
    if (n < 1 || n !== c.expected) return finish('Return quantity changed.', 409);
    r.returned += n;
    s.stock[r.hub][k] += n;
    if (!Object.keys(r.drops).length) r.stage = 'done';
    return finish('Returned ' + units(n, k) + ' to ' + place(r.hub).name + '.');
  }
  if (!r.drops[site] || r.drops[site] !== qty)
    return finish('Stop changed or already received. Refresh the run.', 409);
  s.needs[site][k] -= qty;
  delete r.drops[site];
  slip = { id: r.id + '-' + (r.slips.length + 1), qty, site, by: actor, at: now };
  r.slips.push(slip);
  if (!Object.keys(r.drops).length && !unplaced(r)) r.stage = 'done';
  return finish('Received ' + units(qty, k) + ' at ' + place(site).name + '.');
}

// Call once for the server's team drive and once when its client connects.
export function useKit(kit) {
  if (!kit) return;
  for (const p of people) p.name = kit.roster[p.id];
  for (const site of places) Object.assign(site, kit.locations[site.id]);
}
