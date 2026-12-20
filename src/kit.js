// Optional setup for a small drive. Keep these identifiers stable across
// restarts so that authorization and old receipts still refer to the same sites.
import { hubs, shelters, people, places, kinds, initial } from './core.js';
export function template() {
  return {
    roster: Object.fromEntries(people.map((p) => [p.id, p.name])),
    locations: Object.fromEntries(
      places.map(({ id, name, point, priority }) => [id, { name, point, priority }]),
    ),
    openingStock: Object.fromEntries(hubs.map((h) => [h.id, { blankets: 0, jackets: 0 }])),
    outstanding: Object.fromEntries(shelters.map((t) => [t.id, { blankets: 0, jackets: 0 }])),
  };
}
export function prepareDrive(config) {
  const s = initial();
  if (!config) return s;
  // Only known fields from the local configuration are ever exposed.
  const label = (value, max) => {
    if (
      typeof value !== 'string' ||
      !value.trim() ||
      value.length > max ||
      !/^[-\p{L}\p{M}\p{N} .·,()]+$/u.test(value)
    )
      throw Error('Invalid name or pickup point in drive.json');
    return value.trim();
  };
  const kit = { roster: {}, locations: {} };
  for (const p of people) kit.roster[p.id] = label(config.roster[p.id], 32);
  s.intake = { blankets: 0, jackets: 0 };
  for (const location of places) {
    const { id, priority } = location,
      spec = config.locations[id];
    kit.locations[id] = { name: label(spec.name, 22), point: label(spec.point, 70) };
    if (priority) {
      if (![1, 2, 3].includes(spec.priority)) throw Error('Use a priority from 1 to 3');
      kit.locations[id].priority = spec.priority;
    }
    for (const k of kinds) {
      const q = (priority ? config.outstanding : config.openingStock)[id][k];
      if (!Number.isSafeInteger(q) || q < 0 || q > 10000) throw Error('Invalid starting count');
      (priority ? s.needs : s.stock)[id][k] = q;
      if (!priority) s.intake[k] += q;
    }
  }
  if (new Set(Object.values(kit.locations).map((p) => p.name)).size !== places.length)
    throw Error('Use unique place names');
  s.kit = kit;
  return s;
}
