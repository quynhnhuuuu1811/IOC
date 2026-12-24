// Biểu đồ Donut chuẩn dùng chung toàn hệ thống — đồng nhất 1:1 với Donut Sức khỏe Hệ thống trên Dashboard:
// Cung tròn SVG bo đầu (strokeLinecap="round"), hover/focus cung hoặc chú giải phóng to mượt scale(1.07)
// + đổ bóng màu + làm mờ 0.35 các cung khác + cập nhật ngay % và giá trị ở tâm vòng.
import { memo, useMemo, useState } from 'react';

const R = 46;
const LEN = 2 * Math.PI * R;

function percents(values) {
  const total = values.reduce((a, b) => a + b, 0);
  if (!total) return values.map(() => 0);
  const raw = values.map((v) => (v / total) * 100);
  const out = raw.map(Math.floor);
  const order = raw.map((v, i) => [v - out[i], i]).sort((a, b) => b[0] - a[0]);
  for (let i = 0, left = 100 - out.reduce((a, b) => a + b, 0); i < left; i += 1) out[order[i][1]] += 1;
  return out;
}

/**
 * @param {Array<{ key?: string, name: string, short?: string, value: number, color: string, icon?: any }>} items
 * @param {(v: number) => string} [formatValue] - Định dạng số hiển thị (vd. "4.6 TB" hoặc "15")
 * @param {number} [size] - Kích thước đường kính vòng donut (px), mặc định 132
 * @param {'column' | 'row'} [layout] - 'column': legend bên dưới (Storage/Dashboard); 'row': danh sách bên phải (Report/Stats)
 * @param {string} [unit] - Đơn vị nhỏ hiển thị ở tâm nếu không có formatValue
 */
export const DonutChart = memo(function DonutChart({
  items = [],
  formatValue = (v) => Number(v || 0).toLocaleString('vi-VN'),
  size = 132,
  layout = 'column',
  emptyText = 'Chưa có dữ liệu',
}) {
  const [hoverIdx, setHoverIdx] = useState(null);
  const values = items.map((r) => Math.max(0, Number(r.value) || 0));
  const sum = values.reduce((a, b) => a + b, 0);
  const pcts = useMemo(() => percents(values), [items]); // eslint-disable-line react-hooks/exhaustive-deps

  const mainIdx = useMemo(() => {
    let best = 0;
    for (let i = 1; i < values.length; i += 1) if (values[i] > values[best]) best = i;
    return best;
  }, [items]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!items.length || sum <= 0) {
    return <div className="py-10 text-center text-xs font-medium text-slate-400 dark:text-slate-500">{emptyText}</div>;
  }

  const curIdx = hoverIdx ?? mainIdx;
  const curItem = items[curIdx] || items[0];
  const curPct = pcts[curIdx] ?? 0;
  const isHovering = hoverIdx !== null;

  const nonZero = items.map((r, i) => ({ ...r, idx: i, val: values[i] })).filter((r) => r.val > 0);
  const rawLens = nonZero.map((r) => (r.val / sum) * LEN);
  const gap = nonZero.length > 1 ? Math.min(10, Math.min(...rawLens) * 0.4) : 0;
  let at = 0;
  const arcs = nonZero.map((r, i) => {
    const raw = rawLens[i];
    const len = nonZero.length > 1 ? Math.max(raw - gap, 2) : LEN;
    const off = nonZero.length > 1 ? -(at + gap / 2) : 0;
    const hit = -at;
    at += raw;
    return { ...r, raw, len, off, hit };
  });

  const ring = (
    <div
      role="img"
      aria-label={items.map((r, i) => `${r.name} ${pcts[i]}%`).join(', ')}
      style={{ width: size, height: size }}
      className="relative flex items-center justify-center shrink-0"
    >
      <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible -rotate-90" aria-hidden="true">
        <circle className="stroke-slate-100 dark:stroke-slate-800" cx="60" cy="60" r={R} fill="none" strokeWidth="8.5" />
        {arcs.map((a) => {
          const active = hoverIdx === a.idx;
          return (
            <circle
              key={a.key || a.name}
              cx="60"
              cy="60"
              r={R}
              fill="none"
              stroke={a.color}
              strokeWidth={active ? 10 : 8.5}
              strokeLinecap="round"
              strokeDasharray={`${a.len.toFixed(2)} ${LEN.toFixed(2)}`}
              strokeDashoffset={a.off.toFixed(2)}
              style={{
                pointerEvents: 'none',
                transformBox: 'view-box',
                transformOrigin: '60px 60px',
                transform: active ? 'scale(1.07)' : 'scale(1)',
                opacity: isHovering && !active ? 0.35 : 1,
                filter: active ? `drop-shadow(0 3px 6px ${a.color}59)` : 'none',
                transition: 'transform .22s cubic-bezier(.22,1,.36,1), stroke-width .22s ease, filter .22s ease, opacity .2s ease, stroke-dasharray .5s ease, stroke-dashoffset .5s ease',
              }}
            />
          );
        })}
        {arcs.map((a) => (
          <circle
            key={`hit-${a.key || a.name}`}
            className="cursor-pointer"
            cx="60"
            cy="60"
            r={R}
            fill="none"
            stroke="transparent"
            strokeWidth="26"
            pointerEvents="stroke"
            strokeDasharray={`${a.raw.toFixed(2)} ${LEN.toFixed(2)}`}
            strokeDashoffset={a.hit.toFixed(2)}
            onMouseEnter={() => setHoverIdx(a.idx)}
            onMouseLeave={() => setHoverIdx(null)}
          />
        ))}
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-3">
        <span className="text-lg font-bold tracking-tight text-slate-900 dark:text-white font-mono tabular-nums leading-none">
          {curPct}%
        </span>
        <span
          className="text-[10px] font-bold uppercase tracking-wider mt-1 leading-none transition-colors truncate max-w-[84px]"
          style={{ color: curItem?.color || '#64748b' }}
        >
          {curItem?.short || curItem?.name}
        </span>
        <span className="text-[10px] font-mono tabular-nums font-medium text-slate-400 dark:text-slate-500 mt-1 leading-none">
          {formatValue(curItem?.value ?? sum)}
        </span>
      </div>
    </div>
  );

  if (layout === 'row') {
    return (
      <div className="w-full flex flex-col sm:flex-row items-center gap-5">
        {ring}
        <div className="flex-1 w-full flex flex-col gap-2 min-w-0">
          {items.map((r, i) => {
            const Icon = r.icon;
            const on = hoverIdx === i;
            return (
              <button
                key={r.key || r.name}
                type="button"
                onMouseEnter={() => values[i] > 0 && setHoverIdx(i)}
                onMouseLeave={() => setHoverIdx(null)}
                onFocus={() => values[i] > 0 && setHoverIdx(i)}
                onBlur={() => setHoverIdx(null)}
                className={`w-full px-3 py-2 rounded-xl border flex items-center gap-2.5 text-left transition-colors cursor-pointer ${
                  on
                    ? 'bg-slate-100/90 dark:bg-slate-800 border-slate-300/80 dark:border-slate-700'
                    : 'bg-slate-50/70 dark:bg-ioc-panel2 border-slate-200/60 dark:border-ioc-border hover:bg-slate-100/70 dark:hover:bg-slate-800/70'
                }`}
              >
                {Icon ? (
                  <span className="w-7 h-7 flex items-center justify-center rounded-lg shrink-0" style={{ backgroundColor: `${r.color}15`, color: r.color }}>
                    <Icon size={14} aria-hidden />
                  </span>
                ) : (
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: r.color }} aria-hidden />
                )}
                <span className="flex-1 min-w-0 text-xs font-semibold text-slate-800 dark:text-ioc-text truncate">{r.name}</span>
                <span className="font-mono tabular-nums text-xs font-bold text-slate-900 dark:text-white shrink-0">
                  {formatValue(r.value)}
                </span>
                <span className="font-mono tabular-nums text-[11px] font-semibold px-1.5 py-0.5 rounded-md bg-white dark:bg-ioc-panel border border-slate-200/80 dark:border-ioc-border text-slate-500 dark:text-ioc-muted shrink-0">
                  {pcts[i]}%
                </span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="w-full flex flex-col items-center justify-center gap-3 py-1">
      {ring}
      <div className="flex items-center justify-center flex-wrap gap-x-2 gap-y-1 text-[11px] text-slate-600 dark:text-slate-300">
        {items.map((r, i) => {
          const on = hoverIdx === i;
          return (
            <button
              key={r.key || r.name}
              type="button"
              onMouseEnter={() => values[i] > 0 && setHoverIdx(i)}
              onMouseLeave={() => setHoverIdx(null)}
              onFocus={() => values[i] > 0 && setHoverIdx(i)}
              onBlur={() => setHoverIdx(null)}
              className={`inline-flex items-center gap-1.5 px-1.5 py-0.5 rounded-md transition-colors cursor-pointer ${
                on ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white' : 'hover:bg-slate-100/70 dark:hover:bg-slate-800/70'
              }`}
            >
              <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: r.color }} aria-hidden />
              <span>
                {r.name}: <strong className="font-mono tabular-nums text-slate-900 dark:text-white">{formatValue(r.value)}</strong> ({pcts[i]}%)
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
});
