// Thành phần giao diện theo đúng lớp Tailwind của bản gốc (Table, TablePagination, Select, SearchInput,
// Button, Modal/ConfirmDialog) — dùng cho các màn Tổ chức / Người dùng / Vai trò.
import { useEffect } from 'react';
import clsx from 'clsx';
import { ChevronDown, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Search, X, AlertTriangle, Loader2, ChevronUp, ChevronsUpDown } from 'lucide-react';

/** Superadmin nền tảng thật sự (không gắn tổ chức) — cùng điều kiện với bản gốc. */
export const isPlatformAdmin = (u) => !!u && (!u.organization_id || Number(u.organization_id) === 0) &&
  !!(u.is_system_admin || u.is_superadmin || u.role_code === 'SUPER_ADMIN' || String(u.keycloak_username || u.username || '').toLowerCase() === 'superadmin');

export const Panel = ({ className, children }) => (
  <div className={clsx('flex min-w-0 flex-col gap-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-[#0f172a]', className)}>{children}</div>
);

export const FilterField = ({ label, className, children }) => (
  <div className={clsx('flex flex-col justify-end', className)}>
    <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">{label}</label>
    {children}
  </div>
);

const ctrl = 'h-9 w-full rounded-lg border border-slate-200 bg-white text-sm text-slate-900 shadow-sm outline-none transition-all duration-150 hover:border-slate-300 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 dark:border-slate-700 dark:bg-[#0f172a] dark:text-slate-100';

export function LSearch({ value, onChange, placeholder, className }) {
  return (
    <div className={clsx('relative w-full', className)}>
      <Search size={16} className="pointer-events-none absolute left-[10px] top-1/2 -translate-y-1/2 text-slate-500 dark:text-slate-400" aria-hidden />
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder}
        className={clsx(ctrl, 'pl-9 pr-8 font-medium placeholder-slate-500')} />
      {value && (
        <button type="button" aria-label="Xóa" onClick={() => onChange('')} className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-500 dark:text-slate-400 hover:text-slate-900">
          <X size={14} />
        </button>
      )}
    </div>
  );
}

export function LSelect({ value, onChange, options, className, disabled, ...rest }) {
  return (
    <div className={clsx('relative w-full', className)}>
      <select value={value ?? ''} disabled={disabled} onChange={(e) => onChange(e.target.value)}
        className={clsx(ctrl, 'cursor-pointer appearance-none pl-3 pr-9 font-semibold disabled:cursor-not-allowed disabled:opacity-60')} {...rest}>
        {options.map((o) => <option key={String(o.value)} value={o.value}>{o.label}</option>)}
      </select>
      <ChevronDown size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-blue-600 dark:text-blue-400" aria-hidden />
    </div>
  );
}

export const LInput = ({ className, invalid, ...rest }) => (
  <input className={clsx(ctrl, 'px-3', invalid && 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/15', className)} {...rest} />
);

const VARIANT = {
  primary: 'bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white border-transparent shadow-sm',
  secondary: 'bg-white hover:bg-slate-50 text-slate-600 border-slate-200 shadow-sm dark:bg-slate-900 dark:text-slate-100 dark:border-slate-700 dark:hover:bg-slate-800',
  ghost: 'bg-transparent border-transparent text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800',
  danger: 'bg-rose-600 hover:bg-rose-700 text-white border-transparent shadow-sm',
  warning: 'bg-amber-500 hover:bg-amber-600 text-white border-transparent shadow-sm',
};
export function LButton({ variant = 'primary', icon: Icon, loading, className, children, ...rest }) {
  return (
    <button type="button" disabled={loading || rest.disabled}
      className={clsx('inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-50', VARIANT[variant], className)}
      {...rest}>
      {loading ? <Loader2 size={15} className="animate-spin" /> : Icon && <Icon size={15} aria-hidden />}
      {children}
    </button>
  );
}

/** Nút biểu tượng trên dòng bảng (ghost, sm). */
export const ActionBtn = ({ icon: Icon, title, onClick, disabled, className }) => (
  <button type="button" title={title} aria-label={title} disabled={disabled}
    onClick={(e) => { e.stopPropagation(); onClick?.(); }}
    className={clsx('inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-40 dark:text-slate-300 dark:hover:bg-slate-800', className)}>
    <Icon size={15} aria-hidden />
  </button>
);

export function StatusPill({ active, activeLabel = 'Đang hoạt động', inactiveLabel = 'Ngừng hoạt động' }) {
  return active ? (
    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-400">
      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />{activeLabel}
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-400">
      <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />{inactiveLabel}
    </span>
  );
}

/* ---------- Bảng ---------- */
export const LTable = ({ className, tableClassName, children }) => (
  <div className={clsx('w-full min-w-0 max-w-full overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-[#0f172a]', className)}>
    <table className={clsx('w-full min-w-max border-collapse whitespace-nowrap text-left text-sm text-slate-900 dark:text-slate-100', tableClassName)}>{children}</table>
  </div>
);
export const THead = ({ children }) => <thead className="bg-slate-100/90 dark:bg-[#1e293b]"><tr>{children}</tr></thead>;
export function Th({ children, align = 'left', sortable, dir, onSort, className }) {
  const j = align === 'center' ? 'text-center justify-center' : align === 'right' ? 'text-right justify-end' : 'text-left justify-start';
  return (
    <th scope="col" onClick={sortable ? onSort : undefined}
      className={clsx('select-none whitespace-nowrap border-b border-slate-200 bg-slate-100/90 px-4 py-3 text-sm font-semibold uppercase tracking-wider text-slate-600 transition-colors dark:border-slate-800 dark:bg-[#1e293b] dark:text-slate-100', sortable && 'cursor-pointer hover:bg-slate-200/80 dark:hover:bg-slate-800', className)}>
      <div className={clsx('inline-flex w-full items-center gap-1.5', j)}>
        <span>{children}</span>
        {sortable && (
          <span className="shrink-0 text-slate-500 dark:text-slate-400">
            {dir === 'asc' ? <ChevronUp size={13} className="text-blue-600 dark:text-blue-400" /> : dir === 'desc' ? <ChevronDown size={13} className="text-blue-600 dark:text-blue-400" /> : <ChevronsUpDown size={13} className="opacity-60" />}
          </span>
        )}
      </div>
    </th>
  );
}
export const TBody = ({ children }) => <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800">{children}</tbody>;
export const Tr = ({ children, onClick }) => (
  <tr onClick={onClick} className={clsx('border-b border-slate-200/80 transition-colors hover:bg-slate-100/70 dark:border-slate-800 dark:hover:bg-[#1e293b]', onClick && 'cursor-pointer')}>{children}</tr>
);
export const Td = ({ children, align = 'left', className }) => (
  <td className={clsx('whitespace-nowrap px-4 py-3.5 text-sm font-normal text-slate-900 dark:text-slate-100', align === 'center' ? 'text-center' : align === 'right' ? 'text-right' : 'text-left', className)}>{children}</td>
);
export const MessageRow = ({ colSpan, children }) => (
  <tr><td colSpan={colSpan} className="whitespace-nowrap px-4 py-8 text-center text-sm italic text-slate-500 dark:text-slate-400">{children}</td></tr>
);

/* ---------- Phân trang (TablePagination) ---------- */
const pgBtn = 'w-8 h-8 flex items-center justify-center rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 disabled:border-slate-200 dark:disabled:border-slate-800 disabled:bg-slate-50 dark:disabled:bg-slate-800/40 disabled:text-slate-500 disabled:cursor-not-allowed transition-colors shadow-sm cursor-pointer';
export function Pager({ page, pageSize, total, unit, onPage, onPageSize, sizes = [10, 20, 50, 100] }) {
  const pages = Math.max(1, Math.ceil((total || 0) / pageSize));
  const from = total ? (page - 1) * pageSize + 1 : 0;
  const to = Math.min(page * pageSize, total || 0);
  const nums = [];
  for (let i = Math.max(1, page - 2); i <= Math.min(pages, page + 2); i++) nums.push(i);
  return (
    <div className="flex select-none flex-col items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm dark:border-slate-800 dark:bg-[#0f172a] sm:flex-row">
      <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-slate-600 dark:text-slate-100">
        <span>Hiển thị {from} – {to} trên tổng số {total || 0} {unit}</span>
        <div className="ml-1 flex items-center gap-1.5 sm:ml-2">
          <span className="text-slate-600 dark:text-slate-400">Hiển thị mỗi trang</span>
          <select value={pageSize} onChange={(e) => onPageSize(Number(e.target.value))} aria-label="Số dòng mỗi trang"
            className="cursor-pointer rounded-lg border border-slate-300 bg-slate-50 px-2 py-1 text-xs font-semibold text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100">
            {sizes.map((s) => <option key={s} value={s}>{s} / trang</option>)}
          </select>
        </div>
      </div>
      <div className="flex items-center gap-1.5">
        <button type="button" aria-label="Trang đầu" className={pgBtn} disabled={page <= 1} onClick={() => onPage(1)}><ChevronsLeft size={14} /></button>
        <button type="button" aria-label="Trang trước" className={pgBtn} disabled={page <= 1} onClick={() => onPage(page - 1)}><ChevronLeft size={14} /></button>
        {nums.map((n) => (
          <button key={n} type="button" onClick={() => onPage(n)}
            className={clsx('flex h-8 min-w-[32px] cursor-pointer items-center justify-center rounded-lg px-2 text-xs font-bold transition-all', n === page ? 'border border-blue-600 bg-blue-600 text-white shadow-sm' : 'border border-slate-300 bg-white text-slate-900 shadow-sm hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100')}>{n}</button>
        ))}
        <button type="button" aria-label="Trang sau" className={pgBtn} disabled={page >= pages} onClick={() => onPage(page + 1)}><ChevronRight size={14} /></button>
        <button type="button" aria-label="Trang cuối" className={pgBtn} disabled={page >= pages} onClick={() => onPage(pages)}><ChevronsRight size={14} /></button>
      </div>
    </div>
  );
}

/* ---------- Modal ---------- */
const SIZES = { sm: 'max-w-[440px]', md: 'max-w-[560px]', lg: 'max-w-3xl', xl: 'max-w-5xl', '2xl': 'max-w-6xl' };
export function LModal({ open, onClose, title, description, icon: Icon, iconClass, size = 'md', footer, children, bodyClassName }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose?.();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div role="dialog" aria-modal="true" aria-label={title} onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-6 font-sans text-slate-900 backdrop-blur-[6px] dark:bg-slate-950/85 dark:text-slate-100 max-sm:items-end max-sm:p-0">
      <div className={clsx('relative flex max-h-[88vh] w-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-2xl dark:border-slate-800 dark:bg-[#0f172a] dark:text-slate-100', SIZES[size])}>
        <div className="flex items-center gap-3 border-b border-slate-200 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-900/60">
          {Icon && <div className={clsx('grid h-9 w-9 shrink-0 place-items-center rounded-xl', iconClass ?? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-400')}><Icon size={18} /></div>}
          <div className="min-w-0 flex-1">
            <h2 className="m-0 text-lg font-bold leading-snug text-slate-900 dark:text-white">{title}</h2>
            {description && <p className="m-0 mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">{description}</p>}
          </div>
          <button type="button" aria-label="Đóng" onClick={onClose} className="grid h-8 w-8 cursor-pointer place-items-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"><X size={18} /></button>
        </div>
        <div className={clsx('flex-1 overflow-auto bg-white p-4 text-slate-900 dark:bg-[#0f172a] dark:text-slate-100', bodyClassName)}>{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-[#0c1220]">{footer}</div>}
      </div>
    </div>
  );
}

export function LConfirm({ open, title, description, confirmLabel = 'Xóa', tone = 'danger', loading, onConfirm, onCancel }) {
  if (!open) return null;
  return (
    <div role="alertdialog" aria-modal="true" aria-label={title} onMouseDown={(e) => e.target === e.currentTarget && !loading && onCancel()}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-[6px] dark:bg-slate-950/85">
      <div className="flex w-full max-w-[440px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-2xl dark:border-slate-800 dark:bg-[#0f172a] dark:text-slate-100">
        <div className="flex items-center gap-3 border-b border-slate-200 p-4 dark:border-slate-800">
          <div className={clsx('grid h-10 w-10 shrink-0 place-items-center rounded-xl', tone === 'warning' ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400' : 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400')}><AlertTriangle size={20} /></div>
          <div className="min-w-0 flex-1">
            <h2 className="m-0 text-lg font-bold leading-[1.4] text-slate-900 dark:text-white">{title}</h2>
            <p className="m-0 mt-1 text-xs leading-[1.5] text-slate-500 dark:text-slate-400">{description}</p>
          </div>
        </div>
        <div className="flex justify-end gap-2.5 border-t border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-[#0c1220]">
          <LButton variant="secondary" onClick={onCancel} disabled={loading}>Hủy</LButton>
          <LButton variant={tone === 'warning' ? 'warning' : 'danger'} loading={loading} onClick={onConfirm}>{confirmLabel}</LButton>
        </div>
      </div>
    </div>
  );
}

/** Nhãn + ô nhập trong biểu mẫu modal. */
export const FormRow = ({ label, required, error, hint, children, className }) => (
  <div className={clsx('flex flex-col gap-1.5', className)}>
    <label className="flex items-center gap-1 text-xs font-semibold text-slate-600 dark:text-slate-300">{label}{required && <span className="text-rose-700 dark:text-rose-300">*</span>}</label>
    {children}
    {hint && !error && <span className="text-2xs text-slate-500 dark:text-slate-400">{hint}</span>}
    {error && <span className="flex items-center gap-1.5 text-xs font-semibold text-rose-700 dark:text-rose-400"><AlertTriangle size={13} />{error}</span>}
  </div>
);

/** Bỏ dấu tiếng Việt → slug. */
export const slugify = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D')
  .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
