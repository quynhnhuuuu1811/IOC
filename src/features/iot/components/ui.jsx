// Component giao diện dùng riêng cho màn IoT, lấy class Tailwind từ các chunk gốc
// (Button, Select/CustomDropdown, SearchInput, Table, TablePagination, Dialog, DateRangeSelector).
import { useEffect } from 'react';
import clsx from 'clsx';
import {
  ChevronDown, ChevronUp, ChevronsUpDown, Search, X, Loader2,
  ChevronsLeft, ChevronLeft, ChevronRight, ChevronsRight,
} from 'lucide-react';

const BTN_BASE = 'inline-flex items-center justify-center border font-semibold transition-all duration-150 cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 disabled:pointer-events-none disabled:opacity-50 shrink-0';
const BTN_VARIANT = {
  primary: 'bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white border-transparent shadow-sm focus-visible:ring-blue-500',
  brand: 'bg-brand hover:bg-brand-hover text-white border-transparent shadow-sm focus-visible:ring-brand',
  secondary: 'bg-white dark:bg-bg-card border-slate-200 dark:border-line text-slate-600 dark:text-ink hover:bg-slate-50 dark:hover:bg-bg-muted shadow-sm focus-visible:ring-slate-400',
  ghost: 'bg-transparent border-transparent text-slate-600 dark:text-ink-soft hover:text-slate-900 dark:hover:text-ink hover:bg-slate-100 dark:hover:bg-bg-muted focus-visible:ring-slate-400',
  danger: 'bg-rose-600 hover:bg-rose-700 active:bg-rose-800 text-white border-transparent shadow-sm focus-visible:ring-rose-500',
};
const BTN_SIZE = { xs: 'h-7 px-2 text-xs gap-1 rounded-md', sm: 'h-8 px-2.5 text-xs gap-1.5 rounded-lg', md: 'h-9 px-3.5 text-sm gap-2 rounded-lg' };

export function Btn({ variant = 'primary', size = 'md', loading, className, children, ...rest }) {
  return (
    <button type="button" {...rest} disabled={rest.disabled || loading} className={clsx(BTN_BASE, BTN_VARIANT[variant], BTN_SIZE[size], className)}>
      {loading && <Loader2 className="h-4 w-4 shrink-0 animate-spin" />}
      {children}
    </button>
  );
}

const SEL_SIZE = { sm: 'h-8 pl-2.5 pr-8 text-xs rounded-lg', md: 'h-9 pl-3 pr-9 text-sm rounded-lg', lg: 'h-10 pl-3.5 pr-9 text-sm rounded-xl' };

/** Ô chọn kiểu CustomDropdown của bản gốc (dùng <select> gốc để giữ hành vi bàn phím). */
export function Sel({ value, onChange, options, size = 'md', className, disabled, title, ...rest }) {
  return (
    <div className={clsx('relative w-full', className)}>
      <select value={value} onChange={(e) => onChange(e.target.value)} disabled={disabled} title={title} aria-label={title} {...rest}
        className={clsx('w-full min-w-0 appearance-none truncate border border-slate-200 bg-white font-medium text-slate-900 shadow-sm transition-all duration-200 hover:border-slate-300 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15 dark:border-line dark:bg-bg-card dark:text-ink',
          disabled ? 'cursor-not-allowed text-slate-500 opacity-50 dark:text-ink-mute' : 'cursor-pointer', SEL_SIZE[size])}>
        {options.map((o) => <option key={String(o.value)} value={o.value}>{o.label}</option>)}
      </select>
      <ChevronDown size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-blue-600 dark:text-blue-400" />
    </div>
  );
}

export function SearchBox({ value, onChange, placeholder, className }) {
  return (
    <div className={clsx('relative w-full', className)}>
      <Search size={15} className="pointer-events-none absolute left-[10px] top-1/2 -translate-y-1/2 text-slate-500 dark:text-ink-mute" />
      <input type="text" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder}
        className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-[34px] pr-8 text-sm font-medium text-slate-900 placeholder-slate-500 shadow-sm outline-none transition-all duration-150 hover:border-slate-300 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 dark:border-line dark:bg-bg-card dark:text-ink dark:placeholder-ink-mute" />
      {value && (
        <button type="button" onClick={() => onChange('')} title="Xóa" aria-label="Xóa" className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer rounded p-0.5 text-slate-500 dark:text-slate-400 transition-colors hover:text-slate-900 dark:hover:text-ink"><X size={14} /></button>
      )}
    </div>
  );
}

/* ---------- Bảng ---------- */
export const TableWrap = ({ children, className }) => (
  <div className={clsx('w-full min-w-0 max-w-full overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-[#0f172a]', className)}>
    <table className="w-full min-w-max border-collapse whitespace-nowrap text-left text-sm text-slate-900 dark:text-slate-100">{children}</table>
  </div>
);

export function THead({ columns, sortKey, sortDir, onSort }) {
  return (
    <thead className="bg-slate-100/90 dark:bg-[#1e293b]">
      <tr>
        {columns.map((c) => {
          const active = sortKey === c.key;
          return (
            <th key={c.key} onClick={c.sortable && onSort ? () => onSort(c.key, active && sortDir === 'asc' ? 'desc' : 'asc') : undefined}
              className={clsx('select-none whitespace-nowrap border-b border-slate-200 bg-slate-100/90 px-4 py-3 text-sm font-semibold uppercase tracking-wider text-slate-600 transition-colors dark:border-slate-800 dark:bg-[#1e293b] dark:text-slate-100',
                c.sortable && 'cursor-pointer hover:bg-slate-200/80 dark:hover:bg-slate-800', c.className)}>
              <div className={clsx('inline-flex w-full items-center gap-1.5', c.align === 'center' ? 'justify-center' : c.align === 'right' ? 'justify-end' : 'justify-start')}>
                <span>{c.label}</span>
                {c.sortable && (
                  <span className="shrink-0 text-slate-500 dark:text-slate-400">
                    {active && sortDir === 'asc' && <ChevronUp size={13} className="text-blue-600 dark:text-blue-400" />}
                    {active && sortDir === 'desc' && <ChevronDown size={13} className="text-blue-600 dark:text-blue-400" />}
                    {!active && <ChevronsUpDown size={13} className="opacity-60" />}
                  </span>
                )}
              </div>
            </th>
          );
        })}
      </tr>
    </thead>
  );
}

export const TBody = ({ children }) => <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800">{children}</tbody>;
export const TR = ({ children, onClick, className }) => (
  <tr onClick={onClick} className={clsx('border-b border-slate-200/80 transition-colors hover:bg-slate-100/70 dark:border-slate-800 dark:hover:bg-[#1e293b]', onClick && 'cursor-pointer', className)}>{children}</tr>
);
export const TD = ({ children, className, align, colSpan }) => (
  <td colSpan={colSpan} className={clsx('whitespace-nowrap px-4 py-3.5 text-sm font-normal text-slate-900 dark:text-slate-100', align === 'center' ? 'text-center' : align === 'right' ? 'text-right' : 'text-left', className)}>{children}</td>
);
export const TMessage = ({ colSpan, children }) => (
  <tr><td colSpan={colSpan} className="whitespace-nowrap px-4 py-8 text-center text-sm italic text-slate-500 dark:text-slate-400">{children}</td></tr>
);

/* ---------- Phân trang (TablePagination) ---------- */
const PG_BTN = 'w-8 h-8 flex items-center justify-center rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors shadow-sm cursor-pointer';

export function Pagination({ page, pageSize, total, onPage, onPageSize, unit = 'bản ghi' }) {
  if (!total) return null;
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  const nums = Array.from({ length: pages }, (_, i) => i + 1).filter((n) => n === 1 || n === pages || Math.abs(n - page) <= 1)
    .reduce((acc, n, i, arr) => { if (i > 0 && n - arr[i - 1] > 1) acc.push('…'); acc.push(n); return acc; }, []);
  return (
    <div className="flex select-none flex-col items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm dark:border-line dark:bg-bg-card sm:flex-row">
      <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-slate-600 dark:text-ink">
        <span>Hiển thị {from} – {to} trên tổng số {total} {unit}</span>
        {onPageSize && (
          <div className="ml-1 flex items-center gap-1.5 sm:ml-2">
            <span className="text-slate-600 dark:text-slate-400">Số dòng:</span>
            <select value={pageSize} onChange={(e) => onPageSize(Number(e.target.value))} aria-label="Số dòng trên trang"
              className="cursor-pointer rounded-lg border border-slate-300 bg-slate-50 px-2 py-1 text-xs font-semibold text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100">
              {[10, 20, 50, 100].map((n) => <option key={n} value={n}>{n} / trang</option>)}
            </select>
          </div>
        )}
      </div>
      <div className="flex items-center gap-1.5">
        <button type="button" className={PG_BTN} disabled={page <= 1} onClick={() => onPage(1)} aria-label="Trang đầu"><ChevronsLeft size={16} /></button>
        <button type="button" className={PG_BTN} disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Trang trước"><ChevronLeft size={16} /></button>
        {nums.map((n, i) => (n === '…'
          ? <span key={`e${i}`} className="px-1.5 text-xs font-bold text-slate-500 dark:text-slate-400">…</span>
          : <button key={n} type="button" onClick={() => onPage(n)} className={clsx('flex h-8 min-w-[32px] cursor-pointer items-center justify-center rounded-lg px-2 text-xs font-bold transition-all',
            n === page ? 'border border-blue-600 bg-blue-600 text-white shadow-sm' : 'border border-slate-300 bg-white text-slate-900 shadow-sm hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700')}>{n}</button>))}
        <button type="button" className={PG_BTN} disabled={page >= pages} onClick={() => onPage(page + 1)} aria-label="Trang sau"><ChevronRight size={16} /></button>
        <button type="button" className={PG_BTN} disabled={page >= pages} onClick={() => onPage(pages)} aria-label="Trang cuối"><ChevronsRight size={16} /></button>
      </div>
    </div>
  );
}

/* ---------- Hộp thoại (Dialog) ---------- */
const DLG_SIZE = { sm: 'max-w-md', md: 'max-w-xl', lg: 'max-w-3xl' };

export function Dialog({ open, onClose, title, icon, size = 'md', footer, children }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div role="dialog" aria-modal="true" onClick={onClose}
      className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/75 p-6 font-sans text-slate-900 backdrop-blur-[6px] dark:bg-slate-950/85 dark:text-slate-100 max-sm:items-end max-sm:p-0">
      <div onClick={(e) => e.stopPropagation()}
        className={clsx('relative flex max-h-[88vh] w-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-2xl dark:border-slate-800 dark:bg-[#0f172a] dark:text-slate-100 max-sm:rounded-b-none', DLG_SIZE[size])}>
        <div className="flex items-center gap-3 border-b border-slate-200 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-900/60">
          {icon}
          <h2 className="m-0 min-w-0 flex-1 text-lg font-bold leading-snug text-slate-900 dark:text-white">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Đóng" className="grid h-8 w-8 cursor-pointer place-items-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"><X size={18} /></button>
        </div>
        <div className="flex-1 overflow-auto bg-white p-5 text-slate-900 dark:bg-[#0f172a] dark:text-slate-100">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-[#0c1220]">{footer}</div>}
      </div>
    </div>
  );
}

export const FormField = ({ label, required, error, children, className }) => (
  <label className={clsx('flex flex-col gap-1.5', className)}>
    <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">{label}{required && <span className="ml-1 text-rose-700 dark:text-rose-300">*</span>}</span>
    {children}
    {error && <p className="m-0 text-xs font-medium text-rose-700 dark:text-rose-300">{error}</p>}
  </label>
);

export const TextInput = ({ error, className, ...rest }) => (
  <input {...rest}
    className={clsx('h-9 w-full rounded-lg border bg-white px-2.5 font-sans text-xs font-medium text-slate-900 placeholder-slate-500 shadow-sm outline-none transition-colors duration-150 hover:border-slate-300 dark:bg-bg-card dark:text-ink dark:placeholder-ink-mute',
      error ? 'border-rose-500 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20' : 'border-slate-200 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 dark:border-line', className)} />
);

/* ---------- Bộ chọn khoảng thời gian (DateRangeSelector) ---------- */
export const RANGE_OPTIONS = [
  { value: 'day', label: 'Ngày' }, { value: 'week', label: 'Tuần' }, { value: 'month', label: 'Tháng' }, { value: 'custom', label: 'Khoảng thời gian' },
];

export function RangeTabs({ value, onChange, from, to, onFrom, onTo }) {
  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <div className="inline-flex h-9 max-w-full shrink-0 items-center gap-0.5 overflow-x-auto rounded-xl border border-slate-200/80 bg-slate-100 p-0.5 shadow-sm dark:border-slate-700/80 dark:bg-slate-800 max-md:w-full">
        {RANGE_OPTIONS.map((o) => (
          <button key={o.value} type="button" onClick={() => onChange(o.value)}
            className={clsx('inline-flex h-[30px] min-w-[64px] cursor-pointer items-center justify-center whitespace-nowrap rounded-lg border-0 px-3 text-xs font-bold transition-all duration-150 max-md:flex-1',
              value === o.value ? 'bg-brand !text-white hover:opacity-90 hover:shadow-sm' : 'text-slate-600 hover:bg-white hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-white')}>
            {o.label}
          </button>
        ))}
      </div>
      {value === 'custom' && (
        <div className="inline-flex items-center gap-2 max-md:w-full max-md:flex-wrap">
          <span className="inline-flex h-9 shrink-0 items-center gap-1.5"><span className="shrink-0 select-none text-xs font-semibold text-slate-600 dark:text-ink-soft">Từ</span>
            <input type="datetime-local" value={from} onChange={(e) => onFrom(e.target.value)} className="h-9 rounded-lg border border-slate-200 bg-white px-2 text-xs dark:border-line dark:bg-bg-card dark:text-ink" /></span>
          <span className="inline-flex h-9 shrink-0 items-center gap-1.5"><span className="shrink-0 select-none text-xs font-semibold text-slate-600 dark:text-ink-soft">Đến</span>
            <input type="datetime-local" value={to} onChange={(e) => onTo(e.target.value)} className="h-9 rounded-lg border border-slate-200 bg-white px-2 text-xs dark:border-line dark:bg-bg-card dark:text-ink" /></span>
        </div>
      )}
    </div>
  );
}
