import { useState } from 'react';
import { Activity, Brain, HardDrive, Power, Wifi, WifiOff } from 'lucide-react';
import { percents, useCenters } from './centers';

const R = 46; const LEN = 2 * Math.PI * R;
const ARC = {
  active: { stroke: 'var(--brand-green, #0f8540)', cls: 'health-donut-arc--online', text: 'text-emerald-600 dark:text-emerald-400', label: 'HOẠT ĐỘNG', legend: 'Đang hoạt động', dot: 'bg-[#0f8540]', id: 'online' },
  off: { stroke: '#94a3b8', cls: 'health-donut-arc--off', text: 'text-slate-600 dark:text-slate-300', label: 'ĐANG TẮT', legend: 'Đang tắt', dot: 'bg-slate-400 dark:bg-slate-500', id: 'off' },
  disconnected: { stroke: 'var(--color-danger, #ef4444)', cls: 'health-donut-arc--offline', text: 'text-rose-600 dark:text-rose-400', label: 'MẤT KẾT NỐI', legend: 'Mất kết nối', dot: 'bg-rose-500', id: 'offline' },
};
const KEYS = Object.keys(ARC);

function Donut({ n, pct, active, onHover }) {
  const main = pct.active >= pct.off && pct.active >= pct.disconnected && n.active ? 'active' : pct.off >= pct.disconnected && n.off ? 'off' : n.disconnected ? 'disconnected' : 'active';
  const cur = active ?? main;
  const parts = KEYS.filter((k) => n[k]); const raw = parts.map((k) => (n[k] / n.total) * LEN);
  const gap = parts.length > 1 ? Math.min(10, Math.min(...raw) * 0.4) : 0;
  let at = 0;
  const arcs = parts.map((k, i) => { const a = { k, raw: raw[i], len: parts.length > 1 ? Math.max(raw[i] - gap, 2) : LEN, off: parts.length > 1 ? -(at + gap / 2) : 0, hit: -at }; at += raw[i]; return a; });
  return (
    <div role="img" aria-label={KEYS.map((k) => `${ARC[k].legend} ${pct[k]}%`).join(', ')} data-testid="system-health-donut" className={`health-donut-ring relative w-28 h-28 flex items-center justify-center shrink-0 ${active ? 'is-hovering' : ''}`}>
      <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible -rotate-90" aria-hidden>
        <circle className="stroke-slate-100 dark:stroke-slate-800" cx="60" cy="60" r={R} fill="none" strokeWidth="8.5" />
        {arcs.map((a) => <circle key={a.k} className={`health-donut-arc ${ARC[a.k].cls} ${active === a.k ? 'is-active' : ''}`} cx="60" cy="60" r={R} fill="none" stroke={ARC[a.k].stroke} strokeWidth="8.5" strokeLinecap="round" strokeDasharray={`${a.len.toFixed(2)} ${LEN.toFixed(2)}`} strokeDashoffset={a.off.toFixed(2)} />)}
        {arcs.map((a) => <circle key={`h-${a.k}`} className="cursor-pointer" cx="60" cy="60" r={R} fill="none" stroke="transparent" strokeWidth="26" pointerEvents="stroke" strokeDasharray={`${a.raw.toFixed(2)} ${LEN.toFixed(2)}`} strokeDashoffset={a.hit.toFixed(2)} onMouseEnter={() => onHover(a.k)} onMouseLeave={() => onHover(null)} />)}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
        <span className="text-lg font-bold tracking-tight text-slate-900 dark:text-white font-mono tabular-nums leading-none">{pct[cur]}%</span>
        <span className={`text-nano font-bold uppercase !tracking-wider mt-1 !leading-none transition-colors ${ARC[cur].text}`}>{ARC[cur].label}</span>
      </div>
    </div>
  );
}

function Bar({ value, label, detail, color, icon: Icon }) {
  return (
    <div className="flex flex-col gap-1 w-full">
      <div className="flex justify-between items-center gap-2 text-submicro font-semibold">
        <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-200 min-w-0"><Icon size={13} className="shrink-0" style={{ color }} aria-hidden /><span className="truncate">{label}</span></div>
        <span className="font-bold font-mono tabular-nums shrink-0" style={{ color }}>{value}%</span>
      </div>
      <div className="h-2 bg-slate-100 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700 rounded-full overflow-hidden p-0.5">
        <div className="h-full rounded-full transition-all duration-500 ease-out" style={{ width: `${value > 0 ? Math.max(value, 2) : 0}%`, backgroundColor: color }} />
      </div>
      <div className="text-nano text-slate-500 dark:text-slate-400 font-medium truncate">{detail}</div>
    </div>
  );
}

function pillOf(n) {
  if (!n.disconnected) return n.active ? ['healthy', 'bg-[#0f8540]', 'bg-emerald-50 dark:bg-emerald-950/50 text-[#0c7237] dark:text-emerald-400 border-emerald-200/80 dark:border-emerald-800', 'Hoạt động ổn định', false] : ['resting', 'bg-slate-400 dark:bg-slate-500', 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200/90 dark:border-slate-700', 'Đang tắt', false];
  return Math.round(((n.total - n.disconnected) / n.total) * 100) < 70
    ? ['danger', 'bg-rose-500', 'bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-800', 'Cảnh báo mất kết nối', true]
    : ['warning', 'bg-amber-500', 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800', 'Cần kiểm tra', true];
}

export function SystemHealth({ showAi }) {
  const { n, scoped, scopeName, modules } = useCenters();
  const [hover, setHover] = useState(null);
  const p = percents(KEYS.map((k) => n[k])); const pct = Object.fromEntries(KEYS.map((k, i) => [k, p[i]]));
  const [status, dot, cls, label, pulse] = pillOf(n);
  const lost = scoped.filter((c) => c.status === 'disconnected').length;
  const running = modules.filter((m) => m.on).length;
  const quiet = !n.active && n.off > 0;
  return (
    <div data-testid="system-health-card" className="flex flex-col h-full bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-3.5 sm:px-4 sm:py-3.5 shadow-xs min-h-[380px]">
      <div className="flex flex-wrap sm:flex-nowrap justify-between items-center gap-2 pb-2.5 mb-2.5 border-b border-slate-100 dark:border-slate-800 shrink-0">
        <h3 className="m-0 flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-100 min-w-0">
          <Activity size={15} className="text-blue-600 dark:text-blue-400 shrink-0" aria-hidden /><span className="truncate">Tổng quan Sức khỏe Hệ thống</span>
          {scopeName && <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-nano font-semibold text-blue-700 dark:text-blue-300 truncate max-w-[160px]" title={scopeName}>{scopeName}</span>}
        </h3>
        <span data-testid="system-health-status-pill" data-status={status} className={`inline-flex items-center gap-1.5 text-nano font-bold px-2 py-0.5 rounded-md border uppercase !tracking-wide whitespace-nowrap shrink-0 ${cls}`}>
          <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dot} ${pulse ? 'animate-pulse' : ''}`} aria-hidden /><span>{label}</span>
        </span>
      </div>
      <div className="flex flex-col items-center justify-center flex-1 gap-2.5 py-0.5">
        <Donut n={n} pct={pct} active={hover} onHover={setHover} />
        <div className="flex items-center justify-center flex-wrap gap-x-2.5 gap-y-1 text-submicro text-slate-600 dark:text-slate-300">
          {KEYS.map((k) => (
            <button key={k} type="button" onMouseEnter={() => n[k] && setHover(k)} onMouseLeave={() => setHover(null)} onFocus={() => n[k] && setHover(k)} onBlur={() => setHover(null)}
              className={`inline-flex items-center gap-1.5 px-1.5 py-0.5 rounded-md transition-colors cursor-pointer ${hover === k ? 'bg-slate-100 dark:bg-slate-800' : 'hover:bg-slate-100/70 dark:hover:bg-slate-800/70'}`}>
              <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${ARC[k].dot}`} aria-hidden /><span>{ARC[k].legend}: <strong className="font-mono tabular-nums text-slate-900 dark:text-white">{n[k]}</strong> ({pct[k]}%)</span>
            </button>
          ))}
        </div>
        {n.disconnected > 0 ? (
          <div role="alert" data-testid="system-health-alert-box" className="w-full px-2.5 py-2 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/60 border-l-[3px] border-l-rose-600 dark:border-l-rose-400 text-rose-700 dark:text-rose-300 text-submicro !leading-snug">
            <strong>Cảnh báo mất kết nối:</strong> {n.disconnected}/{n.total} camera mất kết nối {lost ? `(> 7 ngày), ${lost} trung tâm mất kết nối` : ''} liên tục &gt; 7 ngày — Cần kiểm tra ngay.
          </div>
        ) : (
          <div data-testid="system-health-healthy-box" className={`w-full px-2.5 py-2 rounded-lg border border-l-[3px] text-submicro !leading-snug ${quiet ? 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 border-l-slate-500 dark:border-l-slate-400 text-slate-700 dark:text-slate-300' : 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/60 border-l-[#0f8540] dark:border-l-emerald-400 text-[#0c7237] dark:text-emerald-300'}`}>
            <strong>{quiet ? 'Không có mất kết nối:' : 'Hệ thống ổn định:'}</strong> {n.off ? `${n.active}/${n.total} camera đang hoạt động, ${n.off}/${n.total} camera đang tắt (< 7 ngày) — Không có camera mất kết nối > 7 ngày.` : `Toàn bộ ${n.active}/${n.total} camera đang hoạt động.`}
          </div>
        )}
        <div className="flex flex-col gap-2.5 w-full">
          <Bar value={pct.disconnected} label="Camera Mất kết nối" color="var(--color-danger, #ef4444)" icon={WifiOff} detail={n.disconnected ? `${n.disconnected}/${n.total} camera mất kết nối (> 7 ngày)` : 'Không có camera lỗi > 7 ngày'} />
          <Bar value={pct.off} label="Camera Đang tắt" color="#64748b" icon={Power} detail={n.off ? `${n.off}/${n.total} camera đang tắt (< 7 ngày)` : 'Không có camera đang tắt'} />
          <Bar value={pct.active} label="Camera Đang hoạt động" color="var(--brand-green, #0f8540)" icon={Wifi} detail={`${n.active}/${n.total} camera đang truyền hình ảnh`} />
          <Bar value={62} label="Lưu trữ NVR" color="var(--color-primary, #0284c7)" icon={HardDrive} detail="5.1T / 8.2T" />
          {showAi && <Bar value={Math.round((running / modules.length) * 100)} label="Hiệu suất AI" color="#8b5cf6" icon={Brain} detail={`${running}/${modules.length} module hoạt động`} />}
        </div>
      </div>
    </div>
  );
}
