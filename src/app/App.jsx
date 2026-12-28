import { Suspense, lazy } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, RequireRole, useAuth } from '@/lib/auth';
import { buildHrmNav } from '@/lib/hrmRoles';
import { AppLayout } from '@/components/layout/AppLayout';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { PageLoader } from '@/components/ui/Spinner';
import { ORG_NAV } from './navigation';
import { orgRoutes, adminRoutes } from './routes';
import { anGiangRoutes } from '@/features/angiang/routes';

const LoginPage = lazy(() => import('@/features/auth/LoginPage'));
const ChooseRolePage = lazy(() => import('@/features/hrm/ChooseRolePage'));

function Home() {
  const { role, home } = useAuth();
  return <Navigate to={role ? home : '/login'} replace />;
}

function OrgShell() {
  const { isHrm, hrmRole } = useAuth();
  return <AppLayout nav={isHrm ? buildHrmNav(hrmRole) : ORG_NAV} />;
}

export default function App() {
  return (
    <AuthProvider>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/chon-vai-tro" element={<ChooseRolePage />} />
          <Route path="/admin/login" element={<Navigate to="/login" replace />} />
          <Route path="/admin" element={<RequireRole area="admin"><AdminLayout /></RequireRole>}>
            <Route index element={<Navigate to="overview" replace />} />
            <Route path="companies" element={<Navigate to="/admin/organizations" replace />} />
            {adminRoutes.map((r) => <Route key={r.path} {...r} />)}
          </Route>
          <Route element={<RequireRole area="org"><OrgShell /></RequireRole>}>
            {orgRoutes.map((r) => <Route key={r.path} {...r} />)}
          </Route>
          {anGiangRoutes((el) => <RequireRole area="angiang">{el}</RequireRole>)}
          <Route path="*" element={<Home />} />
        </Routes>
      </Suspense>
    </AuthProvider>
  );
}
