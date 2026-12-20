import {
  useKit,
  hubs,
  shelters,
  places,
  person,
  people,
  keeper,
  place,
  counts,
  priority,
  kinds,
  offers,
  plan,
  openRuns,
  allocated,
  gap,
  units,
  dist,
  unplaced,
} from './core.js';
import { rules } from './policy.js';
import { read, dispatch, reset, accessKey, backend } from './adapter.js';
import { shapes, logo } from './icons.js';
import { mapArt } from './map.js';

const $ = (q) => document.querySelector(q);
const root = $('#root'),
  sheet = $('#sheet');
const e = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const icon = (n, size = 19) =>
  '<svg aria-hidden="true" class="icon" width="' +
  size +
  '" height="' +
  size +
  '" viewBox="0 0 24 24">' +
  (shapes[n] || '') +
  '</svg>';
const btn = (key, label, i = '', cls = 'soft', more = '') =>
  '<button type="button" class="' +
  cls +
  '" data-go="' +
  key +
  '" ' +
  more +
  '>' +
  (i ? icon(i, 17) : '') +
  label +
  '</button>';
const small = (key, name, i) =>
  btn(key, '', i, 'square', 'aria-label="' + name + '" title="' + name + '"');
const initials = (u) =>
  u.name
    .split(' ')
    .map((v) => v[0])
    .join('');
const avatar = (u) => '<span class="avatar ' + u.role + '">' + initials(u) + '</span>';
const role = (u) =>
  u.site ? place(u.site).name + ' caretaker' : u.role === 'coordinator' ? 'Coordinator' : 'Volunteer';
const km = (d) => d.toFixed(1) + ' km';
const stamp = (at) =>
  new Date(at).toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
  });
const table = (a, b) => '<div class="pair"><span>' + a + '</span><strong>' + b + '</strong></div>';
const badge = (label, css = '') => '<span class="badge ' + css + '">' + label + '</span>';
const demoAs = (u) =>
  demo
    ? '<p class="as">' +
      icon('users-round', 16) +
      ' Demo · Acting as ' +
      u.name +
      ' (' +
      role(u) +
      ')</p>'
    : '';
const label = (i, t) => '<span class="inline">' + icon(i, 17) + t + '</span>';
const user = () => person(me);
const brand = () => '<span class="brand">' + logo + 'Blanket Run</span>';
let state,
  demo,
  engine,
  me = 'asha',
  page = 'board',
  tab = 'open',
  picked,
  filter = 'all',
  zoom = 1,
  pan = [0, 0],
  focus,
  busy = false,
  alertTimer,
  offline = false;
let actionHandler = null;
const findRun = (id) => state.runs.find((r) => r.id === id);
const findOffer = (id) => offers(state).find((o) => o.id === id);
const getEvent = (n) => state.log.find((l) => l.result.number === Number(n));
const apiCommand = (action, obj = {}) => ({
  action,
  epoch: state.epoch,
  key: crypto.randomUUID(),
  ...obj,
});
const send = (a, p, as = me) => dispatch(as, apiCommand(a, p));
function notify(msg, bad = false) {
  const toast = $('#toast');
  clearTimeout(alertTimer);
  toast.innerHTML = icon(bad ? 'circle-alert' : 'circle-check-big', 20) + '<span>' + e(msg) + '</span>';
  toast.className = 'show ' + (bad ? 'bad' : '');
  alertTimer = setTimeout(() => (toast.className = ''), 3500);
}
function modal(title, content, act = null, kicker = '', wide = false) {
  clearTimeout(alertTimer);
  $('#toast').className = '';
  sheet.className = wide ? 'wide' : '';
  sheet.innerHTML =
    '<div class="sheethead"><div>' +
    (kicker ? '<div class="eyebrow">' + kicker + '</div>' : '') +
    '<h2 id="sheet-title">' +
    title +
    '</h2></div>' +
    small('close', 'Close', 'x') +
    '</div><div class="sheetbody">' +
    content +
    '</div>';
  actionHandler = act;
  if (!sheet.open) sheet.showModal();
  sheet.scrollTop = 0;
  const next = sheet.querySelector('input') || sheet.querySelector('button');
  next?.focus({ preventScroll: true });
}
function close() {
  sheet.close();
  actionHandler = null;
}
function goBoard(next = 'open', id = null) {
  page = 'board';
  tab = next;
  picked = id;
  filter = 'all';
  focus = null;
  zoom = 1;
  pan = [0, 0];
  draw();
  scrollCard();
}
async function apply(a, p, as = me, after = null) {
  const { result, state: s } = await send(a, p, as);
  state = s;
  close();
  if (!result.ok) {
    draw();
    showDecision(
      state.log.find((v) => v.result.number === result.number),
      result.msg,
    );
    return;
  }
  if (after) after(result);
  else draw();
  if (!sheet.open) notify(result.msg);
}
function header() {
  const u = user(),
    links = [
      ['board', 'Dispatch', 'map'],
      ['stock', 'Stock & needs', 'package'],
      ['log', 'Activity', 'history'],
    ];
  return (
    '<header><div class="wrap top"><button class="home" data-go="page:board">' +
    brand() +
    '</button><nav>' +
    links.map(([id, name, i]) => btn('page:' + id, name, i, page === id ? 'current' : '')).join('') +
    '</nav><div class="righthead">' +
    (demo
      ? btn('guide', 'Demo guide', 'circle-play', 'guide')
      : btn('logout', 'Sign out', 'log-out', 'guide')) +
    '<button class="identity" data-go="profile">' +
    avatar(u) +
    '<span class="who"><strong>' +
    u.name +
    '</strong><small>' +
    role(u) +
    '</small></span>' +
    icon('chevron-down', 16) +
    '</button></div></div></header>'
  );
}
function summary() {
  const t = counts(state);
  let rows = [
    ['package-open', 'Available', t.available, 'mint', 'stock'],
    ['clock-3', 'Reserved', t.reserved, 'gold', 'active'],
    ['truck', 'In transit', t.travelling, 'blue', 'active'],
    ['house-heart', 'Received', t.received, 'lav', 'done'],
  ];
  return (
    '<section class="summary" aria-label="Inventory summary">' +
    rows
      .map(
        ([i, title, total, c, id]) =>
          '<button data-go="stat:' +
          id +
          '"><span class="tile ' +
          c +
          '">' +
          icon(i, 23) +
          '</span><span class="metric"><strong>' +
          total +
          '</strong><span>' +
          title +
          '</span></span></button>',
      )
      .join('') +
    '</section>'
  );
}
const pill = (t) =>
  badge((t.priority === 3 ? icon('flag', 13) : '') + priority(t.priority), 'p' + t.priority);
function lane(a, b) {
  return (
    '<div class="lane"><span>' +
    icon('package', 16) +
    place(a).name +
    '</span><span>' +
    icon('house-heart', 16) +
    place(b).name +
    '</span></div>'
  );
}
function offerCard(o, selected) {
  const t = place(o.site);
  return (
    '<article class="card ' +
    (selected ? 'selected' : '') +
    '" data-choose="' +
    o.id +
    '">' +
    '<button class="cardtitle" data-go="select:' +
    o.id +
    '"><span class="inline">' +
    icon(o.kind === 'jackets' ? 'shirt' : 'layers', 20) +
    units(o.qty, o.kind) +
    '</span>' +
    pill(t) +
    '</button>' +
    '<div class="between">' +
    lane(o.hub, o.site) +
    '<span class="distance">' +
    icon('route', 15) +
    km(o.km) +
    '</span></div>' +
    (selected
      ? '<div class="actionrow">' +
        btn('claim:' + o.id, 'Claim pickup', 'hand-heart', 'primary fill') +
        (demo ? btn('race:' + o.id, 'Try double claim', 'users-round', 'test') : '') +
        '</div>'
      : '') +
    '</article>'
  );
}
function runCard(r, selected) {
  const spare = unplaced(r),
    road = r.stage === 'road',
    held = r.stage === 'held',
    end = !road && !held;
  const mine = me === r.owner;
  let body =
    '<div class="subline">' + r.id + ' · ' + person(r.owner).name + ' · ' + place(r.hub).name + '</div>';
  if (selected) {
    if (held)
      body +=
        lane(r.hub, r.origin) +
        '<div class="actionrow">' +
        (mine
          ? btn('pick:' + r.id, 'Confirm pickup', 'package-check', 'primary fill') +
            btn('release:' + r.id, 'Release', '', 'soft')
          : demo
            ? btn('switch:' + r.owner, 'Switch to ' + person(r.owner).name, 'users-round')
            : 'Reserved by ' + person(r.owner).name) +
        '</div>';
    if (road && spare)
      body +=
        '<div class="warning">' +
        label('triangle-alert', units(spare, r.kind) + ' need a destination') +
        (mine ? btn('split:' + r.id, 'Review route', 'split', 'primary full') : '') +
        '</div>';
    if (road)
      body += Object.entries(r.drops)
        .map(
          ([site, n]) =>
            '<div class="stop"><div class="between"><strong>' +
            place(site).name +
            '</strong><strong>' +
            n +
            '</strong></div><div class="actionrow">' +
            (demo || user().site === site || user().role === 'coordinator'
              ? btn('need:' + site + ':' + r.kind, 'Edit need', 'pencil', 'soft fill')
              : '') +
            (demo || user().site === site
              ? btn('receive:' + r.id + ':' + site, 'Receive', 'check', 'primary fill')
              : '') +
            '</div></div>',
        )
        .join('');
    if (road && demo && !mine)
      body += btn('switch:' + r.owner, 'Switch to ' + person(r.owner).name, 'users-round', 'soft full');
    if (r.slips.length)
      body += r.slips
        .map((d) =>
          btn(
            'slip:' + d.id,
            place(d.site).name + ' · ' + d.qty + ' received',
            'receipt-text',
            'sliplink',
          ),
        )
        .join('');
    if (r.returned)
      body +=
        '<p class="muted">' +
        r.returned +
        (r.stage === 'released' ? ' released' : ' returned') +
        ' to ' +
        place(r.hub).name +
        '</p>';
    if (end && r.slips.length)
      body += btn('manifest:' + r.id, 'View handoff record', 'file-text', 'primary full');
  }
  if (selected && road) body += btn('brief:' + r.id, 'Handoff note · हिन्दी', 'file-text', 'soft full');
  return (
    '<article class="card ' +
    (selected ? 'selected' : '') +
    '" data-choose="' +
    r.id +
    '"><button class="cardtitle" data-go="select:' +
    r.id +
    '"><span class="inline">' +
    icon(r.kind === 'jackets' ? 'shirt' : 'layers', 20) +
    units(r.qty, r.kind) +
    '</span>' +
    badge(
      { held: 'Reserved', road: 'In transit', done: 'Closed', released: 'Released' }[r.stage],
      road ? 'p2' : 'p1',
    ) +
    '</button>' +
    body +
    '</article>'
  );
}
function board() {
  const available = offers(state),
    active = openRuns(state).reverse(),
    done = state.runs.filter((r) => ['done', 'released'].includes(r.stage)).reverse();
  const options = [
    ['open', 'Suggested', available],
    ['active', 'Active', active],
    ['done', 'Closed', done],
  ];
  const list = options.find((t) => t[0] === tab)[2].filter((o) => filter === 'all' || o.kind === filter);
  const current = list.find((x) => x.id === picked) || list[0];
  picked = current?.id;
  const route = current
    ? [
        current.hub,
        ...(tab === 'open'
          ? [current.site]
          : [...current.slips.map((d) => d.site), ...Object.keys(current.drops)]),
      ]
    : [];
  const total = counts(state);
  const map =
    '<section class="mapbox" aria-label="Illustrated dispatch map"><div class="mapview">' +
    mapArt(route, focus) +
    '<div class="mapcorner">' +
    icon('map-pin', 16) +
    'North Delhi<span></span>Sample map</div><div class="zoom">' +
    small('in', 'Zoom in', 'plus') +
    small('out', 'Zoom out', 'minus') +
    small('home', 'Centre map', 'locate-fixed') +
    '</div>' +
    '<div class="legend"><span>' +
    icon('package', 16) +
    ' Collection point</span><span>' +
    icon('house-heart', 16) +
    ' Shelter</span></div></div>' +
    '<div class="mapfooter"><div class="inline"><span class="shield">' +
    icon('shield-check', 21) +
    '</span><div><strong>' +
    total.intake +
    ' items accounted for</strong><small>Stock, pickups and receipts balance</small></div></div>' +
    btn('balance', 'View ledger', 'clipboard-list', 'link') +
    '</div></section>';
  const cards = list
    .map((o) => (tab === 'open' ? offerCard(o, o.id === picked) : runCard(o, o.id === picked)))
    .join('');
  const empty =
    '<div class="empty">' +
    icon(tab === 'done' ? 'receipt-text' : 'package-open', 34) +
    '<h3>' +
    { done: 'No closed runs', open: 'No matching pickups', active: 'No active runs' }[tab] +
    '</h3><p>' +
    (filter !== 'all'
      ? 'Try another item filter.'
      : {
          active: 'Claim a suggested pickup to start a run.',
          done: 'Completed runs and their receipts will appear here.',
          open: 'Check the collection points and requests.',
        }[tab]) +
    '</p>' +
    btn(
      filter !== 'all' ? 'filter:all' : tab === 'open' ? 'page:stock' : 'tab:open',
      filter !== 'all' ? 'Show all items' : tab === 'open' ? 'Stock & needs' : 'Find a pickup',
    ) +
    '</div>';
  const queue =
    '<section class="queue"><div class="queuehead between"><h2>Pickup queue</h2>' +
    btn(
      'filterMenu',
      filter === 'all' ? 'All items' : filter === 'blankets' ? 'Blankets' : 'Jackets',
      'list-filter',
      'filter',
    ) +
    '</div><div class="tabs">' +
    options
      .map(([id, n, l]) =>
        btn('tab:' + id, n + '<sup>' + l.length + '</sup>', '', tab === id ? 'tabon' : ''),
      )
      .join('') +
    '</div><div class="scroll">' +
    (cards || empty) +
    '</div></section>';
  return summary() + '<div class="workspace">' + map + queue + '</div>';
}
function inventory() {
  return (
    '<div class="inventory">' +
    [hubs, shelters]
      .map(
        (list, i) =>
          '<section class="stack"><div class="between"><h2>' +
          label(i ? 'house-heart' : 'package', i ? 'Shelter requests' : 'Collection points') +
          '</h2>' +
          badge(list.length) +
          '</div>' +
          list
            .map(
              (p) =>
                '<article class="panel"><div class="between"><h3>' +
                p.name +
                '</h3>' +
                (i ? pill(p) : '') +
                '</div><p>' +
                p.point +
                '</p>' +
                kinds
                  .map((k) => {
                    const q = i ? state.needs[p.id][k] : state.stock[p.id][k];
                    const description = i
                      ? gap(state, p.id, k) + ' open · ' + allocated(state, p.id, k) + ' assigned'
                      : q + ' available';
                    const can = demo || user().role === 'coordinator' || (i && user().site === p.id);
                    return (
                      '<div class="invrow"><span class="inline">' +
                      icon(k === 'blankets' ? 'layers' : 'shirt', 18) +
                      k +
                      '</span><span>' +
                      description +
                      '</span>' +
                      (can
                        ? btn(
                            (i ? 'need' : 'donate') + ':' + p.id + ':' + k,
                            i ? 'Edit' : 'Add',
                            i ? 'pencil' : 'plus',
                            'compact',
                          )
                        : '') +
                      '</div>'
                    );
                  })
                  .join('') +
                '</article>',
            )
            .join('') +
          '</section>',
      )
      .join('') +
    '</div>'
  );
}
function logPage() {
  return (
    '<div class="history"><section><div class="between"><h2>Dispatch history</h2>' +
    btn('export', 'Export log', 'download') +
    '</div>' +
    (!state.log.length
      ? '<div class="empty">' +
        icon('history', 36) +
        '<h3>No decisions yet</h3><p>Make a claim to see the Cedar decision here.</p>' +
        btn('page:board', 'Find a pickup') +
        '</div>'
      : '') +
    state.log
      .slice()
      .reverse()
      .map(
        ({ actor, at, result: r, action }) =>
          '<button class="event" data-go="decision:' +
          r.number +
          '">' +
          avatar(person(actor)) +
          '<span class="evbody"><strong>' +
          e(r.msg) +
          '</strong><small>' +
          person(actor).name +
          ' · ' +
          action +
          ' · ' +
          stamp(at) +
          ' IST</small></span>' +
          badge(r.auth.decision === 'deny' ? 'Deny' : r.ok ? 'Allow' : 'Conflict', r.ok ? 'p1' : 'p3') +
          icon('chevron-right', 18) +
          '</button>',
      )
      .join('') +
    '</section><aside><div class="panel">' +
    label('shield-check', 'AWS open source') +
    '<h2>Cedar ' +
    e(engine) +
    '</h2><p>Every dispatch action is checked against the drive’s policies. Select an event to inspect its decision.</p>' +
    btn('policies', 'Read policies', 'book-open', 'soft full') +
    '</div>' +
    balanceContent() +
    '</aside></div>'
  );
}
function draw() {
  const title = { board: 'Dispatch board', stock: 'Stock & needs', log: 'Activity log' }[page];
  const lead = {
    board: 'North Delhi',
    stock: demo ? 'Sample locations' : 'Team locations',
    log: 'Decision history',
  }[page];
  const old = $('.scroll')?.scrollTop || 0;
  root.innerHTML =
    header() +
    '<main class="wrap"><div class="headline"><div><h1>' +
    title +
    '</h1><p>' +
    icon('snowflake', 16) +
    'Winter drive <span>·</span> ' +
    lead +
    ' <span>·</span> ' +
    (demo ? 'Demo data' : 'Team drive') +
    '</p></div><div class="topactions">' +
    (page === 'log'
      ? btn('balance', 'Inventory ledger', 'clipboard-list', 'primary')
      : demo || user().role === 'coordinator'
        ? btn('donate', 'Log donation', 'plus', 'primary')
        : btn('balance', 'Ledger', 'clipboard-list', 'primary')) +
    '</div></div>' +
    (page === 'board' ? board() : page === 'stock' ? inventory() : logPage()) +
    '<footer><span>' +
    icon('info', 15) +
    'Illustrative locations and distances · Not for navigation</span>' +
    btn('policies', 'AWS open source · Cedar ' + e(engine), 'shield-check', 'link') +
    '</footer></main>';
  if ($('.scroll')) $('.scroll').scrollTop = old;
  if ($('#atlas')) mountMap();
}
function mountMap() {
  const atlas = $('#atlas'),
    area = $('.mapview');
  let drag;
  atlas.style.transform = 'translate(' + pan[0] + 'px,' + pan[1] + 'px) scale(' + zoom + ')';
  area.onpointerdown = (ev) => {
    if (zoom === 1 || ev.target.closest('button')) return;
    drag = [ev.clientX - pan[0], ev.clientY - pan[1]];
    area.setPointerCapture(ev.pointerId);
  };
  area.onpointermove = (ev) => {
    if (!drag) return;
    const bound = (n, t) => Math.max(-t, Math.min(t, n));
    pan = [
      bound(ev.clientX - drag[0], ((zoom - 1) * area.clientWidth) / 2),
      bound(ev.clientY - drag[1], ((zoom - 1) * area.clientHeight) / 2),
    ];
    atlas.style.transform = 'translate(' + pan[0] + 'px,' + pan[1] + 'px) scale(' + zoom + ')';
  };
  area.onpointerup = area.onpointercancel = () => (drag = null);
  area.style.touchAction = zoom === 1 ? 'pan-y' : 'none';
  area.style.cursor = zoom === 1 ? 'default' : 'grab';
}

function balanceContent() {
  const t = counts(state);
  return (
    '<div class="panel balance"><h3>' +
    label('package-check', 'Stock reconciliation') +
    '</h3>' +
    table('Total donations', t.intake) +
    table('At collection points', t.available) +
    table('Reserved', t.reserved) +
    table('In transit', t.travelling) +
    table('Received', t.received) +
    '<div class="equation">' +
    t.available +
    ' + ' +
    t.reserved +
    ' + ' +
    t.travelling +
    ' + ' +
    t.received +
    ' = ' +
    t.intake +
    '</div>' +
    kinds
      .map((k) => {
        const c = counts(state, k);
        return table(
          k[0].toUpperCase() + k.slice(1),
          c.available + c.reserved + c.travelling + c.received + ' / ' + c.intake,
        );
      })
      .join('') +
    '</div>'
  );
}
function showDecision(event, problem) {
  if (!event) return modal('Request changed', '<p>' + e(problem) + '</p>' + btn('close', 'Got it'));
  const { actor, action, result: r } = event,
    a = r.auth;
  const reasons = a.diagnostics.reason;
  modal(
    'Cedar · ' + (a.decision === 'deny' ? 'Deny' : 'Allow'),
    '<p class="intro">' +
      e(r.msg) +
      '</p>' +
      '<div class="panel">' +
      table('Principal', person(actor).name) +
      table('Action', e(action)) +
      table('Resource', e(a.resource)) +
      (action === 'claim'
        ? table('Requested', a.amount) +
          table('Available at evaluation', a.attrs.available) +
          table('Unassigned need', a.attrs.open)
        : '') +
      table('Transaction', r.ok ? 'Committed' : 'No stock change') +
      '</div>' +
      '<h3>Determining policies</h3>' +
      (reasons.length
        ? reasons
            .map((id) => '<div class="code"><b>' + e(id) + '</b><pre>' + e(rules[id]) + '</pre></div>')
            .join('')
        : '<p>No permit matched. Cedar denies access by default.</p>') +
      '<p class="muted">@cedar-policy/cedar-wasm · ' +
      e(a.engine) +
      ' · ' +
      backend +
      '</p>',
    '',
    'AWS open source · Decision ' + r.number,
    true,
  );
}
function guide() {
  modal(
    'Try the 12-blanket run',
    '<p class="intro">Two volunteers see the last bundle. Halfway there, the caretaker calls. Only five blankets are needed now.</p>' +
      '<ol class="steps"><li>Choose <b>Try double claim</b> on the Kamla Nagar pickup. Inspect the losing Cedar decision.</li><li>Open the reserved run and <b>Confirm pickup</b>.</li><li>Choose <b>Edit need</b> at Yamuna House. Change 12 to 5.</li><li><b>Review route</b> and apply the split. Let both caretakers confirm receipt.</li><li>Check the handoff record and the inventory ledger.</li></ol>' +
      '<p class="muted">The demo lets you switch roles. ' +
      (backend === 'IndexedDB'
        ? 'Data stays in this browser. Tabs on this origin share a drive.'
        : 'This local server shares one drive across connected tabs.') +
      ' All locations and quantities are fictional.</p>' +
      '<div class="actionrow">' +
      btn('start', 'Open dispatch', 'map', 'primary fill') +
      btn('reset', 'Reset demo', 'rotate-ccw') +
      '</div>',
    null,
    'Winter drive · Demo',
  );
}
function edit(action, id, kind = 'blankets') {
  const need = action === 'need',
    list = need ? shelters : hubs;
  const selected = place(id) || list[0],
    who = demo ? (need ? keeper(selected.id) : person('tara')) : user();
  const old = need ? state.needs[selected.id][kind] : null;
  const allow = demo || user().role === 'coordinator' || (need && user().site === id);
  if (!allow)
    return modal('Access restricted', '<p>Sign in with the assigned caretaker or coordinator key.</p>');
  const select = (arr, value, name) =>
    '<select id="' +
    name +
    '">' +
    arr
      .map(
        ([id, label]) =>
          '<option value="' + id + '" ' + (value === id ? 'selected' : '') + '>' + label + '</option>',
      )
      .join('') +
    '</select>';
  modal(
    need ? 'Update shelter need' : 'Log donation',
    demoAs(who) +
      '<form id="edit-form"><label>' +
      (need ? 'Shelter' : 'Collection point') +
      select(
        list
          .filter((t) => !need || demo || user().role === 'coordinator' || user().site === t.id)
          .map((t) => [t.id, t.name]),
        selected.id,
        'location',
      ) +
      '</label>' +
      '<label>Item' +
      select(
        [
          ['blankets', 'Blankets'],
          ['jackets', 'Winter jackets'],
        ],
        kind,
        'kind',
      ) +
      '</label>' +
      '<label>' +
      (need ? 'Still needed, including assigned items' : 'Usable items to add') +
      '<input type="number" required min="' +
      (need ? 0 : 1) +
      '" max="10000" step="1" id="qty" inputmode="numeric" value="' +
      (need ? old : 1) +
      '"></label>' +
      '<p class="hint">' +
      (need
        ? allocated(state, selected.id, kind) +
          ' assigned. Lowering demand releases uncollected stock. Loaded items remain with the volunteer.'
        : 'Count clean, usable items only. Current stock here is ' +
          state.stock[selected.id][kind] +
          '.') +
      '</p>' +
      '<button type="submit" class="primary full">' +
      (need ? 'Save request' : 'Add stock') +
      '</button></form>',
    async () => {
      const qty = $('#qty').valueAsNumber;
      await apply(
        action,
        need ? { site: selected.id, kind, qty, expected: old } : { hub: selected.id, kind, qty },
        who.id,
        () => {
          const affected = openRuns(state).find((r) => r.kind === kind && unplaced(r) > 0);
          if (need && affected) goBoard('active', affected.id);
          else draw();
        },
      );
    },
  );
  $('#location').onchange = $('#kind').onchange = () =>
    edit(action, $('#location').value, $('#kind').value);
  $('#qty').select();
}
function claim(o) {
  if (user().role !== 'volunteer')
    return modal(
      'Volunteer pickup',
      '<p>Only a volunteer can reserve this stock.</p>' +
        (demo ? btn('switch:asha', 'Switch to Asha', 'users-round', 'primary') : ''),
    );
  modal(
    'Claim ' + units(o.qty, o.kind) + '?',
    lane(o.hub, o.site) +
      '<p class="intro">' +
      place(o.hub).point +
      ' · ' +
      km(o.km) +
      ' estimated</p>' +
      '<p>This reserves the bundle for ' +
      user().name +
      '. Confirm pickup only after you have collected it.</p>' +
      btn('act', 'Reserve pickup', 'hand-heart', 'primary full'),
    () =>
      apply('claim', { hub: o.hub, site: o.site, kind: o.kind, qty: o.qty }, me, (r) =>
        goBoard('active', r.run),
      ),
    'Suggested pickup',
  );
}
function race(o) {
  const original = { hub: o.hub, site: o.site, kind: o.kind, qty: o.qty };
  modal(
    'Two volunteers. One bundle.',
    lane(o.hub, o.site) +
      '<p class="intro">Asha and Kabir both request the same ' +
      units(o.qty, o.kind) +
      '. Send both claims together to see which one commits.</p>' +
      '<div class="panel">' +
      ['asha', 'kabir'].map((id) => table(person(id).name, units(o.qty, o.kind))).join('') +
      '</div><p class="hint">These are real transactions in the sample drive. The winner reserves the stock.</p>' +
      btn('act', 'Send both claims', 'users-round', 'primary full'),
    async () => {
      const results = await Promise.all(['asha', 'kabir'].map((id) => send('claim', original, id)));
      state = (await read()).state;
      const winner = results.find((x) => x.result.ok)?.result;
      const owned = winner && findRun(winner.run);
      if (owned) me = owned.owner;
      goBoard('active', winner?.run);
      const n = results.filter((v) => v.result.ok).length;
      const items = results
        .map(
          ({ result: r }, i) =>
            '<button class="event" data-go="decision:' +
            r.number +
            '">' +
            avatar(people[i]) +
            '<span class="evbody"><strong>' +
            people[i].name +
            '</strong><small>' +
            e(r.auth?.diagnostics.reason.join(', ') || r.msg) +
            '</small></span>' +
            badge(r.ok ? 'Allow' : 'Deny', r.ok ? 'p1' : 'p3') +
            icon('chevron-right', 16) +
            '</button>',
        )
        .join('');
      modal(
        n === 1 ? 'One pickup reserved' : n + ' pickups reserved',
        items +
          '<div class="panel">' +
          table('Reserved by these claims', units(n * o.qty, o.kind)) +
          table('Available at ' + place(o.hub).name, state.stock[o.hub][o.kind]) +
          table('Storage', backend) +
          '</div>' +
          '<p class="hint">Select a decision above to see the policy evaluated by AWS open-source Cedar ' +
          e(engine) +
          '.</p>' +
          btn(
            'close',
            owned ? 'Continue as ' + person(owned.owner).name : 'Back to dispatch',
            'check',
            'primary full',
          ),
        null,
        'Concurrent claims · Results',
      );
    },
    'Demo · Double claim',
  );
}
function splitRun(r) {
  const proposal = plan(state, r),
    extra = unplaced(r);
  modal(
    'Reroute ' + units(extra, r.kind),
    '<p class="intro">The request changed after pickup. Keep confirmed allocations and match the rest to current demand.</p>' +
      '<div class="panel">' +
      Object.entries(r.drops)
        .map(([id, n]) => table('Keep · ' + place(id).name, n))
        .join('') +
      proposal.additions.map((d) => table('Add · ' + place(d.site).name, d.qty)).join('') +
      (proposal.extra ? table('Still with volunteer', proposal.extra) : '') +
      '</div>' +
      '<p class="hint">' +
      (proposal.additions.length
        ? 'Matching item first, then priority and estimated distance. The plan is rechecked when you apply it.'
        : 'No compatible request remains. Confirm a return only after handing these items back at ' +
          place(r.hub).name +
          '.') +
      '</p>' +
      (proposal.additions.length ? btn('act', 'Apply new route', 'split', 'primary full') : '') +
      btn('return:' + r.id, 'Return all ' + extra + ' spare items to hub', 'rotate-ccw', 'soft full'),
    () => apply('split', { run: r.id, proposal }),
    'In transit · ' + r.id,
  );
}
function handoffNote(r, hi = false) {
  const k = hi ? (r.kind === 'blankets' ? 'कंबल' : 'जैकेट') : r.kind;
  const n = unplaced(r);
  const text = [
    'Blanket Run · ' + r.id,
    (hi ? 'स्वयंसेवक' : 'Volunteer') + ' · ' + person(r.owner).name,
    (hi ? 'संग्रह केंद्र' : 'Collected at') + ' · ' + place(r.hub).name,
    '',
    hi ? 'बाकी पड़ाव' : 'Remaining stops',
    ...Object.entries(r.drops).map(
      ([site, q]) =>
        place(site).name + ' · ' + (hi ? q + ' ' + k : units(q, k)) + '\n' + place(site).point,
    ),
    ...(n ? ['', hi ? 'अभी तय नहीं · ' + n + ' ' + k : 'Unassigned · ' + units(n, k)] : []),
    '',
    hi ? 'गिनती के बाद ही प्रभारी से पुष्टि लें।' : 'Ask the caretaker to confirm after counting.',
    (hi ? 'स्थिति जाँचें · ' : 'Check current plan · ') + stamp(new Date()) + ' IST',
  ].join('\n');
  modal(
    hi ? 'वितरण पर्ची' : 'Handoff note',
    '<textarea id="handoff-text" readonly aria-label="Route summary">' +
      e(text) +
      '</textarea><div class="actionrow">' +
      btn('brief:' + r.id + (hi ? ':en' : ':hi'), hi ? 'English' : 'हिन्दी', 'refresh-cw') +
      btn('copyNote', hi ? 'कॉपी करें' : 'Copy note', 'copy', 'primary fill') +
      '</div>',
    null,
    'Route snapshot · ' + r.id,
  );
}
function receive(r, site) {
  const q = r.drops[site],
    u = demo ? keeper(site) : user();
  modal(
    'Confirm handoff',
    demoAs(u) +
      '<div class="panel">' +
      table('Destination', place(site).name) +
      table('Delivered by', person(r.owner).name) +
      table('To receive', units(q, r.kind)) +
      '</div>' +
      '<p>Confirm only after counting the items. This creates a dated receipt and clears the assigned request.</p>' +
      btn('act', 'Confirm ' + units(q, r.kind), 'check-check', 'primary full') +
      (demo
        ? btn('deny:' + r.id + ':' + site, 'Test volunteer self-sign', 'shield-ban', 'soft full')
        : ''),
    () =>
      apply('receive', { run: r.id, site, qty: q }, u.id, (result) => {
        const done = findRun(r.id).stage === 'done';
        goBoard(done ? 'done' : 'active', r.id);
        if (done) manifest(findRun(r.id));
      }),
    'Shelter receipt · ' + r.id,
  );
}
function manifest(r, only = null) {
  const slips = r.slips.filter((s) => !only || s.id === only);
  const total = slips.reduce((a, d) => a + d.qty, 0);
  modal(
    only ? 'Delivery receipt' : 'Handoff record',
    '<div class="record">' +
      brand() +
      '<div class="success">' +
      icon('circle-check-big', 25) +
      '<b>' +
      units(total, r.kind) +
      ' received</b></div>' +
      table('Collection point', place(r.hub).name) +
      table('Volunteer', person(r.owner).name) +
      slips
        .map(
          (d) =>
            '<div class="panel">' +
            table(place(d.site).name, units(d.qty, r.kind)) +
            table('Confirmed by', person(d.by).name) +
            '<small>' +
            d.id +
            ' · ' +
            stamp(d.at) +
            ' IST</small></div>',
        )
        .join('') +
      (!only && r.returned ? table('Returned to hub', r.returned) : '') +
      '<p class="hint">Internal handoff record. This is not an official donation or tax receipt.</p></div><div class="actionrow">' +
      btn('print', 'Print / PDF', 'printer', 'primary fill') +
      btn('exportRun:' + r.id, 'Run JSON', 'download') +
      '</div>',
    null,
    r.id + ' · ' + (only ? 'Receipt' : 'Run summary'),
  );
}
function download(filename, obj) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' }));
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 500);
}
function showPlace(id) {
  const p = place(id),
    kind = p.priority ? 'need' : 'donate',
    can = demo || user().role === 'coordinator' || user().site === id;
  modal(
    p.name,
    '<p class="intro">' +
      p.point +
      '</p><div class="panel">' +
      kinds
        .map((k) =>
          table(
            k,
            p.priority
              ? gap(state, id, k) + ' open · ' + allocated(state, id, k) + ' assigned'
              : state.stock[id][k] + ' available',
          ),
        )
        .join('') +
      '</div>' +
      (can
        ? btn(
            kind + ':' + id,
            p.priority ? 'Edit need' : 'Log donation',
            p.priority ? 'pencil' : 'plus',
            'primary full',
          )
        : '') +
      btn('siteQueue:' + id, 'Show matching pickup', 'route', 'soft full'),
    null,
    p.priority ? 'Shelter · ' + priority(p.priority) : 'Collection point',
  );
}
function profile() {
  modal(
    demo ? 'Switch demo role' : user().name,
    demo
      ? '<p>Test permissions as a volunteer, coordinator or caretaker.</p>' +
          people
            .map(
              (p) =>
                '<button class="event" data-go="switch:' +
                p.id +
                '">' +
                avatar(p) +
                '<span class="evbody"><strong>' +
                p.name +
                '</strong><small>' +
                role(p) +
                '</small></span>' +
                (me === p.id ? icon('check') : icon('chevron-right')) +
                '</button>',
            )
            .join('')
      : '<p>Signed in as ' + role(user()) + '</p>' + btn('logout', 'Sign out', 'log-out'),
  );
}
function login() {
  root.innerHTML = '<main class="wrap loading">' + brand() + '</main>';
  modal(
    'Team access',
    '<form id="login"><p>Enter your personal drive key.</p><label>Access key<input type="password" required id="access" autocomplete="current-password"></label><button type="submit" class="primary full">Open drive</button></form>',
    async () => {
      accessKey($('#access').value.trim());
      $('#access').value = '';
      close();
      await sync(true);
    },
  );
  sheet.querySelector('.square').hidden = true;
}
async function handle(key) {
  const [op, id, arg] = key.split(':');
  if (op === 'act') return actionHandler?.();
  if (op === 'close') return close();
  if (op === 'print') return window.print();
  if (op === 'reset')
    return modal(
      'Reset the sample drive?',
      '<p>This clears the current sample pickups, receipts and log for everyone sharing this demo drive.</p>' +
        btn('act', 'Reset sample data', 'rotate-ccw', 'primary full'),
      async () => {
        state = (await reset()).state;
        me = 'asha';
        close();
        goBoard();
        notify('Sample drive restored.');
      },
    );
  if (op === 'deny')
    return apply('receive', { run: id, site: arg, qty: findRun(id).drops[arg] }, findRun(id).owner);
  if (op === 'decision') return showDecision(getEvent(id), 'This decision is no longer available.');
  if (op === 'policy' || op === 'policies')
    return modal(
      'Cedar authorization',
      '<p class="intro">AWS open-source Cedar ' +
        e(engine) +
        ' evaluates these policies before inventory changes. ' +
        backend +
        ' commits the result. A forbid overrides a permit.</p>' +
        Object.entries(rules)
          .map(([id, p]) => '<div class="code"><b>' + id + '</b><pre>' + e(p) + '</pre></div>')
          .join(''),
      null,
      'Policy source · ' + backend,
      true,
    );
  if (op === 'balance')
    return modal(
      'Inventory ledger',
      balanceContent() +
        '<p class="hint">Reserved items are at the collection point but unavailable to another volunteer. Only caretaker-confirmed items count as received.</p>' +
        btn('page:log', 'See activity', 'history', 'soft full'),
    );
  if (op === 'profile') return profile();
  if (op === 'brief') return handoffNote(findRun(id), arg === 'hi');
  if (op === 'copyNote') {
    const area = $('#handoff-text');
    area.select();
    try {
      await navigator.clipboard.writeText(area.value);
      sheet.querySelector('[data-go="copyNote"]').textContent = 'Copied';
    } catch {
      if (document.execCommand('copy'))
        sheet.querySelector('[data-go="copyNote"]').textContent = 'Copied';
    }
    return;
  }
  if (op === 'logout') {
    accessKey('');
    location.reload();
    return;
  }
  if (op === 'guide') return guide();
  if (op === 'need' || op === 'donate') return edit(op, id, arg);
  if (op === 'export')
    return download('blanket-run-log.json', {
      drive: state.epoch,
      summary: counts(state),
      events: state.log,
    });
  if (op === 'exportRun')
    return download(id + '.json', { drive: state.epoch, run: findRun(id), places, people });
  if (op === 'slip')
    return manifest(
      state.runs.find((r) => r.slips.some((s) => s.id === id)),
      id,
    );
  if (op === 'filterMenu')
    return modal(
      'Filter pickups',
      ['all', 'blankets', 'jackets']
        .map((k) =>
          btn(
            'filter:' + k,
            k === 'all' ? 'All items' : k === 'blankets' ? 'Blankets' : 'Jackets',
            k === filter ? 'check' : 'list-filter',
            'soft full',
          ),
        )
        .join(''),
    );
  if (op === 'place') return showPlace(id);
  if (op === 'race' || op === 'claim') {
    const o = findOffer(id);
    if (!o) return sync(true);
    return op === 'race' ? race(o) : claim(o);
  }
  if (['pick', 'release', 'receive', 'return', 'split', 'manifest'].includes(op)) {
    const r = findRun(id);
    if (op === 'split') return splitRun(r);
    if (op === 'receive') return receive(r, arg);
    if (op === 'manifest') return manifest(r);
    const title = { pick: 'Confirm pickup', release: 'Release reservation', return: 'Confirm return' }[
      op
    ];
    const n = op === 'return' ? unplaced(r) : r.qty;
    return modal(
      title,
      '<div class="panel">' +
        table('Collection point', place(r.hub).name) +
        table('Item count', units(n, r.kind)) +
        '</div><p>' +
        {
          pick: 'Have you collected these items? They will move into transit.',
          release: 'Make these items available to other volunteers again?',
          return: 'Have you handed all spare items back to the collection point?',
        }[op] +
        '</p>' +
        btn('act', title, 'check', 'primary full'),
      () =>
        apply(op, { run: id, expected: n }, me, () =>
          goBoard(
            op === 'release' || (op === 'return' && findRun(id).stage === 'done') ? 'done' : 'active',
            id,
          ),
        ),
      r.id,
    );
  }
  close();
  if (op === 'switch') {
    me = id;
    draw();
    notify('Now acting as ' + user().name);
    return;
  }
  if (op === 'start') return goBoard();
  if (op === 'siteQueue') {
    const o = offers(state).find((v) => v.hub === id || v.site === id);
    if (o) return goBoard('open', o.id);
    const r = openRuns(state).find((v) => v.hub === id || v.drops[id]);
    if (r) return goBoard('active', r.id);
    notify('No matching run at this location.');
    return;
  }
  if (op === 'page' || op === 'stat') {
    if (op === 'stat' && id !== 'stock') goBoard(id);
    else {
      page = id;
      draw();
    }
    window.scrollTo(0, 0);
    return;
  }
  if (op === 'filter') {
    filter = id;
    picked = null;
  }
  if (op === 'tab') {
    tab = id;
    picked = null;
    filter = 'all';
  }
  if (op === 'select') {
    picked = id;
    zoom = 1;
    pan = [0, 0];
  }
  if (['in', 'out', 'home'].includes(op)) {
    zoom = op === 'home' ? 1 : Math.min(2.5, Math.max(1, zoom + (op === 'in' ? 0.3 : -0.3)));
    pan = [0, 0];
  }
  draw();
  if (op === 'select' || op === 'siteQueue' || op === 'filter' || op === 'tab') scrollCard();
}
function scrollCard() {
  const q = $('.scroll'),
    card = $('.selected');
  if (q && card && q.scrollHeight > q.clientHeight) q.scrollTop = card.offsetTop - 12;
}
async function guarded(fn) {
  if (busy) return;
  busy = true;
  try {
    await fn();
  } catch (err) {
    notify(err.message || 'Action failed. Refresh and try again.', true);
    console.error(err);
  } finally {
    busy = false;
  }
}
document.addEventListener('click', (ev) => {
  const el = ev.target.closest('[data-go],[data-place],[data-choose]');
  if (!el) return;
  const d = el.dataset;
  guarded(() => handle(d.go || (d.place ? 'place:' + d.place : 'select:' + d.choose)));
});
sheet.addEventListener('submit', (ev) => {
  ev.preventDefault();
  guarded(() => actionHandler?.());
});
sheet.addEventListener('cancel', (ev) => {
  if ($('#login') || busy) ev.preventDefault();
});
sheet.addEventListener('click', (ev) => {
  if (ev.target === sheet && !$('#login') && !busy) {
    const r = sheet.getBoundingClientRect();
    if (ev.clientX < r.left || ev.clientX > r.right || ev.clientY < r.top || ev.clientY > r.bottom)
      close();
  }
});
async function sync(force = false) {
  if (!force && (document.hidden || sheet.open || busy)) return;
  try {
    const data = await read();
    if (!force && (busy || sheet.open)) return;
    if (offline) {
      notify('Drive reconnected');
      offline = false;
    }
    if (force || !state || data.state.epoch !== state.epoch || data.state.version > state.version) {
      state = data.state;
      useKit(state.kit);
      demo = data.demo;
      me = data.me || me;
      engine = data.engine;
      draw();
    }
  } catch (err) {
    if (err.status === 401) {
      const retry = !!$('#login');
      if (!sheet.open || !retry) {
        login();
        if (retry) $('#login p').textContent = 'That key was not recognised. Check it and try again.';
      }
      return;
    }
    if (!state)
      root.innerHTML =
        '<div class="loading">Could not open the drive. Enable browser storage or start the local server.<br>' +
        e(err.message) +
        '</div>';
    else if (!offline) {
      notify('Disconnected. Refresh before acting.', true);
      offline = true;
    }
  }
}
sync(true);
setInterval(() => sync(), 2200);
