// Biểu đồ màn Quản lý lưu trữ — đồng nhất design system với Dashboard (màu thương hiệu, tabular-nums, legend rõ ràng).
import { memo, useMemo } from 'react';
import {
  Area, AreaChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { DonutChart } from '@/components/ui/DonutChart';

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

const SHORT_LABEL = {
  'Bản ghi Camera': 'BẢN GHI',
  'Cơ sở dữ liệu VMS': 'CSDL VMS',
  'Hệ điều hành & Khác': 'HỆ THỐNG',
  'Dung lượng trống': 'CÒN TRỐNG',
};

export const AllocationDonut = memo(function AllocationDonut({ data }) {
  const rows = data?.breakdown?.length ? data.breakdown : DEFAULT_BREAKDOWN;
  const items = useMemo(
    () => rows.map((r) => ({ key: r.name, name: r.name, short: SHORT_LABEL[r.name] || r.name, value: r.size_gb, color: r.color })),
    [rows],
  );
  return <DonutChart items={items} formatValue={fmtCapacity} size={132} layout="column" />;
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
