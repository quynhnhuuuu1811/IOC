import clsx from 'clsx';
import { BookOpen, Car, CircleAlert, DoorOpen, Flag, Motorbike, Route } from 'lucide-react';

export const FOCUS = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/50';
export const PANEL = 'rounded-xl border border-line bg-bg-card';
/** Cột Thao tác: luôn là cột cuối, dính mép phải khi bảng phải cuộn ngang. Hàng cần có class group. */
export const ACTION_HEAD = 'sticky right-0 bg-bg-muted text-right shadow-[inset_1px_0_0_rgb(var(--line))]';
export const ACTION_CELL = 'sticky right-0 w-px bg-bg-card shadow-[inset_1px_0_0_rgb(var(--line))] transition-colors group-hover:bg-bg-muted [&>*]:-mr-1.5 [&>*]:justify-end';
export const SELECT = 'input !w-auto max-w-full cursor-pointer !text-[13px]';

const PILL = {
  success: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
  brand: 'bg-sky-50 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300',
  warning: 'bg-amber-50 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
  danger: 'bg-red-50 text-red-700 dark:bg-red-900/40 dark:text-red-300',
  neutral: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
};

/** Badge bo tròn có chấm trạng thái */
export const Pill = ({ tone = 'neutral', children }) => (
  <span className={clsx('inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[12px] font-medium leading-none', PILL[tone])}>
    <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden />{children}
  </span>
);

export const EXAM_TONE = { dang_dien_ra: 'success', cho_thi: 'warning', hoan_thanh: 'neutral' };
export const CAMERA_TONE = { online: 'success', offline: 'danger', bao_tri: 'warning' };
export const CASE_TONE = { cho_xu_ly: 'warning', dang_xu_ly: 'brand', da_ket_luan: 'success' };
export const ATTEMPT_TONE = { tu_dong: 'success', thu_cong: 'brand', cho: 'neutral', hau_kiem: 'danger', vang: 'neutral', chua_du: 'warning' };

export function Bar({ done, total, className }) {
  return (
    <span className={clsx('block overflow-hidden rounded-full bg-line', className)} aria-hidden>
      <span className="block h-full rounded-full bg-brand transition-[width] duration-500 motion-reduce:transition-none" style={{ width: `${total ? (done / total) * 100 : 0}%` }} />
    </span>
  );
}

/** Nút thao tác: khi chưa dùng được thì mờ đi và nêu lý do khi rê chuột */
export function Action({ icon: Icon, tone = 'default', reason, children, ...props }) {
  return (
    <button type="button" {...props} disabled={Boolean(reason)} title={reason || undefined}
      className={clsx(FOCUS, 'inline-flex h-9 items-center gap-2 rounded-lg border px-3 text-[13px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-45',
        tone === 'primary' && 'border-transparent bg-brand-primary text-white enabled:hover:bg-brand-hover',
        tone === 'danger' && 'border-line text-ioc-danger enabled:hover:border-ioc-danger/50 enabled:hover:bg-ioc-danger-bg',
        tone === 'default' && 'border-line bg-bg-card text-ink enabled:hover:bg-bg-muted')}>
      {Icon && <Icon size={16} aria-hidden />}{children}
    </button>
  );
}

/**
 * Nút lưu của form. dim: form chưa đủ thông tin nên nút mờ và không lưu được, nhưng vẫn bấm được để form chỉ ra các ô còn thiếu.
 * disabled: chưa có gì để lưu, không bấm được.
 */
export const SubmitButton = ({ icon: Icon, dim, danger, disabled, children }) => (
  <button type="submit" disabled={disabled} aria-disabled={dim || undefined} title={dim ? 'Điền đủ các ô bắt buộc để tiếp tục' : undefined}
    className={clsx(FOCUS, 'inline-flex h-11 min-w-[132px] items-center justify-center gap-2 rounded-lg px-6 text-[14px] font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-40',
      danger ? 'bg-ioc-badge-crit' : 'bg-brand-primary', dim ? 'cursor-not-allowed opacity-40' : danger ? 'enabled:hover:brightness-110' : 'enabled:hover:bg-brand-hover')}>
    {Icon && <Icon size={17} aria-hidden />}{children}
  </button>
);

/** Nút chỉ có biểu tượng, tên nút hiện khi rê chuột */
export const IconButton = ({ icon: Icon, label, reason, danger, ...props }) => (
  <button type="button" {...props} disabled={Boolean(reason)} aria-label={label} title={reason || label}
    className={clsx(FOCUS, 'grid h-9 w-9 place-items-center rounded-lg transition-colors disabled:cursor-not-allowed disabled:opacity-35', danger ? 'text-ioc-danger enabled:hover:bg-ioc-danger-bg' : 'text-ink-soft enabled:hover:bg-bg-muted enabled:hover:text-ink')}><Icon size={17} aria-hidden /></button>
);

/** Câu báo lỗi ngay dưới một ô nhập */
export const FieldError = ({ id, className, children }) => (
  <span id={id} className={clsx('mt-1.5 flex items-start gap-1.5 text-[13px] font-medium text-ioc-danger', className)}><CircleAlert size={15} className="mt-px shrink-0" aria-hidden /><span className="min-w-0">{children}</span></span>
);
/** Viền đỏ cho ô đang có lỗi */
export const INVALID = '!border-ioc-danger focus:!ring-ioc-danger/25';
/** Bấm lưu mà còn lỗi thì đưa con trỏ tới ô lỗi đầu tiên */
export const focusInvalid = (root) => window.requestAnimationFrame(() => root?.querySelector('[aria-invalid=true]')?.focus());
/** Dấu * đỏ sau nhãn của ô bắt buộc */
export const REQUIRED = "after:ml-1 after:text-ioc-danger after:content-['*']";

/** Dòng thông tin chỉ xem: nhãn bên trái, giá trị trong ô nền xám, giống form ở màn chi tiết thí sinh. Đặt trong thẻ dl. */
export const Info = ({ label, bad, children }) => (
  <div className="grid items-start gap-x-4 gap-y-1.5 xl:grid-cols-[124px_minmax(0,1fr)]">
    <dt className="text-[14px] text-ink-soft xl:pt-3">{label}</dt>
    <dd className={clsx('flex min-h-[44px] min-w-0 items-center rounded-lg border border-line bg-bg-muted px-3.5 py-2 text-[14px]', bad ? 'text-ioc-danger' : 'text-ink')}>{children}</dd>
  </div>
);

/** Màu nền biểu tượng, dùng chung cho cây và hộp thoại */
export const ICON_TONE = {
  root: 'bg-brand-primary/10 text-brand-primary dark:text-ioc-accent',
  sky: 'bg-sky-50 text-sky-600 dark:bg-sky-900/40 dark:text-sky-300',
  amber: 'bg-amber-50 text-amber-600 dark:bg-amber-900/40 dark:text-amber-300',
  teal: 'bg-teal-50 text-teal-600 dark:bg-teal-900/40 dark:text-teal-300',
  violet: 'bg-violet-50 text-violet-600 dark:bg-violet-900/40 dark:text-violet-300',
};

export const STAGE_ICON = { LT: BookOpen, SH: Flag, TH: Motorbike, DT: Route };
export const STAGE_TONE = { LT: 'amber', SH: 'teal', TH: 'teal', DT: 'violet' };
export const KIND_ICON = { phong: DoorOpen, san: Flag, xe: Car };
export const KIND_TONE = { phong: 'amber', san: 'teal', xe: 'violet' };
export const VEHICLE_ICON = { oto: Car, moto: Motorbike };
export const VEHICLE_TONE = { oto: 'sky', moto: 'teal' };
