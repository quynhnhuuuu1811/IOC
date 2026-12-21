import clsx from 'clsx';
import { Layers, AlertTriangle, Clock, CheckCircle2 } from 'lucide-react';

const pct = (a, b) => (b > 0 ? Math.min(100, Math.round((a / b) * 100)) : 0);

/** 4 thẻ KPI có vạch màu trên đầu và thanh tỷ trọng (bản gốc: platform-report-kpi-strip). */
export default function KpiStrip({ kpi, periodLabel }) {
  const { total, critical, processing, resolved } = kpi;
  const rate = Math.min(100, Math.max(0, Number(kpi.rate ?? pct(resolved, total)) || 0));
  const cards = [
    { id: 'total', label: 'Tổng sự kiện & cảnh báo', value: total, sub: periodLabel || 'Tổng ghi nhận trong kỳ báo cáo', bar: total > 0 ? 100 : 0, color: 'bg-sky-500', val: 'text-slate-900 dark:text-slate-100', ic: 'bg-sky-50 text-sky-600 dark:bg-sky-900/30 dark:text-sky-400', Icon: Layers },
    { id: 'critical', label: 'Mức độ nghiêm trọng cao', value: critical, suffix: total > 0 ? `${pct(critical, total)}%` : null, sub: `Chiếm ${pct(critical, total)}% tỷ trọng`, bar: pct(critical, total), color: 'bg-rose-500', val: 'text-rose-600 dark:text-rose-400', ic: 'bg-rose-50 text-rose-600 dark:bg-rose-900/30 dark:text-rose-400', Icon: AlertTriangle },
    { id: 'processing', label: 'Đang xử lý', value: processing, suffix: total > 0 ? `${pct(processing, total)}%` : null, sub: `Chiếm ${pct(processing, total)}% tỷ trọng`, bar: pct(processing, total), color: 'bg-amber-500', val: 'text-amber-600 dark:text-amber-400', ic: 'bg-amber-50 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400', Icon: Clock },
    { id: 'resolved', label: 'Đã hoàn tất', value: resolved, suffix: `(${rate}%)`, sub: 'Tỷ lệ xử lý thành công', bar: rate, color: 'bg-emerald-500', val: 'text-emerald-600 dark:text-emerald-400', ic: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400', Icon: CheckCircle2 },
  ];
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((c) => (
        <div key={c.id} className="relative flex flex-col justify-between gap-3 overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm transition-colors hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900">
          <div className={clsx('absolute left-0 right-0 top-0 h-0.5 opacity-80', c.color)} aria-hidden />
          <div className="flex items-start justify-between gap-2">
            <span className="text-xs font-semibold leading-snug text-slate-600 dark:text-slate-300">{c.label}</span>
            <div className={clsx('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl', c.ic)}><c.Icon size={17} /></div>
          </div>
          <div className="flex flex-col gap-2">
            <div className="flex items-baseline gap-2">
              <span className={clsx('text-2xl font-extrabold leading-none tracking-tight tabular-nums', c.val)}>{Number(c.value || 0).toLocaleString('vi-VN')}</span>
              {c.suffix && <span className="text-xs font-semibold tabular-nums text-slate-500">{c.suffix}</span>}
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"><div className={clsx('h-full rounded-full transition-all duration-300', c.color)} style={{ width: `${c.bar}%` }} /></div>
            <span className="truncate text-xs text-slate-500">{c.sub}</span>
          </div>
        </div>
      ))}
    </div>
  );
}
