import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import clsx from 'clsx';
import { X } from 'lucide-react';

/** Hộp thoại kiểu bản gốc: nền mờ đen, khung bo góc, đóng bằng Esc hoặc bấm ra ngoài. */
export function Dialog({ open, onClose, title, icon: Icon, children, footer, size = 'max-w-lg' }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  return createPortal(
    <div onClick={(e) => e.target === e.currentTarget && onClose()} className="fixed inset-0 z-[250] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div role="dialog" aria-modal="true" aria-label={title} className={clsx('flex max-h-[90vh] w-full flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900', size)}>
        <header className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
          <h3 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-slate-100">{Icon && <Icon className="h-4 w-4 text-sky-600 dark:text-sky-400" />}{title}</h3>
          <button type="button" onClick={onClose} aria-label="Đóng" className="rounded-lg p-1 text-slate-500 dark:text-slate-400 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800"><X className="h-4 w-4" /></button>
        </header>
        <div className="overflow-y-auto px-5 py-4 text-sm text-slate-600 dark:text-slate-100">{children}</div>
        {footer && <footer className="flex justify-end gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3 dark:border-slate-800 dark:bg-slate-900/60">{footer}</footer>}
      </div>
    </div>,
    document.body,
  );
}
