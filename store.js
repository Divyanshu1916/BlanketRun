import { prepareDrive } from './kit.js';
import { DatabaseSync } from 'node:sqlite';
import * as cedar from '@cedar-policy/cedar-wasm/nodejs';
import { initial, execute } from './core.js';

// One drive is one consistency boundary. The lock must be acquired BEFORE
// inspecting the open request or evaluating Cedar. Keep network I/O outside.
export function openStore(path, config = null) {
  const db = new DatabaseSync(path);
  db.exec(
    'PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS drive (id INTEGER PRIMARY KEY CHECK(id=1), body TEXT NOT NULL) STRICT;',
  );
  db.prepare('INSERT OR IGNORE INTO drive VALUES(1,?)').run(JSON.stringify(prepareDrive(config)));
  const select = db.prepare('SELECT body FROM drive WHERE id=1');
  const persist = db.prepare('UPDATE drive SET body=? WHERE id=1');
  const read = () => JSON.parse(select.get().body);
  function commit(fn) {
    db.exec('BEGIN IMMEDIATE');
    try {
      const state = read(),
        result = fn(state);
      persist.run(JSON.stringify(state));
      db.exec('COMMIT');
      return { state, result };
    } catch (e) {
      db.exec('ROLLBACK');
      throw e;
    }
  }
  return {
    read,
    close: () => db.close(),
    version: cedar.getCedarVersion(),
    run: (actor, command) => commit((s) => execute(s, actor, command, cedar)),
    reset: () =>
      commit((s) => {
        Object.assign(s, initial());
        return { ok: true, status: 200 };
      }),
  };
}
