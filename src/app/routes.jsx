import { lazy } from 'react';
import { useAuth } from '@/lib/auth';

const DashboardPage = lazy(() => import('@/features/dashboard/DashboardPage'));
const HrmDashboardPage = lazy(() => import('@/features/hrm/HrmDashboardPage'));
const HrmStaffDashboardPage = lazy(() => import('@/features/hrm/HrmStaffDashboardPage'));

function SmartDashboard() {
  const { isHrm, hrmRole } = useAuth();
  if (!isHrm) return <DashboardPage />;
  return hrmRole === 'staff' ? <HrmStaffDashboardPage /> : <HrmDashboardPage />;
}

/**
 * Bảng định tuyến. Mỗi mục: { path, title, legacy, load | element }
 * - load: import() của trang đã viết lại (lazy, tách chunk)
 * - element: phần tử dựng sẵn (vd. dashboard chọn theo vai trò)
 * - legacy: tên chunk trong legacy/public/assets để đối chiếu với bản gốc
 */
const ExamPage = lazy(() => import('@/features/exam/ExamPage'));

const ORG = [
  { path: 'dashboard', title: 'Dashboard', legacy: 'Dashboard', element: <SmartDashboard /> },
  { path: 'tong-quan-ca-nhan', title: 'Tổng quan cá nhân', legacy: 'StaffDashboard', load: () => import('@/features/hrm/HrmStaffDashboardPage') },
  { path: 'can-xu-ly', title: 'Cần xử lý', legacy: 'can-xu-ly', load: () => import('@/features/hrm/HrmTodoPage') },
  { path: 'cham-cong', title: 'Chấm công', legacy: 'FacePage', load: () => import('@/features/ai-modules/face/FacePage') },
  { path: 'bao-cao-tuan', title: 'Báo cáo tuần', legacy: 'WeeklyReport', load: () => import('@/features/hrm/WeeklyReportPage') },
  { path: 'cong-cua-toi', title: 'Công của tôi', legacy: 'ca-nhan', load: () => import('@/features/hrm/HrmPersonalPage') },
  { path: 'don-cong-tac', title: 'Đơn công tác', legacy: 'ca-nhan', load: () => import('@/features/hrm/HrmPersonalPage') },
  { path: 'don-nghi-phep', title: 'Đơn nghỉ phép', legacy: 'ca-nhan', load: () => import('@/features/hrm/HrmPersonalPage') },
  { path: 'sat-hach', title: 'Dashboard', legacy: 'Exam', Component: ExamPage },
  { path: 'sat-hach/dashboard', title: 'Dashboard', legacy: 'Exam', Component: ExamPage },
  { path: 'sat-hach/ky-thi', title: 'Quản lý kỳ thi', legacy: 'Exam', Component: ExamPage },
  { path: 'sat-hach/thi-sinh', title: 'Quản lý thí sinh', legacy: 'Exam', Component: ExamPage },
  { path: 'sat-hach/thi-sinh/:id', title: 'Chi tiết thí sinh', legacy: 'Exam', Component: ExamPage },
  { path: 'sat-hach/khu-vuc', title: 'Quản lý khu vực', legacy: 'Exam', Component: ExamPage },
  { path: 'sat-hach/giam-sat-truc-tiep', title: 'Giám sát trực tiếp', legacy: 'Exam', Component: ExamPage },
  { path: 'sat-hach/theo-doi', title: 'Lịch sử nhận diện', legacy: 'Exam', Component: ExamPage },
  { path: 'sat-hach/theo-doi-nhan-dien', title: 'Lịch sử nhận diện', legacy: 'Exam', Component: ExamPage },
  { path: 'sat-hach/hau-kiem', title: 'Hậu kiểm', legacy: 'Exam', Component: ExamPage },
  { path: 'sat-hach/hau-kiem/:id', title: 'Chi tiết hậu kiểm', legacy: 'Exam', Component: ExamPage },
  { path: 'sat-hach/thiet-bi-camera', title: 'Quản lý thiết bị camera', legacy: 'Exam', Component: ExamPage },
  { path: 'sat-hach/thiet-bi-camera/them-moi', title: 'Thêm mới camera', legacy: 'Exam', Component: ExamPage },
  { path: 'sat-hach/thiet-bi-camera/:id', title: 'Chi tiết camera', legacy: 'Exam', Component: ExamPage },
  { path: 'sat-hach/bao-cao', title: 'Báo cáo thống kê', legacy: 'Exam', Component: ExamPage },
  { path: 'sat-hach/nhat-ky-he-thong', title: 'Nhật ký hệ thống', legacy: 'Exam', Component: ExamPage },
  { path: 'sat-hach/*', title: 'Quản lý sát hạch', legacy: 'Exam', Component: ExamPage },
  { path: 'monitoring', title: 'Giám Sát Trực Tiếp', legacy: 'LiveMonitoring', load: () => import('@/features/monitoring/LiveMonitoringPage') },
  { path: 'playback', title: 'Phát lại', legacy: 'Playback', load: () => import('@/features/playback/PlaybackPage') },
  { path: 'org/hierarchy', title: 'Cây tổ chức', legacy: 'HierarchyPage', load: () => import('@/features/org/HierarchyPage') },
  { path: 'org/floorplan', title: 'Sơ đồ mặt bằng', legacy: 'FloorplanDrawingPage', load: () => import('@/features/floorplan/FloorplanPage') },
  { path: 'org/sop', title: 'Xử lý cảnh báo', legacy: 'SopListPage', load: () => import('@/features/sop/SopPage') },
  { path: 'org/sop/designer', title: 'Thiết kế quy trình', legacy: 'SopDesignerPage', load: () => import('@/features/sop/SopDesignerPage') },
  { path: 'events', title: 'Quản lý sự kiện', legacy: 'Events', load: () => import('@/features/events/EventsPage') },
  { path: 'report', title: 'Báo cáo', legacy: 'Reports', load: () => import('@/features/reports/ReportsPage') },
  { path: 'devices', title: 'Quản lý camera', legacy: 'Devices', load: () => import('@/features/devices/DevicesPage') },
  { path: 'iot-devices', title: 'Quản lý thiết bị IoT', legacy: 'IotDevices', load: () => import('@/features/iot/IotDevicesPage') },
  { path: 'iot-history', title: 'Lịch sử thiết bị IoT', legacy: 'IotHistory', load: () => import('@/features/iot/IotHistoryPage') },
  { path: 'storage', title: 'Quản Lý Lưu Trữ', legacy: 'Storage', load: () => import('@/features/storage/StoragePage') },
  { path: 'system-logs', title: 'Nhật ký hệ thống', legacy: 'OrganizationSystemLogs', load: () => import('@/features/system-logs/SystemLogsPage') },
  { path: 'tools', title: 'Công Cụ', legacy: 'Tools', load: () => import('@/features/tools/ToolsPage') },
  { path: 'system', title: 'Quản Trị Hệ Thống', legacy: 'System', load: () => import('@/features/system/SystemPage') },
  { path: 'help', title: 'Trợ giúp', legacy: 'Help', load: () => import('@/features/help/HelpPage') },
  { path: 'ai-modules/:code', title: 'Dịch vụ AI', legacy: 'AIModuleDetail', load: () => import('@/features/ai-modules/AIModulePage') },
];

const ADMIN = [
  { path: 'overview', title: 'Tổng quan', legacy: 'AdminOverview', load: () => import('@/features/admin/AdminOverview') },
  { path: 'performance', title: 'Hiệu năng', legacy: 'AdminPerformance', load: () => import('@/features/admin/AdminPerformance') },
  { path: 'organizations', title: 'Tổ chức', legacy: 'AdminCompanies', load: () => import('@/features/admin/AdminCompanies') },
  { path: 'hierarchy', title: 'Cây tổ chức', legacy: 'HierarchyPage', load: () => import('@/features/org/HierarchyPage') },
  { path: 'users', title: 'Người dùng', legacy: 'AdminUsers', load: () => import('@/features/admin/AdminUsers') },
  { path: 'roles', title: 'Vai trò', legacy: 'AdminRoles', load: () => import('@/features/admin/AdminRoles') },
  { path: 'licenses', title: 'Giấy phép', legacy: 'AdminLicenses', load: () => import('@/features/admin/AdminLicenses') },
  { path: 'features', title: 'Tính năng', legacy: 'AdminFeatures', load: () => import('@/features/admin/AdminFeatures') },
  { path: 'devices', title: 'Thiết bị', legacy: 'AdminDevices', load: () => import('@/features/admin/AdminDevices') },
  { path: 'edge-nodes', title: 'Edge node', legacy: 'AdminEdgeNodes', load: () => import('@/features/admin/AdminEdgeNodes') },
  { path: 'faceid-api-keys', title: 'FaceID API key', legacy: 'AdminFaceIdApiKeys', load: () => import('@/features/admin/AdminFaceIdApiKeys') },
  { path: 'menus', title: 'Quản lý menu', legacy: 'AdminMenuManagement', load: () => import('@/features/admin/AdminMenuManagement') },
  { path: 'system-config', title: 'Cấu hình hệ thống', legacy: 'AdminSystemConfig', load: () => import('@/features/admin/AdminSystemConfig') },
  { path: 'system-logs', title: 'Nhật ký hệ thống', legacy: 'AdminSystemLogs', load: () => import('@/features/admin/AdminSystemLogs') },
  { path: 'changelog', title: 'Nhật ký thay đổi', legacy: 'AdminChangelog', load: () => import('@/features/admin/AdminChangelog') },
  { path: 'profile', title: 'Hồ sơ', legacy: 'AdminProfile', load: () => import('@/features/admin/AdminProfile') },
];

const toRoute = (r) => {
  if (r.element) return { path: r.path, element: r.element };
  if (r.Component) { const Page = r.Component; return { path: r.path, element: <Page /> }; }
  const Page = lazy(r.load);
  return { path: r.path, element: <Page /> };
};

export const orgRoutes = ORG.map(toRoute);
export const adminRoutes = ADMIN.map(toRoute);
export const ROUTE_TABLE = { ORG, ADMIN };
