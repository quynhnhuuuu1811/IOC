import { Suspense, lazy } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, RequireRole, useAuth } from '@/lib/auth';
import { ROLES } from '@/lib/session';
import { AppLayout } from '@/components/layout/AppLayout';
import { PageLoader } from '@/components/ui/Spinner';
import { ORG_NAV, ADMIN_NAV } from './navigation';
import { orgRoutes, adminRoutes } from './routes';

const LoginPage = lazy(() => import('@/features/auth/LoginPage'));

function Home() {
  const { role } = useAuth();
  return <Navigate to={role ? ROLES[role].home : '/login'} replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/admin/login" element={<Navigate to="/login" replace />} />
          <Route path="/admin" element={<RequireRole area="admin"><AppLayout nav={ADMIN_NAV} admin /></RequireRole>}>
            <Route index element={<Navigate to="overview" replace />} />
            {adminRoutes.map((r) => <Route key={r.path} {...r} />)}
          </Route>
          <Route element={<RequireRole area="org"><AppLayout nav={ORG_NAV} /></RequireRole>}>
            {orgRoutes.map((r) => <Route key={r.path} {...r} />)}
          </Route>
          <Route path="*" element={<Home />} />
        </Routes>
      </Suspense>
    </AuthProvider>
  );
}
