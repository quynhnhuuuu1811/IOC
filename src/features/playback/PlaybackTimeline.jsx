// Thanh timeline 24h của trang Phát lại (bản gốc: VideoTimeline trong chunk Playback):
// thước giờ vẽ bằng canvas, dải bản ghi xanh, kim phát đỏ, thẻ xem trước giờ khi rê chuột,
// cuộn chuột để phóng to/thu nhỏ, kéo trong đoạn ghi để bôi vùng xuất clip, thanh cuộn vùng nhìn bên dưới.
import { useCallback, useEffect, useRef, useState } from 'react';

const DAY = 86400;
const MIN_PPS = 0.005;
const MAX_PPS = 65;

const pad2 = (n) => String(n).padStart(2, '0');
export function fmtClock(sec, withSeconds = true) {
  const n = Math.max(0, Math.floor(sec)) % DAY;
  const h = pad2(Math.floor(n / 3600));
  const m = pad2(Math.floor((n % 3600) / 60));
  return withSeconds ? `${h}:${m}:${pad2(n % 60)}` : `${h}:${m}`;
}

const clampStart = (start, dur, total = DAY, maxAllowed = DAY) => {
  const lim = Math.min(total, maxAllowed ?? total);
  return Math.max(0, Math.min(Math.max(0, lim - dur), start));
};
const xToTime = (x, start, pps) => start + x / pps;

function buildTicks(start, dur, width, maxAllowed = DAY) {
  if (width <= 0) return [];
  const pps = width / dur;
  const steps = [
    { major: 0.1, minor: 0.02, fmt: 'ms' }, { major: 0.5, minor: 0.1, fmt: 'ms' },
    { major: 1, minor: 0.2, fmt: 'sec' }, { major: 5, minor: 1, fmt: 'sec' }, { major: 10, minor: 2, fmt: 'sec' },
    { major: 30, minor: 5, fmt: 'sec' }, { major: 60, minor: 10, fmt: 'min' }, { major: 300, minor: 60, fmt: 'min' },
    { major: 600, minor: 120, fmt: 'min' }, { major: 1800, minor: 300, fmt: 'min' }, { major: 3600, minor: 600, fmt: 'hour' },
    { major: 7200, minor: 1800, fmt: 'hour' }, { major: 14400, minor: 3600, fmt: 'hour' }, { major: 28800, minor: 7200, fmt: 'hour' },
  ];
  const step = steps.find((s) => s.major * pps >= 65) ?? steps[steps.length - 1];
  const { major, minor, fmt } = step;
  const out = [];
  const end = Math.min(start + dur, maxAllowed);
  const every = Math.round(major / minor);
  for (let i = Math.floor(start / minor); i <= Math.ceil(end / minor); i += 1) {
    const t = Number((i * minor).toFixed(3));
    if (t < 0 || t > maxAllowed) continue;
    const x = (t - start) * pps;
    if (x < -30 || x > width + 30) continue;
    const isMajor = i % every === 0;
    let label = '';
    if (isMajor) {
      if (fmt === 'ms') label = `${parseFloat(((Math.floor(t) % 60) + (t % 1)).toFixed(3))}s`;
      else label = fmtClock(t, fmt === 'sec');
    }
    out.push({ x, isMajor, label });
  }
  return out;
}

function Ruler({ start, dur, maxAllowed, height = 32 }) {
  const ref = useRef(null);
  const draw = useCallback(() => {
    const cv = ref.current;
    const parent = cv?.parentElement;
    if (!cv || !parent) return;
    const w = parent.clientWidth || 1000;
    const dpr = window.devicePixelRatio || 1;
    if (cv.width !== w * dpr || cv.height !== height * dpr) { cv.width = w * dpr; cv.height = height * dpr; }
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, height);
    ctx.fillStyle = '#EBF0F5';
    ctx.fillRect(0, 0, w, height);
    const pps = w / dur;
    const limX = (maxAllowed - start) * pps;
    if (limX < w) {
      ctx.fillStyle = '#DCE4EC';
      ctx.fillRect(Math.max(0, limX), 0, w - Math.max(0, limX), height);
      if (limX >= 0) { ctx.strokeStyle = '#94A3B8'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(limX, 0); ctx.lineTo(limX, height); ctx.stroke(); }
    }
    ctx.strokeStyle = '#D1DCE5'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, height - 0.5); ctx.lineTo(w, height - 0.5); ctx.stroke();
    ctx.font = '600 11px Inter, sans-serif';
    ctx.textBaseline = 'middle';
    let lastRight = -99999;
    for (const { x, isMajor, label } of buildTicks(start, dur, w, maxAllowed)) {
      if (isMajor) {
        ctx.strokeStyle = '#64748B'; ctx.lineWidth = 1.25; ctx.beginPath(); ctx.moveTo(x, height - 8); ctx.lineTo(x, height - 1); ctx.stroke();
        if (!label) continue;
        const tw = ctx.measureText(label).width;
        let l = x - tw / 2;
        let r = x + tw / 2;
        if (x < 30) { ctx.textAlign = 'left'; l = Math.max(4, x); r = l + tw; }
        else if (x > w - 30) { ctx.textAlign = 'right'; r = Math.min(w - 4, x); l = r - tw; }
        else ctx.textAlign = 'center';
        if (l >= lastRight + 4) {
          ctx.fillStyle = '#1E293B';
          ctx.fillText(label, ctx.textAlign === 'left' ? l : ctx.textAlign === 'right' ? r : x, 12);
          lastRight = r;
        }
      } else {
        ctx.strokeStyle = '#CBD5E1'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, height - 5); ctx.lineTo(x, height - 1); ctx.stroke();
      }
    }
    ctx.restore();
  }, [start, dur, maxAllowed, height]);
  useEffect(() => { draw(); }, [draw]);
  useEffect(() => {
    window.addEventListener('resize', draw);
    return () => window.removeEventListener('resize', draw);
  }, [draw]);
  return <canvas ref={ref} className="w-full pointer-events-none absolute top-0 left-0 z-10" style={{ height: `${height}px` }} />;
}

function SegmentBand({ segments, start, dur, activeBlock }) {
  if (!segments.length) return null;
  return (
    <div className="absolute bottom-0 py-4 left-0 w-full h-[50px] bg-[#F1F5F9] border-t border-[#D1DCE5] pointer-events-none z-20">
      {segments.map((s, i) => {
        const l = ((s.startTime - start) / dur) * 100;
        const r = ((s.endTime - start) / dur) * 100;
        if (r <= 0 || l >= 100) return null;
        const a = Math.max(0, l);
        const b = Math.min(100, r);
        let cls = 'bg-[#10D068]';
        if (s.type === 'motion') cls = 'bg-amber-500';
        if (s.type === 'event') cls = 'bg-rose-500';
        if (activeBlock !== -1 && activeBlock === s.blockIndex) cls += ' bg-[#00E676] shadow-[0_0_10px_rgba(16,208,104,0.8)]';
        return <div key={s.id} className={`absolute top-0 bottom-0 transition-colors ${cls}`} style={{ left: `${a}%`, width: `${Math.max(b - a, 0.02)}%` }} />;
      })}
    </div>
  );
}

function ViewportSlider({ start, dur, total = DAY, maxAllowed = DAY, segments, onChange }) {
  const ref = useRef(null);
  const drag = useRef({ on: false, x0: 0, s0: 0 });
  const left = (start / total) * 100;
  const width = Math.max(2.5, (dur / total) * 100);
  const limPct = (maxAllowed / total) * 100;

  const down = (e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const t = Math.min(((e.clientX - rect.left) / rect.width) * total, maxAllowed);
    let s0 = start;
    if (t < start || t > start + dur) { s0 = clampStart(t - dur / 2, dur, total, maxAllowed); onChange(s0); }
    drag.current = { on: true, x0: e.clientX, s0 };
    el.setPointerCapture(e.pointerId);
  };
  const move = (e) => {
    if (!drag.current.on || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    onChange(clampStart(drag.current.s0 + ((e.clientX - drag.current.x0) / rect.width) * total, dur, total, maxAllowed));
  };
  const up = (e) => {
    drag.current.on = false;
    if (ref.current?.hasPointerCapture(e.pointerId)) ref.current.releasePointerCapture(e.pointerId);
  };

  return (
    <div className="w-full h-5 my-2 bg-[#E2E8F0] border-t border-[#CBD5E1] relative select-none flex items-center px-1">
      <div ref={ref} className="w-full py-2 h-3 bg-[#CBD5E1] rounded-md relative cursor-pointer overflow-hidden touch-none"
        onPointerDown={down} onPointerMove={move} onPointerUp={up}>
        {segments.map((s) => (
          <div key={s.id} className="absolute top-0 bottom-0 bg-[#10D068] pointer-events-none"
            style={{ left: `${(s.startTime / total) * 100}%`, width: `${Math.max(0.1, ((s.endTime - s.startTime) / total) * 100)}%` }} />
        ))}
        {maxAllowed < total && <div className="absolute top-0 bottom-0 bg-slate-400/50 pointer-events-none z-[5] border-l border-slate-500/60" style={{ left: `${limPct}%`, right: 0 }} />}
        <div className="absolute top-0 bottom-0 bg-blue-600 border border-blue-700 rounded-md cursor-grab active:cursor-grabbing shadow-sm flex items-center justify-between px-1 transition-colors hover:bg-blue-500 z-10"
          style={{ left: `${left}%`, width: `${width}%` }}>
          <div className="w-0.5 h-2 bg-white/90 rounded-full" />
          <div className="w-0.5 h-2 bg-white/90 rounded-full" />
        </div>
      </div>
    </div>
  );
}

const findSeg = (t, segs) => segs.find((s) => t >= s.startTime && t <= s.endTime) ?? null;
const clampToSeg = (t, s) => Math.max(s.startTime, Math.min(s.endTime, t));

/**
 * @param currentTime giây trong ngày của kim phát
 * @param onSeek(t) trả về giây đã nhảy tới (hoặc null nếu không nhảy)
 * @param onClipSelect(in, out) vùng clip (giây trong ngày)
 */
export function PlaybackTimeline({ currentTime = 0, maxAllowed = DAY, segments = [], activeBlock = -1, clipIn = null, clipOut = null, onSeek, onClipSelect }) {
  const [view, setView] = useState({ start: 0, dur: DAY });
  const [width, setWidth] = useState(1000);
  const [hover, setHover] = useState(null); // { x, t }
  const containerRef = useRef(null);
  const viewRef = useRef(view);
  const target = useRef({ start: 0, dur: DAY });
  const anim = useRef(null);
  const segsRef = useRef(segments);
  segsRef.current = segments;
  const ptr = useRef({ on: false, x0: 0, anchor: null, seg: null, moved: false, scrub: false });

  const applyView = useCallback((v) => { viewRef.current = v; setView(v); }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;
    const measure = () => setWidth(el.clientWidth || 1000);
    measure();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    ro?.observe(el);
    return () => ro?.disconnect();
  }, []);

  // Cuộn chuột: phóng to/thu nhỏ quanh con trỏ (Shift/ngang: trượt), chuyển động mượt như bản gốc.
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;
    const step = () => {
      const cur = viewRef.current;
      const tg = target.current;
      if (Math.abs(tg.dur - cur.dur) < 1e-3 && Math.abs(tg.start - cur.start) < 1e-3) { applyView({ ...tg }); anim.current = null; return; }
      applyView({ start: cur.start + (tg.start - cur.start) * 0.22, dur: cur.dur + (tg.dur - cur.dur) * 0.22 });
      anim.current = requestAnimationFrame(step);
    };
    const kick = () => { if (!anim.current) anim.current = requestAnimationFrame(step); };
    const onWheel = (e) => {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      const w = rect.width || 1000;
      if (e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
        const d = (e.deltaX || e.deltaY) / (w / target.current.dur);
        target.current = { ...target.current, start: clampStart(target.current.start + d, target.current.dur, DAY, maxAllowed) };
        kick();
        return;
      }
      const cur = viewRef.current;
      let pps = (w / target.current.dur) / (e.deltaY < 0 ? 0.8 : 1.25);
      pps = Math.max(Math.max(MIN_PPS, w / DAY), Math.min(Math.min(MAX_PPS, w / 5), pps));
      const dur = w / pps;
      if (Math.abs(dur - target.current.dur) < 1e-4) return;
      const x = Math.max(0, Math.min(w, e.clientX - rect.left));
      const anchorT = cur.start + x / (w / cur.dur);
      target.current = { dur, start: clampStart(anchorT - x / pps, dur, DAY, maxAllowed) };
      kick();
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => { el.removeEventListener('wheel', onWheel); if (anim.current) cancelAnimationFrame(anim.current); anim.current = null; };
  }, [applyView, maxAllowed]);

  const timeAt = (clientX) => {
    const rect = containerRef.current.getBoundingClientRect();
    const v = viewRef.current;
    return Math.min(maxAllowed, Math.max(0, xToTime(clientX - rect.left, v.start, rect.width / v.dur)));
  };

  const down = (e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const el = containerRef.current;
    if (!el) return;
    const t = timeAt(e.clientX);
    const seg = findSeg(t, segsRef.current);
    ptr.current = { on: true, x0: e.clientX, anchor: seg ? clampToSeg(t, seg) : null, seg, moved: false, scrub: !seg };
    el.setPointerCapture?.(e.pointerId);
  };
  const move = (e) => {
    const p = ptr.current;
    if (!p.on || Math.abs(e.clientX - p.x0) <= 4) return;
    p.moved = true;
    const t = timeAt(e.clientX);
    if (p.seg) {
      const a = p.anchor;
      const b = clampToSeg(t, p.seg);
      onClipSelect?.(Math.min(a, b), Math.max(a, b));
    } else if (p.scrub) {
      onSeek?.(t);
    }
  };
  const up = (e) => {
    const p = ptr.current;
    if (!p.on) return;
    p.on = false;
    const el = containerRef.current;
    if (el?.hasPointerCapture?.(e.pointerId)) el.releasePointerCapture(e.pointerId);
    if (!p.moved && Math.abs(e.clientX - p.x0) <= 4) onSeek?.(timeAt(e.clientX));
    ptr.current = { on: false, x0: 0, anchor: null, seg: null, moved: false, scrub: false };
  };

  const onMouseMove = (e) => {
    const rect = containerRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const v = viewRef.current;
    const t = Math.min(maxAllowed, Math.max(0, xToTime(x, v.start, rect.width / v.dur)));
    setHover({ x: Math.max(4 + 64, Math.min(rect.width - 64 - 4, x)), t });
  };

  const pps = width / view.dur;
  const headX = (currentTime - view.start) * pps;
  const clipDur = clipIn != null && clipOut != null ? Math.round(clipOut - clipIn) : 0;

  return (
    <div className="w-full bg-[#EBF0F5] border-t border-[#CBD5E1] relative select-none flex-shrink-0 flex flex-col overflow-visible px-3">
      <div ref={containerRef} className="w-full h-[92px] relative cursor-pointer overflow-visible touch-none"
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onMouseMove={onMouseMove} onMouseLeave={() => setHover(null)}>
        <div className="w-full h-full absolute top-0 left-0 overflow-hidden pointer-events-none">
          <Ruler start={view.start} dur={view.dur} maxAllowed={maxAllowed} height={32} />
          <SegmentBand segments={segments} start={view.start} dur={view.dur} activeBlock={activeBlock} />
          {clipIn != null && clipOut != null && (
            <div className="absolute bottom-0 h-[50px] border-y-2 border-[#38bdf8] border-x-2 border-[#0284c7] pointer-events-none flex items-center justify-center overflow-visible z-[25]"
              style={{ left: `${(clipIn - view.start) * pps}px`, width: `${Math.max(4, (clipOut - clipIn) * pps)}px`, backgroundColor: 'rgba(2, 132, 199, 0.45)', boxShadow: 'inset 0 0 14px rgba(2, 132, 199, 0.35), 0 0 10px rgba(56, 189, 248, 0.3)' }}>
              <div className="absolute -left-[4px] top-0 bottom-0 w-[8px] bg-[#0284c7] rounded-l-sm flex items-center justify-center shadow-md"><div className="w-[2px] h-5 bg-white/95 rounded-full shadow-xs" /></div>
              <div className="bg-white text-slate-900 border border-slate-300 shadow-xl px-2 py-0.5 rounded font-mono text-[11px] font-extrabold flex items-center gap-1.5 whitespace-nowrap z-30 select-none">
                <span className="w-1.5 h-1.5 rounded-full bg-[#0284c7] animate-pulse" />
                <span>{clipDur >= 60 ? `${clipDur}s (${Math.floor(clipDur / 60)}m${clipDur % 60 > 0 ? ` ${clipDur % 60}s` : ''})` : `${clipDur}s`}</span>
              </div>
              <div className="absolute -right-[4px] top-0 bottom-0 w-[8px] bg-[#0284c7] rounded-r-sm flex items-center justify-center shadow-md"><div className="w-[2px] h-5 bg-white/95 rounded-full shadow-xs" /></div>
            </div>
          )}
        </div>
        {width > 0 && (
          <div className="absolute top-0 bottom-0 flex items-center z-30 pointer-events-none -translate-x-1/2 will-change-[left]" style={{ left: `${headX}px` }}>
            <div className="w-[2px] h-full bg-white shadow-xs" />
            <div className="w-[2px] h-full bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.9)]" />
          </div>
        )}
        {hover && (
          <div className="timeline-preview-card absolute -top-[64px] bg-white border-2 border-[#94A3B8] rounded-2xl p-2.5 shadow-2xl z-50 pointer-events-none flex flex-col items-center justify-center -translate-x-1/2 whitespace-nowrap overflow-visible"
            style={{ left: `${hover.x}px` }}>
            <div className="preview-time text-[17px] font-mono font-bold tracking-wider text-[#0F172A] bg-[#F1F5F9] px-5 py-3 rounded-xl border border-[#CBD5E1] shadow-xs">{fmtClock(hover.t)}</div>
            <div className="absolute -bottom-[9px] left-1/2 -translate-x-1/2 w-0 h-0 border-l-[9px] border-l-transparent border-r-[9px] border-r-transparent border-t-[9px] border-t-[#94A3B8] pointer-events-none z-50" />
            <div className="absolute -bottom-[7px] left-1/2 -translate-x-1/2 w-0 h-0 border-l-[7px] border-l-transparent border-r-[7px] border-r-transparent border-t-[7px] border-t-white pointer-events-none z-50" />
          </div>
        )}
      </div>
      <ViewportSlider start={view.start} dur={view.dur} maxAllowed={maxAllowed} segments={segments}
        onChange={(s) => { target.current = { ...target.current, start: s }; applyView({ ...viewRef.current, start: s }); }} />
    </div>
  );
}
