// AIOC mirror server: chạy bản build GỐC của aioc-stg.atin.vn với backend giả (không cần cài thêm gói nào)
// Cách chạy:  node server.mjs   → mở http://localhost:5173
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { hrmMock, avatarSvg, hrmOrg, DEMO_NOW, hrmEmployee } from './mock-hrm.mjs';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PUB = path.join(ROOT, 'public');
const PUB_HRM = path.join(ROOT, 'public-hrm'); // bản build gốc của hrm.atin.vn (Quản lý chấm công)
// Vai trò HRM chỉ dùng giao diện: ngoài các API này, mọi phản hồi đều rỗng.
const HRM_ALLOW = /^\/api\/v1\/organization-branding\/platform(?:\/|$)/;
// Trang thiết kế lại của HRM: đường dẫn trong app → file HTML trong public-hrm/ thay cho màn hình gốc.
const HRM_REDESIGN = { '/dashboard': 'redesign/dashboard.html', '/can-xu-ly': 'redesign/can-xu-ly.html',
  '/cong-cua-toi': 'redesign/ca-nhan.html', '/don-cong-tac': 'redesign/ca-nhan.html', '/don-nghi-phep': 'redesign/ca-nhan.html' };
const redesignFile = (route) => { const f = HRM_REDESIGN[route] && path.join(PUB_HRM, HRM_REDESIGN[route]); return f && fs.existsSync(f) ? f : null; };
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
function lookup(pathname, params) {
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
const home = { superadmin: '/admin/overview', demo: '/dashboard', hrm: '/dashboard' };

// ---------------- Quản lý nhân sự: 4 vai trò (RBAC) ----------------
// Demo mô phỏng 4 vai trò; hệ thống thật cấp vai trò từ tài khoản, không tự cấp qua màn hình chọn vai trò.
// Phạm vi dữ liệu (deps / self) được áp ở backend cho mọi API; menu, trang và nút chỉ là lớp hiển thị.
const NAV = {
  dash:  { href: '/dashboard', label: 'Tổng quan', icon: 'layout-dashboard' },
  todo:  { href: '/can-xu-ly', label: 'Cần xử lý', icon: 'triangle-alert' },
  att:   { href: '/ai-modules/face?tab=attendance', label: 'Chấm công', icon: 'clock' },
  his:   { href: '/ai-modules/face?tab=history', label: 'Lịch sử nhận diện', icon: 'history' },
  emp:   { href: '/ai-modules/face?tab=employees', label: 'Nhân viên', icon: 'scan-face' },
  dev:   { href: '/devices', label: 'Thiết bị điểm danh', icon: 'camera' },
  mon:   { href: '/monitoring', label: 'Giám sát trực tiếp', icon: 'monitor' },
  play:  { href: '/playback', label: 'Phát lại', icon: 'circle-play' },
  sys:   { href: '/system', label: 'Quản trị tài khoản, vai trò, quyền', icon: 'settings' },
  mine:  { href: '/cong-cua-toi', label: 'Công của tôi', icon: 'clock' },
  trip:  { href: '/don-cong-tac', label: 'Đơn công tác', icon: 'briefcase-business' },
  leave: { href: '/don-nghi-phep', label: 'Đơn nghỉ phép', icon: 'calendar-off' },
};
const MANAGER_MENU = [['Chấm công', ['dash', 'todo', 'att', 'his']], ['Danh mục', ['emp', 'dev']]];
// Ai cũng là nhân viên (trừ quản trị hệ thống): xem công và gửi đơn của chính mình.
const SELF_MENU = ['Cá nhân', ['mine', 'trip', 'leave']];
export const HRM_ROLES = {
  admin:  { title: 'Quản trị hệ thống', user: 'Quản trị viên', scopeName: 'Toàn hệ thống', scope: null, home: '/dashboard',
    menu: [...MANAGER_MENU, ['Giám sát', ['mon', 'play']]], foot: 'sys',
    can: { approve: true, edit: true, devices: true, config: true, sys: true }, desc: 'Toàn quyền, dữ liệu toàn hệ thống' },
  // Lãnh đạo: phạm vi theo đơn vị phụ trách — Giám đốc xem cả công ty, Trưởng phòng chỉ phòng của mình.
  leader: { group: 'Lãnh đạo', title: 'Giám đốc', user: 'Nguyễn Văn Hùng', scopeName: 'Toàn công ty', scope: null, actor: 'gd', me: 'NV01168', home: '/dashboard',
    menu: [...MANAGER_MENU, SELF_MENU], can: { approve: true, edit: false, devices: false, config: false, sys: false }, desc: 'Xem số liệu, duyệt đơn của toàn đơn vị phụ trách' },
  head:   { group: 'Lãnh đạo', title: 'Trưởng phòng', user: 'Phan Hữu Tài', scopeName: 'Phòng Kinh doanh', scope: { deps: ['KD'] }, actor: 'tp-kd', me: 'NV01126', home: '/dashboard',
    menu: [...MANAGER_MENU, SELF_MENU], can: { approve: true, edit: false, devices: false, config: false, sys: false }, desc: 'Xem số liệu, duyệt đơn của phòng mình' },
  hr:     { title: 'HR', user: 'Ngô Mỹ Trang', scopeName: 'Khối Văn phòng', scope: { deps: ['HCNS', 'KT', 'CNTT'] }, actor: 'hr', me: 'NV01007', home: '/dashboard',
    menu: [...MANAGER_MENU, SELF_MENU], can: { approve: true, edit: true, devices: false, config: true, sys: false }, desc: 'Quản lý nhân sự, chấm công, duyệt đơn theo phạm vi được cấp' },
  staff:  { title: 'CBNV', user: 'Nguyễn Ngọc Linh', scopeName: 'Cá nhân', scope: { self: 'NV01014' }, me: 'NV01014', home: '/cong-cua-toi',
    menu: [SELF_MENU], can: { approve: false, edit: false, devices: false, config: false, sys: false }, desc: 'Xem công, tạo và theo dõi đơn của mình' },
};
const hrmCookie = 'aioc_hrm_role';
function hrmRole(req) {
  const v = req.headers.cookie?.split(';').map(x => x.trim()).find(x => x.startsWith(hrmCookie + '='))?.slice(hrmCookie.length + 1);
  return Object.hasOwn(HRM_ROLES, v) ? v : null;
}
const roleHome = (role, hr) => (role === 'hrm' ? HRM_ROLES[hr]?.home ?? '/chon-vai-tro' : home[role]);
// Thông tin vai trò gửi cho giao diện (menu, quyền nút, phạm vi) — chỉ để hiển thị.
function hrmClient(hr) {
  const R = HRM_ROLES[hr]; const emp = R.me && hrmEmployee(R.me);
  return { key: hr, title: R.title, user: R.user, scopeName: R.scopeName, deps: R.scope?.deps ?? null, self: R.scope?.self ?? null,
    dept: emp ? emp.department_name : null, code: emp ? emp.code : null, can: R.can, actor: R.actor || null,
    menu: R.menu.map(([h, ks]) => ({ h, items: ks.map((k) => NAV[k]) })), foot: R.foot ? NAV[R.foot] : null };
}
// Trang được mở theo vai trò (đường dẫn không có phần mở rộng).
function pageAllowed(hr, route, url) {
  const allow = new Set(HRM_ROLES[hr].menu.flatMap(([, ks]) => ks).concat(HRM_ROLES[hr].foot || []).map((k) => new URL(NAV[k].href, 'http://x').pathname));
  if (!allow.has(route)) return false;
  if (route === '/ai-modules/face' && !HRM_ROLES[hr].can.config && /^(config|settings|cau-hinh)/i.test(url.searchParams.get('tab') || '')) return false;
  return true;
}
// API theo vai trò: CBNV chỉ đọc công của mình và tạo / hủy đơn của mình; Lãnh đạo CN chỉ đọc và duyệt đơn.
function apiAllowed(hr, m, p, mine) {
  const R = HRM_ROLES[hr]; const sf = p.replace(/^\/api\/v1\/smart-face\//, '');
  if (/\/auth\/|organization-branding|\/weather\//.test(p)) return true;
  if (hr === 'staff' || mine) {
    if (m === 'GET') return /^(attendance(\/summary)?|leave-requests(\/\d+)?|approvers|holidays|work-shifts)$/.test(sf);
    return /^leave-requests(\/\d+\/cancel)?$/.test(sf) && m === 'POST';
  }
  if (m === 'GET') return true;
  // Đơn: chỉ người được giao duyệt (đang đến lượt) mới duyệt / từ chối — mock kiểm tra theo chuỗi người duyệt của từng đơn.
  // Sửa / xóa đơn trực tiếp và duyệt đơn không có chuỗi người duyệt (OT): chỉ quản trị hệ thống.
  if (/^leave-requests\/\d+\/(approve|reject)$/.test(sf)) return R.can.approve;
  if (/^(leave-requests|ot-requests)(\/|$)/.test(sf)) return hr === 'admin';
  if (/^(devices|cameras)|\/cameras/.test(sf) || /^\/api\/v1\/cameras/.test(p)) return R.can.devices;
  if (/^approval-defaults/.test(sf)) return hr === 'admin'; // người duyệt mặc định theo phòng: chỉ quản trị hệ thống
  if (/^(attendance\/config|holidays|work-shifts)/.test(sf)) return R.can.config;
  return R.can.edit;
}
function selectedRole(req) {
  const value = req.headers.cookie?.split(';').map(x => x.trim())
    .find(x => x.startsWith(cookieName + '='))?.slice(cookieName.length + 1);
  return Object.hasOwn(home, value) ? value : null;
}
function setRole(res, role) {
  res.setHeader('Set-Cookie', [`${cookieName}=${role || ''}; Path=/; HttpOnly; SameSite=Strict${role ? '' : '; Max-Age=0'}`,
    ...(role ? [] : ['aioc_hrm_role=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0'])]);
}
function meUser(role, hr) {
  const record = store.get('/api/v1/user-management/auth/me')?.[0]?.body;
  const base = role === 'hrm' ? { id: 2, organization_id: hrmOrg.id, organization_name: hrmOrg.name, company_name: hrmOrg.name, scope: {} } : record?.data ?? record?.user ?? record ?? {}; // HRM: không dùng hồ sơ đã ghi
  const admin = role === 'superadmin';
  const code = admin ? 'SUPER_ADMIN' : 'ORG_ADMIN';
  const H = role === 'hrm' && HRM_ROLES[hr];
  const name = admin ? 'Superadmin' : H ? H.user : role === 'hrm' ? 'Quản lý nhân sự' : 'Demo';
  const roleName = admin ? 'Super Admin' : H ? H.title : 'Organization Admin';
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
function tokenResponse(role, hr) {
  const now = Math.floor(Date.now() / 1000);
  const t = { access_token: 'mirror-' + role, refresh_token: 'mirror-refresh-' + role, token_type: 'bearer', expires_in: 86400, refresh_expires_in: 2592000, expires_at: now + 86400, refresh_expires_at: now + 2592000, user: meUser(role, hr) };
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
  const hr = role === 'hrm' ? hrmRole(req) : null;
  if (role === 'hrm' && !hr) return send(res, 401, { message: 'Vui lòng chọn vai trò Quản lý nhân sự' });
  if (p.endsWith('/auth/refresh') && m === 'POST') return send(res, 200, tokenResponse(role, hr));
  if (p.endsWith('/auth/me') && m === 'GET') return send(res, 200, meUser(role, hr));
  // Trang cá nhân gửi kèm x-hrm-mine: dữ liệu chỉ của chính người dùng (mã nhân viên của vai trò), theo luật của CBNV.
  const mine = !!hr && req.headers['x-hrm-mine'] === '1' && !!HRM_ROLES[hr].me;
  if (hr && !apiAllowed(hr, m, p, mine)) return send(res, 403, { success: false, message: `Vai trò ${HRM_ROLES[hr].title} không có quyền thực hiện thao tác này` });
  if (role === 'hrm' && !HRM_ALLOW.test(p)) {
    // HRM: không phát lại dữ liệu API đã ghi; dùng dữ liệu giả trong mock-hrm.mjs.
    const key = url.searchParams.get('object_key') || '';
    if (m === 'GET' && key.startsWith('mock/')) return send(res, 200, avatarSvg(key), 'image/svg+xml');
    if (m === 'GET' && /\/(snapshot|image|thumbnail|avatar|face-image|photo)/.test(p)) return send(res, 200, PLACEHOLDER, 'image/svg+xml');
    const body = m === 'GET' ? {} : await readBody(req);
    // phạm vi dữ liệu + mã người duyệt của vai trò (chỉ người đang đến lượt mới duyệt được đơn)
    const mock = hrmMock(m, p, url.searchParams, body, mine ? { self: HRM_ROLES[hr].me, actor: HRM_ROLES[hr].actor || null, admin: false } : { ...(HRM_ROLES[hr].scope || {}), actor: HRM_ROLES[hr].actor || null, admin: hr === 'admin' });
    if (mock !== undefined) return send(res, mock?.success === false && /phạm vi|không được giao|đã duyệt đơn này/.test(mock.message || '') ? 403 : 200, mock);
    return send(res, 200, m === 'GET' ? emptyList() : wrap({ ...body, ok: true }));
  }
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

const roleScript = (hr) => `<script>window.HRM_ROLE=${JSON.stringify(hrmClient(hr)).replace(/</g, '\\u003c')}</script>`;
// Trang thiết kế lại: gắn thông tin vai trò + rbac.js (dựng menu, tên người dùng theo vai trò) ngay sau menu trái.
const withRole = (html, hr) => html.replace('</head>', roleScript(hr) + '</head>').replace('</aside>', '</aside><script src="/redesign/rbac.js"></script>');
function serveStatic(req, res, url) {
  let rel = decodeURIComponent(url.pathname);
  if (rel.endsWith('/')) rel += 'index.html';
  const roots = selectedRole(req) === 'hrm' ? [PUB_HRM, PUB] : [PUB];
  let file = null;
  for (const root of roots) {
    const f = path.join(root, rel);
    if (!f.startsWith(root + path.sep)) return send(res, 403, 'forbidden', 'text/plain');
    if (fs.existsSync(f) && !fs.statSync(f).isDirectory()) { file = f; break; }
  }
  if (!file) {
    if (path.extname(rel)) return send(res, 404, 'not found', 'text/plain');
    file = path.join(roots[0], 'index.html'); // SPA fallback
  }
  if (file === path.join(PUB_HRM, 'index.html')) {
    // Bản build HRM chỉ gọi /auth/refresh khi có cờ auth_session: đánh dấu phiên giả trước khi app chạy.
    const boot = "<script>localStorage.setItem('auth_session','1');localStorage.removeItem('refresh_expires_at');localStorage.removeItem('expires_at');"
      // Dữ liệu giả của HRM chốt tại thời điểm demo (mock-hrm.mjs): đồng hồ trình duyệt bắt đầu từ mốc đó rồi chạy tiếp bình thường.
      + `(()=>{const R=Date,off=${DEMO_NOW}-R.now();function D(...a){if(!new.target)return new R(R.now()+off).toString();return a.length?new R(...a):new R(R.now()+off)}D.prototype=R.prototype;D.now=()=>R.now()+off;D.UTC=R.UTC;D.parse=R.parse;window.Date=D})();`
      // Khi app chuyển sang /login hoặc một trang đã thiết kế lại, tải trang mới từ server thay vì để app tự vẽ.
      + `const full=${JSON.stringify(['/login', '/chon-vai-tro', ...Object.keys(HRM_REDESIGN).filter(redesignFile)])};`
      + "for(const k of ['pushState','replaceState']){const f=history[k];history[k]=function(s,t,u){if(u!=null){const n=new URL(u,location.href);if(full.includes(n.pathname.replace(/\\/+$/,''))){location.assign(n.href);return}}return f.apply(this,arguments)}}</script>";
    // Kiểu thẻ chỉ số (giống trang Tổng quan) cho các ô số của app gốc.
    const skin = '<script src="/redesign/hrm-skin.js" defer></script>';
    return send(res, 200, withLive(fs.readFileSync(file, 'utf8').replace('<head>', '<head>' + roleScript(hrmRole(req)) + boot + skin)), 'text/html; charset=utf-8');
  }
  res.writeHead(200, { 'content-type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream', 'cache-control': rel.startsWith('/assets/') ? 'public, max-age=31536000' : 'no-cache' });
  if (LIVE && file.endsWith('.html')) return res.end(withLive(fs.readFileSync(file, 'utf8')));
  fs.createReadStream(file).pipe(res);
}

// ---------------- tự tải lại khi sửa code (npm run dev) ----------------
// Bật bằng tham số --live (npm run dev). Sửa file trong public/, public-hrm/ → trình duyệt tải lại;
// sửa server.mjs / mock-hrm.mjs → node --watch khởi động lại server, trình duyệt tự tải lại khi server lên.
const LIVE = process.argv.includes('--live') || process.env.MIRROR_LIVE === '1';
const liveClients = new Set();
const LIVE_SCRIPT = "<script>(()=>{let up=0;const es=new EventSource('/mirror/live');es.onopen=()=>{if(up++)location.reload();else console.info('[mirror] Tự tải lại: đã kết nối')};es.addEventListener('reload',e=>{console.info('[mirror] Có thay đổi:',e.data,'→ tải lại');location.reload()})})()</script>";
const withLive = (html) => (LIVE ? String(html).replace('</body>', LIVE_SCRIPT + '</body>') : html);
if (LIVE) {
  let timer;
  for (const dir of [PUB, PUB_HRM]) {
    fs.watch(dir, { recursive: true }, (_event, name) => {
      const file = path.relative(ROOT, path.join(dir, String(name)));
      clearTimeout(timer);
      timer = setTimeout(() => {
        console.log(`[tự tải lại] ${file} thay đổi → tải lại ${liveClients.size} trang`);
        for (const res of liveClients) res.write(`event: reload\ndata: ${file}\n\n`);
      }, 150);
    });
  }
  setInterval(() => { for (const res of liveClients) res.write(': ping\n\n'); }, 25000).unref();
}
function liveStream(req, res) {
  res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store', connection: 'keep-alive' });
  res.write('retry: 500\n\n');
  liveClients.add(res);
  req.on('close', () => liveClients.delete(res));
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  try {
    if (LIVE && url.pathname === '/mirror/live') return liveStream(req, res);
    if (url.pathname.startsWith('/api/')) return await api(req, res, url);
    const route = url.pathname.replace(/\/+$/, '') || '/';
    if (route === '/mirror/session' && req.method === 'POST') {
      const form = new URLSearchParams(await readText(req));
      const role = form.get('role'); const hr = form.get('hrm_role');
      if (!Object.hasOwn(home, role)) return send(res, 400, { message: 'Vai trò không hợp lệ' });
      if (role === 'hrm' && !Object.hasOwn(HRM_ROLES, hr)) return redirect(res, '/chon-vai-tro');
      res.setHeader('Set-Cookie', [`${cookieName}=${role}; Path=/; HttpOnly; SameSite=Strict`,
        role === 'hrm' ? `${hrmCookie}=${hr}; Path=/; HttpOnly; SameSite=Strict` : `${hrmCookie}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0`]);
      return redirect(res, roleHome(role, hr));
    }
    if (route === '/login' || route === '/admin/login' || route === '/login.html') {
      return send(res, 200, withLive(fs.readFileSync(path.join(PUB, 'login.html'), 'utf8')), 'text/html; charset=utf-8');
    }
    if (route === '/chon-vai-tro') {
      // Bước 2 sau khi chọn "Quản lý nhân sự" ở trang đầu: chọn 1 trong 4 vai trò.
      const cards = Object.entries(HRM_ROLES).map(([k, r]) => ({ k, group: r.group || null, title: r.title, scope: r.scopeName, desc: r.desc, user: r.user }));
      const html = fs.readFileSync(path.join(PUB, 'chon-vai-tro.html'), 'utf8').replace('/*ROLES*/[]', JSON.stringify(cards).replace(/</g, '\\u003c'));
      return send(res, 200, withLive(html), 'text/html; charset=utf-8');
    }
    if (!path.extname(route) || route === '/index.html') {
      const role = selectedRole(req);
      if (!role) return redirect(res, '/login');
      const hr = role === 'hrm' ? hrmRole(req) : null;
      if (role === 'hrm' && !hr) return redirect(res, '/chon-vai-tro');
      if (route === '/' || route === '/index.html') return redirect(res, roleHome(role, hr));
      if (role !== 'superadmin' && /^\/admin(?:\/|$)/.test(route)) return redirect(res, roleHome(role, hr));
      if (hr && !pageAllowed(hr, route, url)) return redirect(res, roleHome(role, hr));
      const redesign = role === 'hrm' && redesignFile(route);
      if (redesign) return send(res, 200, withLive(withRole(fs.readFileSync(redesign, 'utf8'), hr)), 'text/html; charset=utf-8');
    }
    return serveStatic(req, res, url);
  } catch (e) { console.error(e); send(res, 500, { success: false, message: String(e) }); }
});
server.on('upgrade', (_req, socket) => socket.destroy()); // websocket: không hỗ trợ trong bản mirror
server.listen(PORT, '127.0.0.1', () => console.log(`AIOC mirror đang chạy: http://localhost:${PORT}  (${Object.keys(cap).length} phản hồi API đã ghi, dữ liệu ghi lúc ${meta.captured})${LIVE ? '  [tự tải lại: bật]' : ''}`));
