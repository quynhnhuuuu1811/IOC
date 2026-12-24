// Cấu hình 5 vai trò RBAC cho phân hệ Quản lý nhân sự (HRM) — chuyển từ server.mjs & rbac.js sang React.
import {
  LayoutDashboard, AlertTriangle, Clock, History, FileText, ScanFace, Camera,
  Monitor, PlayCircle, Settings, BriefcaseBusiness, CalendarOff,
} from 'lucide-react';

const HRM_KEY = 'aioc_hrm_role';

export const HRM_NAV_ITEMS = {
  dash:   { to: '/dashboard', label: 'Tổng quan', icon: LayoutDashboard },
  todo:   { to: '/can-xu-ly', label: 'Cần xử lý', icon: AlertTriangle },
  att:    { to: '/cham-cong?tab=attendance', label: 'Chấm công', icon: Clock },
  his:    { to: '/cham-cong?tab=history', label: 'Lịch sử nhận diện', icon: History },
  report: { to: '/bao-cao-tuan', label: 'Báo cáo tuần', icon: FileText },
  emp:    { to: '/cham-cong?tab=employees', label: 'Nhân viên', icon: ScanFace },
  dev:    { to: '/devices', label: 'Thiết bị / FaceID', icon: Camera },
  mon:    { to: '/monitoring', label: 'Giám sát trực tiếp', icon: Monitor },
  play:   { to: '/playback', label: 'Phát lại', icon: PlayCircle },
  sys:    { to: '/system', label: 'Quản trị hệ thống', icon: Settings },
  mine:   { to: '/cong-cua-toi', label: 'Công của tôi', icon: Clock },
  myDash: { to: '/tong-quan-ca-nhan', label: 'Tổng quan cá nhân', icon: LayoutDashboard },
  trip:   { to: '/don-cong-tac', label: 'Đơn công tác', icon: BriefcaseBusiness },
  leave:  { to: '/don-nghi-phep', label: 'Đơn nghỉ phép', icon: CalendarOff },
};

/** Các trang thiết kế lại (PR #1: dashboard.html, can-xu-ly.html, ca-nhan.html): khung riêng, cỡ chữ gốc 14px, nền gradient. */
export const HRM_SOFT_PATHS = ['/dashboard', '/tong-quan-ca-nhan', '/can-xu-ly', '/cong-cua-toi', '/don-cong-tac', '/don-nghi-phep'];
export const isHrmSoftPath = (pathname) => HRM_SOFT_PATHS.includes(pathname.replace(/\/+$/, '') || '/');

/** Chữ cái avatar như rbac.js: chữ đầu của từ cuối trong tên. */
export const hrmInitial = (name = '') => (name.trim().split(/\s+/).pop()?.[0] ?? '').toUpperCase();

const MANAGER_MENU = [
  ['Chấm công', ['dash', 'todo', 'att', 'his', 'report']],
  ['Danh mục', ['emp', 'dev']],
];
const SELF_MENU = ['Cá nhân', ['myDash', 'mine', 'trip', 'leave']];
const STAFF_MENU = ['Cá nhân', ['myDash', 'mine', 'trip', 'leave', 'report']];

export const HRM_ROLES = {
  admin: {
    key: 'admin',
    title: 'Quản trị hệ thống',
    user: 'Quản trị viên',
    scopeName: 'Toàn hệ thống',
    scope: null,
    home: '/dashboard',
    menu: [...MANAGER_MENU, ['Giám sát', ['mon', 'play']]],
    foot: 'sys',
    can: { approve: true, edit: true, devices: true, config: true, sys: true, closeTimesheet: true, remind: true },
    desc: 'Toàn quyền, dữ liệu toàn hệ thống',
  },
  leader: {
    key: 'leader',
    group: 'Lãnh đạo',
    title: 'Giám đốc',
    user: 'Nguyễn Văn Hùng',
    scopeName: 'Toàn công ty',
    scope: null,
    actor: 'gd',
    me: 'NV01168',
    home: '/dashboard',
    menu: [...MANAGER_MENU, SELF_MENU],
    can: { approve: true, edit: false, devices: false, config: false, sys: false, closeTimesheet: false, remind: true },
    desc: 'Xem số liệu, duyệt đơn của toàn đơn vị phụ trách',
  },
  head: {
    key: 'head',
    group: 'Lãnh đạo',
    title: 'Trưởng phòng',
    user: 'Phan Hữu Tài',
    scopeName: 'Phòng Kinh doanh',
    scope: { deps: ['KD'] },
    actor: 'tp-kd',
    me: 'NV01126',
    home: '/dashboard',
    menu: [...MANAGER_MENU, SELF_MENU],
    can: { approve: true, edit: false, devices: false, config: false, sys: false, closeTimesheet: false, remind: true },
    desc: 'Xem số liệu, duyệt đơn của phòng mình',
  },
  hr: {
    key: 'hr',
    title: 'HR',
    user: 'Ngô Mỹ Trang',
    scopeName: 'Khối Văn phòng',
    scope: { deps: ['HCNS', 'KT', 'CNTT'] },
    actor: 'hr',
    me: 'NV01007',
    home: '/dashboard',
    menu: [...MANAGER_MENU, SELF_MENU],
    can: { approve: true, edit: true, devices: false, config: true, sys: false, closeTimesheet: true, remind: true },
    desc: 'Quản lý nhân sự, chấm công, duyệt đơn theo phạm vi được cấp',
  },
  staff: {
    key: 'staff',
    title: 'CBNV',
    user: 'Nguyễn Ngọc Linh',
    scopeName: 'Cá nhân',
    scope: { self: 'NV01014' },
    me: 'NV01014',
    home: '/tong-quan-ca-nhan',
    menu: [STAFF_MENU],
    can: { approve: false, edit: false, devices: false, config: false, sys: false, closeTimesheet: false, remind: false },
    desc: 'Xem tổng quan cá nhân, công, báo cáo tuần, tạo và theo dõi đơn của mình',
  },
};

export const getHrmRole = () => {
  const r = localStorage.getItem(HRM_KEY);
  return Object.hasOwn(HRM_ROLES, r ?? '') ? r : null;
};

export const setHrmRole = (r) => (r ? localStorage.setItem(HRM_KEY, r) : localStorage.removeItem(HRM_KEY));

/** Tạo cấu trúc menu Sidebar cho vai trò HRM đang chọn. */
export function buildHrmNav(hr) {
  const R = HRM_ROLES[hr];
  if (!R) return [];
  const groups = R.menu.map(([group, keys]) => ({
    group,
    items: keys.map((k) => HRM_NAV_ITEMS[k]).filter(Boolean),
  }));
  if (R.foot && HRM_NAV_ITEMS[R.foot]) {
    groups.push({ group: 'footer', items: [HRM_NAV_ITEMS[R.foot]] });
  }
  return groups;
}

/** Phạm vi dữ liệu truyền vào hrmMock cho một request. */
export function hrmScopeFor(hr, mine = false) {
  const R = HRM_ROLES[hr];
  if (!R) return null;
  const base = { role: hr, me: R.me || null, actor: R.actor || null, admin: hr === 'admin' };
  if (mine && R.me) return { ...base, self: R.me };
  return { ...base, ...(R.scope || {}) };
}

/** Kiểm tra quyền gọi API theo vai trò HRM (khớp logic server.mjs). */
export function hrmApiAllowed(hr, method, pathname, mine = false) {
  const R = HRM_ROLES[hr];
  if (!R) return false;
  const sf = pathname.replace(/^\/api\/v1\/smart-face\//, '');
  if (/\/auth\/|organization-branding|\/weather\/|\/notifications\/|\/ai-modules\/by-code\/face/i.test(pathname)) return true;
  // Báo cáo tuần: phân quyền riêng trong hrmMock (thành viên / lead bộ phận / sếp / admin chỉ cấu hình hạn nộp)
  if (/^weekly-reports(\/|$)/.test(sf)) {
    if (method === 'GET') return true;
    if (sf === 'weekly-reports/deadline') return hr === 'admin' || hr === 'leader';
    if (sf === 'weekly-reports/mine') return !!R.me;
    if (/^weekly-reports\/department(\/aggregate)?$/.test(sf)) return hr === 'head' || hr === 'hr';
    return false;
  }
  if (hr === 'staff' || mine) {
    if (method === 'GET' && /^\/api\/v1\/ai-services\/(SMART_FACE|FACE)\/history$/i.test(pathname)) return true;
    if (method === 'GET') return /^(attendance(\/summary|\/timesheet|\/adjustments|\/config)?|statistics|leave-requests(\/\d+)?|approvers|holidays|work-shifts|departments)$/.test(sf);
    return /^leave-requests(\/\d+\/cancel)?$/.test(sf) && method === 'POST';
  }
  if (method === 'GET') return true;
  if (/^leave-requests\/\d+\/(approve|reject)$/.test(sf)) return R.can.approve;
  if (/^leave-requests\/\d+\/remind$/.test(sf)) return !!R.can.remind;
  if (/^leave-requests\/\d+\/cancel$/.test(sf)) return hr === 'admin' || !!R.me;
  if (sf === 'attendance/timesheet/close') return !!R.can.closeTimesheet;
  if (/^(leave-requests|ot-requests)(\/|$)/.test(sf)) return hr === 'admin' || hr === 'hr';
  if (/^(devices|cameras)|\/cameras/.test(sf) || /^\/api\/v1\/(cameras|devices)/.test(pathname)) return R.can.devices;
  if (/^approval-defaults/.test(sf)) return hr === 'admin';
  if (/^holidays(\/|$)/.test(sf)) return hr === 'admin';
  if (/^(attendance\/config|work-shifts)/.test(sf)) return R.can.config;
  return R.can.edit;
}
