// Hằng số và hàm dùng chung cho màn Quản Trị Hệ Thống (chuyển từ System, passwordPolicy, licenseEntitlements của bản gốc).

/** Tham số danh sách giống bản gốc (page=1&page_size=100&include_deleted=false) */
export const LIST_PARAMS = { page: 1, page_size: 100, include_deleted: false };

export const STATUS_OPTIONS = [
  { value: 'active', label: 'Đang hoạt động' },
  { value: 'inactive', label: 'Ngừng hoạt động' },
];

export const SCOPE_OPTIONS = [
  { value: 'organization', label: 'Đơn vị' },
  { value: 'site', label: 'Cơ sở' },
  { value: 'area', label: 'Khu vực' },
  { value: 'zone', label: 'Phân vùng' },
  { value: 'department', label: 'Phòng ban' },
  { value: 'self', label: 'Cá nhân' },
];
export const scopeLabel = (s) => SCOPE_OPTIONS.find((o) => o.value === s)?.label ?? (s === 'system' ? 'Hệ thống' : s || '—');

/** Tài nguyên trong ma trận phân quyền (roleMatrix.resourceLabels) */
export const RESOURCES = [
  ['dashboard', 'Dashboard (Bảng điều khiển)'], ['reports', 'Báo cáo thông minh'], ['live_monitoring', 'Giám Sát Trực Tiếp'],
  ['playback', 'Phát lại'], ['events', 'Quản lý sự kiện'], ['hierarchy', 'Cây tổ chức'], ['sites', 'Quản lý Cơ sở & Khu vực'],
  ['areas', 'Khu Vực'], ['zones', 'Quản lý Phân vùng & Camera'], ['floorplans', 'Bản đồ mặt bằng'], ['devices', 'Quản Lý Camera'],
  ['ptz', 'Điều khiển PTZ'], ['sops', 'Quy trình SOP'], ['ai_configurations', 'Hệ thống AI (Cấu hình AI)'],
  ['edge_nodes', 'Quản Lý thiết bị biên'], ['iot_devices', 'Quản lý thiết bị IoT'], ['iot_history', 'Lịch sử thiết bị IoT'],
  ['ip_speakers', 'Loa thông báo IP & Đàm thoại'], ['storage', 'Quản Lý Lưu Trữ'], ['tools', 'Công Cụ'], ['system', 'Quản Trị Hệ Thống'],
  ['organizations', 'Doanh nghiệp & Tổ chức'], ['departments', 'Phòng ban & Bộ phận'], ['users', 'Người dùng & Tài khoản'],
  ['roles', 'Vai trò & Quyền hạn'], ['licenses', 'Giấy phép'], ['features', 'Tính năng Doanh nghiệp (Entitlements)'],
  ['system_logs', 'Nhật ký hệ thống & Traffic API'],
].map(([key, label]) => ({ key, label }));
export const resourceLabel = (k) => RESOURCES.find((r) => r.key === k)?.label ?? k;

export const ACTIONS = [
  ['read', 'Xem'], ['create', 'Thêm'], ['update', 'Sửa'], ['delete', 'Xóa'],
  ['ack', 'Tiếp nhận cảnh báo'], ['operate', 'Vận hành điều khiển'], ['import', 'Nhập'], ['export', 'Xuất'],
].map(([key, label]) => ({ key, label }));
export const actionLabel = (k) => ACTIONS.find((a) => a.key === k)?.label ?? k;

/** Các mục quyền tài nguyên (bỏ các khóa *_tabs, sub_tabs) */
export const permissionEntries = (perms) =>
  Object.entries(perms ?? {}).filter(([k, v]) => Array.isArray(v) && !k.endsWith('_tabs') && v.length > 0);
export const subTabGroups = (perms) =>
  Object.entries(perms?.sub_tabs ?? {}).filter(([, v]) => Array.isArray(v) && v.length > 0);

/** Âm thanh cảnh báo chuẩn hệ thống (laptopAlertSound) — file nằm trong public/sounds/ */
export const SOUND_PRESETS = [
  { id: 'coi_canh_bao', label: 'Tiếng còi cảnh báo', src: '/sounds/coi_canh_bao.mp3' },
  { id: 'chuong_bao_chay', label: 'Tiếng chuông báo cháy', src: '/sounds/chuong_bao_chay.mp3' },
  { id: 'coi_chong_trom', label: 'Tiếng còi chống trộm', src: '/sounds/coi_chong_trom.mp3' },
  { id: 'bip_lien_tuc', label: 'Tiếng bíp cảnh báo liên tục', src: '/sounds/bip_lien_tuc.mp3' },
  { id: 'loi_thiet_bi', label: 'Âm thanh cảnh báo lỗi thiết bị hệ thống', src: '/sounds/loi_thiet_bi.mp3' },
];

/** Che bí mật: giữ vài ký tự đầu/cuối */
export function maskSecret(s, head = 6, tail = 4) {
  const v = String(s ?? '');
  if (!v) return '—';
  if (v.length <= head + tail) return '•'.repeat(v.length);
  return `${v.slice(0, head)}${'•'.repeat(8)}${v.slice(-tail)}`;
}

/** Bỏ dấu tiếng Việt và tạo mã tự động từ tên (vd. "Phòng Kỹ thuật" → "PHONG-KY-THUAT") */
export function codeFromName(name, max = 50) {
  return String(name ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D')
    .trim().toUpperCase().replace(/[^A-Z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, max).replace(/-+$/g, '');
}

export const includesText = (hay, q) => !q || hay.filter(Boolean).join(' ').toLowerCase().includes(q.trim().toLowerCase());

// ---------- Chính sách mật khẩu (passwordPolicy) ----------
export const DEFAULT_POLICY = Object.freeze({ min_length: 12, max_length: 64, require_lowercase: true, require_uppercase: true, require_digit: true, require_special: true });

export function normalizePolicy(p) {
  if (!p || typeof p !== 'object') return { ...DEFAULT_POLICY };
  const src = p.password_policy ?? p.meta?.password_policy ?? p;
  let min = Number.isInteger(Number(src.min_length)) ? Number(src.min_length) : 12;
  min = Math.min(64, Math.max(6, min));
  let max = Number.isInteger(Number(src.max_length)) ? Number(src.max_length) : 64;
  if (max > 64 || max < min) max = 64;
  const flag = (k) => (src[k] !== undefined ? !!src[k] : true);
  return { min_length: min, max_length: max, require_lowercase: flag('require_lowercase'), require_uppercase: flag('require_uppercase'), require_digit: flag('require_digit'), require_special: flag('require_special') };
}

/** Chính sách theo tổ chức của người dùng (resolvePasswordPolicy) */
export function policyFor(me, orgId, orgs = []) {
  const id = Number(orgId ?? me?.active_organization_id ?? me?.organization_id ?? 0);
  const org = orgs.find((o) => Number(o.id) === id) ?? me?.organizations?.find((o) => Number(o.id) === id);
  if (org?.password_policy || org?.meta?.password_policy) return normalizePolicy(org.password_policy ?? org.meta.password_policy);
  return normalizePolicy(me?.password_policy);
}

export function checkPassword(pw, policy) {
  const p = normalizePolicy(policy);
  const v = typeof pw === 'string' ? pw : '';
  const checks = {
    length: v.length >= p.min_length && v.length <= p.max_length,
    lower: /[a-z]/.test(v), upper: /[A-Z]/.test(v), digit: /[0-9]/.test(v), special: /[^A-Za-z0-9\s]/.test(v),
  };
  const rules = [];
  if (p.require_lowercase) rules.push('chữ thường');
  if (p.require_uppercase) rules.push('chữ hoa');
  if (p.require_digit) rules.push('chữ số');
  if (p.require_special) rules.push('ký tự đặc biệt');
  const valid = !!v.trim() && checks.length && (!p.require_lowercase || checks.lower) && (!p.require_uppercase || checks.upper)
    && (!p.require_digit || checks.digit) && (!p.require_special || checks.special);
  let message = '';
  if (!v.trim()) message = 'Mật khẩu không được để trống';
  else if (v.length > p.max_length) message = `Mật khẩu không được vượt quá ${p.max_length} ký tự`;
  else if (!valid) message = rules.length ? `Mật khẩu phải có tối thiểu ${p.min_length} ký tự, gồm ${rules.join(', ')}` : `Mật khẩu phải có tối thiểu ${p.min_length} ký tự`;
  return { valid, checks, policy: p, message };
}

export function passwordPlaceholder(policy) {
  const p = normalizePolicy(policy);
  const r = [p.require_lowercase && 'chữ thường', p.require_uppercase && 'chữ hoa', p.require_digit && 'chữ số', p.require_special && 'ký tự đặc biệt'].filter(Boolean);
  return r.length ? `Tối thiểu ${p.min_length} ký tự (${r.join(', ')})` : `Tối thiểu ${p.min_length} ký tự`;
}

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
