import { readFileSync, writeFileSync } from 'node:fs';
const names =
  'map layout-dashboard package-open package-check package-plus package layers shirt circle-check-big truck heart-handshake hand-heart warehouse house-heart house map-pin scan text-search shield-check shield-ban shield-alert receipt-text check check-check x plus minus refresh-cw rotate-ccw chevron-down chevron-right route split navigation user-round users-round copy download printer archive history activity clipboard-list chart-no-axes-combined zap lightbulb info clock-3 clock pencil flag circle-help circle-alert triangle-alert circle-dot locate-fixed stretch-horizontal list-checks flask-conical list-filter settings-2 external-link shuffle badge-check book-open file-text key-round log-out waypoints move crosshair circle-play snowflake hand-coins map-pin-check-inside'.split(
    ' ',
  );
const data = {};
for (const name of names) {
  try {
    data[name] = readFileSync('node_modules/lucide-static/icons/' + name + '.svg', 'utf8')
      .split(/<svg[^>]*>/)[1]
      .split('</svg>')[0]
      .trim()
      .replace(/\s+/g, ' ');
  } catch {
    console.warn('Unavailable:', name);
  }
}
const logo = readFileSync('public/logo.svg', 'utf8');
writeFileSync(
  'public/icons.js',
  '// Lucide contributors · see licenses/Lucide.txt\nexport const shapes=' +
    JSON.stringify(data, null, 1) +
    ';\nexport const logo=' +
    JSON.stringify(logo) +
    ';\n',
);
