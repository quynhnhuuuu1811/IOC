import { useRef, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, X } from 'lucide-react';
import clsx from 'clsx';
import { PERIOD_MODES, inPeriod, periodAt, periodText, shiftPeriod, showDay, switchMode } from '../data/period';
import { Calendar, MonthCalendar } from './Calendar';
import { FOCUS, FieldButton, IconButton, Segments, TextButton } from './parts';
import { Popover } from './Popover';

/** Ô ngày, bấm vào thì mở lịch. children(đóng) là phần lịch. */
function DateBox({ label, text, onClear, children }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  return (
    <div className="relative" ref={ref}>
      <div className="flex h-9 items-center rounded-lg border border-slate-200 bg-white shadow-2xs transition-colors hover:border-slate-300 dark:border-ioc-border dark:bg-ioc-panel dark:hover:border-ioc-border2">
        <button type="button" aria-haspopup="dialog" aria-expanded={open} aria-label={`${label}: ${text || 'tất cả'}`} onClick={() => setOpen(!open)} className={clsx(FOCUS, 'flex h-full min-w-[9.43rem] items-center gap-2.5 rounded-lg px-3 text-xs tabular-nums', text ? 'font-medium text-ink' : 'text-ink-soft')}>
          <CalendarDays size={17} className="shrink-0 text-brand" aria-hidden />{text || 'Tất cả'}
        </button>
        {onClear && <span className="mr-1.5"><FieldButton label={`Bỏ chọn ${label.toLowerCase()}`} title="Bỏ chọn" onClick={onClear} /></span>}
      </div>
      {open && <Popover anchor={ref} role="dialog" aria-label={`Chọn ${label.toLowerCase()}`} onClose={() => setOpen(false)} className="w-[20.71rem] p-3">{children(() => setOpen(false))}</Popover>}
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
    <div className="flex items-center gap-2 text-[13px] text-ink-soft">{label}
      <DateBox label={`${label} ngày`} text={day && showDay(day)} onClear={day ? () => set('') : undefined}>
        {(close) => <DayPicker start={day || today} today={today} isOn={(d) => d === day} onPick={(d) => { set(d); close(); }} />}
      </DateBox>
    </div>
  );
  const unit = PERIOD_MODES[mode].toLowerCase();
  return (
    <div className="flex flex-wrap items-center gap-3" role="group" aria-label="Lọc theo thời gian">
      <Segments label="Kiểu thời gian" value={mode} options={Object.entries(PERIOD_MODES)} onChange={(key) => key !== mode && onChange(switchMode(value, key, today))} />
      {mode === 'range' ? <>{end('Từ', from, setFrom)}{end('Đến', to, setTo)}</> : (
        <div className="flex items-center gap-1">
          <IconButton icon={ChevronLeft} label={`${PERIOD_MODES[mode]} trước`} onClick={() => onChange(shiftPeriod(value, -1))} />
          <DateBox label={PERIOD_MODES[mode]} text={periodText(value)}>
            {(close) => (mode === 'month'
              ? <MonthPicker value={from.slice(0, 7)} today={today.slice(0, 7)} onPick={(m) => { onChange(periodAt('month', `${m}-01`)); close(); }} />
              : <DayPicker start={from} today={today} isOn={(d) => inPeriod(value, d)} onPick={(d) => { onChange(periodAt(mode, d)); close(); }} />)}
          </DateBox>
          <IconButton icon={ChevronRight} label={`${PERIOD_MODES[mode]} sau`} onClick={() => onChange(shiftPeriod(value, 1))} />
          {!inPeriod(value, today) && <TextButton className="ml-1" onClick={() => onChange(periodAt(mode, today))}>{mode === 'day' ? 'Hôm nay' : `${PERIOD_MODES[mode]} này`}</TextButton>}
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
    <FieldButton label="Bỏ lọc theo ngày thi" brand icon={X} onClick={onClear} />
  </span>
);
