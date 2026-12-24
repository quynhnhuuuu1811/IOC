// Nhãn dùng chung cho các màn biển số.
import { ArrowDownLeft, ArrowUpRight } from 'lucide-react';
import { directionOf } from './plateUtils';

export function DirectionBadge({ value }) {
  const d = directionOf(value);
  if (d === 'IN') return <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-0.5 text-xs font-bold text-emerald-600 shadow-[0_1px_rgb(0_0_0/0.05)] dark:text-emerald-400"><ArrowDownLeft size={13} className="shrink-0" /><span>Xe vào</span></span>;
  if (d === 'OUT') return <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-amber-500/30 bg-amber-500/15 px-2.5 py-0.5 text-xs font-bold text-amber-600 shadow-[0_1px_rgb(0_0_0/0.05)] dark:text-amber-400"><ArrowUpRight size={13} className="shrink-0" /><span>Xe ra</span></span>;
  if (value && String(value).trim() && String(value).trim() !== '-') return <span className="inline-flex items-center rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">{String(value).trim()}</span>;
  return <span className="font-mono text-xs text-slate-400">—</span>;
}
