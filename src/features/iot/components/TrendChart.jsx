import { useMemo } from 'react';
import clsx from 'clsx';
import { Activity } from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine } from 'recharts';
import { metricLabel } from '../iotMeta';

const BUCKETS = [{ value: 'minute', label: 'Theo phút' }, { value: 'hour', label: 'Theo giờ' }, { value: 'day', label: 'Theo ngày' }];
const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ef4444', '#06b6d4'];
const SKIP = new Set(['ts', 'time', 'bucket', 'timestamp', 'label', 'count']);

const fmtTick = (v, bucket) => {
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return String(v);
  return bucket === 'day' ? d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' }) : d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
};

/** Biểu đồ diễn biến chỉ số (TrendCharts của bản gốc, mỗi chỉ số một ô). */
export function TrendChart({ data, loading, bucket, onBucket }) {
  const points = useMemo(() => (Array.isArray(data?.points) ? data.points : []), [data]);
  const metrics = useMemo(() => {
    const keys = new Set();
    points.forEach((p) => Object.entries(p).forEach(([k, v]) => { if (!SKIP.has(k) && typeof v === 'number') keys.add(k); }));
    return [...keys];
  }, [points]);
  const thresholds = data?.thresholds || {};
  const breaches = Object.values(data?.metric_breaches || {}).reduce((s, n) => s + (Number(n) || 0), 0);

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5 dark:border-slate-800/80">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-blue-100 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-400"><Activity size={18} /></div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">Biểu đồ Diễn biến Chỉ số Telemetry Chuỗi thời gian</h3>
              {points.length > 0 && <span className="rounded-full bg-slate-100 px-2 py-0.5 font-mono text-2xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">{points.length} điểm đo</span>}
              {breaches > 0 && <span className="rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 font-mono text-2xs font-bold text-rose-700 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-400">{breaches} Cảnh báo / Vượt ngưỡng</span>}
            </div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Trực quan hóa xu hướng đo đạc theo thời gian, bật/tắt từng metric và giám sát cảnh báo</p>
          </div>
        </div>
        <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-800/80" role="group" aria-label="Độ phân giải">
          {BUCKETS.map((b) => (
            <button key={b.value} type="button" onClick={() => onBucket(b.value)}
              className={clsx('rounded-md px-2.5 py-1 text-xs font-bold transition-all', bucket === b.value ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-slate-100' : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100')}>{b.label}</button>
          ))}
        </div>
      </div>
      {loading ? (
        <div className="flex h-[280px] w-full items-center justify-center"><div className="h-7 w-7 animate-spin rounded-full border-2 border-blue-500 border-t-transparent" /></div>
      ) : !metrics.length ? (
        <div className="flex h-[280px] w-full flex-col items-center justify-center gap-2.5 text-xs font-medium text-slate-500 dark:text-slate-400"><p>Không có dữ liệu biểu đồ trong khoảng thời gian đã chọn</p></div>
      ) : (
        <div className={clsx('grid gap-3 pt-1', metrics.length === 1 ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3')}>
          {metrics.map((k, i) => {
            const thr = thresholds[k] || {};
            const color = COLORS[i % COLORS.length];
            return (
              <div key={k} className="flex flex-col gap-2 rounded-xl border border-slate-200/80 bg-slate-50/40 p-3 dark:border-slate-800 dark:bg-slate-900/40">
                <div className="flex items-center justify-between text-xs font-bold text-slate-900 dark:text-slate-100"><span>{metricLabel(k)}</span>{thr.unit && <span className="font-mono text-2xs text-slate-500 dark:text-slate-400">{thr.unit}</span>}</div>
                <div className="h-[180px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={points} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis dataKey={points[0]?.ts !== undefined ? 'ts' : 'time'} tickFormatter={(v) => fmtTick(v, bucket)} tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                      <Tooltip labelFormatter={(v) => new Date(v).toLocaleString('vi-VN')} contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                      {thr.max != null && <ReferenceLine y={thr.max} stroke="#ef4444" strokeDasharray="4 4" />}
                      {thr.min != null && <ReferenceLine y={thr.min} stroke="#f59e0b" strokeDasharray="4 4" />}
                      <Area type="monotone" dataKey={k} stroke={color} fill={color} fillOpacity={0.12} strokeWidth={2} isAnimationActive={false} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
