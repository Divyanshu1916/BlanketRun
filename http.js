export const backend = 'SQLite';
export function accessKey(k) {
  sessionStorage.setItem('drive-key', k);
}
async function request(path, payload) {
  const headers = { 'Content-Type': 'application/json' };
  const token = sessionStorage.getItem('drive-key');
  if (token) headers.Authorization = 'Bearer ' + token;
  const r = await fetch('/api/' + path, {
    method: payload ? 'POST' : 'GET',
    headers,
    body: JSON.stringify(payload),
  });
  const result = await r.json();
  if (!r.ok && !result.result) throw Object.assign(Error(result.msg), { status: r.status });
  return result;
}
export const read = () => request('state');
export const dispatch = (actor, command) => request('dispatch', { actor, command });
export const reset = () => request('reset', {});
