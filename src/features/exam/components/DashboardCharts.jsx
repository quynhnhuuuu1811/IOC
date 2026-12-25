import { Area, AreaChart, ResponsiveContainer } from 'recharts';
import clsx from 'clsx';

const R = 46;
const C = 2 * Math.PI * R;

const SEG_META = {
  online: { stroke: '#10b981', glow: 'rgba(16,185,129,0.32)', label: 'Hoạt động', text: 'text-emerald-600 dark:text-emerald-400' },
  offline: { stroke: '#f43f5e', glow: 'rgba(244,63,94,0.32)', label: 'Mất kết nối', text: 'text-rose-600 dark:text-rose-400' },
};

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

/**
 * Biểu đồ donut SVG đồng bộ 1:1 với HealthDonut của Demo ATIN HCM:
 * nét mảnh bo tròn sắc nét, chữ trung tâm cân đối thoáng lề, hỗ trợ hover từng trạng thái.
 */
export function CameraDonut({ counts, percent, hover = null, onHover }) {
  const total = Object.values(counts).reduce((s, n) => s + n, 0);
  const segs = Object.entries(counts)
    .filter(([, n]) => n > 0)
    .map(([key, count]) => ({ key, count, pct: total ? (count / total) * 100 : 0, ...SEG_META[key] }));

  const lens = segs.map((s) => (Math.min(100, Math.max(0, s.pct)) / 100) * C);
  const gap = segs.length > 1 ? Math.min(10, Math.min(...lens) * 0.4) : 0;
  let acc = 0;
  const arcs = segs.map((s, i) => {
    const raw = lens[i];
    const arc = { ...s, raw, len: segs.length > 1 ? Math.max(raw - gap, 2) : C, offset: segs.length > 1 ? -(acc + gap / 2) : 0, hitOffset: segs.length > 1 ? -acc : 0 };
    acc += raw;
    return arc;
  });

  const cur = hover && counts[hover] > 0 ? hover : total > 0 ? 'online' : null;
  const displayPct = !total ? 0 : cur === 'offline' ? Math.round((counts.offline * 100) / total) : percent;
  const meta = cur ? SEG_META[cur] : { label: 'Chưa có', text: 'text-slate-500 dark:text-slate-400' };

  return (
    <div className="relative mx-auto my-2 flex h-[clamp(7.75rem,15dvh,11rem)] w-[clamp(7.75rem,15dvh,11rem)] shrink-0 items-center justify-center">
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90 overflow-visible" aria-hidden="true">
        <circle className="stroke-slate-100 dark:stroke-slate-800" cx="60" cy="60" r={R} fill="none" strokeWidth="7.5" />
        {arcs.map((a) => {
          const active = hover === a.key;
          return (
            <circle key={a.key} cx="60" cy="60" r={R} fill="none" stroke={a.stroke} strokeWidth={active ? 9 : 7.5} strokeLinecap="round"
              strokeDasharray={`${a.len.toFixed(2)} ${C.toFixed(2)}`} strokeDashoffset={a.offset.toFixed(2)}
              style={{
                pointerEvents: 'none', transformBox: 'view-box', transformOrigin: '60px 60px',
                transition: 'transform .2s cubic-bezier(.22,1,.36,1), stroke-width .2s ease, filter .2s ease, opacity .2s ease',
                transform: active ? 'scale(1.05)' : undefined,
                filter: active ? `drop-shadow(0 2px 5px ${a.glow})` : undefined,
                opacity: hover && !active ? 0.35 : 1,
              }} />
          );
        })}
        {onHover && arcs.map((a) => (
          <circle key={`hit-${a.key}`} className="cursor-pointer" cx="60" cy="60" r={R} fill="none" stroke="transparent" strokeWidth="22" pointerEvents="stroke"
            strokeDasharray={`${a.raw.toFixed(2)} ${C.toFixed(2)}`} strokeDashoffset={a.hitOffset.toFixed(2)}
            onMouseEnter={() => onHover(a.key)} onMouseLeave={() => onHover(null)} />
        ))}
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-3 text-center">
        <span className="font-mono text-lg font-bold leading-none tracking-tight tabular-nums text-slate-900 dark:text-ioc-text">{displayPct}%</span>
        <span className={clsx('mt-1 text-[0.6rem] font-bold uppercase leading-none tracking-[0.06em] transition-colors', meta.text)}>{meta.label}</span>
      </div>
    </div>
  );
}
