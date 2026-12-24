import { Area, AreaChart, Cell, Pie, PieChart, ResponsiveContainer } from 'recharts';

const CAMERA_COLOR = { online: '#10b981', offline: '#f43f5e' };

/** Đường cong nhỏ trong thẻ số liệu */
export function Sparkline({ values }) {
  if (values.length < 2 || !values.at(-1)) return null;
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={values.map((value) => ({ value }))} margin={{ top: 2, right: 2, bottom: 1, left: 2 }}>
        <defs><linearGradient id="spark" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#0284c7" stopOpacity={0.22} /><stop offset="100%" stopColor="#0284c7" stopOpacity={0} /></linearGradient></defs>
        <Area dataKey="value" type="monotone" stroke="#0284c7" strokeWidth={1.8} fill="url(#spark)" dot={false} isAnimationActive={false} />
      </AreaChart>
    </ResponsiveContainer>
  );
}

/** Vòng tròn camera theo trạng thái đồng bộ kích thước HealthDonut (112px) của AIOC */
export function CameraDonut({ counts, percent }) {
  const parts = Object.entries(counts).filter(([, n]) => n > 0);
  const ring = { dataKey: 'n', innerRadius: 42, outerRadius: 53, startAngle: 90, endAngle: -270, stroke: 'none', isAnimationActive: false };
  return (
    <div className="relative mx-auto mb-2.5 mt-3 h-[112px] w-[112px] shrink-0">
      <PieChart width={112} height={112} aria-hidden>
        {parts.length < 2
          ? <Pie {...ring} data={[{ n: 1 }]} fill={parts.length ? CAMERA_COLOR[parts[0][0]] : 'rgb(var(--line))'} />
          : <Pie {...ring} data={parts.map(([key, n]) => ({ key, n }))} cornerRadius={5} paddingAngle={3}>{parts.map(([key]) => <Cell key={key} fill={CAMERA_COLOR[key]} />)}</Pie>}
      </PieChart>
      <p className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-mono text-lg font-bold leading-none tracking-tight text-slate-900 dark:text-ioc-text">{percent}%</span>
        <span className="mt-1 text-[0.625rem] font-bold uppercase tracking-wider leading-none text-slate-600 dark:text-ioc-muted">Hoạt động</span>
      </p>
    </div>
  );
}
