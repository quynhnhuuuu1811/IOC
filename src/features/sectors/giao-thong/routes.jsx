// Bảng định tuyến độc lập cho lĩnh vực Giao thông thông minh (/giao-thong/*).
import { lazy } from 'react';

export const SECTOR_ID = 'giao-thong';

export const ROUTES = [
  { path: 'dashboard', title: 'Dashboard', load: () => import('./DashboardPage') },
  { path: 'monitoring', title: 'Giám Sát Trực Tiếp', load: () => import('./pages/MonitoringPage') },
  { path: 'playback', title: 'Phát lại', load: () => import('./pages/PlaybackPage') },
  { path: 'org/hierarchy', title: 'Cây tổ chức', load: () => import('./pages/HierarchyPage') },
  { path: 'org/floorplan', title: 'Sơ đồ mặt bằng', load: () => import('./pages/FloorplanPage') },
  { path: 'org/sop', title: 'Quản Lý Quy Trình Xử Lý Sự Cố', load: () => import('./pages/SopPage') },
  { path: 'org/sop/designer', title: 'Thiết kế quy trình', load: () => import('./pages/SopDesignerPage') },
  { path: 'events', title: 'Quản lý sự kiện', load: () => import('./pages/EventsPage') },
  { path: 'report', title: 'Báo cáo', load: () => import('./pages/ReportsPage') },
  { path: 'devices', title: 'Quản lý camera', load: () => import('./pages/DevicesPage') },
  { path: 'iot-devices', title: 'Quản lý thiết bị IoT', load: () => import('./pages/IotDevicesPage') },
  { path: 'iot-history', title: 'Lịch sử thiết bị IoT', load: () => import('./pages/IotHistoryPage') },
  { path: 'storage', title: 'Quản lý lưu trữ', load: () => import('./pages/StoragePage') },
  { path: 'system-logs', title: 'Nhật ký hệ thống', load: () => import('./pages/SystemLogsPage') },
  { path: 'tools', title: 'Công Cụ', load: () => import('./pages/ToolsPage') },
  { path: 'system', title: 'Quản Trị Hệ Thống', load: () => import('./pages/SystemPage') },
  { path: 'help', title: 'Trợ giúp', load: () => import('./pages/HelpPage') },
  { path: 'ai-modules/:code', title: 'Dịch vụ AI', load: () => import('./pages/AIModulePage') },
];

export const sectorRoutes = ROUTES.map((r) => {
  const Page = lazy(r.load);
  return { path: r.path, element: <Page /> };
});
