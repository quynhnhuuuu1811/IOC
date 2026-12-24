import { Suspense, lazy } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, RequireRole, useAuth } from '@/lib/auth';
import { IS_DEMO, ROLES, SECTOR_PICKER } from '@/lib/session';
import { AppLayout } from '@/components/layout/AppLayout';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { PageLoader } from '@/components/ui/Spinner';
import { orgRoutes, adminRoutes } from './routes';

const LoginPage = lazy(() => import('@/features/auth/LoginPage'));
const SectorPickerPage = lazy(() => import('@/features/dashboard/SectorPickerPage'));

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
          {IS_DEMO && <Route path={SECTOR_PICKER} element={<RequireRole area="org"><SectorPickerPage /></RequireRole>} />}
          <Route path="/admin" element={<RequireRole area="admin"><AdminLayout /></RequireRole>}>
            <Route index element={<Navigate to="overview" replace />} />
            <Route path="companies" element={<Navigate to="/admin/organizations" replace />} />
            {adminRoutes.map((r) => <Route key={r.path} {...r} />)}
          </Route>
          <Route element={<RequireRole area="org"><AppLayout /></RequireRole>}>
            {orgRoutes.map((r) => <Route key={r.path} {...r} />)}
          </Route>
          <Route path="*" element={<Home />} />
        </Routes>
      </Suspense>
    </AuthProvider>
  );
}
