import { Link } from 'react-router-dom';
import clsx from 'clsx';
import { BookOpen, Car, CircleAlert, DoorOpen, FileDown, Flag, Motorbike, Route, X } from 'lucide-react';

export const FOCUS = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/50';
export const PANEL = 'rounded-2xl border border-slate-200/90 bg-white shadow-xs dark:border-ioc-border dark:bg-ioc-panel';
/** Màn có cây: thanh lọc ở trên, cây bên trái, chi tiết bên phải nằm chung một PANEL, chia vùng bằng đường kẻ mảnh */
export const SPLIT_TOP = 'border-b border-slate-200 dark:border-ioc-border';
export const SPLIT = 'grid xl:grid-cols-[24.29rem_minmax(0,1fr)]';
export const SPLIT_SIDE = 'min-w-0 border-b border-slate-200 dark:border-ioc-border xl:border-b-0 xl:border-r';
/** Hàng tiêu đề trên cùng của mọi màn danh sách và màn có cây, nằm trên bộ lọc, chung một PANEL với phần dưới. children là các nút import, xuất, thêm ở bên phải. */
export const ListHeader = ({ icon: Icon, title, children }) => (
  <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3 dark:border-ioc-border sm:px-5">
    <h2 className="flex items-center gap-2 text-sm font-bold text-slate-800 dark:text-ioc-text">
      <Icon size={16} className="text-[#0284c7] dark:text-ioc-accent" aria-hidden />
      <span>{title}</span>
    </h2>
    {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
  </header>
);
/** Tiêu đề của mục đang chọn trên cây, gọn trong một dòng. children: các nút biểu tượng (IconButton) cho mục đó. */
export const DetailHeader = ({ title, tone, status, sub, children }) => (
  <header className="flex min-h-[3.71rem] flex-wrap items-center justify-between gap-x-4 gap-y-3 border-b border-slate-200 px-4 py-2.5 dark:border-ioc-border">
    <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1 sm:flex-[1_1_20rem] sm:flex-nowrap">
      <h2 title={title} className="truncate text-base font-bold text-slate-900 dark:text-ioc-text">{title}</h2>
      <Pill tone={tone}>{status}</Pill>
      {sub && <span className="shrink-0 whitespace-nowrap text-xs font-medium tabular-nums text-slate-500 dark:text-ioc-muted">{sub}</span>}
    </div>
    {children && <div className="flex items-center gap-1.5">{children}</div>}
  </header>
);
/** Bảng: thẻ table, tbody và tr của mọi màn dùng chung các class này. TABLE_CELLS là đệm ô, thẳng với đệm của TABLE_HEAD. */
export const TABLE = 'w-full text-left text-[13px] tabular-nums';
export const TABLE_BODY = 'divide-y divide-slate-200/80 dark:divide-ioc-border';
export const TABLE_CELLS = '[&>*]:px-3 [&>*]:py-2.5 [&>*:first-child]:pl-4 [&>*:last-child]:pr-4';
export const TABLE_ROW = `group transition-colors hover:bg-slate-50/90 dark:hover:bg-ioc-panel2 ${TABLE_CELLS}`;
export const TABLE_HEAD = 'border-b border-slate-200 bg-[#f4f7fc] text-slate-600 [&_th]:!px-3 [&_th]:!py-2.5 [&_th]:text-left [&_th:first-child]:!pl-4 [&_th:last-child]:!pr-4 dark:border-ioc-border dark:bg-ioc-panel2 dark:text-ioc-muted dark:[&_th]:!border-ioc-border dark:[&_th]:!text-ioc-muted';
/** Cột Thao tác: luôn là cột cuối, dính mép phải khi bảng phải cuộn ngang. Hàng cần có class group. */
export const ACTION_HEAD = 'sticky right-0 z-10 !bg-[#f4f7fc] !text-right dark:!bg-ioc-panel2';
/** Ảnh nhận diện trong bảng: ngang 4:3, 64×48px ở cỡ chữ mặc định, căn giữa ô */
export const ROW_FACE = 'mx-auto h-[3.43rem] w-[4.57rem] border border-slate-200 dark:border-ioc-border';
export const ACTION_CELL = 'sticky right-0 w-px bg-white transition-colors group-hover:bg-slate-50/90 dark:bg-ioc-panel dark:group-hover:bg-ioc-panel2 [&>*]:justify-end';

const PILL = {
  success: 'border-emerald-200/80 bg-emerald-50 text-emerald-700 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-300',
  brand: 'border-sky-200/80 bg-sky-50 text-sky-700 dark:border-sky-800/70 dark:bg-sky-950/60 dark:text-sky-300',
  warning: 'border-amber-200/80 bg-amber-50 text-amber-700 dark:border-amber-800/70 dark:bg-amber-950/60 dark:text-amber-300',
  danger: 'border-rose-200/80 bg-rose-50 text-rose-700 dark:border-rose-800/70 dark:bg-rose-950/60 dark:text-rose-300',
  neutral: 'border-slate-200 bg-slate-100/90 text-slate-600 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300',
};

/** Badge bo tròn có chấm trạng thái và viền sắc nét theo chuẩn AIOC */
export const Pill = ({ tone = 'neutral', className, children }) => (
  <span className={clsx('inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[13px] font-semibold leading-5', PILL[tone], className)}>
    <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden />{children}
  </span>
);

export const EXAM_TONE = { dang_dien_ra: 'success', cho_thi: 'warning', hoan_thanh: 'brand' };
export const CAMERA_TONE = { online: 'success', offline: 'danger' };
export const CASE_TONE = { cho_xu_ly: 'warning', dang_xu_ly: 'brand', da_ket_luan: 'success' };

export function Bar({ done, total, className }) {
  return (
    <span className={clsx('block overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-800', className)} aria-hidden>
      <span className="block h-full rounded-full bg-brand transition-[width] duration-500 motion-reduce:transition-none" style={{ width: `${total ? (done / total) * 100 : 0}%` }} />
    </span>
  );
}

const TONE = {
  primary: 'border-transparent bg-[#0284c7] text-white shadow-xs [&:not(:disabled)]:hover:bg-[#0369a1]',
  default: 'border-slate-200 bg-white text-slate-700 shadow-2xs [&:not(:disabled)]:hover:border-slate-300 [&:not(:disabled)]:hover:bg-slate-50 dark:border-ioc-border dark:bg-ioc-panel dark:text-ioc-text dark:[&:not(:disabled)]:hover:bg-ioc-panel2',
  danger: 'border-rose-200 bg-white text-rose-600 shadow-2xs [&:not(:disabled)]:hover:border-rose-300 [&:not(:disabled)]:hover:bg-rose-50 dark:border-rose-900/60 dark:bg-ioc-panel dark:text-rose-400 dark:[&:not(:disabled)]:hover:bg-rose-950/50',
  // Nền nhạt có màu, cho cặp nút Sửa và Xóa đứng cạnh nhau
  softBrand: 'border-sky-200 bg-sky-50 text-sky-700 [&:not(:disabled)]:hover:border-sky-300 [&:not(:disabled)]:hover:bg-sky-100 dark:border-sky-800/70 dark:bg-sky-950/50 dark:text-sky-300 dark:[&:not(:disabled)]:hover:bg-sky-900/50',
  softDanger: 'border-rose-200 bg-rose-50 text-rose-700 [&:not(:disabled)]:hover:border-rose-300 [&:not(:disabled)]:hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300 dark:[&:not(:disabled)]:hover:bg-rose-900/50',
};

/** Nút có chữ duy nhất của phân hệ, cao bằng ô lọc. reason: lý do không bấm được. to: mở một màn khác thì nút là liên kết. */
export function Action({ icon: Icon, iconClassName, tone = 'default', reason, title, to, children, className, ...props }) {
  const style = clsx(FOCUS, 'inline-flex h-9 shrink-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border px-3.5 text-[13px] font-semibold no-underline transition-all duration-150 disabled:cursor-not-allowed disabled:opacity-45', TONE[tone], className);
  const inside = <>{Icon && <Icon size={15} className={clsx('shrink-0', iconClassName)} aria-hidden />}{children}</>;
  if (to) return <Link {...props} to={to} title={title} className={style}>{inside}</Link>;
  return <button type="button" {...props} disabled={Boolean(reason)} title={reason || title} className={style}>{inside}</button>;
}

/**
 * Nút lưu của form. dim: form chưa đủ thông tin nên nút mờ và không lưu được, nhưng vẫn bấm được để form chỉ ra các ô còn thiếu.
 * disabled: chưa có gì để lưu, không bấm được.
 */
export const SubmitButton = ({ icon: Icon, dim, danger, disabled, children }) => (
  <button type="submit" disabled={disabled} aria-disabled={dim || undefined} title={dim ? 'Điền đủ các ô bắt buộc để tiếp tục' : undefined}
    className={clsx(FOCUS, 'inline-flex h-9 min-w-[8.57rem] cursor-pointer items-center justify-center gap-2 rounded-lg px-4 text-[13px] font-semibold text-white shadow-xs transition-all disabled:cursor-not-allowed disabled:opacity-40',
      danger ? 'bg-rose-600' : 'bg-[#0284c7]', dim ? 'cursor-not-allowed opacity-45' : danger ? 'enabled:hover:bg-rose-700' : 'enabled:hover:bg-[#0369a1]')}>
    {Icon && <Icon size={15} aria-hidden />}{children}
  </button>
);

/** Nút Xuất Excel ở hàng tiêu đề của các danh sách */
export const ExportButton = ({ empty, onClick }) => <Action icon={FileDown} iconClassName="text-[#0284c7] dark:text-ioc-accent" reason={empty} onClick={onClick}>Xuất Excel</Action>;
/** Nút chỉ có biểu tượng, ô vuông có viền cao bằng nút có chữ. on: nút bật tắt đang bật. */
export const IconButton = ({ icon: Icon, label, reason, danger, on, className, ...props }) => (
  <button type="button" aria-pressed={on} title={reason || label} {...props} disabled={Boolean(reason)} aria-label={label}
    className={clsx(FOCUS, 'grid h-9 w-9 shrink-0 cursor-pointer place-items-center rounded-lg border transition-all shadow-2xs disabled:cursor-not-allowed disabled:opacity-35',
      on ? 'border-sky-300 bg-sky-50 text-[#0284c7] hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-950/60 dark:text-ioc-accent' : 'border-slate-200 bg-white dark:border-ioc-border dark:bg-ioc-panel',
      !on && (danger
        ? 'text-slate-600 enabled:hover:border-rose-300 enabled:hover:bg-rose-50 enabled:hover:text-rose-600 dark:text-ioc-muted dark:enabled:hover:border-rose-800 dark:enabled:hover:bg-rose-950/50 dark:enabled:hover:text-rose-400'
        : 'text-slate-600 enabled:hover:border-sky-400 enabled:hover:bg-sky-50/70 enabled:hover:text-[#0284c7] dark:text-ioc-muted dark:enabled:hover:border-ioc-accent dark:enabled:hover:bg-ioc-panel2 dark:enabled:hover:text-ioc-accent'),
      className)}>
    <Icon size={15} aria-hidden />
  </button>
);

/** Nút nhỏ nằm bên trong một ô nhập hoặc nhãn lọc, mặc định là × để bỏ chọn */
export const FieldButton = ({ icon: Icon = X, label, title = label, brand, onClick }) => (
  <button type="button" aria-label={label} title={title} onClick={onClick} className={clsx(FOCUS, 'relative grid h-6 w-6 shrink-0 cursor-pointer place-items-center rounded-md transition-colors', brand ? 'text-[#0284c7] hover:bg-sky-100/70 dark:text-ioc-accent dark:hover:bg-sky-950/60' : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:text-ioc-dim dark:hover:bg-ioc-panel2 dark:hover:text-ioc-text')}><Icon size={14} aria-hidden /></button>
);

/** Nút chỉ có chữ, không viền, cho việc phụ như Mở tất cả, Thu gọn, Hôm nay */
export const TextButton = ({ className, ...props }) => (
  <button type="button" {...props} className={clsx(FOCUS, 'shrink-0 cursor-pointer whitespace-nowrap rounded-md px-1.5 py-0.5 text-[13px] font-semibold text-sky-700 transition-colors enabled:hover:bg-sky-50 disabled:cursor-default disabled:opacity-45 dark:text-ioc-accent dark:enabled:hover:bg-ioc-panel2', className)} />
);

/** Vùng bấm bao quanh một nội dung có sẵn (dòng, ảnh), không có hình dạng nút */
export const PressArea = ({ className, ...props }) => <button type="button" {...props} className={clsx(FOCUS, 'cursor-pointer', className)} />;

/** Tên trong bảng bấm được để mở chi tiết: to là liên kết, không có to thì là nút */
export function NameLink({ to, state, title, onClick, className, children }) {
  const style = clsx(FOCUS, 'cursor-pointer rounded-md text-left font-semibold text-sky-700 no-underline hover:underline dark:text-ioc-accent', className);
  return to ? <Link {...{ to, state, title }} className={style}>{children}</Link> : <button type="button" {...{ title, onClick }} className={style}>{children}</button>;
}

/** Dãy nút chọn một, cao bằng ô lọc. options: [[value, chữ, Icon?]]. tabs: tiền tố id khi dãy nút là tab (nút tabs-tab-key, vùng nội dung tabs-panel). */
export const Segments = ({ label, value, options, onChange, tabs, className, ...props }) => (
  <div {...props} role={tabs ? 'tablist' : 'group'} aria-label={label} className={clsx('inline-flex h-9 max-w-full overflow-x-auto rounded-lg border border-slate-200 bg-slate-100/80 p-0.5 [scrollbar-width:none] dark:border-ioc-border dark:bg-ioc-panel2', className)}>
    {options.map(([key, text, Icon]) => {
      const on = key === value;
      return (
        <button key={key} type="button" onClick={() => onChange(key)} {...(tabs ? { id: `${tabs}-tab-${key}`, role: 'tab', 'aria-selected': on, 'aria-controls': `${tabs}-panel`, tabIndex: on ? 0 : -1 } : { 'aria-pressed': on })}
          className={clsx(FOCUS, 'inline-flex h-full flex-auto cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-3 text-[13px] font-semibold transition-all', on ? 'bg-[#0284c7] text-white shadow-xs' : 'text-slate-600 hover:text-slate-900 dark:text-ioc-muted dark:hover:text-ioc-text')}>
          {Icon && <Icon size={14} aria-hidden />}{text}
        </button>
      );
    })}
  </div>
);

/** Câu báo lỗi ngay dưới một ô nhập */
export const FieldError = ({ id, className, children }) => (
  <span id={id} className={clsx('mt-1.5 flex items-start gap-1.5 text-[14px] font-medium text-ioc-danger', className)}><CircleAlert size={14} className="mt-0.5 shrink-0" aria-hidden /><span className="min-w-0">{children}</span></span>
);
/** Viền đỏ cho ô đang có lỗi */
export const INVALID = '!border-ioc-danger focus:!ring-ioc-danger/25';
/** Bấm lưu mà còn lỗi thì đưa con trỏ tới ô lỗi đầu tiên */
export const focusInvalid = (root) => window.requestAnimationFrame(() => root?.querySelector('[aria-invalid=true]')?.focus());
/** Dấu * đỏ sau nhãn của ô bắt buộc */
export const REQUIRED = "after:ml-1 after:text-ioc-danger after:content-['*']";

/** Dòng thông tin chỉ xem: nhãn bên trái, giá trị trong ô nền xám, giống form ở màn chi tiết thí sinh. Đặt trong thẻ dl.
 * compact: cỡ chữ bằng bảng, giá trị luôn nằm trên một dòng, dài quá thì rút gọn. */
export const Info = ({ label, bad, compact, children }) => (
  <div className={clsx('grid gap-x-4 gap-y-1.5', compact ? 'items-center xl:grid-cols-[6rem_minmax(0,1fr)]' : 'items-start xl:grid-cols-[8.86rem_minmax(0,1fr)]')}>
    <dt className={clsx('text-[13px] font-medium text-slate-500 dark:text-ioc-muted', !compact && 'xl:pt-2.5')}>{label}</dt>
    <dd className={clsx('flex min-w-0 items-center rounded-lg border border-slate-200/90 bg-slate-50/90 px-3 font-medium dark:border-ioc-border dark:bg-ioc-panel2', compact ? 'h-9 text-[13px]' : 'min-h-[2.86rem] py-2 text-[13.5px]', bad ? 'border-rose-200 bg-rose-50/60 text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300' : 'text-slate-900 dark:text-ioc-text')}>{compact ? <span className="truncate tabular-nums" title={children}>{children}</span> : children}</dd>
  </div>
);

/** Màu nền biểu tượng, dùng chung cho cây và hộp thoại */
export const ICON_TONE = {
  root: 'bg-sky-50 text-[#0284c7] border border-sky-200/80 dark:border-sky-800/60 dark:bg-sky-950/50 dark:text-ioc-accent',
  sky: 'bg-sky-50 text-sky-600 border border-sky-200/70 dark:border-sky-800/50 dark:bg-sky-950/50 dark:text-sky-300',
  slate: 'bg-slate-100 text-slate-600 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300',
  teal: 'bg-teal-50 text-teal-600 border border-teal-200/70 dark:border-teal-800/50 dark:bg-teal-950/50 dark:text-teal-300',
  violet: 'bg-purple-50 text-purple-600 border border-purple-200/70 dark:border-purple-800/50 dark:bg-purple-950/50 dark:text-purple-300',
};

export const STAGE_ICON = { LT: BookOpen, SH: Flag, TH: Motorbike, DT: Route };
export const STAGE_TONE = { LT: 'slate', SH: 'teal', TH: 'teal', DT: 'violet' };
export const KIND_ICON = { phong: DoorOpen, san: Flag, xe: Car };
export const KIND_TONE = { phong: 'slate', san: 'teal', xe: 'violet' };
export const VEHICLE_ICON = { oto: Car, moto: Motorbike };
export const VEHICLE_TONE = { oto: 'sky', moto: 'teal' };
