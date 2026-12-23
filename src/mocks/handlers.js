import { http, HttpResponse } from 'msw';
import { lookup, itemFromList, mutate, emptyList, recorded } from './store';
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

export const handlers = [
  http.all(`${BASE_PREFIX}/api/*`, async ({ request }) => {
    const url = new URL(request.url);
    const p = stripBase(url.pathname);
    const m = request.method;
    const role = getRole();

    if (p.endsWith('/auth/logout')) return json({ success: true });
    if (!role) return json({ message: 'Vui lòng chọn vai trò' }, 401);
    if (role !== 'superadmin' && /^\/api\/v1\/(?:user-management\/)?admin(?:\/|$)/.test(p)) {
      return json({ message: 'Chỉ dành cho Superadmin' }, 403);
    }
    if (p.endsWith('/auth/me') && m === 'GET') return json(meUser(role));
    if (/\/(snapshot|image|thumbnail|avatar|face-image|photo|logo|favicon|login-background)/.test(p) && m === 'GET') {
      return new HttpResponse(PLACEHOLDER, { headers: { 'Content-Type': 'image/svg+xml' } });
    }
    if (/\/stream-proxy\//.test(p)) return json({ success: false, message: 'Bản mirror không có luồng video thật' }, 404);

    if (m === 'GET') {
      const hit = lookup(p, url.searchParams);
      // structuredClone: tránh để component sửa trực tiếp dữ liệu trong kho
      if (hit) return json(structuredClone(hit.body), hit.s && hit.s < 400 ? hit.s : 200);
      const it = itemFromList(p);
      if (it) return json({ success: true, data: structuredClone(it) });
      return json(emptyList());
    }
    let body = {};
    try { body = await request.json(); } catch { /* không có body */ }
    return json(mutate(m, p, body));
  }),
];
