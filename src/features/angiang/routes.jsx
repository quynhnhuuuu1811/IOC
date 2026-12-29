import { lazy } from 'react';
import { Navigate, Route } from 'react-router-dom';
import { BASE } from './nav';

const Layout = lazy(() => import('./Layout'));
const named = (load, k) => lazy(() => load().then((m) => ({ default: m[k] })));
const cz = () => import('./pages/CrowdZone');
const PAGES = {
  dashboard: lazy(() => import('./pages/Dashboard')), monitoring: lazy(() => import('./pages/Monitoring')), playback: lazy(() => import('./pages/Playback')), 'org/staff': lazy(() => import('./pages/Staff')), 'org/hierarchy': lazy(() => import('./pages/Hierarchy')), report: lazy(() => import('./pages/Report')), events: lazy(() => import('./pages/Events')), trace: lazy(() => import('./pages/Relations')),
  'ai-modules/crowd_detection': named(cz, 'Crowd'), 'ai-modules/zone': named(cz, 'Zone'), 'ai-modules/face': lazy(() => import('./pages/Face')), 'ai-modules/plate': lazy(() => import('./pages/Plate')),
  devices: lazy(() => import('./pages/Devices')), storage: lazy(() => import('./pages/Storage')), 'system-logs': lazy(() => import('./pages/SystemLogs')), tools: lazy(() => import('./pages/Tools')), system: lazy(() => import('./pages/System')), help: lazy(() => import('./pages/Help')),
};

/** Toàn bộ route của module An Giang; guard là thẻ bọc kiểm tra vai trò. */
export const anGiangRoutes = (guard) => (
  <Route path={BASE} element={guard(<Layout />)}>
    <Route index element={<Navigate to={`${BASE}/dashboard`} replace />} />
    {Object.entries(PAGES).map(([path, Page]) => <Route key={path} path={path} element={<Page />} />)}
    <Route path="org/relations" element={<Navigate to={`${BASE}/trace`} replace />} />
    <Route path="*" element={<Navigate to={`${BASE}/dashboard`} replace />} />
  </Route>
);
