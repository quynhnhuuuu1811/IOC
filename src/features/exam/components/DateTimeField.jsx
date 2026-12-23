import { useRef, useState } from 'react';
import { CalendarDays } from 'lucide-react';
import clsx from 'clsx';
import { Calendar } from './Calendar';
import { FilterBox } from './filters';
import { FOCUS } from './parts';
import { Popover } from './Popover';
import { Select } from './Select';

const two = (n) => String(n).padStart(2, '0');
const show = (value) => { const [d, t] = value.split('T'); return `${d.split('-').reverse().join('/')} ${t}`; };
const numbers = (count) => Array.from({ length: count }, (_, i) => two(i));

/**
 * Ô chọn ngày và giờ, value dạng yyyy-mm-ddThh:mm hoặc ''. Dùng lịch riêng vì ô có sẵn của trình duyệt
 * hiện theo ngôn ngữ máy (tháng trước ngày, giờ AM/PM). defaultTime: giờ điền sẵn khi mới chọn ngày. invalid: viền đỏ; error: câu báo lỗi dưới ô.
 */
export function DateTimeField({ label, value, onChange, invalid, error, today, defaultTime = '00:00' }) {
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState('');
  const ref = useRef(null);
  const [day = '', time = defaultTime] = value ? value.split('T') : [];
  const [hour, minute] = time.split(':');

  const toggle = () => { setMonth((day || today).slice(0, 7)); setOpen(!open); };
  const pick = (d) => { onChange(`${d}T${time}`); setMonth(d.slice(0, 7)); };
  const select = (name, list, current, make) => (
    <Select aria-label={name} disabled={!day} value={current} onChange={(n) => onChange(`${day}T${make(n)}`)} options={list.map((n) => [n, n])} className="input !h-9 !w-[68px] !gap-1 !px-2 !text-[14px] tabular-nums disabled:opacity-50" />
  );

  return (
    <div className="relative" ref={ref}>
      <FilterBox label={label} icon={CalendarDays} invalid={invalid} error={error} onClear={value ? () => { onChange(''); setOpen(false); } : undefined}>
        {(id) => (
          <button id={id} type="button" aria-haspopup="dialog" aria-expanded={open} aria-label={`${label}: ${value ? show(value) : 'chưa chọn'}`} onClick={toggle}
            className={clsx('h-full min-w-0 flex-1 truncate text-left tabular-nums outline-none before:absolute before:inset-0', value ? 'text-ink' : 'text-ink-soft')}>
            {value ? show(value) : 'Chọn ngày giờ'}
          </button>
        )}
      </FilterBox>
      {open && (
        <Popover anchor={ref} align="right" role="dialog" aria-label={`Chọn ${label.toLowerCase()}`} onClose={() => setOpen(false)} className="w-[300px] p-3">
          <Calendar month={month} onMonth={setMonth} today={today} isOn={(d) => d === day} onPick={pick} />
          <div className="mt-3 flex items-center gap-1.5 border-t border-line pt-3 text-[14px]">
            <span className="mr-1 text-ink-soft">Giờ</span>
            {select('Giờ', numbers(24), hour, (h) => `${h}:${minute}`)}<span aria-hidden>:</span>{select('Phút', numbers(60), minute, (m) => `${hour}:${m}`)}
            <button type="button" onClick={() => setOpen(false)} className={clsx(FOCUS, 'ml-auto h-9 rounded-md bg-brand-primary px-4 font-medium text-white hover:bg-brand-hover')}>Xong</button>
          </div>
        </Popover>
      )}
    </div>
  );
}
