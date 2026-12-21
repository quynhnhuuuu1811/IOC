// Hằng số + tiện ích dùng chung cho màn Thiết bị biên (Edge Nodes).
import clsx from 'clsx';
import { useApi, listOf } from '@/lib/api';

export const AI_MODULES = ['PLATE', 'ZONE', 'FACE', 'FIRE', 'PPE', 'ANOMALY', 'FOOTFALL', 'COUNTING', 'RETAIL', 'UTILITY_POLE', 'THERMAL'];
export const MEDIA_SERVICES = [{ code: 'MEDIAMTX', label: 'Truyền phát RTSP / WebRTC' }, { code: 'FRIGATE', label: 'Ghi hình & NVR' }];

export const STATUS_OPTIONS = [
  { value: 'OFFLINE', label: 'Ngoại tuyến' }, { value: 'ONLINE', label: 'Trực tuyến' },
  { value: 'MAINTENANCE', label: 'Bảo trì' }, { value: 'DISABLED', label: 'Đã vô hiệu' },
];
export const NODE_TYPES = [{ value: 'BOX', label: 'BOX' }, { value: 'SERVER', label: 'MÁY CHỦ' }];
export const PROTOCOLS = ['SSH', 'RDP', 'HTTP', 'HTTPS'].map((v) => ({ value: v, label: v }));
export const DISPATCH_MODES = [
  { value: 'MANUAL', label: 'MANUAL — Gán thủ công' },
  { value: 'AUTO', label: 'AUTO — Tự chia tải & Failover' },
  { value: 'SHADOW', label: 'SHADOW — Chạy thử (không ghi DB)' },
  { value: 'DISABLED', label: 'DISABLED — Tạm ngưng nhận cam' },
];
export const ROLES = [
  { value: 'PRIMARY', label: 'CHÍNH', desc: 'Xử lý chính và ghi sự kiện AI vào hệ thống.' },
  { value: 'SECONDARY', label: 'DỰ PHÒNG', desc: 'Dự phòng, sẵn sàng tiếp nhận khi node chính gặp sự cố.' },
  { value: 'SHADOW', label: 'SHADOW (Chạy thử)', desc: 'Chạy thử đối chiếu song song, không ghi sự kiện vào DB.' },
];

const STATUS_LABEL = { online: 'Trực tuyến', offline: 'Ngoại tuyến', degraded: 'Suy giảm', maintenance: 'Bảo trì', disabled: 'Đã vô hiệu' };
const STATUS_DOT = { online: 'bg-emerald-500', offline: 'bg-slate-400', degraded: 'bg-amber-500', maintenance: 'bg-sky-500', disabled: 'bg-rose-500' };
export const statusLabel = (s) => STATUS_LABEL[String(s || 'offline').toLowerCase()] ?? s;

export function NodeStatus({ status }) {
  const k = String(status || 'offline').toLowerCase();
  return (
    <span className="inline-flex items-center gap-1.5 text-sm font-medium">
      <span className={clsx('h-2 w-2 rounded-full', STATUS_DOT[k] ?? 'bg-slate-400', k === 'online' && 'animate-pulse')} />
      {statusLabel(k)}
    </span>
  );
}

const DISPATCH_TONE = {
  AUTO: 'border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
  SHADOW: 'border-amber-500/30 bg-amber-500/15 text-amber-700 dark:text-amber-300',
  DISABLED: 'border-rose-500/30 bg-rose-500/15 text-rose-700 dark:text-rose-300',
  MANUAL: 'border-slate-400/30 bg-slate-500/15 text-slate-600 dark:text-slate-300',
};
export const Chip = ({ className, children, title }) => (
  <span title={title} className={clsx('inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-[11px] font-semibold', className)}>{children}</span>
);
export const DispatchChip = ({ mode }) => {
  const m = String(mode || 'MANUAL').toUpperCase();
  return <Chip className={DISPATCH_TONE[m] ?? DISPATCH_TONE.MANUAL}>{m}</Chip>;
};
export const moduleChipCls = 'border-sky-200/70 bg-sky-50 text-sky-700 dark:border-sky-800/60 dark:bg-sky-950/60 dark:text-sky-300';

export const pct = (v) => (v != null && Number.isFinite(Number(v)) ? `${Math.round(Number(v))}%` : '—');
export const temp = (v) => (v != null && Number.isFinite(Number(v)) ? `${Number(v).toFixed(1)}°C` : '—');
export function ramPercent(t) {
  if (t?.ram_percent != null && Number.isFinite(Number(t.ram_percent))) return Math.max(0, Math.min(100, Number(t.ram_percent)));
  const u = Number(t?.ram_used_mb); const total = Number(t?.ram_total_mb);
  return !Number.isFinite(u) || !Number.isFinite(total) || total <= 0 ? null : Math.max(0, Math.min(100, (u / total) * 100));
}
export const joinDot = (...a) => a.filter(Boolean).join(' · ');
export function uptime(s) {
  const n = Number(s); if (!Number.isFinite(n) || n <= 0) return '—';
  const d = Math.floor(n / 86400); const h = Math.floor((n % 86400) / 3600); const m = Math.floor((n % 3600) / 60);
  return d ? `${d}n ${h}g` : h ? `${h}g ${m}p` : `${m}p`;
}
export function timeAgo(v) {
  if (!v) return 'Chưa kết nối';
  const diff = (Date.now() - new Date(v).getTime()) / 1000;
  if (!Number.isFinite(diff)) return 'Chưa kết nối';
  if (diff < 60) return 'Vừa xong';
  if (diff < 3600) return `${Math.floor(diff / 60)} phút trước`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} giờ trước`;
  return `${Math.floor(diff / 86400)} ngày trước`;
}
/** Các nhóm dữ liệu quan sát (agent mới/ cũ đặt tên khác nhau). */
export const observed = (n) => ({
  inv: n?.inventory || n?.observed_inventory || {},
  tel: n?.telemetry || n?.observed_telemetry || {},
  net: n?.network || n?.observed_network || {},
  agent: n?.agent || n?.agent_runtime || {},
  sum: n?.observed_summary || {},
});

/** Danh sách tổ chức (dùng cho bộ lọc và biểu mẫu). */
export function useOrganizations() {
  const q = useApi('/user-management/organizations', { page: 1, page_size: 100, include_deleted: false }, { staleTime: 60_000 });
  return listOf(q.data);
}

/** Nút sao chép vào clipboard. */
export async function copyText(text, flash) {
  try { await navigator.clipboard.writeText(text); flash?.('Đã sao chép'); } catch { flash?.('Không thể sao chép', 'error'); }
}
