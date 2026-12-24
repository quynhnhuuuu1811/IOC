import { http, HttpResponse } from 'msw';
import { lookup, itemFromList, mutate, emptyList, recorded } from './store';
import { hierarchyWrite } from './hierarchyStore';
import { examMockResponse } from './examMock';
import { getRole } from '@/lib/session';

const PLACEHOLDER = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360"><rect width="640" height="360" fill="#1e293b"/><g fill="none" stroke="#64748b" stroke-width="8"><rect x="250" y="120" width="140" height="110" rx="14"/><circle cx="320" cy="175" r="28"/></g><text x="320" y="285" fill="#94a3b8" font-family="sans-serif" font-size="22" text-anchor="middle">Ảnh minh họa (bản mirror)</text></svg>`;

/** Hồ sơ người dùng giả theo vai trò đã chọn ở màn đăng nhập. */
export function meUser(role) {
  const base = recorded('/api/v1/user-management/auth/me') ?? {};
  const admin = role === 'superadmin';
  const code = admin ? 'SUPER_ADMIN' : 'ORG_ADMIN';
  const name = admin ? 'Superadmin' : 'Demo';
  const roleName = admin ? 'Super Admin' : 'Organization Admin';
  return {
    ...base, id: admin ? 1 : base.id, username: role, keycloak_username: role,
    full_name: name, display_name: name, keycloak_email: `${role}@example.test`,
    role_code: code, role_name: roleName, roles: [code], role_details: [{ code, name: roleName }],
    is_system_admin: admin, is_admin: admin, is_superadmin: admin,
    is_company_admin: !admin, is_organization_admin: !admin,
    scope: { ...base.scope, unrestricted: admin },
  };
}

const json = (body, status = 200) => HttpResponse.json(body, { status });
const BASE_PREFIX = (import.meta.env?.BASE_URL || '/').replace(/\/+$/, '');
const stripBase = (pathname) => (BASE_PREFIX && pathname.startsWith(BASE_PREFIX + '/') ? pathname.slice(BASE_PREFIX.length) : pathname);

/**
 * Bộ xử lý API giả chạy trực tiếp trong trình duyệt (dùng chung cho cả MSW lẫn fallback trực tiếp trong api.js
 * để tránh hoàn toàn lỗi "API chưa sẵn sàng (nhận phản hồi HTML)" khi Service Worker bị ngủ, reload cứng hoặc mất scope).
 */
export function resolveMockApi(method, rawPathname, searchParams = new URLSearchParams(), body = {}) {
  let p = stripBase(rawPathname);
  const m = String(method || 'GET').toUpperCase();
  if (m === 'GET' && /^\/api\/v1\/organization-(business|features)\/me$/.test(p)) p = p.replace(/\/me$/, '/112');
  const role = getRole();

  if (p.endsWith('/auth/logout')) return { status: 200, body: { success: true } };
  if (!role) return { status: 401, body: { message: 'Vui lòng chọn vai trò' } };
  if (role !== 'superadmin' && /^\/api\/v1\/(?:user-management\/)?admin(?:\/|$)/.test(p)) {
    return { status: 403, body: { message: 'Chỉ dành cho Superadmin' } };
  }
  if (p.endsWith('/auth/me') && m === 'GET') return { status: 200, body: meUser(role) };

  const examHit = examMockResponse(m, p, searchParams, body);
  if (examHit !== undefined) {
    if (examHit?.__svg != null) return { status: 200, svg: examHit.__svg };
    return { status: 200, body: structuredClone(examHit) };
  }

  if (/\/(snapshot|image|thumbnail|avatar|face-image|photo|logo|favicon|login-background)/.test(p) && m === 'GET') {
    return { status: 200, svg: PLACEHOLDER };
  }
  if (/\/stream-proxy\//.test(p)) return { status: 404, body: { success: false, message: 'Bản mirror không có luồng video thật' } };

  if (m === 'GET') {
    const hit = lookup(p, searchParams);
    // structuredClone: tránh để component sửa trực tiếp dữ liệu trong kho
    if (hit) return { status: hit.s && hit.s < 400 ? hit.s : 200, body: structuredClone(hit.body) };
    const it = itemFromList(p);
    if (it) return { status: 200, body: { success: true, data: structuredClone(it) } };
    return { status: 200, body: emptyList() };
  }
  const hw = hierarchyWrite(m, p, body);
  if (hw !== undefined) return { status: 200, body: hw };
  return { status: 200, body: mutate(m, p, body) };
}

export const handlers = [
  http.all(`${BASE_PREFIX}/api/*`, async ({ request }) => {
    const url = new URL(request.url);
    const m = request.method;
    let body = {};
    if (m !== 'GET') {
      try { body = await request.json(); } catch { /* không có body */ }
    }
    const res = resolveMockApi(m, url.pathname, url.searchParams, body);
    if (res.svg != null) {
      return new HttpResponse(res.svg, { status: res.status, headers: { 'Content-Type': 'image/svg+xml' } });
    }
    return json(res.body, res.status);
  }),
];
