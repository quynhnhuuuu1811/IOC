import { http, HttpResponse } from 'msw';
import { lookup, itemFromList, mutate, emptyList, recorded } from './store';
import { hierarchyWrite } from './hierarchyStore';
import { hrmMock, avatarSvg, hrmOrg, hrmEmployee } from './hrmMock';
import { getRole } from '@/lib/session';
import { getHrmRole, HRM_ROLES, hrmApiAllowed, hrmScopeFor } from '@/lib/hrmRoles';

const PLACEHOLDER = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360"><rect width="640" height="360" fill="#1e293b"/><g fill="none" stroke="#64748b" stroke-width="8"><rect x="250" y="120" width="140" height="110" rx="14"/><circle cx="320" cy="175" r="28"/></g><text x="320" y="285" fill="#94a3b8" font-family="sans-serif" font-size="22" text-anchor="middle">Ảnh minh họa (bản mirror)</text></svg>`;

/** Hồ sơ người dùng giả theo vai trò đã chọn ở màn đăng nhập. */
export function meUser(role) {
  if (role === 'hrm') {
    const hr = getHrmRole() || 'admin';
    const R = HRM_ROLES[hr];
    const emp = R?.me ? hrmEmployee(R.me) : null;
    return {
      id: 2,
      organization_id: hrmOrg.id,
      active_organization_id: hrmOrg.id,
      organization_name: hrmOrg.name,
      company_name: hrmOrg.name,
      organizations: [{ id: hrmOrg.id, name: hrmOrg.name, code: 'cong-ty-demo' }],
      username: hr,
      keycloak_username: hr,
      full_name: R?.user || 'Quản trị viên',
      display_name: R?.user || 'Quản trị viên',
      keycloak_email: `${hr}@hrm.example.test`,
      role_code: hr.toUpperCase(),
      role_name: R?.title || 'HRM',
      roles: [hr.toUpperCase()],
      hrm_role: hr,
      employee_code: emp?.code ?? null,
      department_name: emp?.department_name ?? null,
      scope_name: R?.scopeName ?? '',
      is_system_admin: false,
      is_admin: hr === 'admin',
      is_company_admin: hr === 'admin',
      is_organization_admin: hr === 'admin',
      scope: R?.scope ?? { unrestricted: true },
    };
  }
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

    // Ảnh avatar / chấm công giả cho HRM
    if (p === '/api/v1/snapshot/image' && m === 'GET' && url.searchParams.get('object_key')?.startsWith('mock/')) {
      return new HttpResponse(avatarSvg(url.searchParams.get('object_key')), { headers: { 'Content-Type': 'image/svg+xml' } });
    }
    if (/\/(snapshot|image|thumbnail|avatar|face-image|photo|logo|favicon|login-background)/.test(p) && m === 'GET') {
      return new HttpResponse(PLACEHOLDER, { headers: { 'Content-Type': 'image/svg+xml' } });
    }
    if (/\/stream-proxy\//.test(p)) return json({ success: false, message: 'Bản mirror không có luồng video thật' }, 404);

    // Nhánh API giả riêng cho vai trò Quản lý nhân sự (HRM)
    if (role === 'hrm') {
      const hr = getHrmRole();
      if (!hr) return json({ message: 'Vui lòng chọn vai trò HRM' }, 401);
      const mine = url.searchParams.get('mine') === '1' || url.searchParams.get('mine') === 'true';
      if (!hrmApiAllowed(hr, m, p, mine)) {
        return json({ success: false, message: 'Vai trò hiện tại không có quyền thực hiện thao tác này' }, 403);
      }
      if (m === 'GET' && /\/ai-modules\/by-code\/face$/i.test(p)) {
        return json({ id: 'face-hrm', code: 'FACE', name: 'Chấm công khuôn mặt', is_active: true, company_is_enabled: true });
      }
      let body = {};
      if (m !== 'GET') {
        try { body = await request.json(); } catch { /* không có body */ }
      }
      const res = hrmMock(m, p, url.searchParams, body, hrmScopeFor(hr, mine));
      if (res !== undefined) return json(structuredClone(res));
      return json(emptyList());
    }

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
    const hw = hierarchyWrite(m, p, body);
    if (hw !== undefined) return json(hw);
    return json(mutate(m, p, body));
  }),
];
