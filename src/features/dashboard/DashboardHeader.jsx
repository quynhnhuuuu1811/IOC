import { useEffect, useRef, useState } from 'react';
import { Clock, Calendar, RefreshCw, Building2, ChevronDown, Check, Brain } from 'lucide-react';
import { MICRO } from './dashboardUtils';

const DAYS = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
const p2 = (n) => String(n).padStart(2, '0');
const fmtDate = (d) => `${DAYS[d.getDay()]}, ${p2(d.getDate())} tháng ${p2(d.getMonth() + 1)}, ${d.getFullYear()}`;

const LEGEND = [
  { key: 'active', dot: 'bg-emerald-500 ring-2 ring-emerald-500/20', label: 'Đang hoạt động', rule: '≥ 1 camera đang hoạt động', hover: 'hover:border-emerald-300 dark:hover:border-emerald-700 hover:bg-emerald-50/50 dark:hover:bg-emerald-950/30' },
  { key: 'resting', dot: 'bg-slate-400 dark:bg-slate-500 ring-2 ring-slate-400/20', label: 'Đang tắt', rule: 'Có camera hoạt động trong 7 ngày', hover: 'hover:border-slate-300 dark:hover:border-slate-600 hover:bg-slate-100/80 dark:hover:bg-slate-800' },
  { key: 'disconnected', dot: 'bg-rose-500 ring-2 ring-rose-500/20', label: 'Mất kết nối', rule: 'Liên tục > 7 ngày', hover: 'hover:border-rose-300 dark:hover:border-rose-700 hover:bg-rose-50/50 dark:hover:bg-rose-950/30' },
];

function StatusLegend() {
  return (
    <div className="flex flex-wrap items-center gap-1.5 min-w-0" data-testid="exam-centers-status-legend">
      {LEGEND.map((r) => (
        <button key={r.key} type="button" title={`${r.label} — ${r.rule}`}
          className={`flex flex-col items-start text-left px-2.5 py-1.5 rounded-xl bg-slate-50/90 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80 transition-colors cursor-pointer ${r.hover}`}>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-slate-100 leading-tight">
            <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${r.dot}`} aria-hidden="true" />
            <span>{r.label}</span>
          </span>
          <span className={`${MICRO} text-slate-500 dark:text-slate-400 font-normal mt-0.5 leading-tight whitespace-nowrap`}>{r.rule}</span>
        </button>
      ))}
    </div>
  );
}

function CenterSelector({ centers, value, onChange }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', close); document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc); };
  }, [open]);
  const allLabel = `Tất cả cơ sở (${centers.length})`;
  const cur = centers.find((c) => c.id === value);
  const label = cur ? `${cur.name} (${cur.online}/${cur.total} cam)` : allLabel;
  const opts = [{ value: null, label: allLabel, strong: true }, ...centers.map((c) => ({ value: c.id, label: `${c.name} (${c.online}/${c.total} cam)` }))];
  return (
    <div ref={ref} className="relative inline-flex items-center min-w-0">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-haspopup="listbox" aria-expanded={open} title={label}
        aria-label="Chọn trung tâm VMS để lọc thống kê camera"
        className={`inline-flex items-center gap-2 h-11 pl-3 pr-2.5 w-56 sm:w-64 max-w-full rounded-xl border bg-slate-50 dark:bg-slate-800/90 text-sm font-semibold text-slate-900 dark:text-slate-100 transition-colors cursor-pointer shadow-2xs ${open ? 'border-blue-500 ring-2 ring-blue-500/20' : 'border-slate-200/90 dark:border-slate-700 hover:border-blue-300 dark:hover:border-blue-600'}`}>
        <Building2 size={16} className="text-blue-600 dark:text-blue-400 shrink-0" aria-hidden="true" />
        <span className="flex-1 min-w-0 truncate text-left">{label}</span>
        <ChevronDown size={15} className={`text-slate-500 dark:text-slate-400 shrink-0 transition-transform duration-150 ${open ? 'rotate-180 text-blue-600 dark:text-blue-400' : ''}`} aria-hidden="true" />
      </button>
      {open && (
        <div className="absolute left-0 top-full mt-1.5 z-50 w-[300px] rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl dark:shadow-black/60 overflow-hidden">
          <div role="listbox" className="max-h-72 overflow-y-auto overflow-x-auto p-1.5">
            <div className="min-w-full w-max flex flex-col gap-0.5">
              {opts.map((o) => {
                const sel = (value ?? null) === o.value;
                return (
                  <button key={o.value ?? '__all__'} type="button" role="option" aria-selected={sel} title={o.label}
                    onClick={() => { onChange(o.value); setOpen(false); }}
                    className={`flex items-center gap-1.5 w-full py-1.5 pr-3 pl-2 rounded-lg text-left text-xs whitespace-nowrap transition-colors cursor-pointer ${sel ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-semibold' : o.strong ? 'text-slate-900 dark:text-slate-100 font-semibold hover:bg-slate-100 dark:hover:bg-slate-800' : 'text-slate-600 dark:text-slate-100 font-medium hover:bg-slate-100 dark:hover:bg-slate-800'}`}>
                    <span className="inline-flex items-center justify-center w-3.5 h-3.5 shrink-0" aria-hidden="true">{sel && <Check size={13} className="text-blue-600 dark:text-blue-400" />}</span>
                    <span>{o.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function AiToggle({ on, onToggle }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label="Bật hoặc tắt card Hệ thống AI" onClick={onToggle}
      title={on ? 'Tắt card Hệ thống AI' : 'Bật lại card Hệ thống AI'}
      className={`inline-flex items-center gap-2.5 h-11 px-3.5 rounded-xl border text-sm font-semibold transition-all cursor-pointer shadow-2xs shrink-0 disabled:opacity-60 ${on ? 'bg-purple-50 dark:bg-purple-950/50 border-purple-200 dark:border-purple-800 text-purple-700 dark:text-purple-300 hover:bg-purple-100 dark:hover:bg-purple-950/70' : 'bg-slate-50 dark:bg-slate-800/80 border-slate-200/90 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600'}`}>
      <Brain size={16} className={on ? 'text-purple-600 dark:text-purple-400' : 'text-slate-500 dark:text-slate-400'} />
      <span>Hệ thống AI</span>
      <span className={`relative inline-flex h-5 w-9 items-center rounded-full p-0.5 transition-colors ${on ? 'bg-purple-600 dark:bg-purple-500' : 'bg-slate-300 dark:bg-slate-600'}`}>
        <span className={`block h-4 w-4 rounded-full bg-white shadow-xs transition-transform ${on ? 'translate-x-4' : 'translate-x-0'}`} />
      </span>
    </button>
  );
}

function HeaderClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const id = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(id); }, []);
  const hhmm = `${p2(now.getHours())}:${p2(now.getMinutes())}`;
  const ss = p2(now.getSeconds());
  const date = fmtDate(now);
  return (
    <div className="inline-flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2.5 min-h-11 sm:h-11 px-3 sm:px-3.5 py-1.5 sm:py-0 rounded-xl bg-slate-50/95 dark:bg-slate-800/85 border border-slate-200/90 dark:border-slate-700/80 shadow-2xs shrink-0"
      aria-label="Thời gian hệ thống hiện tại" title={`${hhmm}:${ss} · ${date}`}>
      <div className="inline-flex items-center gap-2">
        <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-blue-50 dark:bg-blue-950/70 border border-blue-200/70 dark:border-blue-800/60 text-blue-700 dark:text-blue-400 shrink-0" aria-hidden="true">
          <Clock size={15} strokeWidth={2.2} />
        </span>
        <span className="inline-flex items-baseline font-mono tabular-nums tracking-tight leading-none">
          <span className="text-base font-bold text-slate-900 dark:text-white">{hhmm}</span>
          <span className="text-sm font-semibold text-blue-700 dark:text-blue-400">:{ss}</span>
        </span>
      </div>
      <span className="hidden sm:block w-px h-5 bg-slate-200 dark:bg-slate-700/90 shrink-0" aria-hidden="true" />
      <div className="inline-flex items-center gap-1.5 min-w-0 leading-none">
        <Calendar size={14} className="hidden sm:block text-slate-500 dark:text-slate-400 shrink-0" aria-hidden="true" />
        <span className="text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300 leading-none whitespace-nowrap">{date}</span>
      </div>
    </div>
  );
}

export function DashboardHeader({ centers, centerId, onCenterChange, aiOn, onToggleAi, onRefresh, refreshing }) {
  return (
    <header className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-2.5 px-4 py-2.5 sm:px-5 sm:py-3 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xs">
      <StatusLegend />
      <div className="flex flex-wrap items-center gap-2 self-stretch xl:self-auto justify-between xl:justify-end min-w-0">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <div className="inline-flex items-center gap-1.5 min-w-0">
            <CenterSelector centers={centers} value={centerId} onChange={onCenterChange} />
          </div>
          <AiToggle on={aiOn} onToggle={onToggleAi} />
        </div>
        <div className="inline-flex items-center gap-1.5 shrink-0 ml-auto xl:ml-0">
          <HeaderClock />
          <button type="button" onClick={onRefresh} title="Làm mới" aria-label="Làm mới"
            className="inline-flex items-center justify-center h-11 w-11 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200/90 dark:border-slate-700/80 text-slate-600 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-400 hover:border-blue-300 dark:hover:border-blue-500 hover:bg-white dark:hover:bg-slate-800 active:scale-95 transition-all cursor-pointer shadow-2xs shrink-0">
            <RefreshCw size={16} className={refreshing ? 'animate-spin text-blue-600 dark:text-blue-400' : ''} />
          </button>
        </div>
      </div>
    </header>
  );
}
