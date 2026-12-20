import { randomBytes } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { people } from '../src/core.js';
mkdirSync('var', { recursive: true });
const keys = Object.fromEntries(people.map((p) => [p.id, randomBytes(32).toString('base64url')]));
writeFileSync('var/access.json', JSON.stringify(keys, null, 2), { flag: 'wx', mode: 0o600 });
console.log('Created private var/access.json. Share each key with its assigned person only.');
import { template } from '../src/kit.js';
import { existsSync } from 'node:fs';
if (!existsSync('var/drive.json')) {
  writeFileSync('var/drive.json', JSON.stringify(template(), null, 2), { flag: 'wx', mode: 0o600 });
  console.log('Customize var/drive.json before your first locked start. Counts start at zero.');
}
