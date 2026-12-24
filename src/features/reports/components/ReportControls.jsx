// Điều khiển dùng trong màn Báo cáo: thanh tab trên header, dropdown (CustomDropdown) và DateRangeSelector của bản gốc.
import { useEffect, useRef, useState } from 'react';
import { Brain, Building2, Camera, Check, ChevronDown, History } from 'lucide-react';
import { HeaderTabs } from '@/components/layout/HeaderSlot';

export const REPORT_TABS = [
  { id: 'events', label: 'Thống kê sự kiện', icon: History },
  { id: 'cameras', label: 'Hiệu suất Camera', icon: Camera },
  { id: 'ai', label: 'Phân tích AI', icon: Brain },
  { id: 'provinces', label: 'So sánh Địa bàn', icon: Building2 },
];

/** Thanh tab trên header (MainLayout bản gốc: nav + button.header-tab.ioc-tab). */
export function ReportHeaderTabs({ value, onChange }) {
  return (
    <HeaderTabs>
      <nav aria-label="Báo cáo" className="relative flex items-center justify-start gap-1 min-h-[36px] p-[2px] bg-slate-100/60 dark:bg-ioc-panel2 border border-slate-200/50 dark:border-ioc-border rounded-xl min-w-max">
        {REPORT_TABS.map(({ id, label, icon: Icon }) => {
          const on = id === value;
          return (
            <span key={id} className="inline-flex items-center">
              <button
                type="button"
                data-tab-id={id}
                aria-pressed={on}
                onClick={() => onChange(id)}
                className={`relative z-[1] min-h-[30px] px-2.5 py-1.5 text-sm leading-5 rounded-lg border cursor-pointer whitespace-nowrap transition-all duration-150 inline-flex items-center gap-1.5 select-none ${
                  on
                    ? 'font-bold bg-white dark:bg-ioc-panel bg-[linear-gradient(var(--ioc-accent-bg),var(--ioc-accent-bg))] border-ioc-accent shadow-sm text-[#2563eb] dark:text-sky-400'
                    : 'font-semibold border-transparent text-slate-500 dark:text-ioc-muted hover:bg-white dark:hover:bg-ioc-panel2 hover:text-slate-900 dark:hover:text-ioc-text hover:border-slate-200/90 hover:shadow-2xs'
                }`}
              >
                <Icon size={14} className={`shrink-0 transition-colors ${on ? 'text-blue-600 dark:text-sky-400' : 'text-slate-400 dark:text-ioc-muted'}`} />
                <span>{label}</span>
              </button>
            </span>
          );
        })}
      </nav>
    </HeaderTabs>
  );
}

/** CustomDropdown của bản gốc (nút + listbox nổi). */
export function ReportSelect({ value, onChange, options, ariaLabel }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const h = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [open]);
  const cur = options.find((o) => String(o.value) === String(value)) ?? options[0];
  return (
    <div ref={ref} className={`relative w-full min-w-0 max-w-full ${open ? 'z-[100]' : ''}`}>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => setOpen((o) => !o)}
        className={`flex items-center bg-white dark:bg-ioc-panel border transition-all duration-200 w-full text-left shadow-xs h-9 px-3 text-sm rounded-lg gap-2.5 cursor-pointer !min-w-0 ${
          open ? 'border-[#0284c7] ring-[3px] ring-[rgba(2,132,199,0.15)]' : 'border-slate-200 dark:border-ioc-border hover:border-slate-300 dark:hover:border-ioc-border2'
        }`}
      >
        <span className="flex-1 min-w-0 font-semibold text-slate-800 dark:text-ioc-text truncate block">{cur?.label}</span>
        <ChevronDown size={16} className={`transition-transform duration-200 flex-shrink-0 text-slate-400 dark:text-ioc-dim ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="absolute top-[calc(100%+6px)] left-0 min-w-full z-[100] bg-white dark:bg-ioc-panel border border-slate-200 dark:border-ioc-border rounded-xl shadow-xl dark:shadow-black/60 overflow-hidden">
          <div role="listbox" className="p-1.5 max-h-[280px] overflow-y-auto">
            {options.map((o) => {
              const sel = String(o.value) === String(cur?.value);
              return (
                <button
                  key={o.value}
                  type="button"
                  role="option"
                  aria-selected={sel}
                  onClick={() => { onChange(o.value); setOpen(false); }}
                  className={`flex items-center gap-2.5 w-full py-2 px-2.5 border-none rounded-lg transition-all duration-150 text-left text-xs sm:text-sm text-slate-800 dark:text-ioc-text cursor-pointer hover:bg-slate-100 dark:hover:bg-ioc-panel2 ${sel ? 'bg-[rgba(2,132,199,0.12)]' : 'bg-transparent'}`}
                >
                  <span className={`flex-1 text-sm ${sel ? 'font-semibold text-[#0284c7]' : 'font-medium text-slate-800 dark:text-[#e8eefb]'}`}>{o.label}</span>
                  {sel && <Check size={16} className="flex-shrink-0 text-[#0284c7]" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export const DATE_OPTIONS = [
  { id: 'today', label: 'Ngày' },
  { id: 'week', label: 'Tuần' },
  { id: 'month', label: 'Tháng' },
  { id: 'custom', label: 'Khoảng thời gian' },
];

const DATE_INPUT = 'h-9 px-2.5 rounded-lg border border-slate-200 dark:border-ioc-border bg-white dark:bg-ioc-panel text-xs font-semibold text-slate-700 dark:text-ioc-text shadow-xs outline-none focus:border-[#0284c7] focus:ring-[3px] focus:ring-[rgba(2,132,199,0.15)]';

/** DateRangeSelector của bản gốc: nhóm nút Ngày/Tuần/Tháng/Khoảng thời gian, chế độ custom hiện ô Từ/Đến. */
export function DateRangeSelector({ value, onChange, startDate, endDate, onStartDateChange, onEndDateChange }) {
  const today = new Date().toISOString().slice(0, 10);
  return (
    <div className="flex items-center gap-2.5 flex-wrap">
      <div role="tablist" aria-label="Khoảng thời gian" className="inline-flex items-center h-9 p-0.5 gap-0.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 shadow-2xs max-w-full overflow-x-auto overflow-y-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden max-md:w-full shrink-0">
        {DATE_OPTIONS.map((o) => {
          const on = o.id === value || (o.id === 'today' && value === 'day');
          return (
            <button
              key={o.id}
              type="button"
              role="tab"
              aria-selected={on}
              aria-pressed={on}
              onClick={() => onChange(o.id)}
              className={`min-w-[64px] px-3 h-full border-0 rounded-lg text-xs font-bold inline-flex items-center justify-center whitespace-nowrap cursor-pointer transition-all duration-150 max-md:flex-1 ${
                on ? 'bg-[#0284c7] hover:opacity-90 hover:shadow-sm text-white' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-white dark:hover:bg-slate-700 hover:shadow-2xs'
              }`}
            >
              {o.label}
            </button>
          );
        })}
      </div>
      {value === 'custom' && (
        <div className="inline-flex items-center gap-2 max-md:w-full max-md:flex-wrap">
          <div className="inline-flex items-center gap-1.5 h-9 shrink-0">
            <span className="text-xs font-semibold text-slate-600 dark:text-[#93a7cc] shrink-0 select-none">Từ</span>
            <input type="date" aria-label="Từ ngày" title="Từ ngày" className={DATE_INPUT} value={startDate} max={endDate || today}
              onChange={(e) => { onStartDateChange(e.target.value); if (endDate && e.target.value > endDate) onEndDateChange(e.target.value); }} />
          </div>
          <div className="inline-flex items-center gap-1.5 h-9 shrink-0">
            <span className="text-xs font-semibold text-slate-600 dark:text-[#93a7cc] shrink-0 select-none">Đến</span>
            <input type="date" aria-label="Đến ngày" title="Đến ngày" className={DATE_INPUT} value={endDate} min={startDate} max={today}
              onChange={(e) => onEndDateChange(e.target.value)} />
          </div>
        </div>
      )}
    </div>
  );
}
