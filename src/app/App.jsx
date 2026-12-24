import { Suspense, lazy } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider, RequireRole, useAuth } from '@/lib/auth';
import { IS_DEMO, ROLES, SECTOR_PICKER } from '@/lib/session';
import { AppLayout } from '@/components/layout/AppLayout';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { PageLoader } from '@/components/ui/Spinner';
import { ALL_SECTORS, prefixSectorPath, readSector } from '@/features/dashboard/sectorChoice';
import { SECTOR_ROUTE_GROUPS } from '@/features/sectors';
import { orgRoutes, adminRoutes } from './routes';

const LoginPage = lazy(() => import('@/features/auth/LoginPage'));
const SectorPickerPage = lazy(() => import('@/features/dashboard/SectorPickerPage'));

function Home() {
  const { role } = useAuth();
  return <Navigate to={role ? ROLES[role].home : '/login'} replace />;
}

/**
 * Khi đang ở chế độ Demo và người dùng đang thuộc một lĩnh vực cụ thể (vd. y-te, sat-hach, nha-may),
 * mọi đường dẫn cũ không có tiền tố lĩnh vực (vd. /monitoring, /report, /ai-modules/face) sẽ tự động
 * điều hướng về đúng trang riêng của lĩnh vực đó (/<sectorId>/monitoring, /<sectorId>/report...).
 */
function SectorScopeGuard({ path, children }) {
  const { pathname, search } = useLocation();
  if (IS_DEMO && path !== 'dashboard') {
    const active = readSector();
    if (active && active !== ALL_SECTORS) {
      return <Navigate to={`${prefixSectorPath(active, pathname)}${search}`} replace />;
    }
  }
  return children;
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
            {/* Mỗi lĩnh vực có một cụm route, Dashboard và bộ trang riêng biệt hoàn toàn */}
            {IS_DEMO && SECTOR_ROUTE_GROUPS.map((s) => (
              <Route key={s.id} path={`/${s.id}`}>
                <Route index element={<Navigate to="dashboard" replace />} />
                {s.routes.map((r) => <Route key={r.path} path={r.path} element={r.element} />)}
                <Route path="*" element={<Navigate to={`/${s.id}/dashboard`} replace />} />
              </Route>
            ))}
            {/* Route tổ chức chung (chế độ tất cả lĩnh vực hoặc khi kết nối backend thật) */}
            {orgRoutes.map((r) => (
              <Route
                key={r.path}
                path={r.path}
                element={<SectorScopeGuard path={r.path}>{r.element}</SectorScopeGuard>}
              />
            ))}
          </Route>
          <Route path="*" element={<Home />} />
        </Routes>
      </Suspense>
    </AuthProvider>
  );
}
