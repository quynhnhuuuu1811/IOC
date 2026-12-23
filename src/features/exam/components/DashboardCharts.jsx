import { Area, AreaChart, Cell, Pie, PieChart, ResponsiveContainer } from 'recharts';

const CAMERA_COLOR = { online: '#22c55e', offline: '#ef4444', bao_tri: '#f59e0b' };

/** Đường cong nhỏ trong thẻ số liệu */
export function Sparkline({ values }) {
  if (values.length < 2 || !values.at(-1)) return null;
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={values.map((value) => ({ value }))} margin={{ top: 3, right: 3, bottom: 1, left: 3 }}>
        <defs><linearGradient id="spark" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#2563eb" stopOpacity={0.22} /><stop offset="100%" stopColor="#2563eb" stopOpacity={0} /></linearGradient></defs>
        <Area dataKey="value" type="monotone" stroke="#2563eb" strokeWidth={2} fill="url(#spark)" dot={false} isAnimationActive={false} />
      </AreaChart>
    </ResponsiveContainer>
  );
}

/** Vòng tròn camera theo trạng thái. counts: { online, offline, bao_tri } */
export function CameraDonut({ counts, percent }) {
  const parts = Object.entries(counts).filter(([, n]) => n > 0);
  const ring = { dataKey: 'n', innerRadius: 56, outerRadius: 74, startAngle: 90, endAngle: -270, stroke: 'none', isAnimationActive: false };
  return (
    <div className="relative mx-auto my-3 h-[152px] w-[152px] shrink-0">
      <PieChart width={152} height={152} aria-hidden>
        {parts.length < 2
          ? <Pie {...ring} data={[{ n: 1 }]} fill={parts.length ? CAMERA_COLOR[parts[0][0]] : 'rgb(var(--line))'} />
          : <Pie {...ring} data={parts.map(([key, n]) => ({ key, n }))} cornerRadius={6} paddingAngle={3}>{parts.map(([key]) => <Cell key={key} fill={CAMERA_COLOR[key]} />)}</Pie>}
      </PieChart>
      <p className="absolute inset-0 flex flex-col items-center justify-center"><span className="text-[28px] font-semibold leading-none tracking-tight text-ink">{percent}%</span><span className="mt-1 text-[13px] text-ink-soft">Hoạt động</span></p>
    </div>
  );
}
