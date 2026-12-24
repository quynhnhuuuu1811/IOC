// AIOC mirror server: chạy bản build GỐC của aioc-stg.atin.vn với backend giả (không cần cài thêm gói nào)
// Cách chạy:  node server.mjs   → mở http://localhost:5173
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PUB = path.join(ROOT, 'public');
const PORT = Number(process.env.PORT || 5173);
const DATA = path.join(ROOT, '..'); // capture/ nằm ở thư mục gốc repo
const cap = JSON.parse(fs.readFileSync(path.join(DATA, 'capture/api.json'), 'utf8'));
const meta = JSON.parse(fs.readFileSync(path.join(DATA, 'capture/meta.json'), 'utf8'));

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.gif': 'image/gif', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.pbf': 'application/x-protobuf', '.wasm': 'application/wasm' };

// ---------------- dữ liệu API đã ghi ----------------
// store: path -> [{ q: URLSearchParams, s, body(parsed) }]
const store = new Map();
for (const [k, v] of Object.entries(cap)) {
  const sp = k.indexOf(' '); const url = new URL(k.slice(sp + 1), 'http://x');
  let body; try { body = JSON.parse(v.b); } catch { body = v.b; }
  if (!store.has(url.pathname)) store.set(url.pathname, []);
  store.get(url.pathname).push({ q: url.searchParams, s: v.s, body });
}
const isId = (s) => /^\d+$/.test(s) || /^[0-9a-f]{8}-[0-9a-f-]{27,}$/i.test(s) || /^[0-9a-f]{24,}$/i.test(s);
const pattern = (p) => p.split('/').map((s) => (isId(s) ? ':id' : s)).join('/');
const byPattern = new Map();
for (const p of store.keys()) { const k = pattern(p); if (!byPattern.has(k)) byPattern.set(k, []); byPattern.get(k).push(p); }

// Tìm mảng dữ liệu chính trong một phản hồi (để thêm/sửa/xóa)
function findArray(body) {
  if (Array.isArray(body)) return { arr: body };
  if (!body || typeof body !== 'object') return null;
  for (const k of ['data', 'items', 'results', 'rows', 'records', 'list']) {
    const v = body[k];
    if (Array.isArray(v)) return { arr: v, parent: body, key: k };
    if (v && typeof v === 'object') for (const k2 of ['items', 'results', 'rows', 'records', 'list', 'data']) if (Array.isArray(v[k2])) return { arr: v[k2], parent: v, key: k2 };
  }
  return null;
}
// Bao bì phản hồi phổ biến nhất (để trả về khi không có dữ liệu ghi sẵn)
const envelope = (() => {
  let ok = 0, data = 0;
  for (const list of store.values()) for (const e of list) if (e.body && typeof e.body === 'object' && !Array.isArray(e.body)) { if ('success' in e.body) ok++; if ('data' in e.body) data++; }
  return { success: ok > 0, data: data > 0 };
})();
const wrap = (d, extra = {}) => (envelope.data ? { ...(envelope.success ? { success: true } : {}), data: d, ...extra } : d);
const emptyList = () => wrap([], { total: 0, items: [] });

function score(q, want) { let s = 0; for (const [k, v] of want) if (q.get(k) === v) s += 2; else if (q.has(k)) s += 1; return s; }
// Bản gốc gọi /…/me cho cấu hình tổ chức; bản ghi chỉ có /…/112 (tổ chức ATIN_HCM).
const ME_ALIAS = { '/api/v1/organization-business/me': '/api/v1/organization-business/112', '/api/v1/organization-features/me': '/api/v1/organization-features/112' };
function lookup(pathname, params) {
  if (ME_ALIAS[pathname]) pathname = ME_ALIAS[pathname];
  let cands = store.get(pathname);
  if (!cands) { const ps = byPattern.get(pattern(pathname)); if (ps) cands = ps.flatMap((p) => store.get(p)); }
  if (!cands || !cands.length) return null;
  return cands.slice().sort((a, b) => score(b.q, params) - score(a.q, params))[0];
}
function itemFromList(pathname) {
  const segs = pathname.split('/'); const id = segs.pop(); if (!isId(id) && !/^[\w-]+$/.test(id)) return null;
  const listPath = segs.join('/'); const list = store.get(listPath); if (!list) return null;
  for (const e of list) { const f = findArray(e.body); const it = f?.arr.find((x) => x && String(x.id ?? x.code ?? x.uuid) === id); if (it) return it; }
  return null;
}

// ---------------- xác thực giả ----------------
// Local simulation only. The cookie selects a mock profile, not a real account.
const cookieName = 'aioc_mirror_role';
const home = { superadmin: '/admin/overview', demo: '/dashboard' };
function selectedRole(req) {
  const value = req.headers.cookie?.split(';').map(x => x.trim())
    .find(x => x.startsWith(cookieName + '='))?.slice(cookieName.length + 1);
  return Object.hasOwn(home, value) ? value : null;
}
function setRole(res, role) {
  res.setHeader('Set-Cookie', `${cookieName}=${role || ''}; Path=/; HttpOnly; SameSite=Strict${role ? '' : '; Max-Age=0'}`);
}
function meUser(role) {
  const record = store.get('/api/v1/user-management/auth/me')?.[0]?.body;
  const base = record?.data ?? record?.user ?? record ?? {};
  const admin = role === 'superadmin';
  const code = admin ? 'SUPER_ADMIN' : 'ORG_ADMIN';
  const name = admin ? 'Superadmin' : 'Demo';
  const roleName = admin ? 'Super Admin' : 'Organization Admin';
  return {
    ...base, id: admin ? 1 : base.id, username: role, keycloak_username: role,
    full_name: name, display_name: name, keycloak_email: role + '@example.test',
    role_code: code, role_name: roleName, roles: [code],
    role_details: [{ code, name: roleName }],
    is_system_admin: admin, is_admin: admin, is_superadmin: admin,
    is_company_admin: !admin, is_organization_admin: !admin,
    scope: { ...base.scope, unrestricted: admin },
  };
}
function tokenResponse(role) {
  const now = Math.floor(Date.now() / 1000);
  const t = { access_token: 'mirror-' + role, refresh_token: 'mirror-refresh-' + role, token_type: 'bearer', expires_in: 86400, refresh_expires_in: 2592000, expires_at: now + 86400, refresh_expires_at: now + 2592000, user: meUser(role) };
  return { success: true, ...t, data: t };
}
function redirect(res, location) {
  res.writeHead(303, { Location: location, 'Cache-Control': 'no-store' });
  res.end();
}

// ---------------- ghi (thêm/sửa/xóa) trong bộ nhớ ----------------
let nextId = 900000;
function mutate(method, pathname, body) {
  const segs = pathname.split('/'); const last = segs[segs.length - 1];
  if (method === 'POST' && store.has(pathname)) {
    const item = { id: ++nextId, ...body, created_at: new Date().toISOString(), updated_at: new Date().toISOString() };
    for (const e of store.get(pathname)) { const f = findArray(e.body); if (f) { f.arr.unshift(item); if (f.parent && typeof f.parent.total === 'number') f.parent.total++; } }
    return wrap(item);
  }
  if (isId(last) || /^[\w-]+$/.test(last)) {
    const listPath = segs.slice(0, -1).join('/');
    const lists = store.get(listPath) || [];
    let found = null;
    for (const e of lists) {
      const f = findArray(e.body); if (!f) continue;
      const i = f.arr.findIndex((x) => x && String(x.id ?? x.code ?? x.uuid) === last);
      if (i < 0) continue;
      if (method === 'DELETE') { found = f.arr.splice(i, 1)[0]; if (f.parent && typeof f.parent.total === 'number') f.parent.total--; }
      else { Object.assign(f.arr[i], body, { updated_at: new Date().toISOString() }); found = f.arr[i]; }
    }
    if (method !== 'DELETE') for (const e of store.get(pathname) || []) { const tgt = e.body?.data ?? e.body; if (tgt && typeof tgt === 'object') Object.assign(tgt, body); }
    if (found || lists.length) return wrap(found ?? { id: last, ...body });
  }
  return wrap({ ...(body && typeof body === 'object' ? body : {}), ok: true });
}

// ---------------- HTTP ----------------
const send = (res, code, body, type = 'application/json; charset=utf-8') => { res.writeHead(code, { 'content-type': type, 'cache-control': 'no-store' }); res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body)); };
const PLACEHOLDER = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360"><rect width="640" height="360" fill="#1e293b"/><g fill="none" stroke="#64748b" stroke-width="8"><rect x="250" y="120" width="140" height="110" rx="14"/><circle cx="320" cy="175" r="28"/></g><text x="320" y="285" fill="#94a3b8" font-family="sans-serif" font-size="22" text-anchor="middle">Ảnh minh họa (bản mirror)</text></svg>`;

async function readText(req) {
  let data = '';
  req.setEncoding('utf8');
  for await (const chunk of req) data += chunk;
  return data;
}
async function readBody(req) {
  try { return JSON.parse(await readText(req)); } catch { return {}; }
}

async function api(req, res, url) {
  const p = url.pathname; const m = req.method;
  const role = selectedRole(req);
  if (p === '/api/v1/organization-branding/platform/logo') {
    return send(res, 200, fs.readFileSync(path.join(DATA, 'capture/bin/platform_logo')), 'image/png');
  }
  if (p.endsWith('/auth/logout') && m === 'POST') {
    setRole(res, null);
    return send(res, 200, { success: true });
  }
  if (!role) return send(res, 401, { message: 'Vui lòng chọn vai trò' });
  if (role !== 'superadmin' && /^\/api\/v1\/(?:user-management\/)?admin(?:\/|$)/.test(p)) {
    return send(res, 403, { message: 'Chỉ dành cho Superadmin' });
  }
  if (p.endsWith('/auth/refresh') && m === 'POST') return send(res, 200, tokenResponse(role));
  if (p.endsWith('/auth/me') && m === 'GET') return send(res, 200, meUser(role));
  const bin = meta.bin?.[p];
  if (bin) return send(res, 200, fs.readFileSync(path.join(DATA, bin.file)), bin.ct || 'image/png');
  if (/\/(snapshot|image|thumbnail|avatar|face-image|photo)/.test(p) && m === 'GET') return send(res, 200, PLACEHOLDER, 'image/svg+xml');
  if (/\/stream-proxy\//.test(p)) return send(res, 404, { success: false, message: 'Bản mirror không có luồng video thật' });
  if (m === 'GET') {
    const hit = lookup(p, url.searchParams);
    if (hit) return send(res, hit.s && hit.s < 400 ? hit.s : 200, hit.body);
    const it = itemFromList(p); if (it) return send(res, 200, wrap(it));
    return send(res, 200, emptyList());
  }
  const body = await readBody(req);
  return send(res, 200, mutate(m, p, body));
}

function serveStatic(req, res, url) {
  let rel = decodeURIComponent(url.pathname);
  if (rel.endsWith('/')) rel += 'index.html';
  let file = path.join(PUB, rel);
  if (!file.startsWith(PUB)) return send(res, 403, 'forbidden', 'text/plain');
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    if (path.extname(rel)) return send(res, 404, 'not found', 'text/plain');
    file = path.join(PUB, 'index.html'); // SPA fallback
  }
  res.writeHead(200, { 'content-type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream', 'cache-control': rel.startsWith('/assets/') ? 'public, max-age=31536000' : 'no-cache' });
  fs.createReadStream(file).pipe(res);
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  try {
    if (url.pathname.startsWith('/api/')) return await api(req, res, url);
    const route = url.pathname.replace(/\/+$/, '') || '/';
    if (route === '/mirror/session' && req.method === 'POST') {
      const form = new URLSearchParams(await readText(req));
      const role = form.get('role');
      if (!Object.hasOwn(home, role)) return send(res, 400, { message: 'Vai trò không hợp lệ' });
      setRole(res, role);
      return redirect(res, home[role]);
    }
    if (route === '/login' || route === '/admin/login' || route === '/login.html') {
      return send(res, 200, fs.readFileSync(path.join(PUB, 'login.html')), 'text/html; charset=utf-8');
    }
    if (!path.extname(route) || route === '/index.html') {
      const role = selectedRole(req);
      if (!role || route === '/' || route === '/index.html') return redirect(res, '/login');
      if (role === 'demo' && /^\/admin(?:\/|$)/.test(route)) return redirect(res, home.demo);
    }
    return serveStatic(req, res, url);
  } catch (e) { console.error(e); send(res, 500, { success: false, message: String(e) }); }
});
server.on('upgrade', (_req, socket) => socket.destroy()); // websocket: không hỗ trợ trong bản mirror
server.listen(PORT, '127.0.0.1', () => console.log(`AIOC mirror đang chạy: http://localhost:${PORT}  (${Object.keys(cap).length} phản hồi API đã ghi, dữ liệu ghi lúc ${meta.captured})`));
