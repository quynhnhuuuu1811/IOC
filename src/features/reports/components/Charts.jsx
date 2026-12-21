import { useMemo } from 'react';
import clsx from 'clsx';
import { ResponsiveContainer, AreaChart, Area, CartesianGrid, XAxis, YAxis, Tooltip, PieChart, Pie, Cell, BarChart, Bar } from 'recharts';
import { TrendingUp, PieChart as PieIcon, MapPin, BarChart3 } from 'lucide-react';
import { PALETTE } from '../reportUtils';

const CARD = 'flex flex-col rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900';
const HEAD = 'flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800';
const TITLE = 'm-0 flex items-center gap-2 text-sm font-bold text-slate-800 dark:text-slate-100';
const AXIS = { stroke: '#94a3b8', fontSize: 11, tickLine: false, axisLine: false };
const NO_DATA = 'Chưa có dữ liệu báo cáo trong khoảng thời gian đã chọn';

function Empty({ icon: Icon }) {
  return (
    <div className="flex h-60 w-full flex-col items-center justify-center gap-2 px-4 text-center text-slate-400">
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800"><Icon size={18} /></div>
      <p className="m-0 max-w-xs text-xs font-medium">{NO_DATA}</p>
    </div>
  );
}
function Tip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const p = payload[0];
  return (
    <div className="rounded-xl border border-slate-200 bg-white/95 px-3 py-2 text-xs shadow-lg dark:border-slate-700 dark:bg-slate-900/95">
      <div className="font-semibold text-slate-800 dark:text-slate-100">{label ?? p.payload?.name ?? p.name}</div>
      <div className="mt-1 font-bold tabular-nums text-sky-600">{p.value} sự kiện{p.payload?.percentage !== undefined ? ` (${p.payload.percentage}%)` : ''}</div>
    </div>
  );
}
function layout(t, c, a) {
  const n = +!!t + +!!c + +!!a;
  if (n === 1) return { trend: 'lg:col-span-12', composition: 'lg:col-span-12', area: 'lg:col-span-12' };
  if (n === 2) return t && c ? { trend: 'lg:col-span-7', composition: 'lg:col-span-5' } : t && a ? { trend: 'lg:col-span-7', area: 'lg:col-span-5' } : { composition: 'lg:col-span-5', area: 'lg:col-span-7' };
  return { trend: 'lg:col-span-12', composition: 'lg:col-span-5', area: 'lg:col-span-7' };
}

/** Xu hướng (AreaChart), cơ cấu lĩnh vực (Pie + chú giải), phân bổ khu vực (Bar ngang). */
export default function Charts({ showTrend, showComposition, showArea, trend, composition, area, onSelectDomain }) {
  const L = layout(showTrend, showComposition, showArea);
  const stats = useMemo(() => {
    const v = trend.map((x) => x.count);
    const total = v.reduce((a, b) => a + b, 0);
    return { peak: v.length ? Math.max(...v) : 0, avg: v.length ? Math.round((total / v.length) * 10) / 10 : 0 };
  }, [trend]);
  const compTotal = composition.reduce((a, b) => a + b.value, 0);
  if (!showTrend && !showComposition && !showArea) return null;
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      {showTrend && (
        <section className={clsx(CARD, L.trend)}>
          <div className={HEAD}>
            <h3 className={TITLE}><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-sky-50 text-sky-600 dark:bg-sky-900/30"><TrendingUp size={15} /></span>Xu hướng sự kiện theo thời gian</h3>
            {trend.length > 0 && (
              <div className="flex items-center gap-2 text-xs">
                <span className="rounded-md bg-slate-100 px-2 py-0.5 tabular-nums text-slate-600 dark:bg-slate-800 dark:text-slate-300">Đỉnh: <strong className="text-slate-900 dark:text-slate-100">{stats.peak}</strong></span>
                <span className="rounded-md bg-slate-100 px-2 py-0.5 tabular-nums text-slate-600 dark:bg-slate-800 dark:text-slate-300">TB: <strong className="text-slate-900 dark:text-slate-100">{stats.avg}</strong></span>
              </div>
            )}
          </div>
          {trend.length === 0 ? <Empty icon={TrendingUp} /> : (
            <div className="h-60 w-full pt-3">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trend} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                  <defs><linearGradient id="colorTrendReport" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#0284c7" stopOpacity={0.32} /><stop offset="95%" stopColor="#0284c7" stopOpacity={0.02} /></linearGradient></defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#cbd5e1" strokeOpacity={0.45} />
                  <XAxis dataKey="time" {...AXIS} /><YAxis {...AXIS} allowDecimals={false} />
                  <Tooltip content={<Tip />} />
                  <Area type="monotone" dataKey="count" stroke="#0284c7" strokeWidth={2.2} fill="url(#colorTrendReport)" activeDot={{ r: 5, strokeWidth: 2, stroke: '#fff', fill: '#0284c7' }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>
      )}
      {showComposition && (
        <section className={clsx(CARD, L.composition)}>
          <div className={HEAD}>
            <h3 className={TITLE}><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-900/30"><PieIcon size={15} /></span>Cơ cấu theo lĩnh vực &amp; loại sự kiện</h3>
            {compTotal > 0 && <span className="shrink-0 rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold tabular-nums text-slate-600 dark:bg-slate-800 dark:text-slate-300">{composition.length} Lĩnh vực</span>}
          </div>
          {composition.length === 0 ? <Empty icon={PieIcon} /> : (
            <div className="flex min-h-60 flex-1 flex-col items-center gap-4 pt-3 sm:flex-row">
              <div className="relative h-44 w-44 shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart><Pie data={composition} cx="50%" cy="50%" innerRadius={48} outerRadius={72} paddingAngle={composition.length > 1 ? 3 : 0} dataKey="value" stroke="none">
                    {composition.map((c, i) => <Cell key={c.id} fill={PALETTE[i % PALETTE.length]} />)}
                  </Pie><Tooltip content={<Tip />} /></PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-xl font-extrabold leading-none tabular-nums text-slate-900 dark:text-slate-100">{compTotal}</span>
                  <span className="mt-1 text-[10px] font-medium text-slate-500">Tổng số</span>
                </div>
              </div>
              <ul className="m-0 flex max-h-56 w-full min-w-0 flex-1 list-none flex-col gap-2 overflow-y-auto p-0 pr-1">
                {composition.map((c, i) => (
                  <li key={c.id}>
                    <button type="button" onClick={() => onSelectDomain(c.id)} className="flex w-full cursor-pointer flex-col gap-1.5 rounded-xl border border-slate-200/60 bg-slate-50/80 p-2 text-left transition-colors hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800/60">
                      <div className="flex w-full items-center justify-between gap-2 text-xs">
                        <span className="inline-flex min-w-0 items-center gap-2 font-semibold text-slate-700 dark:text-slate-200"><span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: PALETTE[i % PALETTE.length] }} /><span className="truncate">{c.name}</span></span>
                        <span className="shrink-0 font-bold tabular-nums text-slate-900 dark:text-slate-100">{`${c.value} (${c.percentage}%)`}</span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-700"><div className="h-full rounded-full transition-all duration-300" style={{ width: `${Math.min(100, Math.max(2, c.percentage))}%`, backgroundColor: PALETTE[i % PALETTE.length] }} /></div>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}
      {showArea && (
        <section className={clsx(CARD, L.area)}>
          <div className={HEAD}>
            <h3 className={TITLE}><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-900/30"><MapPin size={15} /></span>Phân bổ sự cố theo khu vực</h3>
            {area.length > 0 && <span className="shrink-0 rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold tabular-nums text-slate-600 dark:bg-slate-800 dark:text-slate-300">Top {area.length}</span>}
          </div>
          {area.length === 0 ? <Empty icon={BarChart3} /> : (
            <div className="h-60 w-full pt-3">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={area} layout="vertical" margin={{ top: 6, right: 20, left: 4, bottom: 6 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#cbd5e1" strokeOpacity={0.45} />
                  <XAxis type="number" {...AXIS} allowDecimals={false} /><YAxis type="category" dataKey="name" {...AXIS} width={116} />
                  <Tooltip content={<Tip />} cursor={{ fill: 'rgba(148,163,184,0.12)' }} />
                  <Bar dataKey="count" fill="#10b981" radius={[0, 6, 6, 0]} maxBarSize={20} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
