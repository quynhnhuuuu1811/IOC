import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getRole } from './session';
import { getHrmRole, HRM_ROLES, hrmApiAllowed, hrmScopeFor } from './hrmRoles';
import { hrmMock, hrmOrg, hrmEmployee } from '@/mocks/hrmMock';

export class ApiError extends Error {
  constructor(status, body) { super(body?.message || `HTTP ${status}`); this.status = status; this.body = body; }
}

const qs = (params) => {
  if (!params) return '';
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== '') sp.set(k, String(v));
  const s = sp.toString();
  return s ? `?${s}` : '';
};

export const BASE = import.meta.env?.BASE_URL || '/';
export const assetUrl = (p) => `${BASE}${String(p || '').replace(/^\/+/, '')}`;

function buildHrmMeUser(hr) {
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

/** Xử lý trực tiếp API giả HRM trong bộ nhớ — đảm bảo 100% trang HRM luôn có dữ liệu đồng bộ kể cả khi Service Worker ngủ/HMR. */
function hrmDirectRequest(method, path, { params, body } = {}) {
  const qIdx = path.indexOf('?');
  const rawPath = qIdx >= 0 ? path.slice(0, qIdx) : path;
  const cleanPath = `/api/v1${rawPath.startsWith('/') ? rawPath : `/${rawPath}`}`;
  const sp = new URLSearchParams(qIdx >= 0 ? path.slice(qIdx + 1) : '');
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== null && v !== '') sp.set(k, String(v));
    }
  }
  const m = String(method || 'GET').toUpperCase();
  if (cleanPath.endsWith('/auth/logout')) return { success: true };
  if (cleanPath.endsWith('/auth/me') && m === 'GET') return buildHrmMeUser(getHrmRole() || 'admin');
  const hr = getHrmRole();
  if (!hr) {
    window.dispatchEvent(new Event('auth:unauthorized'));
    throw new ApiError(401, { message: 'Vui lòng chọn vai trò HRM' });
  }
  const mine = sp.get('mine') === '1' || sp.get('mine') === 'true';
  if (!hrmApiAllowed(hr, m, cleanPath, mine)) {
    throw new ApiError(403, { success: false, message: 'Vai trò hiện tại không có quyền thực hiện thao tác này' });
  }
  if (m === 'GET' && /\/ai-modules\/by-code\/face$/i.test(cleanPath)) {
    return { id: 'face-hrm', code: 'FACE', name: 'Chấm công khuôn mặt', is_active: true, company_is_enabled: true };
  }
  const res = hrmMock(m, cleanPath, sp, body ?? {}, hrmScopeFor(hr, mine));
  if (res !== undefined) return structuredClone(res);
  return { success: true, data: [], items: [], total: 0 };
}

export async function request(method, path, { params, body } = {}) {
  if (import.meta.env?.VITE_ENABLE_MOCKS !== 'false' && typeof window !== 'undefined' && getRole() === 'hrm') {
    return hrmDirectRequest(method, path, { params, body });
  }
  const res = await fetch(`${BASE}api/v1${path}${qs(params)}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const ct = res.headers.get('content-type') || '';
  const data = ct.includes('json') ? await res.json() : await res.text();
  if (!res.ok) {
    if (res.status === 401) window.dispatchEvent(new Event('auth:unauthorized'));
    throw new ApiError(res.status, data);
  }
  if (ct.includes('text/html')) {
    throw new ApiError(503, { message: 'API chưa sẵn sàng (nhận phản hồi HTML)' });
  }
  return data;
}

export const api = {
  get: (path, params) => request('GET', path, { params }),
  post: (path, body) => request('POST', path, { body }),
  put: (path, body) => request('PUT', path, { body }),
  patch: (path, body) => request('PATCH', path, { body }),
  del: (path) => request('DELETE', path),
};

/** Lấy phần dữ liệu chính khỏi phong bì phản hồi ({ success, data }) */
export const unwrap = (b) => (b && typeof b === 'object' && !Array.isArray(b) && 'data' in b ? b.data : b);
/** Lấy mảng chính trong phản hồi dạng danh sách */
export const listOf = (b) => {
  const d = unwrap(b);
  if (Array.isArray(d)) return d;
  for (const k of ['items', 'results', 'rows', 'records', 'list', 'data']) if (Array.isArray(d?.[k])) return d[k];
  return [];
};
export const totalOf = (b) => b?.total ?? b?.data?.total ?? b?.pagination?.total ?? listOf(b).length;

/** GET có cache theo TanStack Query. key = [path, params, roleKey] để đổi vai trò không dính cache cũ. */
export function useApi(path, params, options = {}) {
  const roleKey = typeof window !== 'undefined' ? `${getRole() || ''}:${getHrmRole() || ''}` : '';
  return useQuery({ queryKey: [path, params ?? {}, roleKey], queryFn: () => api.get(path, params), enabled: !!path, ...options });
}

/** Ghi dữ liệu rồi làm mới các truy vấn có tiền tố `invalidate` */
export function useApiMutation(method, pathOrFn, { invalidate = [], ...options } = {}) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars) => {
      const path = typeof pathOrFn === 'function' ? pathOrFn(vars) : pathOrFn;
      return request(method, path, { body: vars?.body ?? (method === 'DELETE' ? undefined : vars) });
    },
    onSuccess: (...a) => {
      for (const prefix of invalidate) qc.invalidateQueries({ predicate: (q) => String(q.queryKey[0]).startsWith(prefix) });
      options.onSuccess?.(...a);
    },
    ...options,
  });
}
