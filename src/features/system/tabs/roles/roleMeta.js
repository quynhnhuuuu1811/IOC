// Hằng số & hàm cho tab Vai trò & Phân quyền (bản gốc: RolesTab, InitOrgRolesModal (RoleModal), System.parsePermissions).
import { SUB_TAB_PAGES } from './subTabPages';

/** Nhãn tài nguyên (roleMatrix.resourceLabels — locales-vi) */
export const RESOURCE_LABELS = {
  dashboard: 'Dashboard (Bảng điều khiển)', reports: 'Báo cáo thông minh', live_monitoring: 'Giám Sát Trực Tiếp', playback: 'Phát lại',
  events: 'Quản lý sự kiện', hierarchy: 'Cây tổ chức', sites: 'Quản lý Cơ sở & Khu vực', zones: 'Quản lý Phân vùng & Camera',
  floorplans: 'Bản đồ mặt bằng', devices: 'Quản Lý Camera', sops: 'Quy trình SOP', ai_configurations: 'Hệ thống AI (Cấu hình AI)',
  edge_nodes: 'Quản Lý thiết bị biên', iot_devices: 'Quản lý thiết bị IoT', iot_history: 'Lịch sử thiết bị IoT',
  ip_speakers: 'Loa thông báo IP & Đàm thoại', storage: 'Quản Lý Lưu Trữ', areas: 'Khu Vực', tools: 'Công Cụ', system: 'Quản Trị Hệ Thống',
  organizations: 'Doanh nghiệp & Tổ chức', departments: 'Phòng ban & Bộ phận', users: 'Người dùng & Tài khoản', roles: 'Vai trò & Quyền hạn',
  licenses: 'Giấy phép', features: 'Tính năng Doanh nghiệp (Entitlements)', system_logs: 'Nhật ký hệ thống & Traffic API', ptz: 'Điều khiển PTZ',
  // bí danh (bản gốc Me map)
  department: 'Phòng ban & Bộ phận', report: 'Báo cáo thông minh', monitoring: 'Giám Sát Trực Tiếp', user: 'Người dùng & Tài khoản',
  role: 'Vai trò & Quyền hạn', role_assign: 'Vai trò & Quyền hạn', device: 'Quản Lý Camera', event: 'Quản lý sự kiện',
  ai: 'Hệ thống AI (Cấu hình AI)', floorplan: 'Bản đồ mặt bằng', sop: 'Quy trình SOP',
};
export const resourceLabel = (r) => (r === '*' ? 'Tất cả tài nguyên' : RESOURCE_LABELS[r] || r);

const ACTION_LABELS = {
  read: 'Xem', view: 'Xem', create: 'Thêm', write: 'Thêm', update: 'Sửa', modify: 'Sửa', edit: 'Sửa', delete: 'Xóa', remove: 'Xóa',
  ack: 'Tiếp nhận cảnh báo', operate: 'Vận hành điều khiển', import: 'Nhập', export: 'Xuất',
};
export const actionLabel = (a) => (a === '*' ? 'Tất cả quyền' : ACTION_LABELS[a] || a);

/** Màu chip quyền (bản gốc Ns) */
export function chipTone(tone) {
  switch (String(tone || '').toLowerCase()) {
    case '*': return 'bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/30 font-semibold';
    case 'read': case 'view': return 'bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 border-sky-200/80 dark:border-sky-800/60';
    case 'create': case 'write': return 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-800/60';
    case 'update': case 'modify': case 'edit': case 'ack': case 'operate': return 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-200/80 dark:border-amber-800/60';
    case 'delete': case 'remove': return 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border-rose-200/80 dark:border-rose-800/60';
    case 'import': case 'export': return 'bg-violet-50 dark:bg-violet-950/50 text-violet-700 dark:text-violet-300 border-violet-200/80 dark:border-violet-800/60';
    case 'subtab-ai': return 'bg-emerald-50/90 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-800/70';
    case 'subtab': return 'bg-indigo-50/90 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border-indigo-200/80 dark:border-indigo-800/70';
    default: return 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700';
  }
}

/** Tài nguyên/phân hệ thuộc tính năng đang tắt với đơn vị (ip-speaker, org-floorplan, edge-nodes) — bản gốc lọc bằng isFeatureEnabled */
export const DISABLED_FEATURE_KEYS = new Set(['floorplans', 'floorplan', 'edge_nodes', 'edge-nodes']);

/** System.parsePermissions: các tài nguyên có mảng quyền khác rỗng (bỏ *_tabs, sub_tabs) */
export function parsePermissions(p) {
  if (!p || typeof p !== 'object') return [];
  if (Object.values(p).every((v) => typeof v === 'boolean')) {
    const L = { read: 'Xem', write: 'Ghi', delete: 'Xóa' };
    return Object.entries(p).filter(([, v]) => v === true).map(([k]) => ({ key: k, isLegacy: true, label: L[k] || k }));
  }
  return Object.entries(p).map(([k, v]) => (k === 'sub_tabs' || k === 'subTabs' || k.endsWith('_tabs') || k.endsWith('Tabs') || !Array.isArray(v) || v.length === 0
    ? null : { key: k, resource: k, actions: v })).filter((x) => x && !DISABLED_FEATURE_KEYS.has(x.key));
}

const DYNAMIC_TAB_LABELS = {
  overview: 'Tổng quan', security_order: 'An ninh trật tự', traffic_safety: 'ATGT & Giao thông', environment_urban: 'Môi trường & Đô thị',
  fire_rescue: 'PCCC & CNCH', infrastructure: 'Hạ tầng kỹ thuật', sales_pos: 'Doanh số & POS', operations: 'Vận hành & Hạ tầng',
  customer: 'Khách hàng', staff: 'Nhân sự', security: 'An ninh & Sự kiện', traffic: 'Lưu lượng & Giao thông',
  environment: 'Môi trường & PCCC', reports_admin: 'Báo cáo quản trị',
};

/** Nhóm tab con của vai trò (bản gốc we): [{pageKey, isAiModule, pageLabel, tabIds, tabLabels}] */
export function subTabGroups(role) {
  const p = role?.permissions;
  if (!p || typeof p !== 'object') return [];
  const st = p.sub_tabs && typeof p.sub_tabs === 'object' ? p.sub_tabs : {};
  const out = [];
  Object.entries(SUB_TAB_PAGES).forEach(([key, page]) => {
    if (DISABLED_FEATURE_KEYS.has(key)) return;
    const ids = (Array.isArray(st[key]) && st[key]) || (Array.isArray(p[`${key}_tabs`]) && p[`${key}_tabs`])
      || (key === 'report' && Array.isArray(p.reports_tabs) && p.reports_tabs) || null;
    if (!ids || ids.length === 0) return;
    const names = Object.fromEntries(page.tabs);
    const tabLabels = ids.includes('*') ? ['Tất cả'] : ids.map((id) => names[id] || DYNAMIC_TAB_LABELS[id] || id);
    out.push({ pageKey: key, isAiModule: page.resourceId === 'ai_configurations', pageLabel: page.label, tabIds: ids, tabLabels });
  });
  Object.entries(st).forEach(([key, ids]) => {
    if (SUB_TAB_PAGES[key] || DISABLED_FEATURE_KEYS.has(key) || !Array.isArray(ids) || ids.length === 0) return;
    const tabLabels = ids.includes('*') ? ['Tất cả'] : ids.map((id) => DYNAMIC_TAB_LABELS[id] || id);
    out.push({ pageKey: key, isAiModule: true, pageLabel: key.toUpperCase(), tabIds: ids, tabLabels });
  });
  return out;
}

/** Huy hiệu Sub-tabs (bản gốc Se) */
export function subTabsBadge(role) {
  const st = role?.permissions?.sub_tabs;
  if (!st || typeof st !== 'object') return null;
  const list = Object.entries(st).filter(([k, v]) => !DISABLED_FEATURE_KEYS.has(k) && Array.isArray(v) && v.length > 0);
  if (list.length === 0) return null;
  const keys = list.map(([k]) => k);
  const total = list.reduce((n, [, v]) => n + v.length, 0);
  return { total, title: `Sub-tabs: ${total} tabs trong ${keys.length} phân hệ (${keys.join(', ')})` };
}

/** Tên vai trò hiển thị */
export const roleName = (r) => r?.name || r?.code || '';

// ---------- Ma trận phân quyền trong form vai trò ----------
export const MATRIX_ACTIONS = [['read', 'Xem'], ['create', 'Thêm'], ['update', 'Sửa'], ['delete', 'Xóa'], ['import', 'Nhập'], ['export', 'Xuất']];

/** Nhóm tài nguyên (bản gốc jt; Bản đồ mặt bằng ẩn vì tính năng org-floorplan tắt với đơn vị này) */
export const MATRIX_GROUPS = [
  { id: 'operations', label: 'Vận hành', resources: ['dashboard', 'reports', 'live_monitoring', 'ptz', 'playback', 'events', 'hierarchy', 'sites', 'zones', 'devices', 'sops'] },
  { id: 'aiServices', label: 'Dịch Vụ AI', resources: ['ai_configurations'] },
  { id: 'configuration', label: 'Cấu hình & Thiết bị', resources: ['iot_devices', 'ip_speakers', 'iot_history', 'storage', 'areas', 'tools'] },
  { id: 'system', label: 'Quản trị hệ thống', resources: ['system', 'organizations', 'departments', 'users', 'roles', 'licenses', 'features', 'system_logs'] },
];

const NO_IMPORT = new Set(['dashboard', 'reports', 'live_monitoring', 'ptz', 'playback', 'events', 'hierarchy', 'sites', 'zones', 'ip_speakers', 'iot_history', 'storage', 'areas', 'tools', 'departments', 'users', 'roles', 'system_logs']);
const NO_EXPORT = new Set(['dashboard', 'live_monitoring', 'ptz', 'hierarchy', 'sites', 'zones', 'ip_speakers', 'storage', 'areas', 'tools', 'departments', 'users']);

/** Ô quyền có áp dụng không (bản gốc Me/Oh, vai trò thuộc đơn vị) */
export function applicable(resource, action) {
  if (resource === 'features') return false;
  if (resource === 'licenses') return action === 'read';
  if (resource === 'organizations') return action === 'read' || action === 'update';
  if (resource === 'system') return action === 'read' || action === 'update' || action === 'export';
  if (action === 'import') return !NO_IMPORT.has(resource);
  if (action === 'export') return !NO_EXPORT.has(resource);
  return true;
}

const EXPAND = { read: ['read'], view: ['read'], create: ['create'], write: ['create', 'update'], add: ['create'], update: ['update'], modify: ['update'], edit: ['update'], delete: ['delete'], remove: ['delete'], import: ['import'], export: ['export'], operate: ['read', 'update'], ack: ['read', 'update'], '*': ['read', 'create', 'update', 'delete', 'import', 'export'] };

export function emptyMatrix() {
  const m = {};
  MATRIX_GROUPS.forEach((g) => g.resources.forEach((r) => { m[r] = Object.fromEntries(MATRIX_ACTIONS.map(([a]) => [a, false])); }));
  return m;
}
/** Quyền đã lưu → ma trận */
export function matrixFromPermissions(p) {
  const m = emptyMatrix();
  if (!p || typeof p !== 'object') return m;
  Object.entries(p).forEach(([res, acts]) => {
    if (!m[res] || !Array.isArray(acts)) return;
    acts.forEach((a) => (EXPAND[a] || [a]).forEach((x) => { if (m[res][x] !== undefined && applicable(res, x)) m[res][x] = true; }));
  });
  return m;
}

/** Mẫu nhóm quyền (bản gốc $l — kcn.roleGroups) */
export const ROLE_PRESETS = [
  { id: 'leadership', code: 'BOARD_DIRECTOR', name: 'Ban lãnh đạo', label: 'Ban lãnh đạo (Dashboard toàn cảnh)', dashboardTabs: ['tongquan', 'giaothong', 'moitruong', 'anninh', 'pccc', 'hethong'],
    grants: { dashboard: ['read'], reports: ['read'], events: ['read', 'update'], hierarchy: ['read'], sites: ['read'], areas: ['read'], zones: ['read'], devices: ['read'], iot_devices: ['read'], iot_history: ['read'], floorplans: ['read'], sops: ['read'], ai_configurations: ['read'], system_logs: ['read'] } },
  { id: 'security', code: 'SECURITY_DEPT', name: 'Bộ phận An ninh', label: 'Bộ phận an ninh (Dashboard an ninh - giao thông - PCCC)', dashboardTabs: ['tongquan', 'anninh', 'giaothong', 'pccc'],
    grants: { dashboard: ['read'], reports: ['read'], live_monitoring: ['read', 'update'], ptz: ['read', 'update', 'operate'], playback: ['read'], events: ['read', 'create', 'update'], devices: ['read'], zones: ['read'], floorplans: ['read'], sops: ['read'], ai_configurations: ['read'] } },
  { id: 'environment', code: 'ENVIRONMENT_DEPT', name: 'Bộ phận Môi trường', label: 'Bộ phận môi trường (Dashboard quan trắc môi trường)', dashboardTabs: ['tongquan', 'moitruong'],
    grants: { dashboard: ['read'], reports: ['read'], iot_devices: ['read', 'update'], iot_history: ['read'], events: ['read', 'update'], zones: ['read'], floorplans: ['read'], sops: ['read'], ai_configurations: ['read'] } },
  { id: 'operations', code: 'OPERATIONS_DEPT', name: 'Bộ phận Vận hành', label: 'Bộ phận vận hành (Dashboard hạ tầng & kỹ thuật)', dashboardTabs: ['tongquan', 'hethong', 'giaothong', 'pccc'],
    grants: { dashboard: ['read'], reports: ['read'], live_monitoring: ['read', 'update'], ptz: ['read', 'update', 'operate'], playback: ['read'], events: ['read', 'update'], devices: ['read', 'create', 'update'], iot_devices: ['read', 'update'], iot_history: ['read'], storage: ['read', 'update'], tools: ['read', 'update'], sops: ['read', 'update'], ai_configurations: ['read', 'create', 'update'] } },
];
export const matrixFromGrants = (grants) => matrixFromPermissions(grants);

/** Phần tab con (bản gốc gt) */
export const SUB_TAB_SECTIONS = [
  { id: 'system', title: 'Hệ thống & Cấu hình', pages: ['system'] },
  { id: 'dashboard', title: 'Bảng điều hành', pages: ['dashboard', 'report'] },
  { id: 'ai_modules', title: 'Dịch vụ Phân tích AI', pages: ['plate', 'face', 'fire', 'zone', 'store_status', 'staff', 'customer', 'retail_security', 'electric', 'footfall', 'ppe', 'entry_exit', 'crowd', 'intrusion', 'behavior', 'fall_detection', 'fight_detection', 'smoking_detection', 'weapon_detection', 'littering_detection', 'sidewalk_encroachment', 'water_level_detection', 'danger_zone_hand_intrusion', 'suicide_attempt', 'thermal', 'emotion_analysis', 'speech_to_text', 'anomaly'] },
  { id: 'tools', title: 'Công cụ & Chẩn đoán', pages: ['storage', 'tools', 'ip_speakers'] },
];
export const AI_DOMAINS = [['all', 'Tất cả'], ['traffic', 'Giao thông'], ['security', 'An ninh'], ['environment', 'Môi trường & PCCC'], ['retail', 'Bán lẻ']];
export const AI_DOMAIN_OF = {
  plate: ['traffic'], entry_exit: ['traffic', 'security'], sidewalk_encroachment: ['traffic', 'security', 'environment'], face: ['security'], zone: ['security'],
  intrusion: ['security'], crowd: ['security'], behavior: ['security'], fall_detection: ['security'], fight_detection: ['security'], weapon_detection: ['security'],
  danger_zone_hand_intrusion: ['security', 'environment'], suicide_attempt: ['security'], footfall: ['security', 'retail'], speech_to_text: ['security', 'retail'],
  emotion_analysis: ['security', 'retail'], fire: ['environment'], ppe: ['environment', 'security'], smoking_detection: ['environment', 'security'],
  littering_detection: ['environment'], water_level_detection: ['environment'], electric: ['environment'], thermal: ['environment'],
  anomaly: ['security', 'environment'], store_status: ['retail'], staff: ['retail'], customer: ['retail'], retail_security: ['retail', 'security'],
};
/** Phân hệ bán lẻ/ngân hàng & anomaly không áp dụng cho đơn vị KCN này */
export const HIDDEN_SUB_TAB_PAGES = new Set(['store_status', 'staff', 'customer', 'retail_security', 'anomaly']);

/** bỏ dấu tiếng Việt để tìm kiếm */
export const fold = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().trim();
