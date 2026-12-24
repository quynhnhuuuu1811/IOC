import { useId } from 'react';
import { Area, Bar, BarChart, CartesianGrid, Cell, Line, ComposedChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

const nf = new Intl.NumberFormat('vi-VN');
const TICK = { fontSize: 13, fill: 'var(--ioc-chart-tick)' };
const TIP = { contentStyle: { background: 'var(--ioc-panel)', border: '1px solid var(--ioc-border2)', borderRadius: 12, fontSize: 13, color: 'var(--ioc-text)' }, itemStyle: { color: 'var(--ioc-text)', padding: 0 }, labelStyle: { color: 'var(--ioc-muted)' } };
/** Thang xanh thương hiệu, đậm đến nhạt, kèm cam và xám để tách các phần cuối. */
export const SERIES = ['var(--ioc-accent)', 'color-mix(in srgb, var(--ioc-accent) 60%, var(--ioc-panel))', 'var(--ioc-badge-warn)', 'color-mix(in srgb, var(--ioc-accent) 35%, var(--ioc-panel))', 'var(--ioc-okdev)', 'var(--ioc-cat-environment)', 'var(--ioc-border2)'];

export function Legend({ items }) {
  return (
    <ul className="m-0 flex list-none flex-wrap gap-x-4 gap-y-1 p-0 text-sm text-ioc-muted">
      {items.map(([name, color, dashed]) => (
        <li key={name} className="flex items-center gap-1.5">
          {dashed ? <span className="w-4 border-t-2 border-dashed" style={{ borderColor: color }} aria-hidden /> : <span className="h-2.5 w-2.5 rounded-full" style={{ background: color }} aria-hidden />}{name}
        </li>
      ))}
    </ul>
  );
}
export const COMPARE_LEGEND = [['Hôm nay', 'var(--ioc-accent)'], ['Hôm qua', 'var(--ioc-chart-avg)', true]];

/** Hôm nay (vùng tô) so với hôm qua (nét đứt). rows: { h, today, prev } */
export function CompareArea({ rows, height = 260 }) {
  const id = useId().replace(/:/g, '');
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={rows} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
          <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--ioc-accent)" stopOpacity={0.28} /><stop offset="1" stopColor="var(--ioc-accent)" stopOpacity={0.02} /></linearGradient></defs>
          <CartesianGrid vertical={false} stroke="var(--ioc-chart-grid)" />
          <XAxis dataKey="h" tick={TICK} axisLine={false} tickLine={false} dy={6} minTickGap={16} />
          <YAxis width={48} tick={TICK} axisLine={false} tickLine={false} tickFormatter={(v) => nf.format(v)} allowDecimals={false} />
          <Tooltip {...TIP} formatter={(v, n) => [nf.format(v), n]} cursor={{ stroke: 'var(--ioc-border2)' }} />
          <Area type="monotone" name="Hôm nay" dataKey="today" stroke="var(--ioc-accent)" strokeWidth={2.5} fill={`url(#${id})`} activeDot={{ r: 5 }} isAnimationActive={false} />
          <Line type="monotone" name="Hôm qua" dataKey="prev" stroke="var(--ioc-chart-avg)" strokeWidth={1.75} strokeDasharray="5 5" dot={false} isAnimationActive={false} />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

export const DAY_LEGEND = [['Đã xử lý', 'var(--ioc-accent)'], ['Còn mở', 'var(--ioc-badge-warn)']];
/** Cảnh báo theo ngày, chồng đã xử lý và còn mở. */
export function DayBars({ rows, height = 240 }) {
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--ioc-chart-grid)" />
          <XAxis dataKey="day" tick={TICK} axisLine={false} tickLine={false} dy={6} />
          <YAxis width={40} tick={TICK} axisLine={false} tickLine={false} allowDecimals={false} />
          <Tooltip {...TIP} cursor={{ fill: 'var(--ioc-accent-bg)' }} />
          <Bar name="Đã xử lý" dataKey="closed" stackId="a" fill="var(--ioc-accent)" maxBarSize={38} isAnimationActive={false}>
            {rows.map((x) => <Cell key={x.day} radius={x.open ? 0 : [10, 10, 0, 0]} />)}
          </Bar>
          <Bar name="Còn mở" dataKey="open" stackId="a" fill="var(--ioc-badge-warn)" radius={[10, 10, 0, 0]} maxBarSize={38} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Vòng tỉ lệ có số ở giữa. rows: { name, value, color } */
export function Ring({ rows, center, caption, size = 190 }) {
  const shown = rows.filter((x) => x.value > 0);
  return (
    <div className="relative mx-auto" style={{ width: size, height: size }} role="img" aria-label={rows.map((x) => `${x.name}: ${x.value}`).join(', ')}>
      <PieChart width={size} height={size}>
        <Pie data={shown} dataKey="value" cx="50%" cy="50%" innerRadius={size / 2 - 20} outerRadius={size / 2 - 3} startAngle={90} endAngle={-270} paddingAngle={shown.length > 1 ? 4 : 0} cornerRadius={9} stroke="none" isAnimationActive={false}>
          {shown.map((x) => <Cell key={x.name} fill={x.color} />)}
        </Pie>
      </PieChart>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-[26px] font-semibold leading-8 tabular-nums text-ioc-text">{center}</span>
        <span className="max-w-[110px] text-sm text-ioc-muted">{caption}</span>
      </div>
    </div>
  );
}

export function RingLegend({ rows }) {
  return (
    <ul className="m-0 mt-4 flex list-none flex-col gap-2 p-0">
      {rows.map((x) => (
        <li key={x.name} className="flex items-center gap-2 text-sm text-ioc-text">
          <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: x.color }} aria-hidden />
          <span className="flex-1 truncate">{x.name}</span><span className="font-semibold tabular-nums">{x.value}</span>
        </li>
      ))}
    </ul>
  );
}

export const FLOW_LEGEND = [['Vào', 'var(--ioc-accent)'], ['Ra', SERIES[1]]];
/** Lượt vào và ra theo mốc thời gian. rows: { t, vao, ra } */
export function FlowBars({ rows, height = 280 }) {
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barGap={2} barCategoryGap="28%">
          <CartesianGrid vertical={false} stroke="var(--ioc-chart-grid)" />
          <XAxis dataKey="t" tick={TICK} axisLine={false} tickLine={false} dy={6} minTickGap={12} />
          <YAxis width={56} tick={TICK} axisLine={false} tickLine={false} tickFormatter={(v) => nf.format(v)} />
          <Tooltip {...TIP} formatter={(v, n) => [nf.format(v), n]} cursor={{ fill: 'var(--ioc-accent-bg)' }} />
          <Bar name="Vào" dataKey="vao" fill="var(--ioc-accent)" radius={[6, 6, 0, 0]} maxBarSize={20} isAnimationActive={false} />
          <Bar name="Ra" dataKey="ra" fill={SERIES[1]} radius={[6, 6, 0, 0]} maxBarSize={20} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Danh sách thanh ngang có số. rows: { name, value, text } ; max mặc định là giá trị lớn nhất */
export function Meters({ rows, max }) {
  const top = max ?? Math.max(1, ...rows.map((x) => x.value));
  return (
    <ul className="m-0 flex list-none flex-col gap-3.5 p-0">
      {rows.map((x) => (
        <li key={x.name}>
          <span className="flex justify-between gap-3 text-sm"><span className="text-ioc-text">{x.name}</span><span className="font-semibold tabular-nums text-ioc-text">{x.text ?? nf.format(x.value)}</span></span>
          <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-ioc-accent-bg" aria-hidden><span className="block h-full rounded-full" style={{ width: `${(x.value / top) * 100}%`, background: x.color ?? 'var(--ioc-accent)' }} /></span>
        </li>
      ))}
    </ul>
  );
}

/** Cột nhiều loại. series: [{ key, name, color }] ; `stack` chồng các loại lên nhau. */
export function SeriesBars({ rows, series, stack = true, height = 300 }) {
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barGap={2} barCategoryGap="28%">
          <CartesianGrid vertical={false} stroke="var(--ioc-chart-grid)" />
          <XAxis dataKey="t" tick={TICK} axisLine={false} tickLine={false} dy={6} minTickGap={12} />
          <YAxis width={52} tick={TICK} axisLine={false} tickLine={false} allowDecimals={false} tickFormatter={(v) => nf.format(v)} />
          <Tooltip {...TIP} formatter={(v, n) => [nf.format(v), n]} cursor={{ fill: 'var(--ioc-accent-bg)' }} />
          {series.map((x) => <Bar key={x.key} name={x.name} dataKey={x.key} stackId={stack ? 'a' : undefined} fill={x.color} radius={stack ? 0 : [6, 6, 0, 0]} maxBarSize={stack ? 34 : 20} isAnimationActive={false} />)}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
