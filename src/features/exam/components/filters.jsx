import { useId } from 'react';
import { ChevronDown, Search } from 'lucide-react';
import clsx from 'clsx';
import { FOCUS, FieldButton, FieldError } from './parts';
import { Select } from './Select';

/** Cỡ chữ đặt ở khung nên ô tìm, ô xổ xuống và ô ngày luôn bằng nhau, và nhỏ hơn nhãn (13px) một bậc */
const BOX = 'relative flex h-9 items-center gap-1.5 rounded-lg border bg-white pl-3 pr-2.5 text-xs font-medium shadow-2xs transition-all focus-within:border-[#0284c7] focus-within:ring-2 focus-within:ring-[#0284c7]/20 dark:bg-ioc-panel';
/** Chữ trong ô lọc: "Tất cả" và giá trị đã chọn cùng một màu ở mọi màn */
const INK = 'text-slate-900 dark:text-ioc-text';

/**
 * Một ô lọc theo chuẩn AIOC: nhãn in hoa gọn phía trên, ô nhập cao 36px có viền sắc nét bên dưới.
 * hideLabel: chỗ hẹp như thanh công cụ, đầu cây thì nhãn chỉ dành cho trình đọc màn hình. lead: biểu tượng đầu ô.
 */
export function FilterBox({ label, labelIcon: LabelIcon, hideLabel, lead: Lead, icon: Icon, invalid, error, onClear, className, children }) {
  const id = useId();
  return (
    <div className={clsx('flex min-w-0 flex-col gap-1', className)}>
      <label htmlFor={id} className={hideLabel ? 'sr-only' : 'flex items-center gap-1.5 pl-0.5 text-[13px] font-bold uppercase tracking-wider text-slate-600 dark:text-ioc-muted'}>
        {LabelIcon && !hideLabel && <LabelIcon size={12} className="shrink-0 text-sky-600 dark:text-ioc-accent" aria-hidden />}
        <span className="truncate">{label}</span>
      </label>
      <div data-select-box className={clsx(BOX, invalid ? 'border-ioc-danger' : 'border-slate-200 hover:border-slate-300 dark:border-ioc-border dark:hover:border-ioc-border2')}>
        {Lead && <Lead size={14} className="pointer-events-none shrink-0 text-slate-400 dark:text-ioc-dim" aria-hidden />}
        {children(id)}
        {onClear && <FieldButton label={`Bỏ chọn ${label.toLowerCase()}`} title="Bỏ chọn" onClick={onClear} />}
        {Icon && <Icon size={15} className="pointer-events-none shrink-0 text-slate-400 dark:text-ioc-dim" aria-hidden />}
      </div>
      {error && <FieldError className="!mt-0.5">{error}</FieldError>}
    </div>
  );
}

/** Ô tìm kiếm duy nhất của phân hệ: kính lúp đầu ô, có chữ thì hiện nút × để xóa nhanh */
export const SearchFilter = ({ label = 'Tìm kiếm', value, onChange, placeholder, hideLabel, className }) => (
  <FilterBox {...{ label, hideLabel, className }} lead={Search} onClear={value ? () => onChange('') : undefined}>
    {(id) => <input id={id} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} autoComplete="off" className={clsx('h-full min-w-0 flex-1 appearance-none text-ellipsis border-0 bg-transparent p-0 text-[length:inherit] font-medium outline-none placeholder:font-normal placeholder:text-slate-400 dark:placeholder:text-ioc-dim', INK)} />}
  </FilterBox>
);

/** Ô lọc xổ xuống duy nhất của phân hệ. options: [[value, text]]. all: chữ của lựa chọn không lọc, null thì luôn phải chọn một mục.
 * Nút × hiện khi đang chọn một giá trị khác "tất cả", bấm vào thì về "tất cả". */
export const SelectFilter = ({ label, labelIcon, value, onChange, options, all = 'Tất cả', hideLabel, className }) => (
  <FilterBox {...{ label, labelIcon, hideLabel, className }} icon={ChevronDown} onClear={all && value ? () => onChange('') : undefined}>
    {(id) => <Select bare {...{ id, value, onChange, options }} placeholder={all ?? undefined} className={INK} />}
  </FilterBox>
);

/** Lưới các ô lọc liền nhau, tự chia cột theo bề rộng. wideFirst: trên màn nhỏ ô đầu tiên chiếm cả hàng. */
export const FilterGrid = ({ wideFirst = true, className, children }) => (
  <div className={clsx('grid min-w-0 grid-cols-2 items-start gap-3 lg:grid-cols-4 xl:grid-cols-[repeat(auto-fit,minmax(10rem,1fr))]', wideFirst && 'max-lg:[&>:first-child]:col-span-2', className)}>{children}</div>
);

/** Dãy nút lọc nhanh có số đếm. options: [[value, chữ, số]] */
export const FilterChips = ({ label, value, onChange, options, className }) => (
  <div role="group" aria-label={label} className={clsx('flex flex-wrap gap-2', className)}>
    {options.map(([key, text, count]) => {
      const on = key === value;
      return (
        <button key={key} type="button" aria-pressed={on} onClick={() => onChange(key)} className={clsx(FOCUS, 'inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border px-3 text-[13px] font-semibold shadow-2xs transition-all', on ? 'border-[#0284c7] bg-sky-50 text-sky-700 dark:border-ioc-accent dark:bg-ioc-accent-bg dark:text-ioc-accent' : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50 dark:border-ioc-border dark:bg-ioc-panel dark:text-ioc-text')}>
          {text}<span className={clsx('rounded-md px-1.5 py-0.5 font-mono text-[11px] tabular-nums', on ? 'bg-sky-100 text-sky-700 dark:bg-sky-900/50 dark:text-ioc-accent' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-ioc-muted')}>{count}</span>
        </button>
      );
    })}
  </div>
);
