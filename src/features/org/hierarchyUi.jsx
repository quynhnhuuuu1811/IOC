// Thành phần giao diện sao từ bản gốc (Button, Input, FormField, Table, Dialog, ConfirmDialog) dùng cho trang Cây tổ chức.
import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, Loader2, X } from 'lucide-react';

const BTN_BASE = 'inline-flex items-center justify-center border font-semibold transition-all duration-150 cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 disabled:pointer-events-none disabled:opacity-50 shrink-0';
const BTN_VARIANT = {
  primary: 'bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white border-transparent shadow-xs focus-visible:ring-blue-500',
  secondary: 'bg-white dark:bg-ioc-panel border-slate-200 dark:border-ioc-border text-slate-600 dark:text-ioc-text hover:bg-slate-50 dark:hover:bg-ioc-panel2 shadow-2xs focus-visible:ring-slate-400',
  danger: 'bg-rose-600 hover:bg-rose-700 active:bg-rose-800 text-white border-transparent shadow-xs focus-visible:ring-rose-500',
};
const BTN_SIZE = { xs: 'h-7 px-2 text-xs gap-1 rounded-md', sm: 'h-8 px-2.5 text-xs gap-1.5 rounded-lg', md: 'h-9 px-3.5 text-sm gap-2 rounded-lg', lg: 'h-10 px-4 text-sm font-semibold gap-2 rounded-xl' };

export function Btn({ children, type = 'button', variant = 'primary', size = 'md', className = '', ...rest }) {
  return <button type={type} className={`${BTN_BASE} ${BTN_VARIANT[variant] || BTN_VARIANT.primary} ${BTN_SIZE[size] || BTN_SIZE.md} ${className}`} {...rest}>{children}</button>;
}

const INPUT_SIZE = { sm: 'h-8 text-xs rounded-lg px-2.5', md: 'h-9 text-sm rounded-lg px-3', lg: 'h-10 text-sm rounded-xl px-3.5' };
export function TextInput({ error = false, size = 'md', inputClassName = '', className = '', ...rest }) {
  return (
    <div className={`relative w-full ${className}`}>
      <input type="text" aria-invalid={error || undefined}
        className={`w-full font-sans font-medium bg-white dark:bg-ioc-panel border text-slate-900 dark:text-ioc-text outline-none transition-colors duration-150 placeholder-slate-500 dark:placeholder-ioc-dim/70 shadow-xs hover:border-slate-300 dark:hover:border-ioc-border2 disabled:opacity-50 disabled:cursor-not-allowed ${error ? 'border-rose-500 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20' : 'border-slate-200 dark:border-ioc-border focus:border-blue-600 dark:focus:border-ioc-accent focus:ring-2 focus:ring-blue-600/15'} ${INPUT_SIZE[size] || INPUT_SIZE.md} ${inputClassName}`}
        {...rest} />
    </div>
  );
}

export function FormField({ label, required = false, error, children, className = '' }) {
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">
        {label}{required && <span className="ml-1 text-rose-700 dark:text-rose-300" aria-hidden="true">*</span>}
      </label>
      {children}
      {error && <p className="m-0 text-xs font-medium text-rose-700 dark:text-rose-300">{error}</p>}
    </div>
  );
}

export const TableWrap = ({ children }) => (
  <div className="overflow-x-auto w-full max-w-full min-w-0 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs bg-white dark:bg-[#0f172a]">
    <table className="w-full min-w-max whitespace-nowrap border-collapse text-left text-sm text-slate-900 dark:text-slate-100">{children}</table>
  </div>
);
export const THead = ({ children }) => <thead className="bg-slate-100/90 dark:bg-[#1e293b]"><tr>{children}</tr></thead>;
export function Th({ children, align = 'left', className = '' }) {
  const a = align === 'right' ? 'text-right justify-end' : align === 'center' ? 'text-center justify-center' : 'text-left justify-start';
  return (
    <th className={`py-3 px-4 text-sm font-semibold uppercase tracking-wider whitespace-nowrap text-slate-600 dark:text-slate-100 bg-slate-100/90 dark:bg-[#1e293b] border-b border-slate-200 dark:border-slate-800 select-none transition-colors ${className}`}>
      <div className={`inline-flex items-center gap-1.5 w-full ${a}`}><span>{children}</span></div>
    </th>
  );
}
export const TBody = ({ children }) => <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800">{children}</tbody>;
export const Tr = ({ children, onClick, hoverable = true }) => (
  <tr onClick={onClick} className={`border-b border-slate-200/80 dark:border-slate-800 transition-colors ${hoverable ? 'hover:bg-slate-100/70 dark:hover:bg-[#1e293b] dark:hover:text-white' : ''} ${onClick ? 'cursor-pointer' : ''}`}>{children}</tr>
);
export function Td({ children, align = 'left', className = '' }) {
  const a = align === 'center' ? 'text-center' : align === 'right' ? 'text-right' : 'text-left';
  return <td className={`py-3.5 px-4 text-sm font-normal whitespace-nowrap text-slate-900 dark:text-slate-100 ${a} ${className}`}>{children}</td>;
}

const DIALOG_SIZE = { sm: 'max-w-[440px]', md: 'max-w-[640px]', lg: 'max-w-[880px]' };
/** Hộp thoại (bản gốc: Dialog trong ConfirmDialog chunk) */
export function Dialog({ open, onClose, title, icon, iconClassName = '', size = 'md', footer, busy = false, children, contentClassName = 'p-4' }) {
  const titleId = useId();
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    requestAnimationFrame(() => ref.current?.querySelector('input,select,button:not([disabled])')?.focus());
    return () => { document.body.style.overflow = prev; };
  }, [open]);
  if (!open) return null;
  const close = () => { if (!busy) onClose?.(); };
  return createPortal(
    <div className="fixed inset-0 z-[210000] flex items-center justify-center p-6 bg-black/75 dark:bg-slate-950/85 backdrop-blur-[6px] max-sm:items-end max-sm:p-0 text-slate-900 dark:text-slate-100 font-sans"
      onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <section ref={ref} role="dialog" aria-modal="true" aria-labelledby={title ? titleId : undefined} tabIndex={-1}
        onKeyDown={(e) => { if (e.key === 'Escape') { e.preventDefault(); close(); } }}
        className={`relative z-0 isolate flex w-full flex-col overflow-hidden border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-[#0f172a] text-slate-900 dark:text-slate-100 shadow-2xl max-h-[88vh] max-sm:max-h-[94vh] max-sm:rounded-t-2xl max-sm:rounded-b-none ${DIALOG_SIZE[size] || DIALOG_SIZE.md}`}>
        <header className="flex items-center gap-3 border-b border-slate-200 p-4 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/60">
          {icon && <div className={`grid place-items-center w-9 h-9 rounded-xl shrink-0 ${iconClassName || 'bg-slate-100 dark:bg-slate-800 text-blue-700 dark:text-blue-400'}`} aria-hidden="true">{icon}</div>}
          <div className="min-w-0 flex-1">
            {title && <h2 id={titleId} className="m-0 text-lg font-bold leading-snug text-slate-900 dark:text-white">{title}</h2>}
          </div>
          <button type="button" onClick={close} disabled={busy} aria-label="Đóng"
            className="grid h-8 w-8 place-items-center rounded-lg border-0 bg-transparent text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer transition-colors">
            <X size={18} />
          </button>
        </header>
        <div className={`flex-1 overflow-auto bg-white dark:bg-[#0f172a] text-slate-900 dark:text-slate-100 ${contentClassName}`}>{children}</div>
        {footer && <footer className="flex justify-end gap-2 border-t border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-[#0c1220]">{footer}</footer>}
      </section>
    </div>,
    document.body,
  );
}

/** Hộp xác nhận nguy hiểm (bản gốc: ConfirmDialog tone=danger) */
export function ConfirmDialog({ open, title, description, confirmLabel, cancelLabel = 'Hủy', loading = false, onConfirm, onCancel }) {
  return (
    <Dialog open={open} onClose={onCancel} title={title} size="sm" busy={loading}
      icon={<AlertTriangle size={20} />} iconClassName="bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950/40 dark:text-rose-400 dark:border-rose-900/50"
      footer={<>
        <Btn variant="secondary" onClick={onCancel} disabled={loading}>{cancelLabel}</Btn>
        <Btn variant="danger" onClick={onConfirm} disabled={loading} aria-busy={loading}>{loading ? 'Đang xử lý...' : confirmLabel}</Btn>
      </>}>
      <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">{description}</p>
    </Dialog>
  );
}

export const Spin = ({ size = 16, className = '' }) => <Loader2 size={size} className={`animate-spin ${className}`} />;

