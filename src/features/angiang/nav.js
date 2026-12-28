import {
  LayoutDashboard, Monitor, PlayCircle, Network, BarChart3, AlertTriangle, Users, ScanFace, ShieldBan, Car, Camera, History, HardDrive, FileText, Wrench, Settings, HelpCircle,
  UserCheck, Building2, PieChart, MapPin, CircleAlert, Activity, SlidersHorizontal, User, Shield, Key, Share2, BellRing, Brain, Layers, TextSearch, Route, Waypoints, Tags, ListTree,
} from 'lucide-react';

export const BASE = '/an-giang';
const it = (path, label, icon, title, tabs) => ({ path, label, icon, title: title ?? label, tabs });

export const NAV = [
  { group: 'Vận hành', items: [
    it('dashboard', 'Dashboard', LayoutDashboard),
    it('monitoring', 'Giám sát trực tiếp', Monitor),
    it('playback', 'Phát lại', PlayCircle),
    it('org/hierarchy', 'Cây tổ chức', Network),
    it('org/staff', 'Sơ đồ cấp bậc', ListTree),
    it('org/relations', 'Sơ đồ quan hệ', Waypoints),
    it('report', 'Báo cáo', BarChart3, 'Báo cáo', [['events', 'Thống kê sự kiện', History], ['cameras', 'Hiệu suất camera', Camera], ['ai', 'Phân tích AI', Brain], ['compare', 'So sánh khu vực', Building2]]),
    it('events', 'Cảnh báo & Sự kiện', AlertTriangle, 'Quản lý sự kiện'),
  ] },
  { group: 'Dịch vụ', items: [
    it('ai-modules/crowd_detection', 'Phát hiện đám đông', Users, 'Phát hiện đám đông', [['history', 'Lịch sử phát hiện', History], ['config', 'Điều kiện nhận diện', SlidersHorizontal], ['statistics', 'Thống kê', PieChart]]),
    it('ai-modules/face', 'Nhận diện khuôn mặt', ScanFace, 'Nhận diện khuôn mặt', [['history', 'Lịch sử', History], ['describe', 'Tìm bằng mô tả', TextSearch], ['trace', 'Truy vết', Route], ['subjects', 'Đối tượng', Tags], ['employees', 'Nhân viên', Users], ['departments', 'Phòng ban', Building2], ['visitors', 'Khách ra vào', UserCheck], ['statistics', 'Thống kê', PieChart]]),
    it('ai-modules/zone', 'Giám sát vùng cấm', ShieldBan, 'Giám sát vùng cấm', [['history', 'Lịch sử giám sát', History], ['access', 'Người được phép', UserCheck], ['config', 'Vùng và điều kiện', SlidersHorizontal]]),
    it('ai-modules/plate', 'Giám sát phương tiện', Car, 'Giám sát phương tiện', [['history', 'Lịch sử nhận diện', History], ['describe', 'Tìm bằng mô tả', TextSearch], ['journey', 'Tra cứu hành trình', MapPin], ['together', 'Xe đi cùng nhau', Waypoints], ['list', 'Whitelist / Blacklist', CircleAlert], ['statistics', 'Thống kê', PieChart]]),
  ] },
  { group: 'Cấu hình & Thiết bị', items: [
    it('devices', 'Quản lý thiết bị', Camera, 'Quản lý camera'),
    it('storage', 'Quản lý lưu trữ', HardDrive),
    it('system-logs', 'Nhật ký hệ thống', FileText),
    it('tools', 'Công cụ chẩn đoán hạ tầng', Wrench, 'Công cụ', [['storage', 'Tính dung lượng ghi hình', HardDrive], ['stream', 'Giám sát đường truyền', Activity], ['camera', 'Cấu hình camera', SlidersHorizontal]]),
  ] },
];
export const NAV_BOTTOM = [
  it('system', 'Quản trị hệ thống', Settings, 'Quản trị hệ thống', [['me', 'Tài khoản hiện tại', User], ['org', 'Quản lý Tổ chức', Building2], ['dept', 'Quản lý Phòng ban', Layers], ['users', 'Quản lý Người dùng', Users], ['roles', 'Vai trò & Phân quyền', Shield], ['license', 'Bản quyền & Giấy phép', Key], ['api', 'Tích hợp & API', Share2], ['alerts', 'Cấu hình Cảnh báo', BellRing]]),
  it('help', 'Trợ giúp & Hướng dẫn', HelpCircle, 'Trợ giúp'),
];
export const ALL_ITEMS = [...NAV.flatMap((g) => g.items), ...NAV_BOTTOM];
