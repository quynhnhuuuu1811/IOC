// Thành phần giao diện bám theo bản gốc (Table, TablePagination, Button, input) — dùng cho Devices/Licenses/Features.
import clsx from 'clsx';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Loader2, Search, X } from 'lucide-react';

export const Panel = ({ className, children }) => (
  <div className={clsx('rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-[#0f172a]', className)}>{children}</div>
);

export const TableBox = ({ children, className }) => (
  <div className={clsx('w-full min-w-0 max-w-full overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-[#0f172a]', className)}>
    <table className="w-full min-w-max border-collapse whitespace-nowrap text-left text-sm text-slate-900 dark:text-slate-100">{children}</table>
  </div>
);
export const Th = ({ children, align, className }) => (
  <th scope="col" className={clsx('select-none whitespace-nowrap border-b border-slate-200 bg-slate-100/90 px-4 py-3 text-sm font-semibold uppercase tracking-wider text-slate-600 dark:border-slate-800 dark:bg-[#1e293b] dark:text-slate-100', align === 'right' && 'text-right', className)}>{children}</th>
);
export const Tr = ({ children, onClick, className }) => (
  <tr onClick={onClick} className={clsx('border-b border-slate-200/80 transition-colors hover:bg-slate-100/70 dark:border-slate-800 dark:hover:bg-[#1e293b]', onClick && 'cursor-pointer', className)}>{children}</tr>
);
export const Td = ({ children, align, className, title }) => (
  <td title={title} className={clsx('whitespace-nowrap px-4 py-3.5 text-sm font-normal text-slate-900 dark:text-slate-100', align === 'right' && 'text-right', className)}>{children}</td>
);
export const MsgRow = ({ colSpan, children }) => (
  <tr><td colSpan={colSpan} className="whitespace-nowrap px-4 py-8 text-center text-sm italic text-slate-500 dark:text-slate-400">{children}</td></tr>
);

const BTN_V = {
  primary: 'border-transparent bg-brand text-white shadow-sm hover:bg-brand-hover',
  secondary: 'border-slate-200 bg-white text-slate-600 shadow-sm hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800',
  soft: 'border-blue-200/60 bg-blue-50 text-blue-700 hover:bg-blue-100 dark:border-blue-500/20 dark:bg-blue-500/10 dark:text-blue-400',
  danger: 'border-transparent bg-rose-600 text-white shadow-sm hover:bg-rose-700',
  ghost: 'border-transparent bg-transparent text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800',
};
const BTN_S = { sm: 'h-7 px-2 text-xs gap-1 rounded-md', md: 'h-9 px-3 text-xs gap-2 rounded-lg', lg: 'h-10 px-4 text-sm font-semibold gap-2 rounded-xl', icon: 'h-8 w-8 justify-center rounded-lg' };

export function Btn({ variant = 'secondary', size = 'md', icon: Icon, loading, className, children, ...rest }) {
  return (
    <button type="button" disabled={loading || rest.disabled} {...rest}
      className={clsx('inline-flex shrink-0 cursor-pointer items-center border font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50', BTN_V[variant], BTN_S[size], className)}>
      {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : Icon && <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden />}
      {children}
    </button>
  );
}

export const inputCls = 'h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500/30 dark:border-slate-700 dark:bg-slate-900 dark:text-white';

export const FieldLabel = ({ label, children, className }) => (
  <label className={clsx('block', className)}>
    <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">{label}</span>
    {children}
  </label>
);

export function SearchBox({ value, onChange, placeholder, className }) {
  return (
    <div className={clsx('relative', className)}>
      <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500 dark:text-slate-400" aria-hidden />
      <input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder}
        className={clsx(inputCls, 'pl-[34px] pr-8 [&::-webkit-search-cancel-button]:hidden')} />
      {value && <button type="button" aria-label="Xóa tìm kiếm" onClick={() => onChange('')} className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-500 dark:text-slate-400 hover:text-slate-900"><X className="h-3.5 w-3.5" /></button>}
    </div>
  );
}

export function SelectBox({ value, onChange, options, className, ...rest }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} className={clsx(inputCls, 'cursor-pointer pr-8 font-medium', className)} {...rest}>
      {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  );
}

const pagerBtn = 'flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-900 shadow-sm transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-50 disabled:text-slate-500 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100';

/** Thanh phân trang như TablePagination của bản gốc. */
export function Pager({ page, pageSize, total, onPage, onPageSize, sizes = [10, 20, 50, 100], unit = 'mục' }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const from = total ? (page - 1) * pageSize + 1 : 0;
  const to = Math.min(page * pageSize, total);
  const nums = [];
  for (let i = Math.max(1, page - 1); i <= Math.min(pages, Math.max(1, page - 1) + 2); i++) nums.push(i);
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2.5 dark:border-slate-800 dark:bg-[#0f172a]">
      <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-slate-600 dark:text-slate-300">
        <span>Hiển thị {from} – {to} trên tổng số {total} {unit}</span>
        {onPageSize && (
          <span className="flex items-center gap-1.5">Hiển thị mỗi trang
            <select value={pageSize} onChange={(e) => onPageSize(+e.target.value)} className="cursor-pointer rounded-lg border border-slate-300 bg-slate-50 px-2 py-1 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100">
              {sizes.map((s) => <option key={s} value={s}>{s} / trang</option>)}
            </select>
          </span>
        )}
      </div>
      <div className="flex items-center gap-1.5">
        <button type="button" aria-label="Trang đầu" className={pagerBtn} disabled={page <= 1} onClick={() => onPage(1)}><ChevronsLeft className="h-4 w-4" /></button>
        <button type="button" aria-label="Trang trước" className={pagerBtn} disabled={page <= 1} onClick={() => onPage(page - 1)}><ChevronLeft className="h-4 w-4" /></button>
        {nums.map((n) => (
          <button key={n} type="button" onClick={() => onPage(n)}
            className={clsx(pagerBtn, 'text-xs font-semibold', n === page && '!border-blue-600 !bg-blue-600 !text-white hover:!bg-blue-600')}>{n}</button>
        ))}
        {nums[nums.length - 1] < pages && <><span className="px-1 text-slate-500 dark:text-slate-400">…</span><button type="button" className={clsx(pagerBtn, 'text-xs font-semibold')} onClick={() => onPage(pages)}>{pages}</button></>}
        <button type="button" aria-label="Trang sau" className={pagerBtn} disabled={page >= pages} onClick={() => onPage(page + 1)}><ChevronRight className="h-4 w-4" /></button>
        <button type="button" aria-label="Trang cuối" className={pagerBtn} disabled={page >= pages} onClick={() => onPage(pages)}><ChevronsRight className="h-4 w-4" /></button>
      </div>
    </div>
  );
}

/** Khung modal kiểu bản gốc. */
export function Dialog({ open, onClose, title, subtitle, icon: Icon, size = 'md', footer, children }) {
  if (!open) return null;
  const w = { sm: 'max-w-md', md: 'max-w-xl', lg: 'max-w-3xl', xl: 'max-w-5xl' }[size];
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label={title} className={clsx('flex max-h-[90vh] w-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-2xl dark:border-slate-800 dark:bg-[#0f172a] dark:text-slate-100', w)}>
        <header className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <div className="flex items-start gap-3">
            {Icon && <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-blue-500/20 bg-blue-500/10 text-blue-700 dark:text-blue-400"><Icon className="h-[18px] w-[18px]" /></span>}
            <div><h2 className="text-lg font-bold text-slate-900 dark:text-white">{title}</h2>{subtitle && <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>}</div>
          </div>
          <button type="button" aria-label="Đóng" onClick={onClose} className="rounded-lg p-1.5 text-slate-500 dark:text-slate-400 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800"><X className="h-4 w-4" /></button>
        </header>
        <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer && <footer className="flex justify-end gap-2 border-t border-slate-100 bg-slate-50/60 px-5 py-3 dark:border-slate-800 dark:bg-slate-900/40">{footer}</footer>}
      </div>
    </div>
  );
}
