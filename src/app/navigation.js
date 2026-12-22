import {
  LayoutDashboard, Monitor, PlayCircle, Network, ScanFace, Car, ShieldBan, PersonStanding, Hand, CigaretteOff,
  Swords, PocketKnife, LifeBuoy, Users, Footprints, Trash2, Flame, TrafficCone, Mic, Waves, HardHat, ArrowLeftRight,
  Camera, Radio, History, HardDrive, FileText, Wrench, Settings, HelpCircle, Bot, Gauge, Activity, Building2,
  UserCog, ShieldCheck, KeyRound, ToggleRight, Server, Menu as MenuIcon, ScrollText, Megaphone, UserCircle,
  ClipboardCheck, MapPin, BarChart3,
} from 'lucide-react';

/**
 * Menu vai trò tổ chức (Demo): nhóm, thứ tự, nhãn và biểu tượng chép đúng menu bản gốc
 * (đọc từ DOM bản gốc: aside[data-testid="app-sidebar"]). Nhóm `footer` nằm dưới cùng drawer.
 */
export const ORG_NAV = [
  { group: 'Vận hành', items: [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/monitoring', label: 'Giám Sát Trực Tiếp', icon: Monitor },
    { to: '/playback', label: 'Phát lại', icon: PlayCircle },
    { to: '/org/hierarchy', label: 'Cây tổ chức', icon: Network },
  ] },
  { group: 'Quản lý sát hạch', items: [
    { to: '/sat-hach/theo-doi', label: 'Theo dõi nhận diện', icon: ScanFace },
    { to: '/sat-hach/thi-sinh', label: 'Quản lý thí sinh', icon: Users },
    { to: '/sat-hach/hau-kiem', label: 'Hậu kiểm', icon: ClipboardCheck },
    { to: '/sat-hach/khu-vuc', label: 'Khu vực sát hạch', icon: MapPin },
    { to: '/sat-hach/bao-cao', label: 'Báo cáo nhận diện', icon: BarChart3 },
  ] },
  { group: 'Dịch Vụ', ai: true, items: [] }, // sinh từ /ai-modules theo AI_MENU
  { group: 'Cấu hình & Thiết bị', items: [
    { to: '/devices', label: 'Quản lý camera', icon: Camera },
    { to: '/iot-devices', label: 'Quản lý thiết bị IoT', icon: Radio },
    { to: '/iot-history', label: 'Lịch sử thiết bị IoT', icon: History },
    { to: '/storage', label: 'Quản Lý Lưu Trữ', icon: HardDrive },
    { to: '/system-logs', label: 'Nhật ký hệ thống', icon: FileText },
    { to: '/tools', label: 'Công Cụ', icon: Wrench },
  ] },
  { group: 'footer', items: [
    { to: '/system', label: 'Quản Trị Hệ Thống', icon: Settings },
    { to: '/help', label: 'Trợ giúp', icon: HelpCircle },
  ] },
];

/** Thứ tự + nhãn dự phòng + biểu tượng của mục "Dịch Vụ" trong bản gốc (nhãn thật lấy từ API nếu có) */
export const AI_MENU = [
  ['FACE', 'Nhận diện khuôn mặt', ScanFace],
  ['PLATE', 'Hệ thống giám sát phương tiện', Car],
  ['ZONE', 'Giám sát vùng cấm', ShieldBan],
  ['FALL_DETECTION', 'Phát hiện té ngã', PersonStanding],
  ['DANGER_ZONE_HAND_INTRUSION', 'Phát hiện đưa tay vào vùng nguy hiểm', Hand],
  ['SMOKING_DETECTION', 'Phát hiện hút thuốc', CigaretteOff],
  ['FIGHT_DETECTION', 'Phát hiện đánh nhau', Swords],
  ['SUICIDE_ATTEMPT', 'Phát hiện hành vi tự tử', LifeBuoy],
  ['WEAPON_DETECTION', 'Phát hiện cầm hung khí', PocketKnife],
  ['CROWD_DETECTION', 'Phát hiện đám đông', Users],
  ['INTRUSION_DETECTION', 'Phát hiện xâm nhập', Footprints],
  ['LITTERING_DETECTION', 'Phát hiện vứt rác', Trash2],
  ['FIRE', 'Cảnh báo cháy khói', Flame],
  ['SIDEWALK_ENCROACHMENT', 'Lấn chiếm vỉa hè', TrafficCone],
  ['SPEECH_TO_TEXT', 'Chuyển đổi giọng nói (Speech-to-Text)', Mic],
  ['WATER_LEVEL_DETECTION', 'Giám sát mực nước', Waves],
  ['PPE', 'Giám sát PPE', HardHat],
  ['FOOTFALL', 'Đếm lưu lượng', ArrowLeftRight],
];

/** Tương thích ngược cho code đang dùng AI_ICONS / AI_ROUTED */
export const AI_ICONS = Object.fromEntries(AI_MENU.map(([c, , i]) => [c, i]));
export const AI_LABELS = Object.fromEntries(AI_MENU.map(([c, l]) => [c, l]));
export const AI_ROUTED = AI_MENU.map(([c]) => c);
export const AI_FALLBACK_ICON = Bot;

/** Menu Superadmin (AdminLayout bản gốc) */
export const ADMIN_NAV = [
  { group: 'Tổng quan', items: [
    { to: '/admin/overview', label: 'Tổng quan', icon: Gauge },
    { to: '/admin/performance', label: 'Hiệu năng', icon: Activity },
  ] },
  { group: 'Khách hàng', items: [
    { to: '/admin/companies', label: 'Tổ chức', icon: Building2 },
    { to: '/admin/users', label: 'Người dùng', icon: UserCog },
    { to: '/admin/roles', label: 'Vai trò', icon: ShieldCheck },
    { to: '/admin/licenses', label: 'Giấy phép', icon: KeyRound },
    { to: '/admin/features', label: 'Tính năng', icon: ToggleRight },
  ] },
  { group: 'Hạ tầng', items: [
    { to: '/admin/devices', label: 'Thiết bị', icon: Camera },
    { to: '/admin/edge-nodes', label: 'Edge node', icon: Server },
    { to: '/admin/faceid-api-keys', label: 'FaceID API key', icon: KeyRound },
  ] },
  { group: 'Hệ thống', items: [
    { to: '/admin/menus', label: 'Quản lý menu', icon: MenuIcon },
    { to: '/admin/system-config', label: 'Cấu hình hệ thống', icon: Settings },
    { to: '/admin/system-logs', label: 'Nhật ký hệ thống', icon: ScrollText },
    { to: '/admin/changelog', label: 'Nhật ký thay đổi', icon: Megaphone },
    { to: '/admin/profile', label: 'Hồ sơ', icon: UserCircle },
  ] },
];
