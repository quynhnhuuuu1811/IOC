// Component giao diện bám đúng class Tailwind của bản gốc (Button, SearchInput, Select, Input, Table, TablePagination,
// Dialog/FormModal, ConfirmDialog, StatusBadge) — chỉ dùng trong màn Quản Trị Hệ Thống.
import { forwardRef, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import clsx from 'clsx';
import { AlertTriangle, ChevronDown, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, ChevronsUpDown, ChevronUp, CheckCircle2, Info, Loader2, Search, X, XCircle } from 'lucide-react';

const BTN_BASE = 'inline-flex items-center justify-center border font-semibold transition-all duration-150 cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 disabled:pointer-events-none disabled:opacity-50 shrink-0';
const BTN_VARIANT = {
  primary: 'bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white border-transparent shadow-sm focus-visible:ring-blue-500',
  secondary: 'bg-white dark:bg-[#0f172a] border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 shadow-sm focus-visible:ring-slate-400',
  outline: 'bg-transparent border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 focus-visible:ring-slate-400',
  soft: 'bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-200/60 dark:border-blue-500/20 hover:bg-blue-100 dark:hover:bg-blue-500/20 focus-visible:ring-blue-400',
  danger: 'bg-red-600 hover:bg-red-700 active:bg-red-800 text-white border-transparent shadow-sm focus-visible:ring-red-500',
  'danger-soft': 'bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400 border-red-200/60 dark:border-red-500/20 hover:bg-red-100 dark:hover:bg-red-500/20 focus-visible:ring-red-400',
  success: 'bg-emerald-600 hover:bg-emerald-700 text-white border-transparent shadow-sm focus-visible:ring-emerald-500',
  ghost: 'bg-transparent border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 focus-visible:ring-slate-400',
};
const BTN_SIZE = { xs: 'h-7 px-2 text-xs gap-1 rounded-md', sm: 'h-8 px-2.5 text-xs gap-1.5 rounded-lg', md: 'h-9 px-3.5 text-sm gap-2 rounded-lg', lg: 'h-10 px-4 text-sm font-semibold gap-2 rounded-xl' };
const BTN_ICON = { xs: 'h-7 w-7 p-0 text-xs rounded-md', sm: 'h-8 w-8 p-0 text-xs rounded-lg', md: 'h-9 w-9 p-0 text-sm rounded-lg', lg: 'h-10 w-10 p-0 text-sm rounded-xl' };

export const Button = forwardRef(function Button({ variant = 'primary', size = 'md', iconOnly, loading, className, children, type = 'button', disabled, ...rest }, ref) {
  return (
    <button ref={ref} type={type} disabled={disabled || loading} className={clsx(BTN_BASE, BTN_VARIANT[variant], (iconOnly ? BTN_ICON : BTN_SIZE)[size], className)} {...rest}>
      {loading && <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden />}
      {children}
    </button>
  );
});

const FIELD = 'w-full font-medium bg-white dark:bg-[#0f172a] border text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 outline-none transition-colors duration-150 shadow-sm hover:border-slate-300 dark:hover:border-slate-600 disabled:opacity-50 disabled:cursor-not-allowed';
const FIELD_OK = 'border-slate-200 dark:border-slate-700 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15';
const FIELD_ERR = 'border-rose-500 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20';

export function SearchInput({ value, onChange, placeholder = 'Tìm kiếm...', className = 'w-full sm:w-72 md:w-80' }) {
  return (
    <div className={clsx('relative min-w-0', className)}>
      <Search size={15} className="pointer-events-none absolute left-[10px] top-1/2 -translate-y-1/2 text-slate-400" aria-hidden />
      <input type="text" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder}
        className={clsx(FIELD, FIELD_OK, 'h-9 rounded-lg pl-[34px] pr-8 text-sm')} />
      {value && (
        <button type="button" onClick={() => onChange('')} title="Xóa" aria-label="Xóa" className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer rounded p-0.5 text-slate-400 transition-colors hover:text-slate-600">
          <X size={14} />
        </button>
      )}
    </div>
  );
}

export const Input = forwardRef(function Input({ error, className, icon: Icon, ...rest }, ref) {
  return (
    <div className="relative w-full">
      {Icon && <Icon size={15} className="pointer-events-none absolute left-[10px] top-1/2 -translate-y-1/2 text-slate-400" aria-hidden />}
      <input ref={ref} aria-invalid={error || undefined} className={clsx(FIELD, error ? FIELD_ERR : FIELD_OK, 'h-9 rounded-lg px-3 text-sm', Icon && 'pl-[34px]', className)} {...rest} />
    </div>
  );
});

export function Textarea({ error, className, ...rest }) {
  return <textarea className={clsx(FIELD, error ? FIELD_ERR : FIELD_OK, 'min-h-[72px] rounded-lg px-3 py-2 text-sm', className)} {...rest} />;
}

/** Hộp chọn: kiểu nút của CustomDropdown gốc (h-9 rounded-lg, mũi tên bên phải) trên thẻ select gốc */
export function Select({ value, onChange, options = [], placeholder, className, disabled, ...rest }) {
  return (
    <div className={clsx('relative w-full min-w-0', className)}>
      <select value={value ?? ''} disabled={disabled} onChange={(e) => onChange(e.target.value)}
        className={clsx(FIELD, FIELD_OK, 'h-9 cursor-pointer appearance-none truncate rounded-lg pl-3 pr-9 text-sm')} {...rest}>
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      <ChevronDown size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-500" aria-hidden />
    </div>
  );
}

export function Label({ children, required, className }) {
  return (
    <label className={clsx('flex items-center gap-1 text-xs font-bold text-slate-700 dark:text-slate-300', className)}>
      <span>{children}</span>{required && <span className="text-red-500">*</span>}
    </label>
  );
}
export const FieldError = ({ children }) => (children ? (
  <span className="mt-0.5 flex items-center gap-1.5 text-xs font-semibold text-red-500 dark:text-red-400"><AlertTriangle size={13} className="shrink-0" />{children}</span>
) : null);
export function FormField({ label, required, error, hint, children, className }) {
  return (
    <div className={clsx('flex flex-col gap-1.5', className)}>
      {label && <Label required={required}>{label}</Label>}
      {children}
      <FieldError>{error}</FieldError>
      {hint && !error && <p className="m-0 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">{hint}</p>}
    </div>
  );
}

export function Toggle({ checked, onChange, disabled, label }) {
  return (
    <button type="button" role="switch" aria-checked={!!checked} aria-label={label} disabled={disabled} onClick={() => onChange(!checked)}
      className={clsx('relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors disabled:cursor-not-allowed disabled:opacity-50',
        checked ? 'bg-blue-600' : 'bg-slate-200 dark:bg-slate-700')}>
      <span className={clsx('inline-block h-5 w-5 rounded-full bg-white shadow transition-transform', checked ? 'translate-x-5' : 'translate-x-0')} />
    </button>
  );
}

// ---------- Bảng ----------
export const Table = ({ children, className }) => (
  <div className={clsx('w-full min-w-0 max-w-full overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-[#0f172a]', className)}>
    <table className="w-full min-w-max border-collapse whitespace-nowrap text-left text-sm text-slate-800 dark:text-slate-100">{children}</table>
  </div>
);
export const THead = ({ children }) => <thead className="bg-slate-100/90 dark:bg-[#1e293b]"><tr>{children}</tr></thead>;
export function Th({ children, align = 'left', sortable, sortDirection, onSort, className }) {
  const al = align === 'center' ? 'text-center justify-center' : align === 'right' ? 'text-right justify-end' : 'text-left justify-start';
  return (
    <th onClick={sortable ? onSort : undefined}
      className={clsx('select-none whitespace-nowrap border-b border-slate-200 bg-slate-100/90 px-4 py-3 text-sm font-semibold uppercase tracking-wider text-slate-700 transition-colors dark:border-slate-800 dark:bg-[#1e293b] dark:text-slate-200',
        sortable && 'cursor-pointer hover:bg-slate-200/80 dark:hover:bg-slate-800', className)}>
      <div className={clsx('inline-flex w-full items-center gap-1.5', al)}>
        <span>{children}</span>
        {sortable && (
          <span className="shrink-0 text-slate-400">
            {sortDirection === 'asc' && <ChevronUp size={13} className="text-blue-600 dark:text-blue-400" />}
            {sortDirection === 'desc' && <ChevronDown size={13} className="text-blue-600 dark:text-blue-400" />}
            {!sortDirection && <ChevronsUpDown size={13} className="opacity-60" />}
          </span>
        )}
      </div>
    </th>
  );
}
export const TBody = ({ children }) => <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800">{children}</tbody>;
export const Tr = ({ children, className, onClick }) => (
  <tr onClick={onClick} className={clsx('border-b border-slate-200/80 transition-colors hover:bg-slate-100/70 dark:border-slate-800 dark:hover:bg-[#1e293b]', onClick && 'cursor-pointer', className)}>{children}</tr>
);
export const Td = ({ children, align = 'left', className, colSpan }) => (
  <td colSpan={colSpan} className={clsx('whitespace-nowrap px-4 py-3.5 text-sm font-normal text-slate-800 dark:text-slate-100', align === 'right' ? 'text-right' : align === 'center' ? 'text-center' : 'text-left', className)}>{children}</td>
);
export const TableMessage = ({ colSpan, children }) => (
  <tr><td colSpan={colSpan} className="whitespace-nowrap px-4 py-8 text-center text-sm italic text-slate-500 dark:text-slate-400">{children}</td></tr>
);

export function TablePagination({ page, limit, total, onPageChange, onLimitChange, unit = 'bản ghi' }) {
  if (!total) return null;
  const pages = Math.max(1, Math.ceil(total / limit));
  const from = (page - 1) * limit + 1; const to = Math.min(page * limit, total);
  const btn = 'w-8 h-8 flex items-center justify-center rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors shadow-sm cursor-pointer';
  return (
    <div className="flex select-none flex-col items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm dark:border-slate-700 dark:bg-[#0f172a] sm:flex-row">
      <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-slate-700 dark:text-slate-200">
        <span>Hiển thị {from} – {to} trên tổng số {total} {unit}</span>
        <div className="ml-1 flex items-center gap-1.5 sm:ml-2">
          <span className="text-slate-600 dark:text-slate-400">Số dòng:</span>
          <select value={limit} onChange={(e) => onLimitChange(Number(e.target.value))} aria-label="Số dòng trên trang"
            className="cursor-pointer rounded-lg border border-slate-300 bg-slate-50 px-2 py-1 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
            {[10, 20, 50, 100].map((n) => <option key={n} value={n}>{n} / trang</option>)}
          </select>
        </div>
      </div>
      <div className="flex items-center gap-1.5">
        <button type="button" className={btn} disabled={page <= 1} onClick={() => onPageChange(1)} aria-label="Trang đầu"><ChevronsLeft size={16} /></button>
        <button type="button" className={btn} disabled={page <= 1} onClick={() => onPageChange(page - 1)} aria-label="Trang trước"><ChevronLeft size={16} /></button>
        <span className="px-2 text-xs font-semibold tabular-nums text-slate-700 dark:text-slate-200">{page} / {pages}</span>
        <button type="button" className={btn} disabled={page >= pages} onClick={() => onPageChange(page + 1)} aria-label="Trang sau"><ChevronRight size={16} /></button>
        <button type="button" className={btn} disabled={page >= pages} onClick={() => onPageChange(pages)} aria-label="Trang cuối"><ChevronsRight size={16} /></button>
      </div>
    </div>
  );
}

export function StatusBadge({ status }) {
  const s = String(status ?? '').toLowerCase().trim();
  const on = s === 'active' || s === 'online' || status === 1 || status === true;
  return (
    <span className={clsx('inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-bold',
      // Bản gốc: lớp bg-*/15 & border-*/30 không có trong CSS đã build → viền xám #dde5f1, nền trong suốt.
      on ? 'border-[#dde5f1] bg-transparent text-[#0c7237] dark:border-slate-700 dark:text-emerald-300' : 'border-[#dde5f1] bg-transparent text-rose-700 dark:border-slate-700 dark:text-rose-300')}>
      <span className={clsx('h-1.5 w-1.5 rounded-full', on ? 'animate-pulse bg-emerald-600 dark:bg-emerald-400' : 'bg-rose-600 dark:bg-rose-400')} />
      {on ? 'Đang hoạt động' : 'Ngừng hoạt động'}
    </span>
  );
}

/** Khung thẻ của các tab (bg-white border rounded-xl p-4 sm:p-5) */
export const Panel = ({ children, className }) => (
  <div className={clsx('flex min-w-0 flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#0f172a] sm:p-5', className)}>{children}</div>
);
export function PanelHeader({ icon: Icon, title, actions }) {
  return (
    <div className="flex flex-col items-stretch justify-between gap-3 border-b border-slate-200 pb-4 dark:border-slate-800 sm:flex-row sm:items-center sm:gap-4">
      <h2 className="m-0 flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-slate-100">
        {Icon && <Icon className="shrink-0 text-blue-600" size={22} />}{title}
      </h2>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
export function ResetFilterButton({ onClick }) {
  return (
    <button type="button" onClick={onClick} title="Xóa tất cả bộ lọc"
      className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-600 transition-all hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-400 dark:hover:bg-rose-900/40">
      <XCircle size={13} /><span>Xóa bộ lọc</span>
    </button>
  );
}

// ---------- Hộp thoại ----------
const DIALOG_SIZE = { sm: 'max-w-[440px]', md: 'max-w-[640px]', lg: 'max-w-[880px]', xl: 'max-w-[1120px]' };

export function Dialog({ open, onClose, title, description, icon, iconClassName, size = 'md', footer, busy, children, contentClassName = 'p-4' }) {
  useEffect(() => {
    if (!open) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => { if (e.key === 'Escape' && !busy) onClose?.(); };
    window.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', onKey); };
  }, [open, busy, onClose]);
  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-[210000] flex items-center justify-center bg-black/75 p-6 font-sans text-slate-900 backdrop-blur-[6px] dark:bg-slate-950/85 dark:text-slate-100 max-sm:items-end max-sm:p-0"
      onMouseDown={(e) => { if (e.target === e.currentTarget && !busy) onClose?.(); }}>
      <section role="dialog" aria-modal="true" aria-label={typeof title === 'string' ? title : undefined}
        className={clsx('relative flex max-h-[88vh] w-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-2xl dark:border-slate-800 dark:bg-[#0f172a] dark:text-slate-100 max-sm:max-h-[94vh] max-sm:rounded-b-none', DIALOG_SIZE[size])}>
        {(title || description || icon) && (
          <header className="flex items-center gap-3 border-b border-slate-200 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-900/60">
            {icon && <div className={clsx('grid h-9 w-9 shrink-0 place-items-center rounded-xl', iconClassName || 'bg-slate-100 text-blue-600 dark:bg-slate-800 dark:text-blue-400')} aria-hidden>{icon}</div>}
            <div className="min-w-0 flex-1">
              {title && <h2 className="m-0 text-base font-bold leading-snug text-slate-900 dark:text-white sm:text-lg">{title}</h2>}
              {description && <p className="m-0 mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">{description}</p>}
            </div>
            <button type="button" onClick={onClose} disabled={busy} aria-label="Đóng"
              className="grid h-8 w-8 cursor-pointer place-items-center rounded-lg border-0 bg-transparent text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:opacity-45 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white">
              <X size={18} />
            </button>
          </header>
        )}
        <div className={clsx('flex-1 overflow-auto bg-white text-slate-800 dark:bg-[#0f172a] dark:text-slate-100', contentClassName)}>{children}</div>
        {footer && <footer className="flex justify-end gap-2 border-t border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-[#0c1220]">{footer}</footer>}
      </section>
    </div>,
    document.body,
  );
}

export function ConfirmDialog({ open, title = 'Xác nhận xóa', description, confirmLabel = 'Xóa', onConfirm, onClose, loading }) {
  return (
    <Dialog open={open} onClose={onClose} title={title} size="sm" busy={loading}
      icon={<AlertTriangle size={20} />} iconClassName="bg-red-50 text-red-600 border border-red-200 dark:bg-red-950/40 dark:text-red-400 dark:border-red-900/50"
      footer={<>
        <Button variant="secondary" onClick={onClose} disabled={loading}>Hủy</Button>
        <Button variant="danger" onClick={onConfirm} disabled={loading} aria-busy={loading}>{loading ? 'Đang xử lý...' : confirmLabel}</Button>
      </>}>
      <p className="text-sm leading-relaxed text-slate-500 dark:text-slate-400">{description}</p>
    </Dialog>
  );
}

/** Ô thông báo lỗi chung trong form */
export const FormAlert = ({ children }) => (children ? (
  <div className="flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs font-semibold text-red-600 dark:border-red-800 dark:bg-red-950/40 dark:text-red-400">
    <AlertTriangle size={14} className="shrink-0" /><span>{children}</span>
  </div>
) : null);

// ---------- Toast ----------
let toasts = []; const subs = new Set(); let seq = 0;
const emit = () => subs.forEach((f) => f());
export function toast(message, type = 'success') {
  const id = ++seq; toasts = [...toasts, { id, message, type }]; emit();
  setTimeout(() => { toasts = toasts.filter((t) => t.id !== id); emit(); }, 3500);
}
const subscribe = (f) => { subs.add(f); return () => subs.delete(f); };
export function Toaster() {
  const list = useSyncExternalStore(subscribe, () => toasts);
  return createPortal(
    <div className="pointer-events-none fixed right-4 top-4 z-[220000] flex w-80 flex-col gap-2" aria-live="polite">
      {list.map((t) => {
        const Icon = t.type === 'error' ? XCircle : t.type === 'warning' ? AlertTriangle : t.type === 'info' ? Info : CheckCircle2;
        return (
          <div key={t.id} role="status" className={clsx('pointer-events-auto flex items-start gap-2 rounded-xl border bg-white px-3 py-2.5 text-sm font-medium shadow-lg dark:bg-[#0f172a]',
            t.type === 'error' ? 'border-rose-300 text-rose-700 dark:text-rose-300' : t.type === 'warning' ? 'border-amber-300 text-amber-700 dark:text-amber-300' : 'border-emerald-300 text-emerald-700 dark:text-emerald-300')}>
            <Icon size={16} className="mt-0.5 shrink-0" />{t.message}
          </div>
        );
      })}
    </div>,
    document.body,
  );
}

/** Nút sao chép có trạng thái "đã sao chép" */
export function useCopy() {
  const [copied, setCopied] = useState(null);
  const timer = useRef();
  const copy = async (text, key = text) => {
    try { await navigator.clipboard.writeText(text); } catch { /* trình duyệt chặn clipboard */ }
    setCopied(key); toast('Đã sao chép vào bộ nhớ tạm');
    clearTimeout(timer.current); timer.current = setTimeout(() => setCopied(null), 2000);
  };
  return [copied, copy];
}

