import { useCallback, useEffect, useState } from 'react';
import clsx from 'clsx';
import { CheckCircle2, AlertTriangle, Info } from 'lucide-react';

/** Thông báo nổi góc phải dưới (thay cho showToast của bản gốc). */
export function useToast() {
  const [toast, setToast] = useState(null);
  const show = useCallback((message, tone = 'success') => setToast({ message, tone, k: Date.now() }), []);
  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);
  const node = toast && (
    <div role="status" className={clsx('fixed bottom-6 right-6 z-[300] flex max-w-sm items-start gap-2 rounded-xl border px-4 py-3 text-sm font-medium shadow-lg',
      toast.tone === 'error' ? 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800/50 dark:bg-rose-950 dark:text-rose-300'
        : toast.tone === 'info' ? 'border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-800/50 dark:bg-sky-950 dark:text-sky-300'
          : 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800/50 dark:bg-emerald-950 dark:text-emerald-300')}>
      {toast.tone === 'error' ? <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> : toast.tone === 'info' ? <Info className="mt-0.5 h-4 w-4 shrink-0" /> : <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />}
      <span>{toast.message}</span>
    </div>
  );
  return [show, node];
}
