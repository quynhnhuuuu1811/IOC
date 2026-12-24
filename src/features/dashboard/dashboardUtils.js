import {
  ShieldAlert, Mic, Car, ShoppingBag, UserCheck, Store, Smile, Thermometer, Waves, TrafficCone, Trash2, PocketKnife,
  LifeBuoy, Swords, CigaretteOff, Hand, PersonStanding, AlertTriangle, HardHat, ArrowLeftRight, Zap, ShieldBan, Activity,
  Users, Footprints, Flame, ScanFace,
} from 'lucide-react';
import { MODULE_TEXT } from './moduleText';

// Cỡ chữ tuỳ biến của bản gốc (.text-micro / .text-nano / .text-submicro trong index.css gốc)
export const MICRO = 'text-[0.6875rem] leading-4 tracking-[0.01em]';
export const NANO = 'text-[0.625rem] leading-[0.875rem]';
export const SUBMICRO = 'text-[10.5px] leading-[0.9375rem] tracking-[0.01em]';

const DAY = 24 * 60 * 60 * 1000;
const isOnline = (c) => String(c?.status || '').toUpperCase() === 'ONLINE';
const isOffline = (c) => String(c?.status || '').toUpperCase() === 'OFFLINE';

/** Camera ngoại tuyến: "off" nếu còn hoạt động trong 7 ngày, ngược lại "disconnected" (giống examCenters gốc). */
export function offlineKind(cam, now = Date.now()) {
  const ts = Object.hasOwn(cam ?? {}, 'last_online_at') ? cam.last_online_at : cam?.updated_at;
  const t = ts ? Date.parse(ts) : NaN;
  return Number.isFinite(t) && now - t <= 7 * DAY ? 'off' : 'disconnected';
}

/** Tổng hợp trạng thái camera từ /dashboard/summary (nếu có) hoặc danh sách camera. */
export function cameraStats(summary, cameras) {
  const list = Array.isArray(cameras) ? cameras : [];
  const s = summary?.cameras;
  const total = s?.total ?? list.length;
  const online = Math.min(s?.online ?? list.filter(isOnline).length, total);
  const offline = Math.min(s?.offline ?? list.filter(isOffline).length, total);
  let off = 0;
  let disconnected = offline;
  if (offline > 0) {
    if (s?.off_within_7d != null) { off = Math.min(s.off_within_7d, offline); disconnected = offline - off; }
    else {
      const offs = list.filter(isOffline).filter((c) => offlineKind(c) === 'off').length;
      off = Math.min(offs, offline); disconnected = Math.max(0, offline - off);
    }
  }
  return { total, online, offline, off, disconnected };
}

/** Làm tròn phần trăm sao cho tổng = 100 (largest remainder). */
export function roundPcts(values, total) {
  if (total <= 0) return values.map(() => 0);
  const exact = values.map((v) => (v / total) * 100);
  if (values.reduce((a, b) => a + b, 0) !== total) return exact.map((v) => Math.round(v));
  const floor = exact.map(Math.floor);
  const rest = 100 - floor.reduce((a, b) => a + b, 0);
  exact.map((v, i) => ({ i, f: v - floor[i] })).sort((a, b) => b.f - a.f).slice(0, rest).forEach(({ i }) => { floor[i] += 1; });
  return floor;
}

export const clampPct = (v) => { const n = Number(v); return Number.isFinite(n) ? Math.max(0, Math.min(100, n)) : 0; };
export const fmtPct = (v) => { const n = clampPct(v); return Number.isInteger(n) ? `${n}%` : `${Number(n.toFixed(1))}%`; };

/** Mô-đun bật cho tổ chức */
export const moduleEnabled = (m) => m?.is_active !== false && m?.company_is_enabled !== false;
export const isCategory = (m) => String(m?.module_type || 'AI').toUpperCase() === 'CATEGORY';
export const activeModules = (list) => list.filter((m) => moduleEnabled(m) && !isCategory(m));

export const MODULE_ICONS = {
  FACE: ScanFace, FACE_V2: ScanFace, PPE_FACE: ScanFace, SMART_FACE: ScanFace, PLATE: Car, PLATE_RECOGNITION: Car,
  FIRE: Flame, FIRE_SMOKE: Flame, EARLY_FIRE: Flame, INTRUSION: Footprints, INTRUSION_DETECTION: Footprints, CLIMBING: Footprints,
  CLIMBING_DETECTION: Footprints, CROWD: Users, CROWD_DETECTION: Users, BEHAVIOR: Activity, ZONE: ShieldBan, VIRTUAL_FENCE: ShieldBan,
  RESTRICTED_ZONE: ShieldBan, ELECTRIC: Zap, FOOTFALL: ArrowLeftRight, ENTRY_EXIT: ArrowLeftRight, COUNTING: ArrowLeftRight, PPE: HardHat,
  ANOMALY: AlertTriangle, FALL: PersonStanding, FALL_DETECTION: PersonStanding, DANGER_ZONE_HAND_INTRUSION: Hand, SMOKING: CigaretteOff,
  SMOKING_DETECTION: CigaretteOff, FIGHT: Swords, FIGHT_DETECTION: Swords, VIOLENCE_DETECTION: Swords, SUICIDE: LifeBuoy, SUICIDE_ATTEMPT: LifeBuoy,
  WEAPON: PocketKnife, WEAPON_DETECTION: PocketKnife, LITTERING: Trash2, LITTERING_DETECTION: Trash2, SIDEWALK: TrafficCone,
  SIDEWALK_ENCROACHMENT: TrafficCone, WATER_LEVEL: Waves, WATER_LEVEL_DETECTION: Waves, WATER_LEVEL_ALERT: Waves, MUC_NUOC: Waves, FLOOD: Waves,
  FLOOD_DETECTION: Waves, THERMAL: Thermometer, EMOTION: Smile, EMOTION_ANALYSIS: Smile, STORE_STATUS: Store, BANK_BRANCH: Store, BRANCH: Store,
  STAFF: UserCheck, BANK_STAFF: UserCheck, CUSTOMER: ShoppingBag, BANK_CUSTOMER: ShoppingBag, BANK_PLATE: Car, BANK_VEHICLE: Car,
  SPEECH_TO_TEXT: Mic, BANK_SPEECH_TO_TEXT: Mic, RETAIL_SECURITY: ShieldAlert,
};

export const MODULE_COLORS = {
  FACE: '#8b5cf6', FACE_V2: '#8b5cf6', PPE_FACE: '#0f766e', PLATE: '#3b82f6', FIRE: '#ef4444', INTRUSION: '#0f8540', CROWD: '#f59e0b',
  BEHAVIOR: '#06b6d4', ZONE: '#0f8540', ELECTRIC: '#facc15', FOOTFALL: '#14b8a6', PPE: '#0f8540', ENTRY_EXIT: '#ec4899', COUNTING: '#ec4899',
  ANOMALY: '#dc2626', CROWD_DETECTION: '#f59e0b', FALL_DETECTION: '#f97316', DANGER_ZONE_HAND_INTRUSION: '#e11d48', SMOKING_DETECTION: '#64748b',
  FIGHT_DETECTION: '#b91c1c', INTRUSION_DETECTION: '#ea580c', SUICIDE_ATTEMPT: '#7f1d1d', WEAPON_DETECTION: '#991b1b', LITTERING_DETECTION: '#14b8a6',
  LITTERING: '#14b8a6', SIDEWALK_ENCROACHMENT: '#eab308', SIDEWALK: '#eab308', WATER_LEVEL_DETECTION: '#0284c7', WATER_LEVEL: '#0284c7',
  THERMAL: '#f97316', EMOTION: '#ec4899', EMOTION_ANALYSIS: '#ec4899', STORE_STATUS: '#f59e0b', BANK_BRANCH: '#f59e0b', BRANCH: '#f59e0b',
  STAFF: '#8b5cf6', BANK_STAFF: '#8b5cf6', CUSTOMER: '#ec4899', BANK_CUSTOMER: '#ec4899', BANK_PLATE: '#3b82f6', BANK_VEHICLE: '#3b82f6',
  SPEECH_TO_TEXT: '#2563eb', BANK_SPEECH_TO_TEXT: '#2563eb', RETAIL_SECURITY: '#e11d48',
};

export const moduleLabel = (m) => { const c = String(m?.code || '').toUpperCase(); return MODULE_TEXT[c]?.label || m?.name || c; };
export const moduleDesc = (m) => MODULE_TEXT[String(m?.code || '').toUpperCase()]?.description || 'Hệ thống AI đang hoạt động';

/** Đường dẫn trang chi tiết mô-đun (giống bản gốc) */
export function modulePath(code) {
  const c = String(code || '').toUpperCase();
  if (c === 'COUNTING' || c === 'ENTRY_EXIT') return '/service/counting';
  if (c === 'THERMAL') return '/applications/thermal';
  return `/ai-modules/${String(code || '').toLowerCase()}`;
}
