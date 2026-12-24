// Kho dữ liệu giả: phát lại phản hồi API đã ghi (capture/api.json) và giữ thêm/sửa/xóa trong bộ nhớ.
// Chuyển từ legacy/server.mjs sang chạy trong trình duyệt (MSW).
import capture from '../../capture/api.json';

/** path -> [{ q: URLSearchParams, s: status, body }] */
const store = new Map();
for (const [k, v] of Object.entries(capture)) {
  const sp = k.indexOf(' ');
  const url = new URL(k.slice(sp + 1), 'http://x');
  let body;
  try { body = JSON.parse(v.b); } catch { body = v.b; }
  if (!store.has(url.pathname)) store.set(url.pathname, []);
  store.get(url.pathname).push({ q: url.searchParams, s: v.s, body });
}

export const isId = (s) => /^\d+$/.test(s) || /^[0-9a-f]{8}-[0-9a-f-]{27,}$/i.test(s) || /^[0-9a-f]{24,}$/i.test(s);
const pattern = (p) => p.split('/').map((s) => (isId(s) ? ':id' : s)).join('/');
const byPattern = new Map();
for (const p of store.keys()) {
  const k = pattern(p);
  if (!byPattern.has(k)) byPattern.set(k, []);
  byPattern.get(k).push(p);
}

/** Tìm mảng dữ liệu chính trong một phản hồi (để thêm/sửa/xóa). */
export function findArray(body) {
  if (Array.isArray(body)) return { arr: body };
  if (!body || typeof body !== 'object') return null;
  for (const k of ['data', 'items', 'results', 'rows', 'records', 'list']) {
    const v = body[k];
    if (Array.isArray(v)) return { arr: v, parent: body, key: k };
    if (v && typeof v === 'object') {
      for (const k2 of ['items', 'results', 'rows', 'records', 'list', 'data']) {
        if (Array.isArray(v[k2])) return { arr: v[k2], parent: v, key: k2 };
      }
    }
  }
  return null;
}

export const wrap = (d, extra = {}) => ({ success: true, data: d, ...extra });
export const emptyList = () => wrap([], { total: 0, items: [] });

const score = (q, want) => { let s = 0; for (const [k, v] of want) if (q.get(k) === v) s += 2; else if (q.has(k)) s += 1; return s; };

export function lookup(pathname, params) {
  let cands = store.get(pathname);
  if (!cands) { const ps = byPattern.get(pattern(pathname)); if (ps) cands = ps.flatMap((p) => store.get(p)); }
  if (!cands || !cands.length) return null;
  return cands.slice().sort((a, b) => score(b.q, params) - score(a.q, params))[0];
}

export function itemFromList(pathname) {
  const segs = pathname.split('/');
  const id = segs.pop();
  if (!isId(id) && !/^[\w-]+$/.test(id)) return null;
  const list = store.get(segs.join('/'));
  if (!list) return null;
  for (const e of list) {
    const it = findArray(e.body)?.arr.find((x) => x && String(x.id ?? x.code ?? x.uuid) === id);
    if (it) return it;
  }
  return null;
}

export const recorded = (pathname) => store.get(pathname)?.[0]?.body;
/** Mọi phản hồi đã ghi cho một đường dẫn (để sửa trực tiếp, vd. cây tổ chức). */
export const recordedAll = (pathname) => (store.get(pathname) ?? []).map((e) => e.body);

let nextId = 900000;
const now = () => new Date().toISOString();
export function mutate(method, pathname, body) {
  const segs = pathname.split('/');
  const last = segs[segs.length - 1];
  if (method === 'POST' && store.has(pathname)) {
    const item = { id: ++nextId, ...body, created_at: now(), updated_at: now() };
    for (const e of store.get(pathname)) {
      const f = findArray(e.body);
      if (f) { f.arr.unshift(item); if (f.parent && typeof f.parent.total === 'number') f.parent.total++; }
    }
    return wrap(item);
  }
  if (isId(last) || /^[\w-]+$/.test(last)) {
    const lists = store.get(segs.slice(0, -1).join('/')) || [];
    let found = null;
    for (const e of lists) {
      const f = findArray(e.body);
      if (!f) continue;
      const i = f.arr.findIndex((x) => x && String(x.id ?? x.code ?? x.uuid) === last);
      if (i < 0) continue;
      if (method === 'DELETE') { found = f.arr.splice(i, 1)[0]; if (f.parent && typeof f.parent.total === 'number') f.parent.total--; }
      else { Object.assign(f.arr[i], body, { updated_at: now() }); found = f.arr[i]; }
    }
    if (method !== 'DELETE') for (const e of store.get(pathname) || []) { const t = e.body?.data ?? e.body; if (t && typeof t === 'object') Object.assign(t, body); }
    if (found || lists.length) return wrap(found ?? { id: last, ...body });
  }
  return wrap({ ...(body && typeof body === 'object' ? body : {}), ok: true });
}
