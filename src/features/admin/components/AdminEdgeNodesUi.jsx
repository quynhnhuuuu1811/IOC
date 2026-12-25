// Nút / ô nhập / bảng theo đúng lớp Tailwind của bản gốc (Button, Input, Select, SearchInput, Table).
// Dùng cho màn Thiết bị biên và API Key FaceID.
import { forwardRef, useCallback, useEffect, useRef, useState } from 'react';
import clsx from 'clsx';
import { Search, X, ChevronDown, Loader2, AlertTriangle } from 'lucide-react';

const BTN_BASE = 'inline-flex items-center justify-center border font-semibold transition-all duration-150 cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 disabled:pointer-events-none disabled:opacity-50 shrink-0';
const BTN_VARIANT = {
  primary: 'bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white border-transparent shadow-sm focus-visible:ring-blue-500',
  secondary: 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 shadow-[0_1px_rgb(0_0_0/0.05)] focus-visible:ring-slate-400',
  ghost: 'bg-transparent border-transparent text-slate-600 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 focus-visible:ring-slate-400',
  danger: 'bg-rose-600 hover:bg-rose-700 active:bg-rose-800 text-white border-transparent shadow-sm focus-visible:ring-rose-500',
  warning: 'bg-amber-600 hover:bg-amber-700 active:bg-amber-800 text-white border-transparent shadow-sm focus-visible:ring-amber-500',
};
const BTN_SIZE = { xs: 'h-7 px-2 text-xs gap-1 rounded-md', sm: 'h-8 px-2.5 text-xs gap-1.5 rounded-lg', md: 'h-9 px-3.5 text-sm gap-2 rounded-lg', lg: 'h-10 px-4 text-sm font-semibold gap-2 rounded-xl' };
const ICON_SIZE = { xs: 'h-7 w-7 p-0 text-xs rounded-md', sm: 'h-8 w-8 p-0 text-xs rounded-lg', md: 'h-9 w-9 p-0 text-sm rounded-lg' };

export const LBtn = forwardRef(function LBtn({ variant = 'secondary', size = 'md', iconOnly, icon: Icon, loading, className, children, ...rest }, ref) {
  const is = size === 'xs' || size === 'sm' ? 14 : 15;
  return (
    <button ref={ref} type="button" disabled={loading || rest.disabled} {...rest}
      className={clsx(BTN_BASE, BTN_VARIANT[variant], iconOnly ? ICON_SIZE[size] : BTN_SIZE[size], className)}>
      {loading ? <Loader2 size={is} className="animate-spin" /> : Icon && <Icon size={is} aria-hidden />}
      {children}
    </button>
  );
});

const FIELD = 'w-full font-sans font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 outline-none transition-colors duration-150 placeholder-slate-500 dark:placeholder-slate-500 shadow-sm hover:border-slate-300 dark:hover:border-slate-600 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 disabled:opacity-50 disabled:cursor-not-allowed';
const FIELD_ERR = '!border-rose-400 focus:!ring-rose-500/15';

export const LLabel = ({ children, required, className }) => (
  <span className={clsx('mb-1 block pl-0.5 text-2xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400', className)}>
    {children}{required && <span className="ml-0.5 text-rose-700 dark:text-rose-300">*</span>}
  </span>
);

export const LInput = forwardRef(function LInput({ className, error, ...rest }, ref) {
  return <input ref={ref} {...rest} className={clsx(FIELD, 'h-9 rounded-lg px-3 text-sm', error && FIELD_ERR, className)} />;
});

export const LTextarea = ({ className, ...rest }) => (
  <textarea {...rest} className={clsx(FIELD, 'min-h-[72px] rounded-lg px-3 py-2 text-sm', className)} />
);

export function LSelect({ value, onChange, children, className, ...rest }) {
  return (
    <div className={clsx('relative w-full', className)}>
      <select value={value ?? ''} onChange={(e) => onChange(e.target.value)} {...rest}
        className={clsx(FIELD, 'h-9 cursor-pointer appearance-none rounded-lg pl-3 pr-8 text-sm')}>{children}</select>
      <ChevronDown size={15} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 dark:text-slate-400" aria-hidden />
    </div>
  );
}

export function LSearch({ value, onChange, placeholder, className }) {
  return (
    <div className={clsx('relative w-full', className)}>
      <Search size={15} className="pointer-events-none absolute left-[10px] top-1/2 -translate-y-1/2 text-slate-500 dark:text-slate-400" aria-hidden />
      <input type="text" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder}
        className={clsx(FIELD, 'h-9 rounded-lg pl-[34px] pr-8 text-sm')} />
      {value && (
        <button type="button" aria-label="Xóa" onClick={() => onChange('')}
          className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer rounded p-0.5 text-slate-500 dark:text-slate-400 transition-colors hover:text-slate-900"><X size={14} /></button>
      )}
    </div>
  );
}

export const LCheck = ({ checked, onChange, children, className }) => (
  <label className={clsx('flex cursor-pointer items-center gap-2 text-sm text-slate-600 dark:text-slate-100', className)}>
    <input type="checkbox" checked={!!checked} onChange={(e) => onChange(e.target.checked)} className="h-4 w-4 rounded border-slate-300 accent-blue-600" />
    {children}
  </label>
);

/** Bảng theo kiểu Table của bản gốc. */
export const LTable = ({ children, className, minW }) => (
  <div className="w-full min-w-0 max-w-full overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-[#0f172a]">
    <table className={clsx('w-full min-w-max border-collapse whitespace-nowrap text-left text-sm text-slate-900 dark:text-slate-100', minW, className)}>{children}</table>
  </div>
);
export const LTh = ({ children, align, className }) => (
  <th className={clsx('select-none whitespace-nowrap border-b border-slate-200 bg-slate-100/90 px-4 py-3 text-sm font-semibold uppercase tracking-wider text-slate-600 dark:border-slate-800 dark:bg-[#1e293b] dark:text-slate-100',
    align === 'center' && 'text-center', align === 'right' && 'text-right', className)}>{children}</th>
);
export const LTd = ({ children, align, className, ...rest }) => (
  <td {...rest} className={clsx('whitespace-nowrap px-4 py-3.5 text-sm font-normal text-slate-900 dark:text-slate-100',
    align === 'center' && 'text-center', align === 'right' && 'text-right', className)}>{children}</td>
);
export const LTr = ({ children, className }) => (
  <tr className={clsx('border-b border-slate-200/60 transition-colors last:border-0 hover:bg-slate-50 dark:border-slate-800/70 dark:hover:bg-slate-800/40', className)}>{children}</tr>
);

/** Ô thống kê KPI (thẻ trắng + biểu tượng tròn màu). */
const KPI_TONE = {
  blue: ['text-slate-900 dark:text-white', 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400'],
  emerald: ['text-emerald-700 dark:text-emerald-400', 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400'],
  rose: ['text-rose-700 dark:text-rose-400', 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-400'],
  indigo: ['text-indigo-700 dark:text-indigo-400', 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-400'],
  sky: ['text-slate-900 dark:text-white', 'bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-400'],
  amber: ['text-amber-700 dark:text-amber-400', 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-400'],
};
export function LKpi({ label, value, icon: Icon, tone = 'blue', mono, labelBold }) {
  const [v, ic] = KPI_TONE[tone];
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-[0_1px_rgb(0_0_0/0.05)] dark:border-slate-800 dark:bg-[#0f172a]">
      <div>
        <div className={clsx('text-xs text-slate-500 dark:text-slate-400', labelBold ? 'font-semibold' : 'font-medium')}>{label}</div>
        <div className={clsx('mt-1 text-xl font-bold', mono && 'font-mono', v)}>{value ?? 0}</div>
      </div>
      <div className={clsx('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', ic)}><Icon size={20} aria-hidden /></div>
    </div>
  );
}

/** Thông báo nổi góc phải (giống showToast của bản gốc). */
export const LToast = ({ msg }) => msg && (
  <div role="status" className={clsx('fixed bottom-5 right-5 z-[60] max-w-md rounded-xl border px-4 py-3 text-sm font-medium shadow-lg',
    msg.tone === 'error' ? 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-950 dark:text-rose-300'
      : msg.tone === 'warning' ? 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-300'
        : 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-300')}>{msg.text}</div>
);

/** [toast(text, tone), node] */
export function useLToast() {
  const [msg, setMsg] = useState(null);
  const ref = useRef();
  const toast = useCallback((text, tone = 'success') => {
    clearTimeout(ref.current); setMsg({ text, tone }); ref.current = setTimeout(() => setMsg(null), 3500);
  }, []);
  return [toast, <LToast key="toast" msg={msg} />];
}

const MODAL_W = { sm: 'max-w-[440px]', md: 'max-w-xl', lg: 'max-w-3xl', xl: 'max-w-5xl', '2xl': 'max-w-6xl' };
/** Modal kiểu bản gốc: nền mờ, khung bo 2xl, đầu có biểu tượng + mô tả, chân xám. */
export function LModal({ open, onClose, title, description, icon: Icon, iconClass, size = 'md', footer, bodyClass = 'p-5', children }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose?.();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div role="presentation" onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-6 font-sans text-slate-900 backdrop-blur-[6px] dark:bg-slate-950/85 dark:text-slate-100 max-sm:items-end max-sm:p-0">
      <div role="dialog" aria-modal="true" aria-label={typeof title === 'string' ? title : undefined}
        className={clsx('relative flex max-h-[88vh] w-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-2xl dark:border-slate-800 dark:bg-[#0f172a] dark:text-slate-100', MODAL_W[size])}>
        <div className="flex items-center gap-3 border-b border-slate-200 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-900/60">
          {Icon && <div className={clsx('grid h-9 w-9 shrink-0 place-items-center rounded-xl', iconClass || 'bg-slate-100 text-blue-700 dark:bg-slate-800 dark:text-blue-400')}><Icon size={18} /></div>}
          <div className="min-w-0 flex-1">
            <h2 className="m-0 text-lg font-bold leading-snug text-slate-900 dark:text-white">{title}</h2>
            {description && <p className="m-0 mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">{description}</p>}
          </div>
          <button type="button" aria-label="Đóng" onClick={onClose}
            className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"><X size={18} /></button>
        </div>
        <div className={clsx('flex-1 overflow-auto bg-white text-slate-900 dark:bg-[#0f172a] dark:text-slate-100', bodyClass)}>{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-[#0c1220]">{footer}</div>}
      </div>
    </div>
  );
}

/** Hộp xác nhận kiểu ConfirmDialog của bản gốc. tone: danger | warning */
export function LConfirm({ open, title, description, tone = 'danger', confirmLabel = 'Xác nhận', loading, onConfirm, onCancel }) {
  if (!open) return null;
  const danger = tone === 'danger';
  return (
    <div className="fixed inset-0 z-[55] flex items-center justify-center bg-black/75 p-4 backdrop-blur-[6px] dark:bg-slate-950/85" onMouseDown={(e) => e.target === e.currentTarget && onCancel()}>
      <div role="alertdialog" aria-modal="true" className="flex w-full max-w-[440px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-2xl dark:border-slate-800 dark:bg-[#0f172a] dark:text-slate-100">
        <div className="flex items-center gap-3 border-b border-slate-200 p-4 dark:border-slate-800">
          <div className={clsx('grid h-10 w-10 shrink-0 place-items-center rounded-xl', danger ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400' : 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400')}><AlertTriangle size={20} /></div>
          <div className="min-w-0 flex-1">
            <h3 className="m-0 text-lg font-bold leading-[1.4] text-slate-900 dark:text-white">{title}</h3>
            {description && <p className="m-0 mt-1 text-xs leading-[1.5] text-slate-500 dark:text-slate-400">{description}</p>}
          </div>
        </div>
        <div className="flex justify-end gap-2.5 border-t border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-[#0c1220]">
          <LBtn onClick={onCancel} disabled={loading}>Hủy</LBtn>
          <LBtn variant={danger ? 'danger' : 'warning'} loading={loading} onClick={onConfirm}>{confirmLabel}</LBtn>
        </div>
      </div>
    </div>
  );
}
