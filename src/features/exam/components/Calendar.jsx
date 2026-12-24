import { ChevronLeft, ChevronRight } from 'lucide-react';
import clsx from 'clsx';
import { isoDay, showDay } from '../data/period';
import { FOCUS } from './parts';

const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
const ARROW = clsx(FOCUS, 'grid h-8 w-8 place-items-center rounded-md text-ink-soft hover:bg-bg-muted hover:text-ink');

/** 6 tuần phủ hết tháng, bắt đầu từ thứ hai */
function daysOf(month) {
  const [y, m] = month.split('-').map(Number);
  const offset = (new Date(y, m - 1, 1).getDay() + 6) % 7;
  return Array.from({ length: 42 }, (_, i) => new Date(y, m - 1, 1 - offset + i));
}
const shift = (month, by) => { const [y, m] = month.split('-').map(Number); return isoDay(new Date(y, m - 1 + by, 1)).slice(0, 7); };

const Head = ({ children, before, after, onMove }) => (
  <div className="flex items-center justify-between">
    <button type="button" aria-label={before} onClick={() => onMove(-1)} className={ARROW}><ChevronLeft size={18} aria-hidden /></button>
    <span className="text-[14px] font-semibold text-ink" aria-live="polite">{children}</span>
    <button type="button" aria-label={after} onClick={() => onMove(1)} className={ARROW}><ChevronRight size={18} aria-hidden /></button>
  </div>
);
const tone = (on, now, faded) => (on ? 'bg-[#0284c7] font-semibold text-white' : clsx('hover:bg-slate-100 dark:hover:bg-ioc-panel2', now ? 'font-semibold text-sky-700 ring-1 ring-inset ring-[#0284c7] dark:text-ioc-accent' : faded ? 'text-ink-soft opacity-60' : 'text-ink'));

/** Lịch chọn ngày. month: tháng đang xem dạng yyyy-mm; isOn(ngày): ngày đang được chọn */
export function Calendar({ month, onMonth, isOn, today, onPick }) {
  return (
    <>
      <Head before="Tháng trước" after="Tháng sau" onMove={(by) => onMonth(shift(month, by))}>Tháng {Number(month.slice(5))}, {month.slice(0, 4)}</Head>
      <div className="mt-2 grid grid-cols-7 text-center">
        {WEEKDAYS.map((w) => <span key={w} className="py-1 text-[12px] text-ink-soft">{w}</span>)}
        {daysOf(month).map((d) => {
          const iso = isoDay(d);
          return <button key={iso} type="button" aria-label={showDay(iso)} aria-pressed={isOn(iso)} onClick={() => onPick(iso)} className={clsx(FOCUS, 'h-9 rounded-md text-[14px] tabular-nums', tone(isOn(iso), iso === today, !iso.startsWith(month)))}>{d.getDate()}</button>;
        })}
      </div>
    </>
  );
}

/** Lịch chọn tháng. value, today dạng yyyy-mm */
export function MonthCalendar({ year, onYear, value, today, onPick }) {
  return (
    <>
      <Head before="Năm trước" after="Năm sau" onMove={(by) => onYear(year + by)}>{year}</Head>
      <div className="mt-2 grid grid-cols-3 gap-1">
        {Array.from({ length: 12 }, (_, i) => `${year}-${String(i + 1).padStart(2, '0')}`).map((m, i) => <button key={m} type="button" aria-pressed={m === value} onClick={() => onPick(m)} className={clsx(FOCUS, 'h-11 rounded-md text-[14px]', tone(m === value, m === today))}>Tháng {i + 1}</button>)}
      </div>
    </>
  );
}
