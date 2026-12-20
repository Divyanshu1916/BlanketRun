// The optional browser edition shares all business rules with the local server.
import './icons.mjs';
import { build } from 'esbuild';
import { readFileSync as read, writeFileSync as write, mkdirSync, cpSync } from 'node:fs';
import { resolve } from 'node:path';
const text = (p) => read(p, 'utf8');
const data = (p, t) => 'data:' + t + ';base64,' + read(p).toString('base64');
const dest = 'dist';
mkdirSync(dest, { recursive: true });
const resolver = {
  name: 'browser-storage',
  setup(api) {
    api.onResolve({ filter: /^\.\/(core|policy|adapter)\.js$/ }, ({ path }) => ({
      path: resolve('src', path.replace('adapter', 'browser')),
    }));
  },
};
const result = await build({
  entryPoints: ['public/app.js'],
  bundle: true,
  write: false,
  platform: 'browser',
  target: 'es2022',
  format: 'iife',
  plugins: [resolver],
  minify: true,
  define: { WASM_SOURCE: 'globalThis.blanketWasm' },
});
const js = result.outputFiles[0].text;
const wasm = read('node_modules/@cedar-policy/cedar-wasm/web/cedar_wasm_bg.wasm');
const css = text('public/style.css')
  .replace('url(hindi.woff2)', 'url(' + data('public/hindi.woff2', 'font/woff2') + ')')
  .replace('url(dm.woff2)', 'url(' + data('public/dm.woff2', 'font/woff2') + ')');
const notes = [
  'licenses/Noto-Devanagari-OFL.txt',
  'licenses/Cedar-Apache-2.0.txt',
  'licenses/DM-Sans-OFL.txt',
  'licenses/Lucide.txt',
]
  .map((f) => text(f))
  .join('\n');
const html = text('public/index.html')
  .replace('href="logo.svg"', 'href="' + data('public/logo.svg', 'image/svg+xml') + '"')
  .replace('<link rel="stylesheet" href="style.css">', () => '<style>' + css + '</style>');
function document(source) {
  return html.replace(
    '<script type="module" src="app.js"></script>',
    () =>
      '<script>globalThis.blanketWasm=' +
      source +
      ';\n' +
      js.replace(/<\/script/gi, '<\\/script') +
      '<\/script>\n<!--\nCedar contributors · @cedar-policy/cedar-wasm 4.16.0\n' +
      notes.replaceAll('--', '–') +
      '\n-->',
  );
}
write(dest + '/index.html', document('"./cedar.wasm"'));
write(dest + '/cedar.wasm', wasm);
cpSync('licenses', dest + '/licenses', { recursive: true });
write(
  dest + '/BlanketRun.html',
  document('Uint8Array.from(atob("' + wasm.toString('base64') + '"),c=>c.charCodeAt(0))'),
);
