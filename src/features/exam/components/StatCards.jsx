import clsx from 'clsx';

const CARD_TONE = {
  sky: { icon: 'bg-sky-50 text-sky-600 dark:bg-sky-950/50 dark:text-sky-300', text: 'text-sky-700 dark:text-sky-300' },
  emerald: { icon: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-300', text: 'text-emerald-700 dark:text-emerald-300' },
  amber: { icon: 'bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-300', text: 'text-amber-700 dark:text-amber-300' },
  red: { icon: 'bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-300', text: 'text-rose-700 dark:text-rose-300' },
  slate: { icon: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300', text: 'text-slate-600 dark:text-slate-300' },
};
const COLUMNS = { 4: 'lg:grid-cols-4', 5: 'md:grid-cols-3 xl:grid-cols-5', 6: 'md:grid-cols-3 xl:grid-cols-6' };

const CardBody = ({ label, Icon, tone, value, note, alert }) => {
  const t = CARD_TONE[tone] ?? CARD_TONE.sky;
  return (
    <>
      <span className={clsx('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', t.icon)}><Icon size={18} aria-hidden /></span>
      <span className="flex min-w-0 flex-1 flex-col">
        <b className={clsx('font-mono text-xl font-bold leading-none tracking-tight tabular-nums', alert ? 'text-rose-700 dark:text-rose-300' : 'text-slate-900 dark:text-ioc-text')}>{value}</b>
        <span className="mt-1 truncate text-xs font-medium text-slate-600 dark:text-ioc-muted">{label}</span>
        {note && <span className={clsx('mt-0.5 truncate text-xs font-medium tabular-nums', t.text)}>{note}</span>}
      </span>
    </>
  );
};

/** Dãy số liệu chỉ để xem, nằm trong PANEL của danh sách, ngăn nhau bằng kẻ mảnh */
export const InfoCards = ({ items }) => (
  <div className={clsx('grid grid-cols-2 border-b border-slate-200 dark:border-ioc-border', COLUMNS[items.length])} role="group" aria-label="Thống kê">
    {items.map((x) => <div key={x.label} className="flex min-w-0 items-center gap-3 border-slate-100 px-4 py-3 dark:border-ioc-border max-lg:odd:border-r max-lg:[&:nth-child(n+3)]:border-t lg:[&:not(:last-child)]:border-r"><CardBody {...x} /></div>)}
  </div>
);
