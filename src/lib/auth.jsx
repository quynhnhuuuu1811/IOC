import { createContext, useContext, useEffect } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { useApi, api } from './api';
import { getRole, setRole, ROLES } from './session';
import { PageLoader } from '@/components/ui/Spinner';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const role = getRole();
  const me = useApi(role ? '/user-management/auth/me' : null, undefined, { staleTime: Infinity, retry: false });
  const navigate = useNavigate();
  const qc = useQueryClient();

  useEffect(() => {
    const onUnauthorized = () => { setRole(null); qc.clear(); navigate('/login', { replace: true }); };
    window.addEventListener('auth:unauthorized', onUnauthorized);
    return () => window.removeEventListener('auth:unauthorized', onUnauthorized);
  }, [navigate, qc]);

  const value = {
    role,
    user: me.data,
    isLoading: me.isLoading,
    isSuperAdmin: role === 'superadmin',
    organizationId: me.data?.active_organization_id ?? me.data?.organization_id,
    login(r, target) { setRole(r); qc.clear(); navigate(target || ROLES[r].home, { replace: true }); },
    async logout() { await api.post('/user-management/auth/logout').catch(() => {}); setRole(null); qc.clear(); navigate('/login', { replace: true }); },
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);

/** Chặn trang theo vai trò. `admin` = chỉ Superadmin, `org` = chỉ vai trò tổ chức. */
export function RequireRole({ area, children }) {
  const { role, isLoading } = useAuth();
  const loc = useLocation();
  if (!role) return <Navigate to="/login" replace state={{ from: loc }} />;
  if (isLoading) return <PageLoader />;
  if (area === 'admin' && role !== 'superadmin') return <Navigate to={ROLES[role].home} replace />;
  if (area === 'org' && role === 'superadmin') return <Navigate to={ROLES.superadmin.home} replace />;
  return children;
}
