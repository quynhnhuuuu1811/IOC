import { useRef, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, X } from 'lucide-react';
import clsx from 'clsx';
import { PERIOD_MODES, inPeriod, periodAt, periodText, shiftPeriod, showDay, switchMode } from '../data/period';
import { Calendar, MonthCalendar } from './Calendar';
import { FOCUS, IconButton } from './parts';
import { Popover } from './Popover';

/** Ô ngày, bấm vào thì mở lịch. children(đóng) là phần lịch. */
function DateBox({ label, text, onClear, children }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  return (
    <div className="relative" ref={ref}>
      <div className="flex h-10 items-center rounded-lg border border-line-strong bg-bg-card transition-colors hover:border-brand">
        <button type="button" aria-haspopup="dialog" aria-expanded={open} aria-label={`${label}: ${text || 'tất cả'}`} onClick={() => setOpen(!open)} className={clsx(FOCUS, 'flex h-full min-w-[132px] items-center gap-2.5 rounded-lg px-3 text-[14px] tabular-nums', text ? 'font-medium text-ink' : 'text-ink-soft')}>
          <CalendarDays size={17} className="shrink-0 text-brand" aria-hidden />{text || 'Tất cả'}
        </button>
        {onClear && <button type="button" aria-label={`Bỏ chọn ${label.toLowerCase()}`} title="Bỏ chọn" onClick={onClear} className={clsx(FOCUS, 'mr-1.5 grid h-7 w-7 place-items-center rounded text-ink-soft hover:bg-bg-muted hover:text-ink')}><X size={15} aria-hidden /></button>}
      </div>
      {open && <Popover anchor={ref} role="dialog" aria-label={`Chọn ${label.toLowerCase()}`} onClose={() => setOpen(false)} className="w-[290px] p-3">{children(() => setOpen(false))}</Popover>}
    </div>
  );
}

function DayPicker({ start, today, isOn, onPick }) {
  const [month, setMonth] = useState(start.slice(0, 7));
  return <Calendar month={month} onMonth={setMonth} {...{ today, isOn, onPick }} />;
}
function MonthPicker({ value, today, onPick }) {
  const [year, setYear] = useState(Number(value.slice(0, 4)));
  return <MonthCalendar year={year} onYear={setYear} {...{ value, today, onPick }} />;
}

/** Thanh lọc ngày dùng chung: xem theo Ngày, Tuần, Tháng hoặc Khoảng thời gian. Chọn xong áp dụng ngay. value: xem data/period.js */
export function PeriodBar({ value, today, onChange }) {
  const { mode, from, to } = value;
  // Chọn một đầu vượt qua đầu kia thì đầu kia dời theo, khoảng ngày luôn hợp lệ
  const setFrom = (day) => onChange({ mode, from: day, to: to && day > to ? day : to });
  const setTo = (day) => onChange({ mode, from: from && day && day < from ? day : from, to: day });
  const end = (label, day, set) => (
    <div className="flex items-center gap-2 text-[14px] text-ink-soft">{label}
      <DateBox label={`${label} ngày`} text={day && showDay(day)} onClear={day ? () => set('') : undefined}>
        {(close) => <DayPicker start={day || today} today={today} isOn={(d) => d === day} onPick={(d) => { set(d); close(); }} />}
      </DateBox>
    </div>
  );
  const unit = PERIOD_MODES[mode].toLowerCase();
  return (
    <div className="flex flex-wrap items-center gap-3" role="group" aria-label="Lọc theo thời gian">
      <div className="inline-flex max-w-full rounded-xl border border-slate-200 bg-slate-100/80 p-0.5 dark:border-ioc-border dark:bg-ioc-panel2">
        {Object.entries(PERIOD_MODES).map(([key, label]) => (
          <button key={key} type="button" aria-pressed={key === mode} onClick={() => key !== mode && onChange(switchMode(value, key, today))}
            className={clsx(FOCUS, 'h-8 cursor-pointer whitespace-nowrap rounded-lg px-3 text-xs font-semibold transition-all sm:px-4', key === mode ? 'bg-[#0284c7] text-white shadow-xs' : 'text-slate-600 hover:text-slate-900 dark:text-ioc-muted dark:hover:text-ioc-text')}>{label}</button>
        ))}
      </div>
      {mode === 'range' ? <>{end('Từ', from, setFrom)}{end('Đến', to, setTo)}</> : (
        <div className="flex items-center gap-1">
          <IconButton icon={ChevronLeft} label={`${PERIOD_MODES[mode]} trước`} onClick={() => onChange(shiftPeriod(value, -1))} />
          <DateBox label={PERIOD_MODES[mode]} text={periodText(value)}>
            {(close) => (mode === 'month'
              ? <MonthPicker value={from.slice(0, 7)} today={today.slice(0, 7)} onPick={(m) => { onChange(periodAt('month', `${m}-01`)); close(); }} />
              : <DayPicker start={from} today={today} isOn={(d) => inPeriod(value, d)} onPick={(d) => { onChange(periodAt(mode, d)); close(); }} />)}
          </DateBox>
          <IconButton icon={ChevronRight} label={`${PERIOD_MODES[mode]} sau`} onClick={() => onChange(shiftPeriod(value, 1))} />
          {!inPeriod(value, today) && <button type="button" onClick={() => onChange(periodAt(mode, today))} className={clsx(FOCUS, 'ml-1 h-9 rounded-lg px-2.5 text-[13px] font-medium text-brand-primary hover:bg-brand/5 dark:text-ioc-accent')}>{mode === 'day' ? 'Hôm nay' : `${PERIOD_MODES[mode]} này`}</button>}
          <span className="sr-only" aria-live="polite">Đang xem {unit} {periodText(value)}</span>
        </div>
      )}
    </div>
  );
}

/** Nhãn cho biết danh sách đang lọc theo ngày thi chọn ở Dashboard, bấm X để bỏ */
export const PeriodChip = ({ period, onClear }) => (
  <span className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-brand/40 bg-brand/10 pl-3 pr-1 text-[13px] font-medium text-brand-primary dark:text-ioc-accent">
    <CalendarDays size={15} aria-hidden />Có lịch thi {periodText(period).replace('Tháng', 'tháng')}
    <button type="button" aria-label="Bỏ lọc theo ngày thi" title="Bỏ lọc theo ngày thi" onClick={onClear} className={clsx(FOCUS, 'grid h-7 w-7 place-items-center rounded hover:bg-brand/15')}><X size={15} aria-hidden /></button>
  </span>
);
