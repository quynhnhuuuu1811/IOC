import { createContext, useContext, useEffect } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { useApi, api } from './api';
import { getRole, setRole, ROLES } from './session';
import { getHrmRole, setHrmRole, HRM_ROLES } from './hrmRoles';
import { PageLoader } from '@/components/ui/Spinner';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const role = getRole();
  const hrmRole = role === 'hrm' ? getHrmRole() : null;
  const hrmProfile = hrmRole ? HRM_ROLES[hrmRole] : null;
  const readyForMe = !!role && role !== 'angiang' && (role !== 'hrm' || !!hrmRole);
  const me = useApi(readyForMe ? '/user-management/auth/me' : null, undefined, { staleTime: Infinity, retry: false });
  const navigate = useNavigate();
  const qc = useQueryClient();

  useEffect(() => {
    const onUnauthorized = () => { setRole(null); qc.clear(); navigate('/login', { replace: true }); };
    window.addEventListener('auth:unauthorized', onUnauthorized);
    return () => window.removeEventListener('auth:unauthorized', onUnauthorized);
  }, [navigate, qc]);

  const homeOf = (r, hr) => (r === 'hrm' ? HRM_ROLES[hr]?.home ?? '/chon-vai-tro' : ROLES[r]?.home ?? '/login');

  const value = {
    role,
    hrmRole,
    hrmProfile,
    user: me.data,
    isLoading: readyForMe && me.isLoading,
    isSuperAdmin: role === 'superadmin',
    isHrm: role === 'hrm',
    home: homeOf(role, hrmRole),
    organizationId: me.data?.active_organization_id ?? me.data?.organization_id,
    login(r, target) {
      setRole(r);
      qc.clear();
      navigate(target || (r === 'hrm' ? '/chon-vai-tro' : ROLES[r].home), { replace: true });
    },
    selectHrmRole(hr) {
      setRole('hrm');
      setHrmRole(hr);
      qc.clear();
      navigate(HRM_ROLES[hr]?.home ?? '/dashboard', { replace: true });
    },
    async logout() {
      await api.post('/user-management/auth/logout').catch(() => {});
      setRole(null);
      qc.clear();
      navigate('/login', { replace: true });
    },
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);

/** Chặn trang theo vai trò. `admin` = chỉ Superadmin, `org` = vai trò tổ chức (Demo hoặc HRM đã chọn vai trò), `angiang` = module An Giang. */
export function RequireRole({ area, children }) {
  const { role, hrmRole, home, isLoading } = useAuth();
  const loc = useLocation();
  if (!role) return <Navigate to="/login" replace state={{ from: loc }} />;
  if (role === 'hrm' && !hrmRole) return <Navigate to="/chon-vai-tro" replace />;
  if (isLoading) return <PageLoader />;
  if ((area === 'angiang') !== (role === 'angiang')) return <Navigate to={home} replace />;
  if (area === 'admin' && role !== 'superadmin') return <Navigate to={home} replace />;
  if (area === 'org' && role === 'superadmin') return <Navigate to={ROLES.superadmin.home} replace />;
  return children;
}
