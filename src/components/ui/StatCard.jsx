import clsx from 'clsx';
import { fmtNumber } from '@/lib/format';

const TONES = { brand: 'bg-sky-50 text-sky-600 dark:bg-sky-900/30', success: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/30', warning: 'bg-amber-50 text-amber-600 dark:bg-amber-900/30', danger: 'bg-red-50 text-red-600 dark:bg-red-900/30' };

export function StatCard({ label, value, hint, icon: Icon, tone = 'brand' }) {
  return (
    <div className="card flex items-center gap-4 p-4">
      {Icon && <div className={clsx('flex h-11 w-11 shrink-0 items-center justify-center rounded-xl', TONES[tone])}><Icon className="h-5 w-5" aria-hidden /></div>}
      <div className="min-w-0">
        <p className="truncate text-xs font-medium text-ink-soft">{label}</p>
        <p className="text-2xl font-semibold tabular-nums text-ink">{typeof value === 'number' ? fmtNumber(value) : value ?? '—'}</p>
        {hint && <p className="truncate text-xs text-ink-mute">{hint}</p>}
      </div>
    </div>
  );
}
