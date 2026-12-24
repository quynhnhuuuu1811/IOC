import { useId } from 'react';
import { ChevronDown, X } from 'lucide-react';
import clsx from 'clsx';
import { FieldError } from './parts';
import { Select } from './Select';

const BOX = 'relative flex h-10 items-center gap-1.5 rounded-md border bg-bg-card pl-3 pr-2.5 text-[14px] transition-colors focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/30';
const BARE = 'h-full min-w-0 flex-1 appearance-none border-0 bg-transparent p-0 text-[14px] outline-none placeholder:text-ink-soft';

/** Một ô lọc: nhãn bên trái, ô nhập bên phải; màn hình nhỏ thì nhãn nằm trên. children(id) là phần nhập. */
export function FilterBox({ label, icon: Icon, invalid, error, onClear, children }) {
  const id = useId();
  return (
    <div className="grid min-w-0 gap-1.5 sm:grid-cols-[116px_minmax(0,1fr)] sm:items-center">
      <label htmlFor={id} className="text-[14px] text-ink">{label}:</label>
      <div data-select-box className={clsx(BOX, invalid ? 'border-ioc-danger' : 'border-line-strong hover:border-brand')}>
        {children(id)}
        {onClear && <button type="button" aria-label={`Bỏ chọn ${label.toLowerCase()}`} title="Bỏ chọn" onClick={onClear} className="relative grid h-7 w-7 shrink-0 place-items-center rounded text-ink-soft hover:bg-bg-muted hover:text-ink"><X size={15} aria-hidden /></button>}
        {Icon && <Icon size={17} className="pointer-events-none shrink-0 text-ink-soft" aria-hidden />}
      </div>
      {error && <FieldError className="!mt-0 sm:col-start-2">{error}</FieldError>}
    </div>
  );
}

export const SearchFilter = ({ label, value, onChange, placeholder }) => (
  <FilterBox label={label} onClear={value ? () => onChange('') : undefined}>
    {(id) => <input id={id} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} autoComplete="off" className={clsx(BARE, 'text-ink')} />}
  </FilterBox>
);

/** options: [[value, text]]. all: chữ của lựa chọn không lọc, null thì luôn phải chọn một mục */
export const SelectFilter = ({ label, value, onChange, options, all = 'Tất cả' }) => (
  <FilterBox label={label} icon={ChevronDown} onClear={all && value ? () => onChange('') : undefined}>
    {(id) => <Select bare {...{ id, value, onChange, options }} placeholder={all ?? undefined} />}
  </FilterBox>
);
