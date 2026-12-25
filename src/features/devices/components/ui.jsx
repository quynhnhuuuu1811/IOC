// Component giao diện dùng riêng cho màn Quản lý camera — class Tailwind chép từ các chunk gốc
// (Button, CustomDropdown, SearchInput, Input, AppDialog/FormModal, ConfirmDialog).
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import clsx from 'clsx';
import { Check, ChevronDown, Loader2, Search, TriangleAlert, X } from 'lucide-react';

/* ---------- Button ---------- */
const BTN_BASE = 'inline-flex items-center justify-center border font-semibold transition-all duration-150 cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 disabled:pointer-events-none disabled:opacity-50 shrink-0';
const BTN_VARIANT = {
  primary: 'bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white border-transparent shadow-xs focus-visible:ring-blue-500',
  secondary: 'bg-white dark:bg-ioc-panel border-slate-200 dark:border-ioc-border text-slate-600 dark:text-ioc-text hover:bg-slate-50 dark:hover:bg-ioc-panel2 shadow-2xs focus-visible:ring-slate-400',
  danger: 'bg-rose-600 hover:bg-rose-700 active:bg-rose-800 text-white border-transparent shadow-xs focus-visible:ring-rose-500',
};
const BTN_SIZE = { sm: 'h-8 px-2.5 text-xs gap-1.5 rounded-lg', md: 'h-9 px-3.5 text-sm gap-2 rounded-lg' };

export function Btn({ variant = 'secondary', size = 'md', loading, className, children, type = 'button', ...rest }) {
  return (
    <button type={type} {...rest} disabled={rest.disabled || loading} aria-busy={loading ? 'true' : undefined}
      className={clsx(BTN_BASE, BTN_VARIANT[variant], BTN_SIZE[size], className)}>
      {loading && <Loader2 size={16} className="shrink-0 animate-spin" />}
      {children}
    </button>
  );
}

/* ---------- Ô tìm kiếm (SearchInput) ---------- */
export function SearchInput({ value, onChange, placeholder, size = 'md', className, ...rest }) {
  const sm = size === 'sm';
  return (
    <div className={clsx('flex flex-col', className)}>
      <div className="relative w-full">
        <Search size={sm ? 14 : 15} className="pointer-events-none absolute left-[10px] top-1/2 -translate-y-1/2 text-slate-500 dark:text-ioc-dim" />
        <input type="text" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} {...rest}
          className={clsx('w-full font-medium bg-white dark:bg-ioc-panel border border-slate-200 dark:border-ioc-border text-slate-900 dark:text-ioc-text placeholder-slate-500 dark:placeholder-ioc-dim/70 outline-none transition-all duration-150 focus:border-blue-600 dark:focus:border-ioc-accent focus:ring-2 focus:ring-blue-600/15 shadow-xs hover:border-slate-300 dark:hover:border-ioc-border2',
            sm ? 'h-8 text-xs rounded-lg pl-[30px] pr-7' : 'h-9 text-sm rounded-lg pl-[34px] pr-8')} />
        {value && (
          <button type="button" onClick={() => onChange('')} aria-label="Xóa" title="Xóa"
            className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer rounded p-0.5 text-slate-500 dark:text-slate-400 transition-colors hover:text-slate-900 dark:hover:text-ioc-text">
            <X size={14} />
          </button>
        )}
      </div>
    </div>
  );
}

/* ---------- CustomDropdown ---------- */
export function Dropdown({ value, onChange, options, placeholder, disabled, className, ariaLabel }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    const esc = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc); };
  }, [open]);
  const current = options.find((o) => String(o.value) === String(value));
  return (
    <div className={clsx('relative w-full', className)}>
      <div ref={ref} className="relative font-inherit w-full min-w-0 max-w-full">
        <button type="button" disabled={disabled} aria-haspopup="listbox" aria-expanded={open} aria-label={ariaLabel}
          onClick={() => setOpen((o) => !o)}
          style={open ? { borderColor: 'var(--color-primary, #0284c7)', boxShadow: '0 0 0 3px var(--color-primary-light, rgba(2, 132, 199, 0.15))' } : undefined}
          className={clsx('flex items-center bg-white dark:bg-ioc-panel border border-slate-200 dark:border-ioc-border transition-all duration-200 w-full text-left shadow-xs hover:border-slate-300 dark:hover:border-ioc-border2 h-9 px-3 text-sm rounded-lg gap-2.5 !min-w-0',
            disabled ? 'opacity-50 cursor-not-allowed pointer-events-none' : 'cursor-pointer')}>
          <span className="flex-1 min-w-0 font-semibold text-slate-900 dark:text-ioc-text truncate block">{current?.label ?? placeholder}</span>
          <ChevronDown size={15} className={clsx('transition-transform duration-200 flex-shrink-0 text-slate-500 dark:text-ioc-dim', open && 'rotate-180')}
            style={open ? { color: 'var(--color-primary, #0284c7)' } : undefined} />
        </button>
        {open && (
          <div className="dev-dropdown-menu absolute top-[calc(100%+6px)] left-0 min-w-full z-[100] bg-white dark:bg-ioc-panel border border-slate-200 dark:border-ioc-border rounded-xl shadow-xl dark:shadow-black/60 overflow-hidden" role="listbox">
            <div className="p-1.5 max-h-[280px] overflow-y-auto">
              {options.map((o) => {
                const sel = String(o.value) === String(value);
                return (
                  <button key={String(o.value)} type="button" role="option" aria-selected={sel}
                    onClick={() => { onChange(o.value); setOpen(false); }}
                    style={sel ? { backgroundColor: 'var(--color-primary-light, rgba(2, 132, 199, 0.12))' } : undefined}
                    className="flex items-center gap-2.5 w-full py-2 px-2.5 bg-transparent border-none rounded-lg transition-all duration-150 text-left text-xs sm:text-sm text-slate-900 dark:text-ioc-text cursor-pointer hover:bg-slate-100 dark:hover:bg-ioc-panel2 whitespace-nowrap">
                    <span className="flex-1 text-sm font-medium text-slate-900 dark:text-slate-100"
                      style={sel ? { color: 'var(--color-primary, #0284c7)', fontWeight: 600 } : undefined}>{o.label}</span>
                    {sel && <Check size={16} className="flex-shrink-0" style={{ color: 'var(--color-primary, #0284c7)' }} />}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------- Input có icon (Input) ---------- */
export function IconInput({ icon: Icon, className, inputClassName, children, ...rest }) {
  return (
    <div className={clsx('relative w-full', className)}>
      {Icon && <Icon size={15} className="absolute left-[10px] top-1/2 -translate-y-1/2 text-slate-500 dark:text-ioc-dim pointer-events-none z-[1]" />}
      <input {...rest}
        className={clsx('w-full font-sans font-medium bg-white dark:bg-ioc-panel border text-slate-900 dark:text-ioc-text outline-none transition-colors duration-150 placeholder-slate-500 dark:placeholder-ioc-dim/70 shadow-xs hover:border-slate-300 dark:hover:border-ioc-border2 disabled:opacity-50 disabled:cursor-not-allowed border-slate-200 dark:border-ioc-border focus:border-blue-600 dark:focus:border-ioc-accent focus:ring-2 focus:ring-blue-600/15 h-9 text-sm rounded-lg px-3',
          Icon && 'pl-[34px]', inputClassName)} />
      {children}
    </div>
  );
}

/* ---------- Hộp thoại (AppDialog) ---------- */
function useEsc(open, onClose) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose?.();
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [open, onClose]);
}

export function Portal({ children }) {
  return createPortal(children, document.body);
}

export function AppDialog({ open, onClose, title, description, icon, iconClassName, maxWidth = 'max-w-[880px]', className, footer, children, bodyClassName = 'p-4' }) {
  useEsc(open, onClose);
  if (!open) return null;
  return (
    <Portal>
      <div className="devices-scope dev-backdrop fixed inset-0 z-[210000] flex items-center justify-center p-6 bg-black/75 dark:bg-slate-950/85 backdrop-blur-[6px] max-sm:items-end max-sm:p-0 text-slate-900 dark:text-slate-100 font-sans"
        onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
        <section role="dialog" aria-modal="true" aria-label={title}
          className={clsx('dev-dialog relative z-0 isolate flex w-full flex-col overflow-hidden border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-[#0f172a] text-slate-900 dark:text-slate-100 shadow-2xl max-h-[88vh] max-sm:max-h-[94vh] max-sm:rounded-t-2xl max-sm:rounded-b-none', maxWidth, className)}>
          <header className="flex items-center gap-3 border-b border-slate-200 p-4 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/60">
            {icon && <div className={clsx('grid place-items-center w-9 h-9 rounded-xl shrink-0', iconClassName)} aria-hidden="true">{icon}</div>}
            <div className="min-w-0 flex-1">
              <h2 className="m-0 text-lg font-bold leading-snug text-slate-900 dark:text-white">{title}</h2>
              {description && <p className="m-0 mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">{description}</p>}
            </div>
            <button type="button" onClick={onClose} aria-label="Đóng"
              className="grid h-8 w-8 place-items-center rounded-lg border-0 bg-transparent text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer transition-colors">
              <X size={18} />
            </button>
          </header>
          <div className={clsx('flex-1 overflow-auto bg-white dark:bg-[#0f172a] text-slate-900 dark:text-slate-100', bodyClassName)}>{children}</div>
          {footer && <footer className="flex justify-end gap-2 border-t border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-[#0c1220]">{footer}</footer>}
        </section>
      </div>
    </Portal>
  );
}

/* ---------- ConfirmDialog (biến thể nguy hiểm) ---------- */
export function ConfirmDialog({ open, title, message, confirmLabel, cancelLabel = 'Hủy', loading, onConfirm, onClose }) {
  return (
    <AppDialog open={open} onClose={onClose} title={title} maxWidth="max-w-[440px]"
      icon={<TriangleAlert size={20} />}
      iconClassName="bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950/40 dark:text-rose-400 dark:border-rose-900/50"
      footer={<>
        <Btn variant="secondary" onClick={onClose} disabled={loading}>{cancelLabel}</Btn>
        <Btn variant="danger" onClick={onConfirm} loading={loading}>{confirmLabel}</Btn>
      </>}>
      <p className="text-sm text-[var(--color-text-secondary,#64748b)] leading-relaxed">{message}</p>
    </AppDialog>
  );
}
