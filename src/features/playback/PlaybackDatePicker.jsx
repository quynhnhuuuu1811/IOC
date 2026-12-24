// Bộ chọn ngày của trang Phát lại (bản gốc: hàm vr trong chunk Playback): nút dd/mm/yyyy,
// lịch tháng có chấm xanh ở ngày có bản ghi, chọn tháng/năm, không cho chọn ngày tương lai.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';

const MONTHS = ['Tháng 1', 'Tháng 2', 'Tháng 3', 'Tháng 4', 'Tháng 5', 'Tháng 6', 'Tháng 7', 'Tháng 8', 'Tháng 9', 'Tháng 10', 'Tháng 11', 'Tháng 12'];
const MONTHS_SHORT = ['Thg 1', 'Thg 2', 'Thg 3', 'Thg 4', 'Thg 5', 'Thg 6', 'Thg 7', 'Thg 8', 'Thg 9', 'Thg 10', 'Thg 11', 'Thg 12'];
const WEEKDAYS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

const p2 = (n) => String(n).padStart(2, '0');
export const todayStr = () => { const d = new Date(); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`; };
const toVn = (s) => { if (!s) return ''; const a = String(s).split('-'); return a.length < 3 ? s : `${a[2]}/${a[1]}/${a[0]}`; };

export function PlaybackDatePicker({ value, onChange, disabled = false, className = '', recordedDates = [] }) {
  const [open, setOpen] = useState(false);
  const [pickMonth, setPickMonth] = useState(false);
  const ref = useRef(null);
  const today = useMemo(() => todayStr(), []);
  const [ty, tm] = useMemo(() => { const d = new Date(); return [d.getFullYear(), d.getMonth()]; }, []);
  const sel = value && /^\d{4}-\d{2}-\d{2}$/.test(value) ? (value > today ? today : value) : today;
  const [sy, sm] = useMemo(() => { const [y, m] = sel.split('-').map(Number); return [y, m - 1]; }, [sel]);
  const [year, setYear] = useState(sy);
  const [month, setMonth] = useState(sm);
  const atMax = year > ty || (year === ty && month >= tm);
  useEffect(() => { setYear(sy); setMonth(sm); }, [sy, sm]);
  const recSet = useMemo(() => new Set(Array.isArray(recordedDates) ? recordedDates : []), [recordedDates]);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => { if (ref.current && !ref.current.contains(e.target)) { setOpen(false); setPickMonth(false); } };
    const onKey = (e) => { if (e.key === 'Escape') { setOpen(false); setPickMonth(false); } };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open]);

  const cells = useMemo(() => {
    const first = new Date(year, month, 1).getDay();
    const days = new Date(year, month + 1, 0).getDate();
    const prev = new Date(year, month, 0);
    const next = new Date(year, month + 1, 1);
    const mk = (y, m, d, inMonth) => {
      const ds = `${y}-${p2(m + 1)}-${p2(d)}`;
      return { day: d, ds, inMonth, isToday: ds === today, isSel: ds === sel, hasRec: recSet.has(ds), isFuture: ds > today };
    };
    const out = [];
    for (let i = 0; i < first; i += 1) out.push(mk(prev.getFullYear(), prev.getMonth(), prev.getDate() - first + 1 + i, false));
    for (let d = 1; d <= days; d += 1) out.push(mk(year, month, d, true));
    for (let d = 1; out.length < 42; d += 1) out.push(mk(next.getFullYear(), next.getMonth(), d, false));
    return out;
  }, [year, month, recSet, today, sel]);

  const years = useMemo(() => Array.from({ length: 11 }, (_, i) => ty - i), [ty]);
  const close = () => { setPickMonth(false); setOpen(false); };
  const goToday = (e) => { e.stopPropagation(); onChange?.(today); setYear(ty); setMonth(tm); close(); };
  const prevM = (e) => { e.stopPropagation(); if (month === 0) { setMonth(11); setYear((y) => y - 1); } else setMonth((m) => m - 1); };
  const nextM = (e) => { e.stopPropagation(); if (atMax) return; if (month === 11) { setMonth(0); setYear((y) => y + 1); } else setMonth((m) => m + 1); };

  return (
    <div className={`relative inline-block ${className}`} ref={ref}>
      <button type="button" disabled={disabled} onClick={() => { if (!disabled) setOpen((o) => { if (o) setPickMonth(false); return !o; }); }}
        className={`inline-flex items-center gap-2 h-9 px-3 rounded-xl border text-xs font-semibold tabular-nums tracking-wide cursor-pointer shadow-2xs transition-all ${open ? 'bg-white dark:bg-[#0c1220] border-blue-500/80 ring-2 ring-blue-500/20 text-slate-800 dark:text-[#e8eefb]' : 'bg-white dark:bg-[#0c1220] border-slate-200 dark:border-[#1b2740] hover:border-blue-500/70 dark:hover:border-blue-400/70 text-slate-800 dark:text-[#e8eefb]'} ${disabled ? 'opacity-60 cursor-not-allowed' : ''}`}
        title="Chọn ngày" aria-label="Chọn ngày">
        <Calendar size={14} className="text-blue-500 shrink-0" />
        <span>{toVn(sel)}</span>
      </button>
      {open && !disabled && (
        <div className="absolute right-0 top-full mt-1.5 z-50 w-[264px] rounded-[4px] bg-white dark:bg-[#0f1626] border border-slate-300 dark:border-[#1b2740] shadow-[0_6px_20px_rgba(0,0,0,0.16)] p-4 select-none" role="dialog" aria-label="Chọn ngày">
          <div className="flex items-center justify-between mb-3">
            <button type="button" onClick={(e) => { e.stopPropagation(); setPickMonth((v) => !v); }}
              className="inline-flex items-center gap-1.5 px-1.5 py-1 -ml-1.5 rounded text-[13.5px] font-bold text-slate-950 dark:text-[#e8eefb] hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors cursor-pointer"
              title="Chọn tháng và năm" aria-label="Chọn tháng và năm">
              <span>{MONTHS[month]} {year}</span>
              <span className={`text-[9px] leading-none text-slate-900 dark:text-slate-300 transition-transform ${pickMonth ? 'rotate-180' : ''}`}>▼</span>
            </button>
            <div className="flex items-center gap-2">
              <button type="button" onClick={prevM} className="p-1 rounded text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors cursor-pointer" title="Tháng trước" aria-label="Tháng trước"><ChevronLeft size={17} strokeWidth={1.75} /></button>
              <button type="button" disabled={atMax} onClick={nextM} className={`p-1 rounded transition-colors ${atMax ? 'text-slate-300 dark:text-slate-600 cursor-not-allowed pointer-events-none' : 'text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/80 cursor-pointer'}`} title="Tháng sau" aria-label="Tháng sau"><ChevronRight size={17} strokeWidth={1.75} /></button>
            </div>
          </div>
          {pickMonth ? (
            <div className="py-1">
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">Chọn năm</span>
                <select value={year} onChange={(e) => { const y = Number(e.target.value); if (y > ty) return; setYear(y); if (y === ty && month > tm) setMonth(tm); }}
                  className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-2 py-1 text-xs font-bold font-mono text-slate-900 dark:text-[#e8eefb] cursor-pointer outline-none" title="Chọn năm" aria-label="Chọn năm">
                  {years.map((y) => <option key={y} value={y}>{y}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {MONTHS_SHORT.map((label, i) => {
                  const dis = year > ty || (year === ty && i > tm);
                  return (
                    <button key={label} type="button" disabled={dis} onClick={() => { if (!dis) { setMonth(i); setPickMonth(false); } }}
                      className={`h-8 rounded text-xs font-semibold transition-colors ${dis ? 'text-slate-300 dark:text-slate-600 cursor-not-allowed pointer-events-none' : i === month ? 'bg-[#0066ff] text-white font-bold cursor-pointer' : 'text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer'}`}>{label}</button>
                  );
                })}
              </div>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-7 mb-1.5 text-center">
                {WEEKDAYS.map((d) => <span key={d} className="h-7 flex items-center justify-center text-[12px] font-medium text-slate-900 dark:text-slate-200">{d}</span>)}
              </div>
              <div className="grid grid-cols-7 gap-y-0.5">
                {cells.map((c) => {
                  let cls = 'relative w-8 h-8 mx-auto rounded-[2px] text-[12.5px] flex items-center justify-center transition-colors select-none';
                  if (c.isFuture) cls += ' text-[#b0b8c4] dark:text-slate-600 font-normal cursor-not-allowed pointer-events-none';
                  else if (c.isSel) cls += ' bg-[#0066ff] text-white font-bold border-[1.5px] border-slate-950 dark:border-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.85)] cursor-pointer';
                  else if (c.isToday) cls += ' border border-slate-500 dark:border-slate-400 text-slate-900 dark:text-slate-100 font-normal hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer';
                  else if (c.inMonth) cls += ' text-slate-900 dark:text-slate-100 font-normal hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer';
                  else cls += ' text-slate-400 dark:text-slate-500 font-normal hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer';
                  return (
                    <button key={c.ds} type="button" disabled={c.isFuture} onClick={() => { if (!c.isFuture) { onChange?.(c.ds); close(); } }} className={cls} title={c.isFuture ? undefined : c.ds}>
                      <span className="leading-none">{c.day}</span>
                      <span className={`absolute bottom-0.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full transition-all ${c.hasRec && !c.isFuture ? (c.isSel ? 'bg-emerald-300' : 'bg-emerald-500 dark:bg-emerald-400') : 'opacity-0 pointer-events-none'}`} />
                    </button>
                  );
                })}
              </div>
            </>
          )}
          <div className="flex items-center justify-between pt-3 mt-1.5">
            <button type="button" onClick={goToday} className="text-[13px] font-normal text-[#0066cc] dark:text-blue-400 hover:underline cursor-pointer bg-transparent border-none p-0">Xóa</button>
            <button type="button" onClick={goToday} className="text-[13px] font-normal text-[#0066cc] dark:text-blue-400 hover:underline cursor-pointer bg-transparent border-none p-0">Hôm nay</button>
          </div>
        </div>
      )}
    </div>
  );
}
