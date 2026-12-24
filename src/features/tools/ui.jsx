// Component giao diện dùng cho màn Công cụ (/tools) và Lưu trữ (/storage) — class Tailwind chép từ các chunk gốc
// (Button, Input, Select/CustomDropdown, Table).
import { useEffect, useRef, useState } from 'react';
import clsx from 'clsx';
import { Check, ChevronDown, Loader } from 'lucide-react';

/* ---------- Button ---------- */
const BTN_BASE = 'inline-flex items-center justify-center border font-semibold transition-all duration-150 cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 disabled:pointer-events-none disabled:opacity-50 shrink-0';
const BTN_VARIANT = {
  primary: 'bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white border-transparent shadow-xs focus-visible:ring-blue-500',
  secondary: 'bg-white dark:bg-ioc-panel border-slate-200 dark:border-ioc-border text-slate-700 dark:text-ioc-text hover:bg-slate-50 dark:hover:bg-ioc-panel2 focus-visible:ring-slate-400',
  outline: 'bg-transparent border-slate-200 dark:border-ioc-border text-slate-700 dark:text-ioc-text hover:bg-slate-100 dark:hover:bg-ioc-panel2 focus-visible:ring-slate-400',
  ghost: 'bg-transparent border-transparent text-slate-600 dark:text-ioc-muted hover:text-slate-900 dark:hover:text-ioc-text hover:bg-slate-100 dark:hover:bg-ioc-panel2 focus-visible:ring-slate-400',
};
const BTN_SIZE = { xs: 'h-7 px-2 text-xs gap-1 rounded-md', sm: 'h-8 px-2.5 text-xs gap-1.5 rounded-lg', md: 'h-9 px-3.5 text-sm gap-2 rounded-lg', lg: 'h-10 px-4 text-sm font-semibold gap-2 rounded-xl' };
const SPIN_SIZE = { xs: 'w-3 h-3', sm: 'w-3.5 h-3.5', md: 'w-4 h-4', lg: 'w-4 h-4' };

export function Button({ variant = 'primary', size = 'md', loading = false, className = '', children, type = 'button', disabled, ...rest }) {
  return (
    <button type={type} className={`${BTN_BASE} ${BTN_VARIANT[variant] || BTN_VARIANT.primary} ${BTN_SIZE[size] || BTN_SIZE.md} ${className}`} disabled={disabled || loading} {...rest}>
      {loading && <Loader className={`${SPIN_SIZE[size] || 'w-4 h-4'} animate-spin shrink-0`} />}
      {children}
    </button>
  );
}

/* ---------- Input ---------- */
export function Input({ className = '', ...rest }) {
  return (
    <div className={`relative w-full ${className}`}>
      <input {...rest}
        className="w-full font-sans font-medium bg-white dark:bg-ioc-panel border text-slate-900 dark:text-ioc-text outline-none transition-colors duration-150 placeholder-slate-400 dark:placeholder-ioc-dim/70 shadow-xs hover:border-slate-300 dark:hover:border-ioc-border2 disabled:opacity-50 disabled:cursor-not-allowed border-slate-200 dark:border-ioc-border focus:border-blue-600 dark:focus:border-ioc-accent focus:ring-2 h-9 text-sm rounded-lg px-3" />
    </div>
  );
}

/* ---------- Select (CustomDropdown) ---------- */
export function Select({ value, onChange, options, disabled, className = '', ariaLabel }) {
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
  const current = options.find((o) => String(o.value) === String(value)) ?? options[0];
  return (
    <div className={`relative w-full ${className}`}>
      <div ref={ref} className="relative font-inherit w-full min-w-0 max-w-full">
        <button type="button" disabled={disabled} aria-haspopup="listbox" aria-expanded={open} aria-label={ariaLabel}
          onClick={() => setOpen((o) => !o)}
          style={open ? { borderColor: 'var(--color-primary, #0284c7)', boxShadow: '0 0 0 3px var(--color-primary-light, rgba(2, 132, 199, 0.15))' } : undefined}
          className={clsx('flex items-center bg-white dark:bg-ioc-panel border border-slate-200 dark:border-ioc-border transition-all duration-200 w-full text-left shadow-xs hover:border-slate-300 dark:hover:border-ioc-border2 h-9 px-3 text-sm rounded-lg gap-2.5 !min-w-0',
            disabled ? 'opacity-50 cursor-not-allowed pointer-events-none' : 'cursor-pointer')}>
          <span className="flex-1 min-w-0 font-semibold text-slate-800 dark:text-ioc-text truncate block">{current?.label ?? ''}</span>
          <ChevronDown size={15} className={clsx('transition-transform duration-200 flex-shrink-0 text-slate-400 dark:text-ioc-dim', open && 'rotate-180')}
            style={{ color: 'var(--color-primary, #0284c7)' }} />
        </button>
        {open && (
          <div className="absolute top-[calc(100%+6px)] left-0 min-w-full z-[100] bg-white dark:bg-ioc-panel border border-slate-200 dark:border-ioc-border rounded-xl shadow-xl dark:shadow-black/60 overflow-hidden" role="listbox">
            <div className="p-1.5 max-h-[280px] overflow-y-auto">
              {options.map((o) => {
                const sel = String(o.value) === String(current?.value);
                return (
                  <button key={String(o.value)} type="button" role="option" aria-selected={sel}
                    onClick={() => { onChange(o.value); setOpen(false); }}
                    style={sel ? { backgroundColor: 'var(--color-primary-light, rgba(2, 132, 199, 0.12))' } : undefined}
                    className="flex items-center gap-2.5 w-full py-2 px-2.5 bg-transparent border-none rounded-lg transition-all duration-150 text-left text-xs sm:text-sm text-slate-800 dark:text-ioc-text cursor-pointer hover:bg-slate-100 dark:hover:bg-ioc-panel2 whitespace-nowrap">
                    <span className="flex-1 text-sm font-medium text-slate-800 dark:text-[#e8eefb]"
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

/* ---------- Table ---------- */
export const TableWrap = ({ className = '', children }) => (
  <div className={`overflow-x-auto w-full max-w-full min-w-0 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs bg-white dark:bg-[#0f172a] ${className}`}>
    <table className="w-full min-w-max whitespace-nowrap border-collapse text-left text-sm text-slate-800 dark:text-slate-100">{children}</table>
  </div>
);
export const THead = ({ children }) => <thead className="bg-slate-100/90 dark:bg-[#1e293b]"><tr>{children}</tr></thead>;
const ALIGN_TH = { left: 'text-left justify-start', center: 'text-center justify-center', right: 'text-right justify-end' };
export const Th = ({ children, align = 'left', className = '' }) => (
  <th className={`py-3 px-4 text-sm font-semibold uppercase tracking-wider whitespace-nowrap text-slate-700 dark:text-slate-200 bg-slate-100/90 dark:bg-[#1e293b] border-b border-slate-200 dark:border-slate-800 select-none transition-colors ${className}`}>
    <div className={`inline-flex items-center gap-1.5 w-full ${ALIGN_TH[align]}`}><span>{children}</span></div>
  </th>
);
export const TBody = ({ children }) => <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800">{children}</tbody>;
export const Tr = ({ children, className = '' }) => (
  <tr className={`border-b border-slate-200/80 dark:border-slate-800 transition-colors hover:bg-slate-100/70 dark:hover:bg-[#1e293b] dark:hover:text-white ${className}`}>{children}</tr>
);
const ALIGN_TD = { left: 'text-left', center: 'text-center', right: 'text-right' };
export const Td = ({ children, align = 'left', className = '', ...rest }) => (
  <td className={`py-3.5 px-4 text-sm font-normal whitespace-nowrap text-slate-800 dark:text-slate-100 ${ALIGN_TD[align]} ${className}`} {...rest}>{children}</td>
);
