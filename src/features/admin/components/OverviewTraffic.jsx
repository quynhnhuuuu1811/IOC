// Biểu đồ lưu lượng theo ngày/realtime + thẻ tỷ lệ mã phản hồi của màn Tổng quan hệ thống.
import { useMemo, useState } from 'react';
import clsx from 'clsx';
import { Activity, PieChart as PieIcon, AlertTriangle, RefreshCw, TrendingUp } from 'lucide-react';
import { ResponsiveContainer, ComposedChart, CartesianGrid, XAxis, YAxis, Tooltip, Bar, Line, PieChart, Pie, Cell } from 'recharts';
import { CARD, HEAD, H2, SEG, segBtn, compact } from './OverviewParts';

export const COLOR = { status_2xx: '#10b981', status_4xx: '#f59e0b', status_5xx: '#ef4444', avg_duration_ms: '#3b82f6' };
const STATUS_KEYS = ['status_2xx', 'status_4xx', 'status_5xx'];
const SERIES = [
  { key: 'status_2xx', label: '2xx Thành công', kind: 'bar' }, { key: 'status_4xx', label: '4xx Lỗi Client', kind: 'bar' },
  { key: 'status_5xx', label: '5xx Lỗi Server', kind: 'bar' }, { key: 'avg_duration_ms', label: 'Độ trễ TB (ms)', kind: 'line' },
];
const tick = { fontSize: 11, fill: '#64748b' };
const ms = (v) => { const n = Number(v); return !Number.isFinite(n) ? '0ms' : n >= 1000 ? `${Number((n / 1000).toFixed(1))}s` : `${Math.round(n)}ms`; };
const Dot = ({ color, round }) => <span className={clsx('h-2.5 w-2.5 shrink-0', round ? 'rounded-full' : 'rounded-sm')} style={{ backgroundColor: color }} />;

function hasOutlier(data, visible) {
  const keys = STATUS_KEYS.filter((k) => visible[k]);
  if (!Array.isArray(data) || data.length < 5 || !keys.length) return false;
  const t = data.map((d) => keys.reduce((s, k) => s + Number(d?.[k] || 0), 0)).filter((x) => x > 0).sort((a, b) => a - b);
  if (t.length < 5) return false;
  const m = Math.floor(t.length / 2); const med = t.length % 2 ? t[m] : (t[m - 1] + t[m]) / 2; const max = t[t.length - 1];
  return med > 0 && max >= 1000 && max >= med * 4;
}

function TrafficTip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const r = payload[0]?.payload || {};
  const rate = r.success_rate != null ? Number(r.success_rate) : Number(r.requests) > 0 ? Number(((Number(r.status_2xx || 0) / Number(r.requests)) * 100).toFixed(1)) : null;
  const row = (color, lbl, val, cls) => (
    <div className="flex items-center justify-between gap-3"><span className={clsx('flex items-center gap-1.5', cls)}><Dot color={color} />{lbl}</span><span className="font-mono font-bold text-slate-900 dark:text-white">{Number(val || 0).toLocaleString('vi-VN')}</span></div>
  );
  return (
    <div className="pointer-events-none min-w-[216px] rounded-xl border border-slate-200 bg-white/95 p-3 text-xs shadow-xl backdrop-blur-md dark:border-slate-700 dark:bg-slate-900/95">
      <div className="mb-2 flex items-center justify-between gap-3 border-b border-slate-100 pb-1.5 font-bold text-slate-900 dark:border-slate-800 dark:text-white"><span>{label}</span>{rate != null && <span className="font-mono text-emerald-700 dark:text-emerald-300">{rate}% thành công</span>}</div>
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-3"><span className="text-slate-500 dark:text-slate-400">Tổng yêu cầu:</span><span className="font-mono font-bold text-slate-900 dark:text-white">{Number(r.requests || 0).toLocaleString('vi-VN')} req</span></div>
        {row(COLOR.status_2xx, '2xx Thành công:', r.status_2xx, 'text-emerald-700 dark:text-emerald-300')}
        {row(COLOR.status_4xx, '4xx Lỗi Client:', r.status_4xx, 'text-amber-700 dark:text-amber-300')}
        {row(COLOR.status_5xx, '5xx Lỗi Server:', r.status_5xx, 'text-rose-700 dark:text-rose-300')}
        <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-1.5 dark:border-slate-800"><span className="text-blue-700 dark:text-blue-300">Độ trễ trung bình:</span><span className="font-mono font-bold text-blue-700 dark:text-blue-300">{Number(r.avg_duration_ms || 0).toLocaleString('vi-VN')} ms</span></div>
      </div>
    </div>
  );
}

export function TrafficCard({ mode, days, data, loading, error, onDaily, onRealtime, onRetry }) {
  const daily = mode === 'daily';
  const [visible, setVisible] = useState({ status_2xx: true, status_4xx: true, status_5xx: true, avg_duration_ms: true });
  const [scale, setScale] = useState('linear');
  const anyVisible = Object.values(visible).some(Boolean);
  const outlier = useMemo(() => hasOutlier(data, visible), [data, visible]);
  return (
    <section className={clsx(CARD, 'col-span-12 flex flex-col gap-3 p-4 lg:col-span-8')}>
      <div className={HEAD}>
        <h2 className={H2}><Activity className="h-4 w-4 shrink-0 text-brand" />{daily ? 'Lưu Lượng Yêu Cầu & Độ Trễ Theo Ngày' : 'Lưu Lượng Realtime 60 Phút'}</h2>
        <div className="flex flex-wrap items-center gap-2">
          <div role="group" className={SEG}>
            <button type="button" title="Thang đo tuyến tính chuẩn" onClick={() => setScale('linear')} className={clsx(segBtn(scale === 'linear', 'text-slate-900 dark:text-white'), 'px-2')}>Tuyến tính</button>
            <button type="button" title="Nén đỉnh đột biến (căn bậc 2) để nhìn rõ các ngày thấp" onClick={() => setScale('sqrt')} className={clsx(segBtn(scale === 'sqrt'), 'px-2')}>Nén đỉnh</button>
          </div>
          <div className={SEG}>
            {[7, 14, 30].map((d) => <button key={d} type="button" onClick={() => onDaily(d)} className={segBtn(daily && days === d)}>{d}d</button>)}
            <button type="button" onClick={onRealtime} className={segBtn(!daily, 'text-emerald-700 dark:text-emerald-300')}>60m Realtime</button>
          </div>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          {SERIES.map((s) => (
            <button key={s.key} type="button" aria-pressed={visible[s.key]} title="Nhấn để ẩn hoặc hiện chuỗi dữ liệu" onClick={() => setVisible((v) => ({ ...v, [s.key]: !v[s.key] }))}
              className={clsx('inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-medium transition-all', visible[s.key] ? 'border-slate-200 bg-slate-50 text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100' : 'border-dashed border-slate-200 bg-transparent text-slate-500 dark:text-slate-400 line-through opacity-70')}>
              {s.kind === 'line'
                ? <span className="inline-flex items-center"><span className="h-0.5 w-3 rounded-full" style={{ backgroundColor: COLOR[s.key] }} /><span className="-ml-2 h-2 w-2 rounded-full border border-white" style={{ backgroundColor: COLOR[s.key] }} /></span>
                : <Dot color={COLOR[s.key]} />}
              {s.label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {outlier && scale === 'linear' && <button type="button" onClick={() => setScale('sqrt')} className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2 py-1 font-semibold text-amber-700 hover:bg-amber-100"><TrendingUp className="h-3 w-3" />Phát hiện đột biến lưu lượng</button>}
          <span className="font-mono text-xs text-slate-500 dark:text-slate-400">Trục trái: Yêu cầu (req) · Trục phải: Độ trễ (ms)</span>
        </div>
      </div>
      <div className="h-72 w-full">
        {loading && !data.length ? (
          <div className="flex h-full w-full animate-pulse items-end gap-2 rounded-xl border border-slate-100 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900/60">
            {[35, 55, 42, 70, 62, 48, 85, 68, 52, 74, 44, 60].map((h, i) => <div key={i} className="flex-1 rounded-t bg-slate-200 dark:bg-slate-700" style={{ height: `${h}%` }} />)}
          </div>
        ) : error && !data.length ? (
          <div className="flex h-full w-full flex-col items-center justify-center gap-3 rounded-xl border border-rose-200 bg-rose-50/60 p-4 text-center">
            <div className="flex items-center gap-2 text-xs font-medium text-rose-700"><AlertTriangle className="h-4 w-4" />Không thể tải dữ liệu lưu lượng. Vui lòng thử lại.</div>
            <button type="button" onClick={onRetry} className="flex items-center gap-1.5 rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700"><RefreshCw className="h-3 w-3" />Thử lại</button>
          </div>
        ) : data.length && !anyVisible ? (
          <div className="flex h-full w-full items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 text-center text-xs text-slate-500">Tất cả chuỗi dữ liệu đang bị ẩn. Nhấn vào chú thích phía trên để hiển thị lại.</div>
        ) : data.length ? (
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={data} margin={{ top: 10, right: 6, left: 0, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#94a3b8" opacity={0.22} />
              <XAxis dataKey="label" tick={tick} tickLine={false} axisLine={{ stroke: '#cbd5e1', strokeOpacity: 0.4 }} interval={daily ? 'preserveStartEnd' : 4} />
              <YAxis yAxisId="left" width={48} scale={scale === 'sqrt' ? 'sqrt' : 'auto'} domain={[0, 'auto']} tick={tick} tickLine={false} axisLine={false} tickFormatter={compact} allowDecimals={false} />
              <YAxis yAxisId="right" orientation="right" width={52} domain={[0, 'auto']} tick={{ fontSize: 11, fill: COLOR.avg_duration_ms }} tickLine={false} axisLine={false} tickFormatter={ms} />
              <Tooltip content={<TrafficTip />} isAnimationActive={false} />
              {STATUS_KEYS.map((k) => visible[k] && <Bar key={k} yAxisId="left" dataKey={k} stackId="a" fill={COLOR[k]} fillOpacity={0.9} isAnimationActive={false} />)}
              {visible.avg_duration_ms && <Line yAxisId="right" type="linear" dataKey="avg_duration_ms" stroke={COLOR.avg_duration_ms} strokeWidth={daily ? 2.25 : 1.75} dot={daily ? { r: 3.5, fill: COLOR.avg_duration_ms, stroke: '#fff', strokeWidth: 1.5 } : false} activeDot={{ r: 5, fill: COLOR.avg_duration_ms, stroke: '#fff', strokeWidth: 2 }} isAnimationActive={false} />}
            </ComposedChart>
          </ResponsiveContainer>
        ) : (
          <div className="flex h-full w-full items-center justify-center text-xs text-slate-500 dark:text-slate-400">{daily ? 'Chưa có dữ liệu thống kê lưu lượng theo ngày' : 'Đang nạp dữ liệu lưu lượng thời gian thực...'}</div>
        )}
      </div>
    </section>
  );
}

const share = (v, t) => { if (!t || !v) return '0%'; const p = (v / t) * 100; return p < 0.1 ? '<0.1%' : p >= 99.95 && v < t ? '99.9%' : `${Number(p.toFixed(1))}%`; };

export function StatusCard({ mode, days, totals, rpm5m, p95, loading, error }) {
  const total = totals.s2xx + totals.s4xx + totals.s5xx;
  const rows = [['2xx', '2xx Thành công', totals.s2xx, COLOR.status_2xx], ['4xx', '4xx Lỗi Client', totals.s4xx, COLOR.status_4xx], ['5xx', '5xx Lỗi Server', totals.s5xx, COLOR.status_5xx]];
  const pie = rows.filter((r) => r[2] > 0).map(([, name, value, fill]) => ({ name, value, fill, percent: total ? Number(((value / total) * 100).toFixed(1)) : 0 }));
  return (
    <section className={clsx(CARD, 'col-span-12 flex flex-col justify-between gap-3 p-4 lg:col-span-4')}>
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
        <h2 className={clsx(H2, 'min-w-0')}><PieIcon className="h-4 w-4 shrink-0 text-indigo-600" /><span className="truncate">Tải API & Trạng thái Phản hồi</span></h2>
        <span className="shrink-0 rounded-md border border-slate-200/80 bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">{mode === 'realtime' ? '60 phút qua' : `${days} ngày qua`}</span>
      </div>
      {loading && total === 0 ? (
        <div className="flex animate-pulse flex-col items-center gap-3 py-2"><div className="h-36 w-36 rounded-full border-[18px] border-slate-200 dark:border-slate-700" /></div>
      ) : error && total === 0 ? (
        <div className="flex min-h-44 flex-1 items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50/60 p-4 text-center text-xs font-medium text-rose-700"><AlertTriangle className="h-4 w-4" />Không thể tải dữ liệu lưu lượng. Vui lòng thử lại.</div>
      ) : (
        <div className="flex flex-col gap-2.5">
          <div className="relative h-40 w-full">
            {pie.length ? (
              <>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={pie} cx="50%" cy="50%" innerRadius={46} outerRadius={68} paddingAngle={pie.length > 1 ? 2 : 0} dataKey="value" isAnimationActive={false}>{pie.map((p) => <Cell key={p.name} fill={p.fill} />)}</Pie>
                    <Tooltip formatter={(v, n, p) => [`${Number(v).toLocaleString('vi-VN')} (${p.payload.percent}%)`, n]} contentStyle={{ fontSize: 12, borderRadius: 12 }} isAnimationActive={false} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="font-mono text-lg font-bold leading-tight text-slate-900 dark:text-white">{compact(total)}</span><span className="text-xs text-slate-500 dark:text-slate-400">yêu cầu</span>
                </div>
              </>
            ) : <div className="flex h-full w-full items-center justify-center text-xs text-slate-500 dark:text-slate-400">Chưa có dữ liệu phản hồi</div>}
          </div>
          <div className="flex flex-col gap-1.5">
            {rows.map(([k, label, value, color]) => (
              <div key={k} className="flex items-center justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-800 dark:bg-slate-900/60">
                <span className="flex min-w-0 items-center gap-2 font-medium text-slate-600 dark:text-slate-300"><Dot color={color} /><span className="truncate">{label}</span></span>
                <span className="flex shrink-0 items-center gap-2 font-mono"><span className="text-slate-500 dark:text-slate-400">{value.toLocaleString('vi-VN')}</span><span className="min-w-[42px] text-right font-bold text-slate-900 dark:text-white">{share(value, total)}</span></span>
              </div>
            ))}
          </div>
        </div>
      )}
      <div className="flex flex-col gap-1.5 border-t border-slate-100 pt-2.5 dark:border-slate-800">
        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Nhịp 5 phút gần nhất</span>
        <div className="grid grid-cols-2 gap-2 rounded-xl border border-slate-100 bg-slate-50 p-2.5 text-center dark:border-slate-800 dark:bg-slate-900/60">
          <div><span className="text-xs font-medium text-slate-500 dark:text-slate-400">Tốc độ (5m)</span><div className="mt-0.5 font-mono text-sm font-bold text-slate-900 dark:text-white">{rpm5m} req/m</div></div>
          <div><span className="text-xs font-medium text-slate-500 dark:text-slate-400">Độ trễ P95 (5m)</span><div className="mt-0.5 font-mono text-sm font-bold text-sky-700 dark:text-sky-400">{p95} ms</div></div>
        </div>
      </div>
    </section>
  );
}
