// Truy vấn dữ liệu dùng chung giữa các tab (cùng khóa TanStack Query → dùng lại cache).
import { useApi, listOf } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { LIST_PARAMS } from './lib';

export const P = {
  orgs: '/user-management/organizations',
  depts: '/user-management/departments',
  users: '/user-management/users',
  roles: '/user-management/roles',
};

export function useOrgId() {
  const { organizationId } = useAuth();
  return organizationId ?? 112;
}

export function useOrgs() {
  const q = useApi(P.orgs, { ...LIST_PARAMS });
  return { ...q, items: listOf(q.data) };
}
export function useDepartments(orgId) {
  const q = useApi(orgId ? P.depts : null, { organization_id: orgId, ...LIST_PARAMS });
  return { ...q, items: listOf(q.data) };
}
export function useUsers(orgId) {
  const q = useApi(P.users, { ...LIST_PARAMS, organization_id: orgId });
  return { ...q, items: listOf(q.data) };
}
export function useRoles(orgId) {
  const q = useApi(P.roles, { ...LIST_PARAMS, organization_id: orgId, exact_org: true });
  return { ...q, items: listOf(q.data) };
}

/** Thông điệp lỗi từ ApiError (detail/message) */
export const errMsg = (e, fallback) => {
  const d = e?.body?.detail;
  if (typeof d === 'string') return d;
  if (Array.isArray(d)) return d.map((x) => x?.msg).filter(Boolean).join('; ') || fallback;
  return e?.body?.message || fallback;
};
