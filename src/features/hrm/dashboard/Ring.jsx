// Vòng tròn chia phần "Cơ cấu ngày công" (chuyển từ sectorPath/animateRing của dashboard.html).
import { useEffect, useRef } from 'react';

const RING = { cx: 100, cy: 100, ro: 94, ri: 71, cr: 4, gap: 3.5 };
const TAU = 2 * Math.PI;

// Hình quạt vành khăn từ góc a0 → a1 (0 = 12 giờ, theo chiều kim đồng hồ), thu vào cr để viền cùng màu bo góc.
function sectorPath(a0, a1) {
  const { cx, cy, ro, ri, cr, gap } = RING;
  const o = ro - cr;
  const i = ri + cr;
  const P = (r, t) => `${(cx + r * Math.sin(t)).toFixed(2)} ${(cy - r * Math.cos(t)).toFixed(2)}`;
  if (a1 - a0 <= 1e-6) return '';
  if (a1 - a0 >= TAU - 1e-6) {
    return `M${P(o, 0)}A${o} ${o} 0 1 1 ${P(o, Math.PI)}A${o} ${o} 0 1 1 ${P(o, 0)}ZM${P(i, 0)}A${i} ${i} 0 1 0 ${P(i, Math.PI)}A${i} ${i} 0 1 0 ${P(i, 0)}Z`;
  }
  const io = (gap / 2 + cr) / o;
  const ii = (gap / 2 + cr) / i;
  const o0 = a0 + io, o1 = a1 - io, i0 = a0 + ii, i1 = a1 - ii;
  if (o1 <= o0 || i1 <= i0) { const m = (a0 + a1) / 2; return `M${P(o, m)}L${P(i, m)}`; }
  return `M${P(o, o0)}A${o} ${o} 0 ${o1 - o0 > Math.PI ? 1 : 0} 1 ${P(o, o1)}L${P(i, i1)}A${i} ${i} 0 ${i1 - i0 > Math.PI ? 1 : 0} 0 ${P(i, i0)}Z`;
}

/** Góc của từng phần; phần quá nhỏ được nới tối thiểu (lấy bớt từ phần lớn nhất). */
function targetAngles(groups, tot) {
  const on = groups.filter((g) => g.n > 0);
  const rMid = (RING.ro + RING.ri) / 2;
  const minA = (2 * RING.cr + RING.gap + 3) / rMid;
  const sl = on.map((g) => (on.length > 1 ? Math.max((g.n / tot) * TAU, minA) : TAU));
  if (sl.length) {
    const big = sl.indexOf(Math.max(...sl));
    sl[big] -= sl.reduce((a, b) => a + b, 0) - TAU;
  }
  let a = 0;
  const target = {};
  groups.forEach((g) => {
    const i = on.indexOf(g);
    target[g.k] = i < 0 ? [a, a] : [a, (a += sl[i])];
  });
  return target;
}

export function Ring({ groups, tot, hover, center, ariaLabel }) {
  const paths = useRef({});
  const ang = useRef(null);
  const raf = useRef(0);

  useEffect(() => {
    const target = targetAngles(groups, tot);
    const from = ang.current || Object.fromEntries(Object.keys(target).map((k) => [k, [0, 0]]));
    const draw = (t) => {
      for (const k in target) {
        const el = paths.current[k];
        if (!el) continue;
        const a0 = from[k][0] + (target[k][0] - from[k][0]) * t;
        const a1 = from[k][1] + (target[k][1] - from[k][1]) * t;
        const m = (a0 + a1) / 2;
        el.setAttribute('d', sectorPath(a0, a1));
        el.style.setProperty('--dx', `${(Math.sin(m) * 4).toFixed(2)}px`);
        el.style.setProperty('--dy', `${(-Math.cos(m) * 4).toFixed(2)}px`);
      }
    };
    cancelAnimationFrame(raf.current);
    ang.current = target;
    if (document.hidden || window.matchMedia('(prefers-reduced-motion: reduce)').matches) { draw(1); return undefined; }
    const t0 = performance.now();
    const ease = (x) => 1 - (1 - x) ** 3;
    const step = (now) => {
      const x = Math.min(1, (now - t0) / 650);
      draw(ease(x));
      if (x < 1) raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf.current);
  }, [groups, tot]);

  return (
    <div className="ring">
      <svg viewBox="0 0 200 200" role="img" aria-label={ariaLabel}>
        <defs>
          {groups.map((g) => (
            <linearGradient key={g.k} id={`rg-${g.k}`} gradientUnits="userSpaceOnUse" x1="30" y1="10" x2="170" y2="190" style={{ '--c': g.c }}>
              <stop offset="0" className="gs1" />
              <stop offset="1" className="gs2" />
            </linearGradient>
          ))}
        </defs>
        <circle className="inner" cx="100" cy="100" r={RING.ri - 9} />
        {groups.map((g) => (
          <path
            key={g.k}
            ref={(el) => { paths.current[g.k] = el; }}
            className={`sg${hover ? (hover === g.k ? ' on' : ' dim') : ''}`}
            data-g={g.k}
            fill={`url(#rg-${g.k})`}
            stroke={`url(#rg-${g.k})`}
            strokeWidth={2 * RING.cr}
          />
        ))}
      </svg>
      <div className="ring-c">
        <span>{center.c && <i style={{ background: center.c }} />}{center.label}</span>
        <b className="tnum">{center.v}</b>
        <small className="tnum">{center.sub}</small>
      </div>
    </div>
  );
}
