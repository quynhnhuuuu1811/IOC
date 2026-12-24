import { useId } from 'react';
import { ChevronDown, Search, X } from 'lucide-react';
import clsx from 'clsx';
import { FieldError } from './parts';
import { Select } from './Select';

const BOX = 'relative flex h-9 items-center gap-1.5 rounded-lg border bg-white pl-3 pr-2.5 text-[13px] font-medium shadow-2xs transition-all focus-within:border-[#0284c7] focus-within:ring-2 focus-within:ring-[#0284c7]/20 dark:bg-ioc-panel';
const BARE = 'h-full min-w-0 flex-1 appearance-none border-0 bg-transparent p-0 text-[13px] font-medium outline-none placeholder:font-normal placeholder:text-slate-400 dark:placeholder:text-ioc-dim';

/** Một ô lọc theo chuẩn AIOC: nhãn in hoa gọn phía trên, ô nhập cao 36px có viền sắc nét bên dưới */
export function FilterBox({ label, labelIcon: LabelIcon, icon: Icon, invalid, error, onClear, children }) {
  const id = useId();
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <label htmlFor={id} className="flex items-center gap-1.5 pl-0.5 text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-ioc-muted">
        {LabelIcon && <LabelIcon size={12} className="shrink-0 text-sky-600 dark:text-ioc-accent" aria-hidden />}
        <span className="truncate">{label}</span>
      </label>
      <div data-select-box className={clsx(BOX, invalid ? 'border-ioc-danger' : 'border-slate-200 hover:border-slate-300 dark:border-ioc-border dark:hover:border-ioc-border2')}>
        {children(id)}
        {onClear && <button type="button" aria-label={`Bỏ chọn ${label.toLowerCase()}`} title="Bỏ chọn" onClick={onClear} className="relative grid h-6 w-6 shrink-0 cursor-pointer place-items-center rounded text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:text-ioc-dim dark:hover:bg-ioc-panel2 dark:hover:text-ioc-text"><X size={14} aria-hidden /></button>}
        {Icon && <Icon size={15} className="pointer-events-none shrink-0 text-slate-400 dark:text-ioc-dim" aria-hidden />}
      </div>
      {error && <FieldError className="!mt-0.5">{error}</FieldError>}
    </div>
  );
}

export const SearchFilter = ({ label, value, onChange, placeholder }) => (
  <FilterBox label={label} labelIcon={Search} onClear={value ? () => onChange('') : undefined}>
    {(id) => <input id={id} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} autoComplete="off" className={clsx(BARE, 'text-slate-900 dark:text-ioc-text')} />}
  </FilterBox>
);

/** options: [[value, text]]. all: chữ của lựa chọn không lọc, null thì luôn phải chọn một mục */
export const SelectFilter = ({ label, labelIcon, value, onChange, options, all = 'Tất cả' }) => (
  <FilterBox label={label} labelIcon={labelIcon} icon={ChevronDown} onClear={all && value ? () => onChange('') : undefined}>
    {(id) => <Select bare {...{ id, value, onChange, options }} placeholder={all ?? undefined} />}
  </FilterBox>
);
