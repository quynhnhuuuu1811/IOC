// Thành phần nhỏ dùng trong tab Cấu hình Cảnh báo (công tắc peer, ô chọn có nhãn, bộ chọn khoảng thời gian, khung giờ).
import clsx from 'clsx';
import { Clock, Plus, Trash2 } from 'lucide-react';
import { Button, Select } from '../../components/ui';
import { DAYS_ALL, DAYS_WEEKEND, DAYS_WORK, RANGE_OPTIONS, WEEKDAYS, newSlot } from './constants';

/** Công tắc kiểu bản gốc (sr-only peer + div after:) */
export function PeerSwitch({ checked, onChange, onClass = 'peer-checked:bg-[var(--color-primary,#0284c7)]', id }) {
  return (
    <label className="relative inline-flex items-center cursor-pointer shrink-0">
      <input id={id} type="checkbox" className="sr-only peer" checked={!!checked} onChange={(e) => onChange(e.target.checked)} />
      <div className={clsx("w-10 h-5 bg-slate-300 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all", onClass)} />
    </label>
  );
}

/** CustomDropdown có nhãn in hoa phía trên (ut) */
export function LabeledSelect({ label, value, onChange, options }) {
  return (
    <div className="flex flex-col min-w-0 w-full">
      {label && <label className="text-[11px] font-bold text-slate-500 dark:text-ioc-dim uppercase tracking-wider pl-0.5 mb-1 block truncate">{label}</label>}
      <Select value={value} onChange={onChange} options={options} className="[&_select]:font-semibold" />
    </div>
  );
}

/** Nhãn "Khung thời gian" + DateRangeSelector */
export function TimeRangeFilter({ value, onChange, from, to, onFrom, onTo, icon: Icon }) {
  return (
    <div className="flex flex-col gap-1 min-w-0">
      <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
        <Icon size={14} className="filter-label-icon text-blue-500 shrink-0" /><span>Khung thời gian</span>
      </label>
      <div className="flex items-center gap-2.5 flex-wrap">
        <div className="inline-flex items-center h-9 p-0.5 gap-0.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 shadow-2xs max-w-full overflow-x-auto overflow-y-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden max-md:w-full shrink-0">
          {RANGE_OPTIONS.map((o) => (
            <button key={o.id} type="button" onClick={() => onChange(o.id)}
              className={`min-w-[64px] px-3 h-full border-0 rounded-lg text-xs font-bold inline-flex items-center justify-center whitespace-nowrap cursor-pointer transition-all duration-150 max-md:flex-1 ${value === o.id ? 'bg-[#0284c7] hover:opacity-90 hover:shadow-sm text-white' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-white dark:hover:bg-slate-700 hover:shadow-2xs'}`}>
              {o.label}
            </button>
          ))}
        </div>
        {value === 'custom' && (
          <div className="inline-flex items-center gap-2 max-md:w-full max-md:flex-wrap">
            <div className="inline-flex items-center gap-1.5 h-9 shrink-0">
              <span className="text-xs font-semibold text-slate-600 dark:text-[#93a7cc] shrink-0 select-none">Từ</span>
              <input type="datetime-local" value={from} onChange={(e) => onFrom(e.target.value)} className="h-9 px-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900" />
            </div>
            <div className="inline-flex items-center gap-1.5 h-9 shrink-0">
              <span className="text-xs font-semibold text-slate-600 dark:text-[#93a7cc] shrink-0 select-none">Đến</span>
              <input type="datetime-local" value={to} onChange={(e) => onTo(e.target.value)} className="h-9 px-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900" />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/** Ô tích "Tự động cập nhật" (HistoryAutoRefresh) */
export function AutoRefreshToggle({ checked, onChange }) {
  return (
    <label className="inline-flex items-center justify-center border font-semibold transition-all duration-150 select-none shrink-0 shadow-2xs cursor-pointer h-8 px-2.5 text-xs gap-1.5 rounded-lg bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-500/10 dark:border-emerald-500/30 dark:text-emerald-300">
      <input type="checkbox" checked={!!checked} onChange={(e) => onChange(e.target.checked)} aria-label="Tự động cập nhật" className="w-3.5 h-3.5 rounded accent-emerald-600 dark:accent-emerald-400 cursor-pointer shrink-0 m-0" />
      <span className="whitespace-nowrap">Tự động cập nhật</span>
    </label>
  );
}

const DAY_PRESET = 'px-2 py-0.5 text-[11px] rounded border transition-colors cursor-pointer';
const DAY_ON = 'bg-[var(--color-primary,#0284c7)] text-white border-[var(--color-primary,#0284c7)] font-medium';
const DAY_OFF = 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700';
const TIME_INPUT = 'px-2 py-1 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded text-xs tabular-nums focus:outline-none focus:border-[var(--color-primary,#0284c7)]';

/** Danh sách khung giờ (ms) */
export function SlotEditor({ slots = [], onChange, variant = 'active', compact = false }) {
  const list = Array.isArray(slots) ? slots : [];
  const upd = (id, patch) => onChange(list.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  const del = (id) => onChange(list.filter((s) => s.id !== id));
  const add = () => {
    const s = newSlot(variant, list.length + 1);
    if (variant === 'quiet' && list.length) Object.assign(s, { days: [...DAYS_WORK], start_time: '12:00', end_time: '13:30', name: `Ban đêm #${list.length + 1}` });
    else if (list.length) s.name = `Khung giờ áp dụng #${list.length + 1}`;
    onChange([...list, s]);
  };
  const toggleDay = (id, num) => {
    const s = list.find((x) => x.id === id);
    const days = Array.isArray(s?.days) ? s.days : [...DAYS_ALL];
    let next = days.includes(num) ? days.filter((d) => d !== num) : [...days, num].sort((a, b) => a - b);
    if (!next.length) next = [num];
    upd(id, { days: next });
  };
  return (
    <div className="flex flex-col gap-2.5">
      {list.length > 0 ? (
        <div className="flex flex-col gap-2.5">
          {list.map((s, i) => {
            const id = s.id || `slot_${i}`;
            const days = Array.isArray(s.days) && s.days.length ? s.days : DAYS_ALL;
            const all = DAYS_ALL.every((d) => days.includes(d));
            const work = DAYS_WORK.every((d) => days.includes(d)) && !days.includes(7) && !days.includes(8);
            const weekend = !DAYS_WORK.some((d) => days.includes(d)) && days.includes(7) && days.includes(8);
            const is24 = String(s.end_time || '') === '24:00';
            return (
              <div key={id} className={`${compact ? 'p-2.5' : 'p-3'} bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-lg flex flex-col gap-2.5 transition-all`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-1 min-w-[160px]">
                    <Clock size={13} className="text-slate-400 shrink-0" />
                    <input type="text" className="px-2 py-1 text-xs font-semibold bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded focus:outline-none focus:border-[var(--color-primary,#0284c7)] w-full max-w-[220px]"
                      value={s.name || ''} placeholder="Tên khung giờ" onChange={(e) => upd(id, { name: e.target.value })} />
                  </div>
                  <div className="flex items-center gap-1 flex-wrap">
                    <button type="button" className={clsx(DAY_PRESET, all ? DAY_ON : DAY_OFF)} onClick={() => upd(id, { days: [...DAYS_ALL] })}>Hàng ngày</button>
                    <button type="button" className={clsx(DAY_PRESET, work ? DAY_ON : DAY_OFF)} onClick={() => upd(id, { days: [...DAYS_WORK] })}>T2 - T6</button>
                    <button type="button" className={clsx(DAY_PRESET, weekend ? DAY_ON : DAY_OFF)} onClick={() => upd(id, { days: [...DAYS_WEEKEND] })}>T7, CN</button>
                    <button type="button" title="Xóa khung giờ" onClick={() => del(id)} className="p-1 rounded text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-transparent hover:border-rose-200 dark:hover:border-rose-800 transition-colors ml-1 cursor-pointer"><Trash2 size={13} /></button>
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    {WEEKDAYS.map((d) => {
                      const on = days.includes(d.num);
                      return (
                        <button key={d.num} type="button" onClick={() => toggleDay(id, d.num)}
                          className={`w-7 h-7 rounded text-[11px] font-bold flex items-center justify-center border transition-all cursor-pointer select-none ${on ? (variant === 'quiet' ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs' : 'bg-[var(--color-primary,#0284c7)] text-white border-[var(--color-primary,#0284c7)] shadow-2xs') : 'bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'}`}>
                          {d.label}
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap text-xs">
                    <span className="text-slate-500 text-[11px]">Từ:</span>
                    <input type="time" aria-label="Từ" className={TIME_INPUT} value={s.start_time || (variant === 'quiet' ? '22:00' : '00:00')} onChange={(e) => upd(id, { start_time: e.target.value })} />
                    <span className="text-slate-500 text-[11px]">Đến:</span>
                    {is24 ? (
                      <button type="button" onClick={() => upd(id, { end_time: '23:59' })} title="Nhấn để chọn giờ cụ thể" className="px-2.5 py-1 rounded text-xs font-mono font-bold bg-[#0284c7]/15 text-[#0284c7] border border-[#0284c7]/40 cursor-pointer">24:00</button>
                    ) : (
                      <input type="time" aria-label="Đến" className={TIME_INPUT} value={s.end_time || (variant === 'quiet' ? '06:00' : '23:59')} onChange={(e) => upd(id, { end_time: e.target.value })} />
                    )}
                    {variant === 'active' && (
                      <button type="button" onClick={() => upd(id, is24 ? { end_time: '23:59' } : { start_time: s.start_time || '00:00', end_time: '24:00' })}
                        className={`px-2 py-1 text-[10px] font-semibold rounded border transition-colors cursor-pointer ${is24 ? 'bg-[var(--color-primary,#0284c7)] text-white border-[var(--color-primary,#0284c7)]' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700'}`}>24:00</button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="p-3 rounded-lg bg-slate-100 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 text-xs italic text-center">
          {variant === 'quiet' ? 'Chưa có khung giờ yên tĩnh nào. Bấm "Thêm khung giờ" để thiết lập.' : 'Chưa có khung giờ áp dụng nào. Bấm "Thêm khung giờ" để thiết lập (00:00 – 24:00).'}
        </div>
      )}
      <div>
        <Button type="button" variant="secondary" size="sm" onClick={add} className="text-xs"><Plus size={14} /><span>Thêm khung giờ</span></Button>
      </div>
    </div>
  );
}
