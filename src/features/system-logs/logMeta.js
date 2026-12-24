// Nhãn, màu và tiện ích định dạng của Nhật ký hệ thống (bản gốc: OrganizationSystemLogs).
import {
  Activity, CheckCircle2, Eye, Globe, LogIn, LogOut, Monitor, PenLine, PlusCircle, RotateCcw, Search,
  Settings, ShieldAlert, Smartphone, Tablet, Trash2, Upload, Users, Download,
} from 'lucide-react';

export const RESOURCE_LABEL = {
  auth: 'Xác thực (Đăng nhập / Đăng xuất)',
  camera: 'Camera',
  ptz: 'Điều khiển PTZ',
  ai_module: 'Module AI',
  smart_face: 'Nhận diện khuôn mặt',
  vehicle: 'Phương tiện & Biển số',
  counting: 'Đếm người & Mật độ',
  thermal: 'Camera nhiệt',
  hierarchy: 'Cây phân cấp tổ chức',
  site: 'Địa điểm (Site)',
  zone: 'Vùng giám sát (Zone)',
  area: 'Khu vực',
  floorplan: 'Bản đồ số & Sơ đồ tầng',
  sop: 'Quy trình xử lý (SOP)',
  event: 'Sự kiện & Cảnh báo',
  alert: 'Cảnh báo',
  storage: 'Lưu trữ',
  recording: 'Bản ghi hình',
  layout: 'Bố cục Live View',
  edge_node: 'Thiết bị biên (Edge Box)',
  iot_device: 'Thiết bị IoT',
  integration: 'Tích hợp & API Key',
  integration_share: 'Chia sẻ dữ liệu tích hợp',
  user: 'Tài khoản người dùng',
  role: 'Vai trò & Phân quyền',
  department: 'Phòng ban',
  organization_branding: 'Thương hiệu tổ chức',
  organization_feature: 'Tính năng tổ chức',
  organization_business: 'Cấu hình tổ chức',
  system: 'Hệ thống',
};
/** Loại tài nguyên hiển thị trong bộ lọc (bản gốc ẩn edge_node). */
export const RESOURCE_OPTIONS = Object.keys(RESOURCE_LABEL).filter((k) => k !== 'edge_node');

const TONES = {
  emerald: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800',
  cyan: 'bg-cyan-50 dark:bg-cyan-950/60 text-cyan-700 dark:text-cyan-400 border-cyan-200 dark:border-cyan-800',
  amber: 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800',
  indigo: 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-400 border-indigo-200 dark:border-indigo-800',
  teal: 'bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-400 border-teal-200 dark:border-teal-800',
  sky: 'bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-400 border-sky-200 dark:border-sky-800',
  rose: 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-800',
  violet: 'bg-violet-50 dark:bg-violet-950/60 text-violet-700 dark:text-violet-400 border-violet-200 dark:border-violet-800',
};

export const CATEGORY = {
  auth: { label: 'Đăng nhập / Đăng xuất', badgeClass: TONES.emerald },
  data_exploitation: { label: 'Khai thác dữ liệu', badgeClass: TONES.cyan },
  alert_handling: { label: 'Xử lý cảnh báo', badgeClass: TONES.amber },
  config_change: { label: 'Thay đổi cấu hình', badgeClass: TONES.indigo },
};

const ACTION = {
  login: { label: 'Đăng nhập', icon: LogIn, badgeClass: TONES.emerald },
  session_resume: { label: 'Mở lại phiên', icon: RotateCcw, badgeClass: TONES.teal },
  logout: { label: 'Đăng xuất', icon: LogOut, badgeClass: TONES.sky },
  login_failed: { label: 'Đăng nhập lỗi', icon: ShieldAlert, badgeClass: TONES.rose },
  create: { label: 'Tạo mới', icon: PlusCircle, badgeClass: TONES.teal },
  update: { label: 'Cập nhật', icon: PenLine, badgeClass: TONES.amber },
  delete: { label: 'Xóa', icon: Trash2, badgeClass: TONES.rose },
  configure: { label: 'Cấu hình', icon: Settings, badgeClass: TONES.indigo },
  export: { label: 'Xuất dữ liệu', icon: Download, badgeClass: TONES.cyan },
  import: { label: 'Nhập dữ liệu', icon: Upload, badgeClass: TONES.violet },
  query: { label: 'Truy vấn dữ liệu', icon: Search, badgeClass: TONES.cyan },
  playback: { label: 'Khai thác bản ghi', icon: Eye, badgeClass: TONES.cyan },
  share_api: { label: 'Chia sẻ tích hợp', icon: Globe, badgeClass: TONES.violet },
  assign: { label: 'Giao việc xử lý', icon: Users, badgeClass: TONES.amber },
  handle_alert: { label: 'Xử lý cảnh báo', icon: ShieldAlert, badgeClass: TONES.amber },
  resolve: { label: 'Đã xử lý', icon: CheckCircle2, badgeClass: TONES.emerald },
  close: { label: 'Đóng sự kiện', icon: CheckCircle2, badgeClass: TONES.emerald },
};

export const SESSION_STATUS = {
  active: { label: 'Đang trực tuyến', badgeClass: TONES.emerald, dotClass: 'bg-emerald-400 animate-pulse' },
  logged_out: { label: 'Đã đăng xuất', badgeClass: TONES.sky, dotClass: 'bg-sky-500 dark:bg-sky-400' },
  failed_login: { label: 'Đăng nhập thất bại', badgeClass: TONES.rose, dotClass: 'bg-rose-500 dark:bg-rose-400' },
};

export const resourceLabel = (r) => {
  if (!r) return 'Hệ thống';
  const k = String(r).trim().toLowerCase();
  return RESOURCE_LABEL[k] || r;
};
export const actionMeta = (a) => {
  const m = ACTION[String(a || 'update').trim().toLowerCase()];
  return m || { label: a || 'Thao tác', icon: Activity, badgeClass: TONES.sky };
};
export const categoryLabel = (c) => CATEGORY[c]?.label || c || 'Hệ thống';
export const statusMeta = (s) => SESSION_STATUS[s] || SESSION_STATUS.logged_out;
export const deviceIcon = (t) => (t === 'mobile' ? Smartphone : t === 'tablet' ? Tablet : Monitor);

const VN = { timeZone: 'Asia/Ho_Chi_Minh' };
/** "18:05:30 18/12/2026" */
export function fmtTs(v) {
  if (!v) return '—';
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleString('vi-VN', { ...VN, hour: '2-digit', minute: '2-digit', second: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' });
}
export function fmtTime(v) {
  if (!v) return '—';
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleTimeString('vi-VN', { ...VN, hour: '2-digit', minute: '2-digit', second: '2-digit' });
}
export function fmtDuration(sec) {
  const n = Number(sec || 0);
  if (!Number.isFinite(n) || n <= 0) return '< 1 phút';
  if (n < 60) return `${n} giây`;
  const h = Math.floor(n / 3600);
  const m = Math.floor((n % 3600) / 60);
  const s = n % 60;
  if (h > 0) return m > 0 ? `${h} giờ ${m} phút` : `${h} giờ`;
  return s > 0 && m < 10 ? `${m} phút ${s}s` : `${m} phút`;
}

/** Khoảng ngày theo dateUtils gốc: Ngày = hôm nay, Tuần = 7 ngày, Tháng = 30 ngày. */
export function rangeFor(id) {
  const t = new Date();
  const p = (n) => String(n).padStart(2, '0');
  const f = (d) => `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  const today = f(t);
  if (id === 'today' || id === 'day') return { from: today, to: today };
  const back = (days) => { const d = new Date(t); d.setDate(t.getDate() - days); return f(d); };
  if (id === 'week') return { from: back(6), to: today };
  if (id === 'month') return { from: back(29), to: today };
  return null;
}

const csvCell = (v) => {
  const s = String(v ?? '');
  return `"${(/^[=+\-@\t\r]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
};
/** Xuất CSV giống bản gốc (BOM UTF-8, tên tệp nhat-ky-he-thong-YYYY-MM-DD.csv). */
export function exportCsv(view, sessions, events) {
  const rows = [];
  if (view === 'sessions') {
    rows.push(['Mã phiên', 'Tài khoản', 'Họ và tên', 'Email', 'Địa chỉ IP', 'Thiết bị / Trình duyệt', 'Đăng nhập lúc', 'Đăng xuất / Hoạt động cuối', 'Thời lượng', 'Trạng thái', 'Số thao tác tài nguyên', 'Tài nguyên tác động']);
    sessions.forEach((s) => rows.push([
      s.session_id || '', s.username || '', s.full_name || '', s.email || '',
      (s.ip_addresses || []).join(', ') || s.ip_address || '', s.device_summary || '',
      fmtTs(s.login_at || s.started_at), fmtTs(s.logout_at || s.last_activity_at), fmtDuration(s.duration_seconds),
      statusMeta(s.status).label, String(s.action_count || 0), (s.resources_touched || []).map(resourceLabel).join(', '),
    ]));
  } else {
    rows.push(['Thời gian', 'Tài khoản', 'Họ và tên', 'Địa chỉ IP', 'Thiết bị', 'Nhóm nghiệp vụ', 'Tài nguyên', 'Hành động', 'Nội dung thao tác', 'API Endpoint', 'Chữ ký toàn vẹn (HMAC-SHA256)']);
    events.forEach((e) => rows.push([
      fmtTs(e.created_at), e.username || '', e.full_name || '', e.ip_address || '', e.device_summary || '',
      categoryLabel(e.log_category), resourceLabel(e.resource_type), actionMeta(e.action).label, e.summary || '',
      e.request_path ? `${e.request_method || ''} ${e.request_path}`.trim() : '', e.integrity_hash || 'Đã ký số IAM',
    ]));
  }
  const text = '\uFEFF' + rows.map((r) => r.map(csvCell).join(',')).join('\n');
  const url = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8;' }));
  const d = new Date(new Date().toLocaleString('en-US', VN));
  const p = (n) => String(n).padStart(2, '0');
  const a = document.createElement('a');
  a.href = url;
  a.setAttribute('download', `nhat-ky-he-thong-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}.csv`);
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
