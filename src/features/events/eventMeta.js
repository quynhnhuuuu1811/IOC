// Bảng tra biểu tượng / màu / nhãn cho trang Quản lý sự kiện (theo bản gốc Events chunk).
import {
  Eye, Shield, Car, ShieldAlert, Flame, Thermometer, Users, AlertTriangle, Activity, Store, Radio, Wind,
  CameraOff, Wifi, HardDrive, Server,
} from 'lucide-react';

export const TYPE_ICON = {
  FACE: Eye, FACE_BLACKLIST: Eye, PPE_FACE: Eye, PPE: Shield, PPE_ALERT: Shield,
  PLATE: Car, PLATE_BLACKLIST: Car, TRAFFIC: Car, TRAFFIC_VIOLATION: Car,
  INTRUSION: ShieldAlert, ZONE: Shield, FIRE: Flame, SMOKE: Flame, THERMAL: Thermometer,
  CROWD: Users, CROWD_DETECTION: Users, FIGHT: ShieldAlert, FIGHT_DETECTION: ShieldAlert,
  FALL: AlertTriangle, FALL_DETECTION: AlertTriangle, SMOKING: Flame, SMOKING_DETECTION: Flame,
  LITTERING: AlertTriangle, LITTERING_DETECTION: AlertTriangle, SIDEWALK: AlertTriangle, SIDEWALK_ENCROACHMENT: AlertTriangle,
  WATER_LEVEL: Activity, WATER_LEVEL_DETECTION: Activity, BEHAVIOR: Activity, ANOMALY: Activity,
  RETAIL: Store, RETAILER: Store, RETAIL_SECURITY: Store, CUSTOMER: Store, STAFF: Store, STORE_STATUS: Store,
  ENVIRONMENT: Wind, SENSOR: Radio, IOT_SENSOR: Radio,
  CAMERA: CameraOff, CAMERA_STATUS: CameraOff, CAMERA_OFFLINE: CameraOff, CAMERA_ONLINE: Wifi,
  STORAGE: HardDrive, STORAGE_FULL: HardDrive, SYSTEM: Server, NODE_OFFLINE: Server, NODE_ONLINE: Server,
};

export const TYPE_COLOR = {
  FACE: '#8b5cf6', FACE_BLACKLIST: '#e11d48', PPE_FACE: '#0f766e', PPE: '#0f766e', PPE_ALERT: '#0f766e',
  PLATE: '#38bdf8', PLATE_BLACKLIST: '#f43f5e', TRAFFIC: '#38bdf8', TRAFFIC_VIOLATION: '#f97316',
  FIRE: '#ef4444', SMOKE: '#f97316', THERMAL: '#ea580c', INTRUSION: '#9333ea', ZONE: '#a855f7',
  CROWD: '#f5a524', CROWD_DETECTION: '#f5a524', FIGHT: '#dc2626', FIGHT_DETECTION: '#dc2626',
  FALL: '#e11d48', FALL_DETECTION: '#e11d48', SMOKING: '#d97706', SMOKING_DETECTION: '#d97706',
  LITTERING: '#84cc16', LITTERING_DETECTION: '#84cc16', SIDEWALK: '#ca8a04', SIDEWALK_ENCROACHMENT: '#ca8a04',
  WATER_LEVEL: '#0284c7', WATER_LEVEL_DETECTION: '#0284c7', BEHAVIOR: '#06b6d4', ANOMALY: '#06b6d4',
  RETAIL: '#6366f1', RETAILER: '#6366f1', RETAIL_SECURITY: '#6366f1', CUSTOMER: '#6366f1', STAFF: '#6366f1', STORE_STATUS: '#6366f1',
  ENVIRONMENT: '#0f8540', SENSOR: '#0f8540', IOT_SENSOR: '#0f8540',
  CAMERA: '#f43f5e', CAMERA_STATUS: '#f43f5e', CAMERA_OFFLINE: '#f43f5e', CAMERA_ONLINE: '#10b981',
  STORAGE: '#d97706', STORAGE_FULL: '#d97706', SYSTEM: '#64748b', NODE_OFFLINE: '#ef4444', NODE_ONLINE: '#10b981',
};

/** Nhãn loại cảnh báo trong bộ lọc (locales-vi events.*) */
export const TYPE_LABEL = {
  FACE: 'Nhận diện khuôn mặt', PLATE: 'Nhận diện biển số', PLATE_BLACKLIST: 'Biển số danh sách đen',
  TRAFFIC_VIOLATION: 'Vi phạm giao thông', ZONE: 'Hàng rào ảo / Vùng cấm', INTRUSION: 'Giám sát xâm nhập',
  ANOMALY: 'Hành vi bất thường', BEHAVIOR: 'Hành vi bất thường', FIRE: 'Cảnh báo cháy khói', CROWD: 'Phát hiện đám đông',
  PPE_ALERT: 'Bảo hộ lao động (PPE)', PPE: 'Bảo hộ lao động (PPE)', RETAILER: 'An ninh & Vận hành bán lẻ',
  THERMAL: 'Camera nhiệt / Quá nhiệt', SENSOR: 'Cảm biến & Môi trường',
  CAMERA_STATUS: 'Trạng thái Camera (Trực tuyến / Ngoại tuyến)', STORAGE: 'Dung lượng lưu trữ (Đầy ổ đĩa)',
  SYSTEM: 'Hệ thống Smart VMS', FIGHT: 'Ẩu đả / Hung khí', FALL: 'Té ngã / Hành vi nguy hiểm',
  SMOKING: 'Hút thuốc sai quy định', LITTERING: 'Vứt rác bừa bãi', SIDEWALK: 'Lấn chiếm lòng lề đường',
  WATER_LEVEL: 'Mực nước / Ngập úng',
};

export const SEVERITY = {
  CRITICAL: { bg: 'bg-rose-50', text: 'text-rose-700', border: 'border-rose-200', dot: 'bg-rose-600', label: 'Nghiêm trọng' },
  HIGH: { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200', dot: 'bg-amber-500', label: 'Cao' },
  MEDIUM: { bg: 'bg-sky-50', text: 'text-sky-700', border: 'border-sky-200', dot: 'bg-sky-500', label: 'Trung bình' },
  LOW: { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200', dot: 'bg-emerald-500', label: 'Thấp' },
  INFO: { bg: 'bg-slate-100', text: 'text-slate-600 dark:text-slate-300', border: 'border-slate-200', dot: 'bg-slate-500', label: 'Thông tin' },
};

export const STATUS = {
  NEW: { bg: 'bg-rose-50', text: 'text-rose-700', border: 'border-rose-200', label: 'MỚI' },
  IN_PROGRESS: { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200', label: 'ĐANG XỬ LÝ' },
  DISPATCHED: { bg: 'bg-sky-50', text: 'text-sky-700', border: 'border-sky-200', label: 'ĐÃ ĐIỀU PHỐI' },
  RESOLVED: { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200', label: 'HOÀN TẤT' },
  CLOSED: { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200', label: 'ĐÃ ĐÓNG' },
  REJECTED: { bg: 'bg-slate-100', text: 'text-slate-600 dark:text-slate-300', border: 'border-slate-200', label: 'BÁO GIẢ' },
};

export const SEVERITY_OPTIONS = [
  { value: '', label: 'Tất cả' },
  { value: 'CRITICAL', label: 'Nghiêm trọng' },
  { value: 'HIGH', label: 'Cao' },
  { value: 'MEDIUM', label: 'Trung bình' },
  { value: 'LOW', label: 'Thấp' },
];

export const STATUS_OPTIONS = [
  { value: '', label: 'Tất cả' },
  { value: 'NEW', label: 'Mới' },
  { value: 'IN_PROGRESS', label: 'Đang xử lý' },
  { value: 'DISPATCHED', label: 'Đã điều phối' },
  { value: 'RESOLVED', label: 'Hoàn tất' },
  { value: 'REJECTED', label: 'Báo giả' },
];

export const typeKeys = (e) => [String(e.event_type || '').toUpperCase(), String(e.module_code || e.ai_module_code || e.event_type || '').toUpperCase()];
export const typeIcon = (e) => { const [s, i] = typeKeys(e); return TYPE_ICON[s] || TYPE_ICON[i] || AlertTriangle; };
export const typeColor = (e) => { const [s, i] = typeKeys(e); return TYPE_COLOR[s] || TYPE_COLOR[i] || '#6b7280'; };
export const procStatus = (e) => String(e?.processing_status || 'NEW').toUpperCase();
export const sevOf = (e) => String(e?.severity || 'MEDIUM').toUpperCase();
/** FACE_DETECTED -> "Face Detected" */
export const typeText = (e) => String(e.event_type || '').toLowerCase().split('_').filter(Boolean).map((w) => w[0].toUpperCase() + w.slice(1)).join(' ');
export const statusLabel = (e) => {
  const w = procStatus(e);
  const pct = e.progress_percent > 0 ? ` · ${e.progress_percent}%` : '';
  if (w === 'IN_PROGRESS' || w === 'DISPATCHED') return `${STATUS[w].label}${pct}`;
  return (STATUS[w] ?? STATUS.NEW).label;
};
export const shortName = (n) => (typeof n === 'string' && n.includes('@') ? n.split('@')[0] : n || '');
