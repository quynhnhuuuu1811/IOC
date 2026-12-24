// Biểu đồ màn Quản lý lưu trữ — đồng nhất design system với Dashboard (màu thương hiệu, tabular-nums, legend rõ ràng).
import { memo, useMemo, useState } from 'react';
import {
  Area, AreaChart, CartesianGrid, Cell, Pie, PieChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';

const TOOLTIP = {
  contentStyle: {
    backgroundColor: 'rgba(15, 23, 42, 0.94)',
    border: '1px solid rgba(51, 65, 85, 0.85)',
    borderRadius: '10px',
    padding: '8px 12px',
    boxShadow: '0 8px 24px -6px rgba(15, 23, 42, 0.4)',
  },
  itemStyle: { color: '#e2e8f0', fontSize: '12px', fontWeight: 500 },
  labelStyle: { color: '#ffffff', fontWeight: 700, fontSize: '12px', marginBottom: '4px' },
};
const TICK = { fill: '#64748b', fontSize: 10, fontWeight: 500 };

const DEFAULT_BREAKDOWN = [
  { name: 'Bản ghi Camera', size_gb: 0, color: '#0284c7' },
  { name: 'Cơ sở dữ liệu VMS', size_gb: 0, color: '#0f8540' },
  { name: 'Hệ điều hành & Khác', size_gb: 0, color: '#f59e0b' },
  { name: 'Dung lượng trống', size_gb: 0, color: '#94a3b8' },
];

export function fmtCapacity(gb) {
  const n = Number(gb) || 0;
  if (n >= 1000) return `${(n / 1000).toFixed(1)} TB`;
  if (n >= 100) return `${Math.round(n)} GB`;
  return `${Number(n.toFixed(1))} GB`;
}

export const AllocationDonut = memo(function AllocationDonut({ data }) {
  const [hoverIdx, setHoverIdx] = useState(null);
  const rows = data?.breakdown?.length ? data.breakdown : DEFAULT_BREAKDOWN;
  const total = data?.total_gb || rows.reduce((s, r) => s + (Number(r.size_gb) || 0), 0);
  const active = hoverIdx != null ? rows[hoverIdx] : null;
  const activePct = active && total > 0 ? Math.round((active.size_gb / total) * 100) : null;

  return (
    <div className="w-full flex flex-col items-center gap-2.5">
      <div className="w-full h-[184px] relative flex items-center justify-center">
        <ResponsiveContainer width="100%" height={184}>
          <PieChart>
            <Pie
              data={rows}
              cx="50%"
              cy="50%"
              innerRadius={56}
              outerRadius={78}
              paddingAngle={3}
              cornerRadius={4}
              dataKey="size_gb"
              isAnimationActive={false}
              onMouseEnter={(_, idx) => setHoverIdx(idx)}
              onMouseLeave={() => setHoverIdx(null)}
            >
              {rows.map((r, i) => (
                <Cell
                  key={`cell-${i}`}
                  fill={r.color}
                  stroke="none"
                  opacity={hoverIdx == null || hoverIdx === i ? 1 : 0.45}
                />
              ))}
            </Pie>
            <Tooltip
              isAnimationActive={false}
              contentStyle={TOOLTIP.contentStyle}
              itemStyle={TOOLTIP.itemStyle}
              formatter={(v, name) => [`${fmtCapacity(v)} (${total > 0 ? ((v / total) * 100).toFixed(1) : 0}%)`, name]}
            />
          </PieChart>
        </ResponsiveContainer>
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none px-4 text-center">
          <span className="text-lg font-bold font-mono tabular-nums tracking-tight text-slate-900 dark:text-white leading-none">
            {active ? `${activePct}%` : fmtCapacity(total)}
          </span>
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mt-1 truncate max-w-[100px]">
            {active ? active.name : 'Tổng ổ đĩa'}
          </span>
        </div>
      </div>

      {/* Legend đồng nhất với donut Sức khỏe hệ thống */}
      <div className="grid grid-cols-2 gap-1.5 w-full pt-1">
        {rows.map((r, i) => {
          const pct = total > 0 ? ((r.size_gb / total) * 100).toFixed(1) : '0.0';
          return (
            <button
              key={r.name}
              type="button"
              onMouseEnter={() => setHoverIdx(i)}
              onMouseLeave={() => setHoverIdx(null)}
              className={`flex items-center justify-between gap-1.5 px-2 py-1 rounded-lg border text-left transition-colors cursor-pointer ${
                hoverIdx === i
                  ? 'bg-slate-100/90 dark:bg-slate-800 border-slate-300/80 dark:border-slate-700'
                  : 'bg-slate-50/70 dark:bg-slate-800/40 border-slate-200/60 dark:border-slate-800 hover:bg-slate-100/70 dark:hover:bg-slate-800/70'
              }`}
            >
              <span className="inline-flex items-center gap-1.5 min-w-0">
                <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: r.color }} aria-hidden />
                <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300 truncate">{r.name}</span>
              </span>
              <span className="text-[11px] font-mono tabular-nums font-bold text-slate-800 dark:text-slate-100 shrink-0">
                {pct}%
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
});

function toHourly(list) {
  const m = new Map();
  if (Array.isArray(list)) {
    for (const it of list) {
      if (!it || typeof it !== 'object') continue;
      const h = Number(it.hour);
      if (!Number.isInteger(h) || h < 0 || h > 23) continue;
      const mb = Number(it.mb);
      if (!Number.isFinite(mb) || mb <= 0) continue;
      m.set(h, Number(((m.get(h) || 0) + mb).toFixed(2)));
    }
  }
  return Array.from({ length: 24 }, (_, h) => ({ hourNum: h, hour: `${String(h).padStart(2, '0')}:00`, bandwidth: m.get(h) || 0 }));
}
function niceMax(v) {
  if (!Number.isFinite(v) || v <= 0) return 100;
  const r = v * 1.15;
  if (r <= 10) return Math.max(4, Math.ceil(r / 4) * 4);
  if (r <= 100) return Math.ceil(r / 20) * 20;
  if (r <= 1000) return Math.ceil(r / 200) * 200;
  if (r < 2048) return Math.ceil(r / 400) * 400;
  return Math.ceil(r / 1024) * 1024;
}
function axisMb(v, max) {
  const n = Number(v) || 0;
  if (n <= 0) return '0';
  if (max >= 2048) { const g = n / 1024; return `${Number.isInteger(g) ? g : g.toFixed(1)} GB`; }
  return `${Math.round(n)} MB`;
}
function hourRange(label) {
  const h = Number.parseInt(String(label), 10);
  if (!Number.isInteger(h) || h < 0 || h > 23) return String(label || '');
  return `${String(h).padStart(2, '0')}:00 – ${String((h + 1) % 24).padStart(2, '0')}:00`;
}
function mbText(v) {
  const n = Number(v);
  const mb = Number.isFinite(n) && n > 0 ? n : 0;
  const gb = (mb / 1024).toFixed(2);
  return mb >= 1024 ? `${gb} GB (${mb.toFixed(0)} MB)` : `${mb.toFixed(1)} MB (${gb} GB)`;
}

export const Bandwidth24h = memo(function Bandwidth24h({ data }) {
  const hourly = data?.hourly_data;
  const rows = useMemo(() => toHourly(hourly), [hourly]);
  const max = niceMax(rows.reduce((a, r) => Math.max(a, r.bandwidth), 0));
  return (
    <ResponsiveContainer width="100%" height={240}>
      <AreaChart data={rows} margin={{ top: 10, right: 12, left: -4, bottom: 0 }}>
        <defs>
          <linearGradient id="colorBandwidth" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#0284c7" stopOpacity={0.28} />
            <stop offset="95%" stopColor="#0284c7" stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.2)" vertical={false} />
        <XAxis dataKey="hour" tick={TICK} tickLine={false} axisLine={false} interval={3} />
        <YAxis width={54} tick={TICK} tickLine={false} axisLine={false} tickFormatter={(v) => axisMb(v, max)} domain={[0, max]} tickCount={5} />
        <Tooltip isAnimationActive={false} {...TOOLTIP} labelFormatter={hourRange} formatter={(v) => [mbText(v), 'Lưu lượng ghi']} />
        <Area
          type="monotone"
          dataKey="bandwidth"
          stroke="#0284c7"
          strokeWidth={2.25}
          fillOpacity={1}
          fill="url(#colorBandwidth)"
          activeDot={{ r: 4, fill: '#0284c7', stroke: '#ffffff', strokeWidth: 2 }}
          isAnimationActive={false}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
});

const WEEKDAYS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

export const Forecast7d = memo(function Forecast7d({ data }) {
  const rows = useMemo(() => {
    if (!data) return [];
    const now = new Date();
    const cur = data.current_usage_gb ?? 0;
    const cap = data.total_capacity_gb ?? 0;
    const daily = data.daily_bandwidth_gb ?? 0;
    const out = [{ name: 'Hôm nay', usage: cur, limit: cap, isCurrent: true }];
    (data.forecast_days || []).forEach((d, i) => {
      const dt = new Date(now);
      dt.setDate(dt.getDate() + (i + 1));
      out.push({
        name: `${WEEKDAYS[dt.getDay()]} ${dt.getDate()}/${dt.getMonth() + 1}`,
        usage: daily > 0 ? Number((cur + daily * (i + 1)).toFixed(1)) : d.projected_usage_gb,
        limit: cap,
        isCurrent: false,
      });
    });
    return out;
  }, [data]);
  const cap = data?.total_capacity_gb || 300;
  const max = Math.max(Math.ceil((cap * 1.12) / 100) * 100, 100);
  return (
    <ResponsiveContainer width="100%" height={240}>
      <AreaChart data={rows} margin={{ top: 14, right: 12, left: -4, bottom: 0 }}>
        <defs>
          <linearGradient id="colorForecast" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.28} />
            <stop offset="95%" stopColor="#f59e0b" stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.2)" vertical={false} />
        <XAxis dataKey="name" tick={TICK} tickLine={false} axisLine={false} />
        <YAxis width={54} tick={TICK} tickLine={false} axisLine={false} tickFormatter={(v) => fmtCapacity(v)} domain={[0, max]} tickCount={5} />
        <Tooltip isAnimationActive={false} {...TOOLTIP} formatter={(v) => [fmtCapacity(v), 'Dung lượng dự kiến']} />
        {cap > 0 && (
          <ReferenceLine
            y={cap}
            stroke="#ef4444"
            strokeWidth={1.5}
            strokeDasharray="4 4"
            label={{ value: `Giới hạn ${fmtCapacity(cap)}`, position: 'insideTopRight', fill: '#ef4444', fontSize: 10, fontWeight: 700 }}
          />
        )}
        <Area
          type="monotone"
          dataKey="usage"
          name="usage"
          stroke="#f59e0b"
          strokeWidth={2.25}
          fillOpacity={1}
          fill="url(#colorForecast)"
          dot={{ r: 3, fill: '#f59e0b', strokeWidth: 0 }}
          activeDot={{ r: 4.5, fill: '#f59e0b', stroke: '#ffffff', strokeWidth: 2 }}
          isAnimationActive={false}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
});
