// Mảnh giao diện dùng chung trong màn Cấu hình hệ thống (class theo chunk AdminSystemConfig gốc).
// Biến màu gốc: --color-bg-primary → bg-bg, --color-bg-secondary → bg-bg-muted, --color-bg-card → bg-bg-card,
// --color-border → border-line, --color-text-primary → text-ink, --color-text-secondary → text-ink-soft.
import clsx from 'clsx';

export const BOX = 'p-3 bg-bg border border-line rounded-xl';
export const INPUT = 'w-full px-3 py-2 text-xs rounded-lg border border-line bg-bg-muted text-ink focus:outline-none';
export const CHIP_ON = {
  blue: 'bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-800',
  emerald: 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800',
  amber: 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800',
};
const CHIP_OFF = 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700';

export const Chip = ({ on, tone = 'blue', children, ...rest }) => (
  <span className={clsx('rounded-full border px-2 py-0.5 text-2xs font-medium', on ? CHIP_ON[tone] : CHIP_OFF)} {...rest}>{children}</span>
);

/** Công tắc kiểu "peer" của bản gốc. */
export function PeerSwitch({ id, checked, onChange, disabled, tone = 'blue', small, label }) {
  return (
    <label className="relative inline-flex shrink-0 cursor-pointer items-center">
      <input id={id} type="checkbox" aria-label={label} className="peer sr-only" checked={!!checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      <div className={clsx(
        "peer h-5 rounded-full bg-slate-300 after:absolute after:left-[2px] after:top-[2px] after:h-4 after:w-4 after:rounded-full after:border after:border-slate-300 after:bg-white after:transition-all after:content-[''] peer-checked:after:translate-x-full peer-checked:after:border-white peer-focus:outline-none peer-disabled:opacity-50 dark:bg-slate-700",
        small ? 'w-9' : 'w-10', tone === 'amber' ? 'peer-checked:bg-amber-500' : 'peer-checked:bg-blue-600')} />
    </label>
  );
}

/** Ô biểu tượng tròn góc 8×8 cạnh nhãn. */
export const IconTile = ({ icon: Icon, tone = 'blue' }) => (
  <div className={clsx('flex h-8 w-8 items-center justify-center rounded-lg', tone === 'amber' ? 'bg-amber-500/10 text-amber-700 dark:text-amber-400' : 'bg-blue-500/10 text-blue-700 dark:text-blue-400')}>
    <Icon size={16} />
  </div>
);

/** Đầu khối của mỗi tab: tiêu đề + các chip trạng thái. */
export const TabHead = ({ icon: Icon, tone = 'blue', title, children }) => (
  <div className="flex items-center justify-between border-b border-line pb-3">
    <div className="flex items-center gap-2">
      <Icon size={16} className={tone === 'amber' ? 'text-amber-500' : 'text-blue-500'} />
      <h3 className="m-0 text-base font-bold text-ink">{title}</h3>
    </div>
    <div className="flex items-center gap-2">{children}</div>
  </div>
);

/** Nút chọn kiểu thẻ (chế độ đăng ký, giao diện đăng nhập). */
export const OptionBtn = ({ active, icon: Icon, children, center, ...rest }) => (
  <button type="button" aria-pressed={!!active} {...rest}
    className={clsx('flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition-all disabled:cursor-not-allowed',
      center ? 'justify-center' : 'text-left',
      active ? 'border-blue-600 bg-blue-50/70 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300' : 'border-line bg-transparent text-ink-soft hover:text-ink')}>
    <Icon size={14} className="shrink-0" /><span>{children}</span>
  </button>
);

export const SaveBtn = ({ saving, children, className, tone = 'blue', ...rest }) => (
  <button type="submit" {...rest}
    className={clsx('inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold text-white transition-colors disabled:opacity-60',
      tone === 'amber' ? 'bg-amber-600 hover:bg-amber-700' : 'bg-blue-600 hover:bg-blue-700', className)}>
    {children}
  </button>
);
