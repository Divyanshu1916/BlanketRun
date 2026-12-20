import init, * as cedar from '@cedar-policy/cedar-wasm/web';
import { initial, execute } from './core.js';
export const backend = 'IndexedDB';
export function accessKey() {}
const ready = Promise.all([
  init({ module_or_path: WASM_SOURCE }),
  new Promise((resolve, reject) => {
    const req = indexedDB.open('blanket-run-winter-v1', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('drive').put(initial(), 1);
    req.onerror = () => reject(req.error);
    req.onsuccess = () => resolve(req.result);
  }),
]);
// IndexedDB serializes overlapping readwrite transactions on this store.
// WASM must already be initialized before starting the transaction.
async function tx(update) {
  const [, db] = await ready;
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('drive', update ? 'readwrite' : 'readonly');
    const store = transaction.objectStore('drive'),
      q = store.get(1);
    let answer;
    q.onsuccess = () => {
      try {
        const state = q.result;
        const result = update?.(state);
        if (update) store.put(state, 1);
        answer = { state, result, me: null, demo: true, engine: cedar.getCedarVersion() };
      } catch (e) {
        transaction.abort();
        reject(e);
      }
    };
    transaction.oncomplete = () => resolve(answer);
    transaction.onabort = () => reject(transaction.error || Error('Storage unavailable.'));
  });
}
export const dispatch = (a, c) => tx((s) => execute(s, a, c, cedar));
export const read = () => tx();
export const reset = () =>
  tx((s) => {
    Object.assign(s, initial());
    return { ok: true, status: 200 };
  });
