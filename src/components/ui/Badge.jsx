import clsx from 'clsx';

const TONES = {
  neutral: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  brand: 'bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300',
  success: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
  warning: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
  danger: 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300',
};
export const Badge = ({ tone = 'neutral', className, children }) => (
  <span className={clsx('inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium', TONES[tone], className)}>{children}</span>
);

/** Trạng thái thiết bị/camera chuẩn hóa */
export function StatusBadge({ status }) {
  const s = String(status ?? '').toUpperCase();
  if (['ONLINE', 'ACTIVE', 'RESOLVED', 'ENABLED', 'OK'].includes(s)) return <Badge tone="success">{LABEL[s] ?? s}</Badge>;
  if (['OFFLINE', 'ERROR', 'REJECTED', 'CRITICAL', 'HIGH'].includes(s)) return <Badge tone="danger">{LABEL[s] ?? s}</Badge>;
  if (['MAINTENANCE', 'WARNING', 'MEDIUM', 'IN_PROGRESS', 'DISPATCHED'].includes(s)) return <Badge tone="warning">{LABEL[s] ?? s}</Badge>;
  if (s === 'NEW') return <Badge tone="brand">{LABEL[s]}</Badge>;
  return <Badge>{LABEL[s] ?? (status || '—')}</Badge>;
}
const LABEL = {
  ONLINE: 'Trực tuyến', OFFLINE: 'Mất kết nối', MAINTENANCE: 'Bảo trì', ACTIVE: 'Hoạt động', ENABLED: 'Bật',
  NEW: 'Mới', IN_PROGRESS: 'Đang xử lý', DISPATCHED: 'Đã điều phối', RESOLVED: 'Đã xử lý', REJECTED: 'Từ chối',
  CRITICAL: 'Nghiêm trọng', HIGH: 'Cao', MEDIUM: 'Trung bình', LOW: 'Thấp', WARNING: 'Cảnh báo',
};
