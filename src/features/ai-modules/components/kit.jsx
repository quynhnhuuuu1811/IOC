// Bộ thành phần giao diện bám theo class Tailwind của bản gốc (Table, Button, Input, Select, EmptyState…).
// Màu --color-primary của bản gốc (#0284c7) tương ứng `brand` trong theme.
import clsx from 'clsx';
import { ChevronDown, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Loader2, AlertTriangle, RefreshCw, X, Download } from 'lucide-react';
import { fmtNumber } from '@/lib/format';

export const SHADOW_2XS = 'shadow-[0_1px_rgb(0_0_0/0.05)]';

/** Khung trắng bo góc bao toàn bộ màn lịch sử (đồng nhất Dashboard). */
export const Panel = ({ className, children }) => (
  <div className={clsx('box-border flex w-full flex-col gap-3.5 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs sm:px-4 sm:py-4 dark:border-slate-800 dark:bg-slate-900', className)}>{children}</div>
);

/** Tiêu đề màn đồng nhất Dashboard: icon badge + h2, thao tác bên phải. */
export const PanelTitle = ({ icon: Icon, title, actions, iconClass = 'text-[#0284c7] dark:text-sky-400' }) => (
  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
    <div className="flex items-center gap-2.5 min-w-0">
      {Icon && (
        <span className={clsx('inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[0.625rem] bg-blue-50 dark:bg-blue-950/60 border border-blue-200/70 dark:border-blue-800/60', iconClass)} aria-hidden>
          <Icon size={16} />
        </span>
      )}
      <h2 className="m-0 text-sm font-bold text-slate-900 dark:text-white truncate">{title}</h2>
    </div>
    {actions && <div className="flex items-center gap-2">{actions}</div>}
  </div>
);

export const FilterLabel = ({ icon: Icon, children, required }) => (
  <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-ink-soft">
    {Icon && <Icon size={13} className="shrink-0 text-brand" />}
    <span>{children}{required && <span className="ml-0.5 text-rose-500">*</span>}</span>
  </label>
);

export const Field = ({ icon, label, required, className, children }) => (
  <div className={clsx('flex min-w-0 flex-col', className)}><FilterLabel icon={icon} required={required}>{label}</FilterLabel>{children}</div>
);

const INPUT = 'w-full font-sans font-medium bg-white dark:bg-slate-900 border text-slate-900 dark:text-slate-100 outline-none transition-colors duration-150 placeholder-slate-400 dark:placeholder-slate-500 shadow-sm hover:border-slate-300 dark:hover:border-slate-600 disabled:opacity-50 disabled:cursor-not-allowed border-slate-200 dark:border-slate-700 focus:border-brand focus:ring-2 focus:ring-brand/15';
const INPUT_SIZE = { sm: 'h-8 text-xs rounded-lg px-2.5', md: 'h-9 text-sm rounded-lg px-3', lg: 'h-10 text-sm rounded-xl px-3.5' };

export function TextInput({ icon: Icon, size = 'md', className, inputClassName, error, onClear, ...rest }) {
  return (
    <div className={clsx('relative w-full', className)}>
      {Icon && <Icon size={15} className="pointer-events-none absolute left-[10px] top-1/2 z-[1] -translate-y-1/2 text-slate-400 dark:text-slate-500" />}
      <input {...rest} aria-invalid={error || undefined}
        className={clsx(INPUT, INPUT_SIZE[size], Icon && 'pl-[34px]', onClear && rest.value && 'pr-9', error && '!border-rose-500', inputClassName)} />
      {onClear && rest.value ? (
        <button type="button" onClick={onClear} title="Xóa" aria-label="Xóa tìm kiếm"
          className="absolute right-2.5 top-1/2 z-10 -translate-y-1/2 p-1 text-slate-400 transition-colors hover:text-slate-600 dark:hover:text-slate-200"><X size={15} /></button>
      ) : null}
    </div>
  );
}

export const TextArea = ({ className, ...rest }) => (
  <textarea {...rest} className={clsx(INPUT, 'min-h-[80px] rounded-lg px-3 py-2 text-sm', className)} />
);

/** Ô chọn kiểu CustomDropdown của bản gốc (dùng select gốc của trình duyệt). */
export function SelectBox({ options, value, onChange, size = 'md', className, placeholder, ...rest }) {
  return (
    <div className={clsx('relative w-full min-w-0', className)}>
      <select value={value ?? ''} onChange={(e) => onChange(e.target.value)} {...rest}
        className={clsx('w-full min-w-0 cursor-pointer appearance-none truncate border border-slate-200 bg-white pr-9 font-semibold text-slate-800 shadow-sm transition-all duration-200 hover:border-slate-300 focus:border-brand focus:outline-none focus:ring-[3px] focus:ring-brand/15 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100',
          size === 'sm' ? 'h-8 rounded-lg pl-2.5 text-xs' : 'h-9 rounded-lg pl-3 text-sm')}>
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((o) => <option key={String(o.value)} value={o.value}>{o.label}</option>)}
      </select>
      <ChevronDown size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-brand" />
    </div>
  );
}

const BTN_V = {
  primary: 'bg-brand hover:bg-brand-hover text-white border-transparent shadow-sm',
  secondary: `bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 ${SHADOW_2XS}`,
  outline: 'bg-transparent border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800',
  soft: 'bg-sky-50 dark:bg-sky-500/10 text-brand border-sky-200/60 dark:border-sky-500/20 hover:bg-sky-100 dark:hover:bg-sky-500/20',
  danger: 'bg-red-600 hover:bg-red-700 text-white border-transparent shadow-sm',
  'danger-soft': 'bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400 border-red-200/60 dark:border-red-500/20 hover:bg-red-100 dark:hover:bg-red-500/20',
  ghost: 'bg-transparent border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800',
};
const BTN_S = { xs: 'h-7 px-2 text-xs gap-1 rounded-md', sm: 'h-8 px-2.5 text-xs gap-1.5 rounded-lg', md: 'h-9 px-3.5 text-sm gap-2 rounded-lg', lg: 'h-10 px-4 text-sm gap-2 rounded-xl' };
const BTN_I = { xs: 'h-7 w-7 p-0 rounded-md', sm: 'h-8 w-8 p-0 rounded-lg', md: 'h-9 w-9 p-0 rounded-lg', lg: 'h-10 w-10 p-0 rounded-xl' };

export function Btn({ variant = 'primary', size = 'md', iconOnly, loading, className, children, type = 'button', ...rest }) {
  return (
    <button type={type} {...rest} disabled={rest.disabled || loading}
      className={clsx('inline-flex shrink-0 cursor-pointer select-none items-center justify-center border font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 disabled:pointer-events-none disabled:opacity-50',
        BTN_V[variant], (iconOnly ? BTN_I : BTN_S)[size], className)}>
      {loading && <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" />}
      {children}
    </button>
  );
}

export const RefreshButton = ({ onClick, loading, label = 'Làm mới' }) => (
  <Btn variant="secondary" size="sm" onClick={onClick} disabled={loading} title={label}>
    <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /><span>{label}</span>
  </Btn>
);

export const ExportButton = ({ onClick, disabled }) => (
  <Btn variant="primary" size="sm" onClick={onClick} disabled={disabled} title="Xuất báo cáo">
    <Download size={14} /><span className="hidden sm:inline">Xuất báo cáo</span>
  </Btn>
);

export function AutoRefreshToggle({ checked, onChange }) {
  return (
    <label className={clsx('inline-flex h-8 shrink-0 cursor-pointer select-none items-center justify-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-all duration-150', SHADOW_2XS,
      checked ? 'border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300'
        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800')}>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="m-0 h-3.5 w-3.5 shrink-0 cursor-pointer rounded accent-emerald-600" />
      <span className="whitespace-nowrap">Tự động cập nhật</span>
    </label>
  );
}

/* ---------- Bảng đồng nhất toàn hệ thống ---------- */
export const TableWrap = ({ minWidth, className, children }) => (
  <div className={clsx('w-full min-w-0 max-w-full overflow-x-auto rounded-2xl border border-slate-200/80 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900', className)}>
    <table className="w-full border-collapse text-left text-xs text-slate-800 dark:text-slate-100" style={minWidth ? { minWidth } : undefined}>{children}</table>
  </div>
);
export const THead = ({ children }) => <thead className="bg-slate-50/90 dark:bg-slate-800/80"><tr>{children}</tr></thead>;
export const Th = ({ align, className, children }) => (
  <th className={clsx('select-none whitespace-nowrap border-b border-slate-200/80 bg-slate-50/90 px-3 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-700/80 dark:bg-slate-800/80 dark:text-slate-400', align === 'center' ? 'text-center' : align === 'right' ? 'text-right' : 'text-left', className)}>{children}</th>
);
export const TBody = ({ children }) => <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">{children}</tbody>;
export const Tr = ({ onClick, className, children }) => (
  <tr onClick={onClick} className={clsx('border-b border-slate-100 last:border-b-0 transition-colors hover:bg-blue-50/50 dark:border-slate-800/80 dark:hover:bg-blue-950/20', onClick && 'cursor-pointer', className)}>{children}</tr>
);
export const Td = ({ align, className, colSpan, children }) => (
  <td colSpan={colSpan} className={clsx('px-3 py-2.5 text-xs font-normal text-slate-700 dark:text-slate-200 align-middle', align === 'center' ? 'text-center' : align === 'right' ? 'text-right' : 'text-left', className)}>{children}</td>
);

/** Ô trống trong bảng: icon tròn + tiêu đề (EmptyState của bản gốc). */
export const EmptyRow = ({ colSpan, icon: Icon, title, description }) => (
  <tr><td colSpan={colSpan} className="px-4 py-12 text-center align-middle sm:py-16"><EmptyBlock icon={Icon} title={title} description={description} /></td></tr>
);
export const EmptyBlock = ({ icon: Icon, title, description }) => (
  <div className="mx-auto flex w-full flex-col items-center justify-center gap-2.5 py-4 text-center">
    {Icon && <div className="flex h-12 w-12 items-center justify-center rounded-full border border-slate-200 bg-slate-100 text-slate-500 shadow-sm dark:border-slate-700/80 dark:bg-slate-800/80 dark:text-slate-400"><Icon size={22} className="mx-auto block shrink-0 text-brand" /></div>}
    <p className="m-0 w-full text-center text-sm font-bold text-slate-800 dark:text-slate-100">{title}</p>
    {description && <p className="m-0 w-full text-center text-xs text-slate-500 dark:text-slate-400">{description}</p>}
  </div>
);
/** Ô trống dạng chữ nghiêng (bảng PPE, Lịch sử…). */
export const MessageRow = ({ colSpan, children }) => (
  <tr><td colSpan={colSpan} className="whitespace-nowrap px-4 py-8 text-center text-sm italic text-slate-500 dark:text-slate-400">{children}</td></tr>
);

export const LoadingBlock = ({ label = 'Đang tải dữ liệu...' }) => (
  <div className="flex flex-col items-center justify-center gap-3 p-12 text-ink-soft">
    <Loader2 className="animate-spin text-brand" size={32} /><p className="text-sm font-medium">{label}</p>
  </div>
);
export const ErrorBlock = ({ message, onRetry }) => (
  <div className="flex flex-col items-center justify-center gap-3 p-12 text-center text-rose-500">
    <AlertTriangle size={40} className="opacity-80" /><p className="text-sm font-medium">{message}</p>
    {onRetry && <Btn size="sm" onClick={onRetry}><RefreshCw size={14} /> Thử lại</Btn>}
  </div>
);

/* ---------- Phân trang (TablePagination) ---------- */
const PG_BTN = `w-8 h-8 flex items-center justify-center rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer ${SHADOW_2XS}`;
export function Pagination({ offset, limit, total, count, onOffset, onLimit, unit = 'bản ghi', limitLabel = 'Số dòng:' }) {
  const t = Math.max(0, Number(total) || 0) || offset + count;
  if (!t && !count) return null;
  const pages = Math.max(1, Math.ceil(t / limit));
  const cur = Math.min(Math.floor(offset / limit) + 1, pages);
  const from = t ? (cur - 1) * limit + 1 : 0;
  const to = t ? Math.min((cur - 1) * limit + (count || limit), t) : 0;
  const go = (p) => onOffset((Math.min(Math.max(1, p), pages) - 1) * limit);
  const nums = Array.from({ length: pages }, (_, i) => i + 1).filter((p) => p === 1 || p === pages || Math.abs(p - cur) <= 1)
    .reduce((a, p, i, arr) => { if (i && p - arr[i - 1] > 1) a.push('…'); a.push(p); return a; }, []);
  return (
    <div className="flex select-none flex-col items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm dark:border-slate-700 dark:bg-slate-900 sm:flex-row">
      <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-slate-700 dark:text-slate-100">
        <span>Hiển thị {fmtNumber(from)} – {fmtNumber(to)} trên tổng số {fmtNumber(t)} {unit}</span>
        {onLimit && (
          <div className="ml-1 flex items-center gap-1.5 sm:ml-2">
            <span className="text-slate-600 dark:text-slate-400">{limitLabel}</span>
            <select value={limit} onChange={(e) => onLimit(Number(e.target.value))} aria-label="Số dòng trên trang"
              className="cursor-pointer rounded-lg border border-slate-300 bg-slate-50 px-2 py-1 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-1 focus:ring-brand dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
              {[10, 20, 50, 100].map((n) => <option key={n} value={n}>{n} / trang</option>)}
            </select>
          </div>
        )}
      </div>
      <div className="flex items-center gap-1.5">
        <button type="button" className={PG_BTN} disabled={cur <= 1} onClick={() => go(1)} aria-label="Trang đầu"><ChevronsLeft size={16} /></button>
        <button type="button" className={PG_BTN} disabled={cur <= 1} onClick={() => go(cur - 1)} aria-label="Trang trước"><ChevronLeft size={16} /></button>
        {nums.map((p, i) => p === '…' ? <span key={`e${i}`} className="px-1.5 text-xs font-bold text-slate-400">…</span> : (
          <button key={p} type="button" onClick={() => go(p)}
            className={clsx('flex h-8 min-w-[32px] cursor-pointer items-center justify-center rounded-lg px-2 text-xs font-bold transition-all',
              p === cur ? 'border border-brand bg-brand text-white shadow-sm' : `border border-slate-300 bg-white text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 ${SHADOW_2XS}`)}>{p}</button>
        ))}
        <button type="button" className={PG_BTN} disabled={cur >= pages} onClick={() => go(cur + 1)} aria-label="Trang sau"><ChevronRight size={16} /></button>
        <button type="button" className={PG_BTN} disabled={cur >= pages} onClick={() => go(pages)} aria-label="Trang cuối"><ChevronsRight size={16} /></button>
      </div>
    </div>
  );
}

/** Nhãn tròn có viền (badge trạng thái của bản gốc). tone: rose|amber|emerald|sky|slate|violet */
const PILL = {
  rose: 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/20',
  amber: 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/20',
  emerald: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
  sky: 'bg-sky-500/15 text-sky-600 dark:text-sky-400 border-sky-500/20',
  slate: 'bg-slate-500/15 text-slate-600 dark:text-slate-400 border-slate-500/20',
  violet: 'bg-violet-500/15 text-violet-600 dark:text-violet-400 border-violet-500/20',
};
export const Pill = ({ tone = 'slate', className, children }) => (
  <span className={clsx('inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold', PILL[tone], className)}>{children}</span>
);

/** Nút xem chi tiết trên dòng bảng. */
export const RowIconButton = ({ icon: Icon, title, onClick, tone }) => (
  <button type="button" title={title} aria-label={title} onClick={(e) => { e.stopPropagation(); onClick?.(); }}
    className={clsx('inline-flex cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-slate-50 p-1.5 text-slate-600 transition-colors dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300',
      tone === 'danger' ? 'hover:border-rose-500/50 hover:text-rose-600' : 'hover:border-brand/50 hover:text-brand')}>
    <Icon size={14} />
  </button>
);
