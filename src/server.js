import { createServer } from 'node:http';
import { readFileSync, mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { openStore } from './store.js';
import { person, useKit } from './core.js';
const files = {
  '/': ['../public/index.html', 'text/html'],
  '/app.js': ['../public/app.js', 'text/javascript'],
  '/hindi.woff2': ['../public/hindi.woff2', 'font/woff2'],
  '/style.css': ['../public/style.css', 'text/css'],
  '/map.js': ['../public/map.js', 'text/javascript'],
  '/icons.js': ['../public/icons.js', 'text/javascript'],
  '/dm.woff2': ['../public/dm.woff2', 'font/woff2'],
  '/core.js': ['core.js', 'text/javascript'],
  '/policy.js': ['policy.js', 'text/javascript'],
  '/adapter.js': ['../public/http.js', 'text/javascript'],
  '/logo.svg': ['../public/logo.svg', 'image/svg+xml'],
};
export function makeServer(store, keys = null) {
  const owners = new Map(Object.entries(keys || {}).map(([id, key]) => [key, id]));
  if (
    keys &&
    (!owners.size ||
      owners.size !== Object.keys(keys).length ||
      [...owners].some(([k, id]) => !person(id) || typeof k !== 'string' || k.length < 24))
  )
    throw Error('Invalid access file');
  return createServer(async (req, res) => {
    const send = (status, body, type = 'application/json') => {
      res.writeHead(status, {
        'content-type': type + '; charset=utf-8',
        'cache-control': 'no-store',
        'x-content-type-options': 'nosniff',
        'referrer-policy': 'no-referrer',
        'content-security-policy':
          "default-src 'self'; style-src 'self' 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",
      });
      res.end(Buffer.isBuffer(body) ? body : JSON.stringify(body));
    };
    try {
      const path = req.url.split('?')[0];
      if (req.method === 'GET' && Object.hasOwn(files, path)) {
        const [file, mime] = files[path];
        return send(200, readFileSync(new URL(file, import.meta.url)), mime);
      }
      if (req.headers.origin && new URL(req.headers.origin).host !== req.headers.host)
        return send(403, { msg: 'Origin mismatch' });
      const token = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
      const me = keys ? owners.get(token) : null;
      if (keys && !me) return send(401, { msg: 'Enter your personal drive key.' });
      if (req.method === 'GET' && path === '/api/state')
        return send(200, { state: store.read(), me, demo: !keys, engine: store.version });
      if (req.method !== 'POST' || req.headers['content-type'] !== 'application/json')
        return send(404, { msg: 'Unknown endpoint' });
      let data = '';
      for await (const chunk of req) {
        data += chunk;
        if (data.length > 8192) return send(413, { msg: 'Request too large' });
      }
      let body;
      try {
        body = JSON.parse(data);
      } catch {
        return send(400, { msg: 'Invalid JSON' });
      }
      if (path === '/api/reset' && !keys) return send(200, store.reset());
      if (path === '/api/dispatch') {
        const result = store.run(me || body?.actor, body?.command);
        return send(result.result.status, result);
      }
      send(404, { msg: 'Unknown endpoint' });
    } catch (err) {
      console.error(err.message);
      send(500, { msg: 'Unable to commit. Refresh before retrying.' });
    }
  });
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  mkdirSync('var', { recursive: true });
  const locked = process.argv.includes('--locked');
  const keys = locked ? JSON.parse(readFileSync('var/access.json', 'utf8')) : null;
  const store = openStore(
    locked ? 'var/team.sqlite' : 'var/demo.sqlite',
    locked ? JSON.parse(readFileSync('var/drive.json', 'utf8')) : null,
  );
  useKit(store.read().kit);
  const server = makeServer(store, keys);
  const host = locked ? process.env.HOST || '127.0.0.1' : '127.0.0.1';
  server.listen(Number(process.env.PORT || 3000), host, () =>
    console.log(
      'Blanket Run · Cedar ' +
        store.version +
        ' · ' +
        (locked ? 'Key access' : 'Sample drive') +
        ' · http://' +
        host +
        ':' +
        server.address().port,
    ),
  );
}
