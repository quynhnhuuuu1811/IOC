import {
  LayoutDashboard, CalendarDays, Users, MapPin, ScanFace, ClipboardCheck, MonitorSmartphone, BarChart3, FileText, MonitorPlay,
} from 'lucide-react';

export const EXAM_BASE = '/sat-hach';

/** Menu riêng của phân hệ sát hạch, chỉ dùng trong ExamLayout. Không liên quan src/app/navigation.js. */
export const EXAM_NAV = [
  { group: 'Tổng quan', items: [
    { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  ] },
  { group: 'Quản lý sát hạch', items: [
    { key: 'ky-thi', label: 'Quản lý kỳ thi', icon: CalendarDays },
    { key: 'thi-sinh', label: 'Quản lý thí sinh', icon: Users },
    { key: 'khu-vuc', label: 'Quản lý khu vực', icon: MapPin },
  ] },
  { group: 'Giám sát & xử lý', items: [
    { key: 'giam-sat-truc-tiep', label: 'Giám sát trực tiếp', icon: MonitorPlay },
    { key: 'theo-doi-nhan-dien', label: 'Lịch sử nhận diện', icon: ScanFace },
    { key: 'hau-kiem', label: 'Hậu kiểm', icon: ClipboardCheck, badge: 'pendingCases' },
  ] },
  { group: 'Thiết bị & báo cáo', items: [
    { key: 'thiet-bi-camera', label: 'Quản lý thiết bị', icon: MonitorSmartphone },
    { key: 'bao-cao', label: 'Báo cáo thống kê', icon: BarChart3 },
    { key: 'nhat-ky-he-thong', label: 'Nhật ký hệ thống', icon: FileText },
  ] },
];

export const examPath = (key) => `${EXAM_BASE}/${key}`;
export const findPage = (key) => EXAM_NAV.flatMap((g) => g.items).find((it) => it.key === key);
