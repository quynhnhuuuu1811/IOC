// Hằng số dùng chung của tab "Cấu hình Cảnh báo" (bản gốc: chunk Alerts + laptopAlertSound).
import {
  Bell, Car, CameraOff, Flame, HardDrive, HardHat, PersonStanding, Radio, ScanFace, Shield, Swords, Users,
} from 'lucide-react';

export const SEVERITIES = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'INFO'];

/** Âm thanh chuẩn hệ thống (laptopAlertSound) */
export const SOUND_PRESETS = [
  { key: 'coi_canh_bao', label: 'Tiếng còi cảnh báo', src: '/sounds/coi_canh_bao.mp3' },
  { key: 'chuong_bao_chay', label: 'Tiếng chuông báo cháy', src: '/sounds/chuong_bao_chay.mp3' },
  { key: 'coi_chong_trom', label: 'Tiếng còi chống trộm', src: '/sounds/coi_chong_trom.mp3' },
  { key: 'bip_lien_tuc', label: 'Tiếng bíp cảnh báo liên tục', src: '/sounds/bip_lien_tuc.mp3' },
  { key: 'loi_thiet_bi', label: 'Âm thanh cảnh báo lỗi thiết bị hệ thống', src: '/sounds/loi_thiet_bi.mp3' },
];
export const DEFAULT_SOUND = 'coi_canh_bao';
export function normalizeSound(v) {
  const s = String(v || '').trim();
  if (!s) return DEFAULT_SOUND;
  const k = s.toLowerCase().replace(/^sound_preset:/, '');
  if (SOUND_PRESETS.some((p) => p.key === k)) return k;
  if (/^(\/|https?:|blob:|data:)/.test(s)) return s;
  return DEFAULT_SOUND;
}

/** Phát thử âm thanh cảnh báo trong N giây */
let previewAudio = null;
let previewTimer = null;
export function playSoundPreview(preset, seconds = 2) {
  try {
    const src = SOUND_PRESETS.find((p) => p.key === preset)?.src || preset || SOUND_PRESETS[0].src;
    previewAudio?.pause();
    clearTimeout(previewTimer);
    previewAudio = new Audio(src);
    previewAudio.loop = seconds > 2;
    previewAudio.play().catch(() => {});
    previewTimer = setTimeout(() => { previewAudio?.pause(); }, Math.max(500, Math.min(seconds * 1000, 60000)));
  } catch { /* trình duyệt chặn phát âm thanh */ }
}

/** Sự kiện mẫu cho khung xem trước tin nhắn (wr) */
export const SAMPLE_EVENTS = [
  { id: 'INTRUSION', category: 'ai', title: 'Cảnh báo Vùng cấm (Xâm nhập hàng rào ảo)', severity: 'HIGH', module: 'Giám sát Vùng cấm & Xâm nhập', camera: 'Cổng Ra Vào BOH', zone: 'Phân vùng Quản lý nhân sự', message: 'Phát hiện đối tượng xâm nhập vào khu vực hàng rào an ninh bị hạn chế.', bboxLabel: 'INTRUSION · 96.4%', icon: Shield, iconColor: 'text-rose-500' },
  { id: 'PLATE', category: 'ai', title: 'Biển số Danh sách đen (15A-969.34)', severity: 'HIGH', module: 'Nhận diện Biển số xe (ITS)', camera: 'Cổng Kiểm Soát Xe Vào', zone: 'Cổng kiểm soát xe chính KCN', message: 'Hệ thống giám sát phương tiện — Cổng kiểm soát xe chính · biển số 15A96934 · danh sách đen.', bboxLabel: 'PLATE · 98.1%', icon: Car, iconColor: 'text-emerald-500' },
  { id: 'FIGHT', category: 'ai', title: 'Cảnh báo ẩu đả / bạo lực', severity: 'HIGH', module: 'Phát hiện Hành vi / Ẩu đả', camera: 'Cổng Phụ Xưởng Sản Xuất', zone: 'Khu vực Cổng phụ xưởng sản xuất', message: 'Camera AI phát hiện hành vi bạo lực / ẩu đả tại khu vực cổng phụ.', bboxLabel: 'FIGHT · 94.2%', icon: Swords, iconColor: 'text-red-600' },
  { id: 'CROWD', category: 'ai', title: 'Cảnh báo tập trung đông người', severity: 'HIGH', module: 'Giám sát Đám đông Bất thường', camera: 'Cổng Ra Vào BOH', zone: 'Sảnh chính văn phòng điều hành', message: 'Phát hiện tập trung đông người bất thường (vượt quá ngưỡng cho phép).', bboxLabel: 'CROWD · 95.0%', icon: Users, iconColor: 'text-indigo-500' },
  { id: 'IOT_SENSOR', category: 'iot', title: 'Cảnh báo Cảm biến Môi trường Vượt ngưỡng', severity: 'HIGH', module: 'Cảm biến Môi trường IoT', camera: 'Trạm Quan Trắc Cảm Biến', zone: 'Trạm Quan trắc Môi trường số 1', message: 'Nhiệt độ phòng trạm biến áp đạt 48.5°C (ngưỡng 45°C), mực nước tăng 65cm.', bboxLabel: 'SENSOR ALERT · 99.0%', icon: Radio, iconColor: 'text-purple-500' },
  { id: 'FACE', category: 'ai', title: 'Nhận diện Khuôn mặt Người lạ', severity: 'MEDIUM', module: 'Nhận diện Gương mặt (Face ID)', camera: 'Sảnh Đón Khách Chính', zone: 'Khu vực Sảnh đón khách', message: 'Phát hiện khuôn mặt chưa đăng ký trong danh sách nhân viên KCN.', bboxLabel: 'FACE · 97.3%', icon: ScanFace, iconColor: 'text-blue-500' },
  { id: 'FIRE', category: 'ai', title: 'Phát hiện Cháy khói tại Xưởng A', severity: 'HIGH', module: 'Cảnh báo Cháy khói AI', camera: 'Phân Xưởng Sản Xuất A', zone: 'Phân xưởng Sản xuất 1', message: 'Cảm biến quang học AI phát hiện dấu hiệu khói và ngọn lửa vượt ngưỡng an toàn.', bboxLabel: 'FIRE/SMOKE · 98.7%', icon: Flame, iconColor: 'text-amber-500' },
  { id: 'PPE', category: 'ai', title: 'Vi phạm Trang bị Bảo hộ Lao động (PPE)', severity: 'HIGH', module: 'Bảo hộ Lao động (PPE)', camera: 'Camera Xưởng Cơ Khí 2', zone: 'Khu vực bắt buộc đội mũ bảo hộ', message: 'Phát hiện công nhân không đội mũ bảo hộ tại khu vực sản xuất.', bboxLabel: 'PPE · 95.8%', icon: HardHat, iconColor: 'text-amber-600' },
  { id: 'FALL', category: 'ai', title: 'Phát hiện Người bị Té ngã', severity: 'HIGH', module: 'Phát hiện Té ngã', camera: 'Camera Hành Lang Tầng 1', zone: 'Khu vực hành lang chung', message: 'Phát hiện người té ngã bất thường, cần kiểm tra hỗ trợ kịp thời.', bboxLabel: 'FALL · 93.5%', icon: PersonStanding, iconColor: 'text-orange-500' },
  { id: 'CAMERA', category: 'basic', hasSnapshot: false, title: 'Cảnh báo Camera Mất tín hiệu', severity: 'HIGH', module: 'Camera mất tín hiệu', camera: 'Camera Cổng Kho B (CAM-KB-02)', zone: 'Khu vực kho vận B', message: 'Camera đã mất kết nối mạng quá 60 giây và chuyển sang trạng thái ngoại tuyến.', icon: CameraOff, iconColor: 'text-rose-500' },
  { id: 'STORAGE', category: 'basic', hasSnapshot: false, title: 'Cảnh báo Dung lượng Lưu trữ sắp đầy (92%)', severity: 'HIGH', module: 'Dung lượng lưu trữ', camera: 'Máy chủ Lưu trữ NVR #01', zone: 'Phân vùng ghi hình /storage', message: 'Dung lượng ổ đĩa lưu trữ đã sử dụng 92% (vượt ngưỡng cảnh báo 85%). Vui lòng kiểm tra chính sách ghi đè.', icon: HardDrive, iconColor: 'text-amber-600' },
];
export const SEVERITY_HEADLINE = {
  CRITICAL: '🚨 [NGUY HIỂM / CRITICAL]', HIGH: '⚠️ [CẢNH BÁO / WARNING]', MEDIUM: '⚡ [CẢNH BÁO VỪA / MEDIUM]', LOW: 'ℹ️ [THÔNG BÁO / LOW]', INFO: 'ℹ️ [THÔNG BÁO / INFO]',
};

/** Loại cảnh báo cho khung giờ "Theo từng loại" (tl) */
export const SCHEDULE_TYPES = [
  { id: 'CAMERA', category: 'basic', icon: CameraOff, color: 'text-rose-500', label: 'Thiết bị Camera' },
  { id: 'STORAGE', category: 'basic', icon: HardDrive, color: 'text-amber-600', label: 'Lưu trữ ổ cứng' },
  { id: 'SYSTEM', category: 'basic', icon: Bell, color: 'text-sky-500', label: 'Hệ thống Smart VMS' },
  { id: 'FIRE', category: 'ai', icon: Flame, color: 'text-amber-500', label: 'Cháy khói (PCCC)' },
  { id: 'INTRUSION', category: 'ai', icon: Shield, color: 'text-rose-500', label: 'Hàng rào ảo / Vùng cấm' },
  { id: 'PLATE', category: 'ai', icon: Car, color: 'text-emerald-500', label: 'Biển số xe' },
  { id: 'FACE', category: 'ai', icon: ScanFace, color: 'text-blue-500', label: 'Khuôn mặt' },
  { id: 'PPE', category: 'ai', icon: HardHat, color: 'text-amber-600', label: 'Đồ bảo hộ (PPE)' },
  { id: 'FIGHT', category: 'ai', icon: Swords, color: 'text-red-600', label: 'Ẩu đả / Bạo lực' },
  { id: 'CROWD', category: 'ai', icon: Users, color: 'text-indigo-500', label: 'Tập trung đông người' },
  { id: 'FALL', category: 'ai', icon: PersonStanding, color: 'text-orange-500', label: 'Té ngã' },
  { id: 'IOT_SENSOR', category: 'iot', icon: Radio, color: 'text-purple-500', label: 'Cảm biến môi trường / IoT' },
];

/** Loại cảnh báo của quy tắc (us) */
export const ALERT_TYPES = [
  ['PLATE', 'Biển số xe'], ['TRAFFIC_VIOLATION', 'Vi phạm giao thông'], ['FIRE', 'Cháy khói (PCCC)'], ['FACE', 'Khuôn mặt'],
  ['ZONE', 'Hàng rào ảo / Vùng cấm'], ['PPE', 'Đồ bảo hộ (PPE)'], ['INTRUSION', 'Leo trèo / Xâm nhập'], ['CROWD', 'Tập trung đông người'],
  ['FIGHT', 'Ẩu đả / Bạo lực'], ['FALL', 'Té ngã'], ['SMOKING', 'Hút thuốc sai quy định'], ['LITTERING', 'Vứt rác bừa bãi'],
  ['SIDEWALK', 'Lấn chiếm lòng lề đường'], ['WATER_LEVEL', 'Mực nước / Ngập úng'], ['RETAIL', 'An ninh & Vận hành bán lẻ'],
  ['THERMAL', 'Camera nhiệt'], ['ENVIRONMENT', 'Cảm biến môi trường / IoT'], ['CAMERA', 'Thiết bị Camera'], ['STORAGE', 'Lưu trữ ổ cứng'],
  ['SYSTEM', 'Hệ thống Smart VMS'], ['SECURITY', 'An ninh trật tự'], ['EXTRA', 'Khác'],
].map(([value, label]) => ({ value, label: `${label} (${value})` }));
export const AI_ALERT_TYPES = ['PLATE', 'TRAFFIC_VIOLATION', 'FIRE', 'FACE', 'ZONE', 'PPE', 'INTRUSION', 'CROWD', 'FIGHT', 'FALL', 'SMOKING', 'LITTERING', 'SIDEWALK', 'WATER_LEVEL', 'RETAIL', 'THERMAL'];
export const alertTypeLabel = (v) => ALERT_TYPES.find((t) => t.value === v)?.label || v || '';

export function defaultCondition(type) {
  if (AI_ALERT_TYPES.includes(type)) return { min_confidence: 0.75 };
  if (type === 'CAMERA') return { timeout_sec: 60 };
  if (type === 'STORAGE') return { threshold: 90 };
  if (type === 'THERMAL') return { threshold: 70 };
  return { threshold: 1 };
}

/** Điều kiện hiển thị trong bảng quy tắc (ol) */
export function conditionLabel(rule) {
  const c = rule?.condition_config || {};
  const type = String(rule?.alert_type || '').toUpperCase();
  if (AI_ALERT_TYPES.includes(type) && c.min_confidence != null) {
    const n = Number(c.min_confidence);
    return `AI ≥ ${n <= 1 ? Math.round(n * 100) : Math.round(n)}%`;
  }
  if (c.timeout_sec != null) return `Timeout: ${c.timeout_sec}s`;
  if (type === 'STORAGE' && c.threshold != null) return `≥ ${c.threshold}%`;
  if (type === 'THERMAL' && c.threshold != null) return `≥ ${c.threshold}°C`;
  if (c.threshold != null) return `≥ ${c.threshold}`;
  const keys = Object.keys(c).filter((k) => k !== 'schedule');
  return keys.length ? `${keys[0]}: ${c[keys[0]]}` : '—';
}

const WEEK = [2, 3, 4, 5, 6, 7, 8];
const WORK = [2, 3, 4, 5, 6];
const DAY_LABEL = { 2: 'T2', 3: 'T3', 4: 'T4', 5: 'T5', 6: 'T6', 7: 'T7', 8: 'CN' };
export const WEEKDAYS = WEEK.map((num) => ({ num, label: DAY_LABEL[num] }));
export const DAYS_ALL = WEEK;
export const DAYS_WORK = WORK;
export const DAYS_WEEKEND = [7, 8];

function daysLabel(days) {
  const d = Array.isArray(days) && days.length ? [...days].sort((a, b) => a - b) : WEEK;
  if (WEEK.every((x) => d.includes(x))) return 'Hàng ngày';
  if (WORK.every((x) => d.includes(x)) && !d.includes(7) && !d.includes(8)) return 'T2 - T6';
  if (!WORK.some((x) => d.includes(x)) && d.includes(7) && d.includes(8)) return 'T7, CN';
  return d.map((x) => DAY_LABEL[x]).filter(Boolean).join(', ');
}
/** Nhãn khung giờ (Aa) */
export function scheduleLabel(s) {
  const mode = String(s?.mode || 'inherit_global').toLowerCase();
  if (mode === 'always') return '24/7 (Luôn báo)';
  if (mode === 'custom') {
    const slots = (Array.isArray(s?.slots) ? s.slots : []).filter((x) => x?.enabled !== false);
    if (!slots.length) return 'Tùy chỉnh (chưa có khung)';
    const f = slots[0];
    const txt = `${daysLabel(f.days)} · ${f.start_time || '00:00'}–${f.end_time || '24:00'}`;
    return slots.length === 1 ? txt : `${txt} (+${slots.length - 1})`;
  }
  return 'Theo khung giờ chung';
}

export function newSlot(variant = 'active', i = 0) {
  return variant === 'quiet'
    ? { id: `slot_${Date.now()}_${i}`, name: 'Ban đêm', days: [...WEEK], start_time: '22:00', end_time: '06:00', enabled: true }
    : { id: `slot_${Date.now()}_${i}`, name: 'Khung giờ áp dụng', days: [...WEEK], start_time: '00:00', end_time: '24:00', enabled: true };
}

export const SEVERITY_PILL = (s) => (s === 'CRITICAL' ? 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/30'
  : s === 'HIGH' ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30'
    : s === 'MEDIUM' ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/30'
      : 'bg-slate-500/10 text-slate-600 dark:text-slate-400 border-slate-500/30');

/** Khoảng thời gian nhanh cho bộ lọc (DateRangeSelector) */
export const RANGE_OPTIONS = [
  { id: 'all', label: 'Tất cả' }, { id: 'today', label: 'Ngày' }, { id: 'week', label: 'Tuần' }, { id: 'month', label: 'Tháng' }, { id: 'custom', label: 'Khoảng thời gian' },
];
const pad = (n) => String(n).padStart(2, '0');
const localIso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
export function rangeFor(id) {
  const now = new Date();
  const from = new Date(now);
  if (id === 'today') from.setHours(0, 0, 0, 0);
  else if (id === 'week') { from.setDate(now.getDate() - 6); from.setHours(0, 0, 0, 0); } else if (id === 'month') { from.setDate(now.getDate() - 29); from.setHours(0, 0, 0, 0); } else return null;
  return { from: localIso(from), to: localIso(now) };
}
