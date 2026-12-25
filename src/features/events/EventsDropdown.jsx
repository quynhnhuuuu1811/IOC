import { useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';

const tint = (hex, a) => {
  if (!hex || !hex.startsWith('#')) return `rgba(2, 132, 199, ${a})`;
  const s = hex.slice(1);
  return `rgba(${parseInt(s.slice(0, 2), 16)}, ${parseInt(s.slice(2, 4), 16)}, ${parseInt(s.slice(4, 6), 16)}, ${a})`;
};

/** Hộp chọn tùy biến theo CustomDropdown của bản gốc. */
export function EventsDropdown({ value, onChange, options, placeholder, disabled, size = 'md', showDot = false, className = '' }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc); };
  }, [open]);
  const cur = options.find((o) => String(o.value) === String(value ?? ''));
  const sm = size === 'sm';
  return (
    <div ref={ref} className={`relative font-inherit w-full min-w-0 max-w-full ${className}`}>
      <button
        type="button" disabled={disabled} aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen((o) => !o)}
        className={`flex items-center bg-white border border-slate-200 transition-all duration-200 min-w-0 max-w-full w-full text-left shadow-xs hover:border-slate-300 ${sm ? 'h-8 px-2 text-xs rounded-lg gap-2' : 'h-9 px-3 text-sm rounded-lg gap-2.5'} ${disabled ? 'opacity-50 cursor-not-allowed pointer-events-none' : 'cursor-pointer'}`}
      >
        {showDot && <span className="w-2.5 h-2.5 rounded-full flex-shrink-0 shadow-xs border border-slate-300" style={{ backgroundColor: cur?.color ?? '#38bdf8' }} />}
        <span className="flex-1 min-w-0 font-semibold text-slate-900 truncate block">{disabled && placeholder ? placeholder : cur?.label ?? placeholder}</span>
        <ChevronDown size={sm ? 14 : 15} className={`transition-transform duration-200 flex-shrink-0 text-slate-500 ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="absolute top-[calc(100%+6px)] left-0 min-w-full z-[100] bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden">
          <div role="listbox" className="p-1.5 max-h-[280px] overflow-y-auto">
            {options.map((o) => {
              const sel = String(o.value) === String(value ?? '');
              return (
                <button
                  key={String(o.value)} type="button" onClick={() => { onChange(o.value); setOpen(false); }}
                  className="flex items-center gap-2.5 w-full py-2 px-2.5 bg-transparent border-none rounded-lg transition-all duration-150 text-left text-xs sm:text-sm text-slate-900 cursor-pointer hover:bg-slate-100"
                  style={{ backgroundColor: sel ? (o.color ? tint(o.color, 0.12) : 'rgba(2, 132, 199, 0.12)') : undefined }}
                >
                  {o.color && <span className="w-2.5 h-2.5 rounded-full flex-shrink-0 border border-slate-300" style={{ backgroundColor: o.color }} />}
                  <span className="flex-1 text-sm font-medium text-slate-900 whitespace-nowrap">{o.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
