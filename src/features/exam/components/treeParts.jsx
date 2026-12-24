import clsx from 'clsx';
import { TextButton } from './parts';

/** Phần dùng chung của mọi cây: cây camera, cây kỳ thi, cây khu vực */

/** Mũi tên của một nhánh: xoay xuống khi mở, xoay ngang khi thu gọn */
export const TreeArrow = ({ open, className }) => (
  <span aria-hidden className={clsx('flex w-2.5 shrink-0 items-center justify-center text-[11px] text-slate-600 transition-transform duration-200 motion-reduce:transition-none dark:text-slate-300', open ? 'rotate-0' : '-rotate-90', className)}>▼</span>
);

/** Dải tiêu đề trên cây. Nút mờ đi khi không còn gì để mở hoặc thu gọn. Không truyền onOpen thì chỉ có tiêu đề. */
export const TreeBar = ({ title, onOpen, onClose, allOpen, allClosed }) => (
  <div className="flex shrink-0 items-center justify-between gap-1 border-b border-slate-200/80 bg-slate-50/90 px-2.5 py-1.5 dark:border-ioc-border dark:bg-ioc-panel2">
    <h2 className="m-0 truncate text-[11px] font-bold uppercase tracking-wide text-slate-600 dark:text-slate-300">{title}</h2>
    {onOpen && (
      <div className="flex shrink-0 items-center gap-0.5">
        <TextButton onClick={onOpen} disabled={allOpen}>Mở hết</TextButton>
        <span className="text-[11px] text-slate-300 dark:text-slate-700" aria-hidden>|</span>
        <TextButton onClick={onClose} disabled={allClosed}>Thu gọn</TextButton>
      </div>
    )}
  </div>
);
