// Thành phần dùng chung cho các màn quản trị nền tảng (/admin/*).
import { useMemo, useState } from 'react';
import clsx from 'clsx';
import { AlertTriangle, Pencil, Trash2 } from 'lucide-react';
import { useApi, listOf, totalOf, unwrap } from '@/lib/api';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';

/** Đối tượng an toàn từ phản hồi: MSW trả `data: []` khi chưa ghi endpoint admin. */
export const objOf = (body) => {
  const d = unwrap(body);
  return d && typeof d === 'object' && !Array.isArray(d) ? d : {};
};

/**
 * Danh sách có lọc + phân trang phía trình duyệt (dữ liệu ghi không đổi theo tham số).
 * filter(row) → boolean; trả về { query, all, rows (trang hiện tại), filtered, total, page, setPage, pageSize }.
 */
export function useAdminList(path, params, { filter, pageSize = 10, select } = {}) {
  const query = useApi(path, params);
  const [page, setPage] = useState(1);
  const all = useMemo(() => (select ? select(query.data) : listOf(query.data)), [query.data, select]);
  const filtered = useMemo(() => (filter ? all.filter(filter) : all), [all, filter]);
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const cur = Math.min(page, pages);
  const rows = filtered.slice((cur - 1) * pageSize, cur * pageSize);
  return {
    query, all, filtered, rows, page: cur, setPage, pageSize,
    total: filter ? filtered.length : Math.max(filtered.length, totalOf(query.data) || 0),
    pagination: { page: cur, pageSize, total: filtered.length, onChange: setPage },
  };
}

/** Hàng thanh công cụ lọc. */
export const Toolbar = ({ children, className }) => (
  <div className={clsx('card mb-4 flex flex-wrap items-end gap-3 p-4', className)}>{children}</div>
);

/** Thanh tiến trình (0–100), đổi màu theo ngưỡng. */
export function Progress({ value, className, tone }) {
  const v = Math.max(0, Math.min(100, Number(value) || 0));
  const color = tone ?? (v > 85 ? 'bg-rose-500' : v > 70 ? 'bg-amber-500' : 'bg-brand');
  return (
    <div className={clsx('h-1.5 w-full overflow-hidden rounded-full bg-bg-muted', className)}>
      <div className={clsx('h-full rounded-full transition-all', color)} style={{ width: `${Math.max(v ? 2 : 0, v)}%` }} />
    </div>
  );
}

/** Danh sách khóa–giá trị cho modal chi tiết. items: [[nhãn, giá trị], …] */
export const KeyValue = ({ items, className }) => (
  <dl className={clsx('grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm', className)}>
    {items.filter(Boolean).map(([k, v]) => (
      <div key={k} className="contents"><dt className="text-ink-soft">{k}</dt><dd className="min-w-0 break-words font-medium">{v ?? '—'}</dd></div>
    ))}
  </dl>
);

/** Nút thao tác trên dòng: sửa / xóa / tùy ý. */
export function RowActions({ onEdit, onDelete, children }) {
  const stop = (fn) => (e) => { e.stopPropagation(); fn(); };
  return (
    <div className="flex items-center justify-end gap-1">
      {children}
      {onEdit && <IconBtn title="Chỉnh sửa" icon={Pencil} onClick={stop(onEdit)} />}
      {onDelete && <IconBtn title="Xóa" icon={Trash2} onClick={stop(onDelete)} danger />}
    </div>
  );
}

export const IconBtn = ({ title, icon: Icon, onClick, danger, disabled }) => (
  <button type="button" title={title} aria-label={title} onClick={onClick} disabled={disabled}
    className={clsx('rounded-md p-1.5 transition-colors disabled:opacity-40', danger ? 'text-ink-soft hover:bg-rose-50 hover:text-danger dark:hover:bg-rose-900/30' : 'text-ink-soft hover:bg-bg-muted hover:text-ink')}>
    <Icon className="h-4 w-4" aria-hidden />
  </button>
);

/** Hộp xác nhận (xóa, thu hồi…). */
export function ConfirmDialog({ open, title = 'Xác nhận', message, confirmLabel = 'Xóa', danger = true, loading, onConfirm, onClose }) {
  return (
    <Modal open={open} onClose={onClose} title={title} size="sm"
      footer={<><Button variant="secondary" onClick={onClose}>Hủy</Button><Button variant={danger ? 'danger' : 'primary'} loading={loading} onClick={onConfirm}>{confirmLabel}</Button></>}>
      <div className="flex gap-3 text-sm">
        <AlertTriangle className={clsx('mt-0.5 h-5 w-5 shrink-0', danger ? 'text-danger' : 'text-warning')} aria-hidden />
        <div>{message}</div>
      </div>
    </Modal>
  );
}

/** Modal biểu mẫu có nút Lưu/Hủy. */
export function FormModal({ open, title, onClose, onSubmit, loading, submitLabel = 'Lưu', size = 'md', error, children }) {
  return (
    <Modal open={open} onClose={onClose} title={title} size={size}
      footer={<><Button variant="secondary" onClick={onClose}>Hủy</Button><Button loading={loading} onClick={onSubmit}>{submitLabel}</Button></>}>
      <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); onSubmit(); }}>
        {error && <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-danger dark:bg-rose-900/30">{String(error.message ?? error)}</p>}
        {children}
      </form>
    </Modal>
  );
}

/** Công tắc bật/tắt. */
export function Toggle({ checked, onChange, label, disabled }) {
  return (
    <button type="button" role="switch" aria-checked={!!checked} aria-label={label} disabled={disabled}
      onClick={(e) => { e.stopPropagation(); onChange(!checked); }}
      className={clsx('relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors disabled:opacity-50', checked ? 'bg-brand' : 'bg-slate-300 dark:bg-slate-600')}>
      <span className={clsx('inline-block h-4 w-4 rounded-full bg-white shadow transition-transform', checked ? 'translate-x-4' : 'translate-x-0.5')} />
    </button>
  );
}

/** Ô thông tin nhỏ trong thẻ (nhãn + giá trị). */
export const MiniStat = ({ label, value, hint, className }) => (
  <div className={clsx('rounded-lg border border-line bg-bg-muted/50 px-3 py-2', className)}>
    <p className="text-xs text-ink-soft">{label}</p>
    <p className="text-lg font-semibold tabular-nums text-ink">{value ?? '—'}</p>
    {hint && <p className="text-xs text-ink-mute">{hint}</p>}
  </div>
);

/** Bộ thông báo ngắn hiển thị ở góc phải dưới. */
export function useFlash() {
  const [msg, setMsg] = useState(null);
  const flash = (text, tone = 'success') => { setMsg({ text, tone }); setTimeout(() => setMsg(null), 3000); };
  const node = msg && (
    <div role="status" className={clsx('fixed bottom-5 right-5 z-50 rounded-lg px-4 py-2.5 text-sm font-medium text-white shadow-lg', msg.tone === 'error' ? 'bg-danger' : 'bg-success')}>{msg.text}</div>
  );
  return [flash, node];
}

/** Biến form đơn giản: [giá trị, set(field, value), reset(next)] */
export function useForm(initial) {
  const [v, setV] = useState(initial);
  return [v, (k, val) => setV((p) => ({ ...p, [k]: val })), (next) => setV(next ?? initial)];
}
