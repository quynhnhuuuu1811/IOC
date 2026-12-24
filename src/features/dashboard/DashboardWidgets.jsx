import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity, Brain, Camera, ChevronRight, Eye, HardDrive, Loader, Map as MapIcon, Maximize2, Power, Wifi, WifiOff,
} from 'lucide-react';
import { MapView } from '@/components/map/MapView';
import {
  MICRO, NANO, SUBMICRO, clampPct, fmtPct, roundPcts, moduleEnabled, isCategory, activeModules,
  MODULE_ICONS, MODULE_COLORS, moduleLabel, moduleDesc, modulePath,
} from './dashboardUtils';

const Skeleton = ({ className = '', style }) => <span className={`inline-block animate-pulse rounded-md bg-slate-200/80 dark:bg-slate-700/60 ${className}`} style={style} />;

/* ------------------------------------------------------------------ KPI */
const TONES = {
  blue: { border: 'border-l-blue-500', iconBox: 'bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400', text: 'text-blue-600 dark:text-blue-400', dot: 'bg-blue-500' },
  emerald: { border: 'border-l-emerald-500', iconBox: 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400', text: 'text-emerald-600 dark:text-emerald-400', dot: 'bg-emerald-500' },
  rose: { border: 'border-l-rose-500', iconBox: 'bg-rose-50 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400', text: 'text-rose-600 dark:text-rose-400', dot: 'bg-rose-500' },
  amber: { border: 'border-l-amber-500', iconBox: 'bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400', text: 'text-amber-600 dark:text-amber-400', dot: 'bg-amber-500' },
  slate: { border: 'border-l-slate-400', iconBox: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300', text: 'text-slate-500 dark:text-slate-400', dot: 'bg-slate-400' },
};

export function KpiCard({ value, loading, label, sub, pulse, breakdown, icon: Icon, tone = 'blue', onClick, title }) {
  const t = TONES[tone];
  return (
    <div role={onClick ? 'button' : undefined} tabIndex={onClick ? 0 : undefined} title={title} onClick={onClick}
      onKeyDown={onClick ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick(); } } : undefined}
      className={`flex items-center gap-3 p-3 sm:p-3.5 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 border-l-4 ${t.border} rounded-2xl shadow-xs transition-all duration-200 ${onClick ? 'cursor-pointer hover:shadow-md hover:-translate-y-0.5' : ''}`}>
      <div className={`w-10 h-10 flex items-center justify-center rounded-xl shrink-0 ${t.iconBox}`}><Icon size={18} /></div>
      <div className="flex flex-col min-w-0 flex-1">
        <span className="text-xl font-bold text-slate-900 dark:text-white tracking-tight font-mono tabular-nums leading-none">
          {loading ? <Skeleton style={{ width: '2.5rem', height: '1.4rem' }} /> : value}
        </span>
        <span className={`${MICRO} text-slate-600 dark:text-slate-300 font-semibold mt-1 truncate`}>{label}</span>
        {sub && !loading && (
          <span className={`${NANO} font-medium truncate mt-0.5 flex items-center gap-1 ${t.text}`}>
            {pulse && <span className={`w-1.5 h-1.5 rounded-full animate-pulse ${t.dot}`} />}{sub}
          </span>
        )}
        {breakdown?.length > 0 && (
          <div className={`mt-1 flex flex-wrap gap-x-2.5 gap-y-0.5 ${NANO} font-medium text-slate-500 dark:text-slate-400`}>
            {breakdown.map((b) => (
              <button key={b.label} type="button" onClick={(e) => { e.stopPropagation(); onClick?.(); }}
                className="inline-flex items-center gap-1 min-w-0 rounded px-1 -mx-1 py-0.5 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer">
                <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${TONES[b.tone].dot}`} />
                <span className="truncate">{b.label}:</span>
                <span className="font-mono font-bold text-slate-700 dark:text-slate-200">{loading ? '—' : b.value}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- Panel */
export function Panel({ title, icon: Icon, iconClassName = 'text-blue-600 dark:text-blue-400', actions, minHeight = 'min-h-[380px]', children, className = '' }) {
  return (
    <div className={`flex flex-col h-full bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-3.5 sm:px-4 sm:py-3.5 shadow-xs ${minHeight} ${className}`}>
      <div className="flex justify-between items-center pb-2.5 border-b border-slate-100 dark:border-slate-800 shrink-0 mb-2.5 gap-2">
        <h3 className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-100 min-w-0">
          {Icon && <Icon size={15} className={`shrink-0 ${iconClassName}`} />}
          <span className="truncate">{title}</span>
        </h3>
        {actions}
      </div>
      {children}
    </div>
  );
}

/* ------------------------------------------------------------------ Map */
export function CentersMapCard({ sites, loading }) {
  const markers = useMemo(() => sites.filter((s) => Number.isFinite(Number(s.latitude)) && Number.isFinite(Number(s.longitude)) && s.latitude && s.longitude)
    .map((s) => ({ id: s.site_id ?? s.id, lngLat: [Number(s.longitude), Number(s.latitude)], label: s.name, color: s.online > 0 ? '#0f8540' : '#ef4444' })), [sites]);
  const active = sites.filter((s) => s.online > 0).length;
  const empty = !loading && markers.length === 0;
  // Chỉ dựng bản đồ khi khung đã có kích thước, tránh canvas MapLibre kẹt ở 400×300.
  const box = useRef(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const el = box.current; if (!el) return undefined;
    const ro = new ResizeObserver(([e]) => { if (e.contentRect.width > 0 && e.contentRect.height > 0) { setReady(true); ro.disconnect(); } });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <Panel title="Bản đồ trung tâm VMS" icon={MapIcon} minHeight="min-h-[420px]">
      <div className="relative flex-1 rounded-xl overflow-hidden min-h-[300px] border border-slate-200 dark:border-slate-800">
        <div ref={box} className="absolute inset-0 w-full h-full">
          {ready && <MapView center={[105.6, 15.6]} zoom={4.4} markers={markers} className="h-full !rounded-none" />}
        </div>
        {!empty && (
          <div className={`absolute bottom-2.5 left-2.5 z-10 flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-1.5 rounded-xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm border border-slate-200/90 dark:border-slate-700/90 shadow-sm ${NANO} font-semibold text-slate-700 dark:text-slate-200`}>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-emerald-500/20 shrink-0" aria-hidden="true" />
              <span>Cơ sở đang hoạt động</span><span className="font-mono font-bold text-emerald-700 dark:text-emerald-400">({active})</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-rose-500 ring-2 ring-rose-500/20 shrink-0" aria-hidden="true" />
              <span>Cơ sở không hoạt động</span><span className="font-mono font-bold text-rose-600 dark:text-rose-400">({markers.length - active})</span>
            </span>
          </div>
        )}
        {empty && (
          <div className="absolute inset-0 flex items-center justify-center bg-white/90 dark:bg-slate-900/90 text-slate-600 dark:text-slate-300 text-sm p-4 text-center">
            Chưa có địa điểm nào có tọa độ để hiển thị trên bản đồ
          </div>
        )}
      </div>
    </Panel>
  );
}

/* --------------------------------------------------------- System health */
const R = 46;
const C = 2 * Math.PI * R;

function HealthDonut({ total, online, off, offline, pcts, exact, hover, onHover }) {
  const [onlinePct, offPct, offlinePct] = pcts;
  let auto = null;
  if (total > 0) auto = onlinePct >= offPct && onlinePct >= offlinePct && online > 0 ? 'online' : offPct >= offlinePct && off > 0 ? 'off' : offline > 0 ? 'offline' : 'online';
  const cur = hover || auto;
  const segs = [
    { key: 'online', count: online, pct: exact[0], stroke: 'var(--brand-green, #0f8540)', glow: 'rgba(15,133,64,.35)' },
    { key: 'off', count: off, pct: exact[1], stroke: '#94a3b8', glow: 'rgba(100,116,139,.35)' },
    { key: 'offline', count: offline, pct: exact[2], stroke: 'var(--color-danger, #ef4444)', glow: 'rgba(239,68,68,.35)' },
  ].filter((s) => s.count > 0);
  const lens = segs.map((s) => (clampPct(s.pct) / 100) * C);
  const gap = segs.length > 1 ? Math.min(10, Math.min(...lens) * 0.4) : 0;
  let acc = 0;
  const arcs = segs.map((s, i) => {
    const raw = lens[i];
    const a = { ...s, raw, len: segs.length > 1 ? Math.max(raw - gap, 2) : C, offset: segs.length > 1 ? -(acc + gap / 2) : 0, hitOffset: segs.length > 1 ? -acc : 0 };
    acc += raw;
    return a;
  });
  const center = cur === 'offline' ? `${offlinePct}%` : cur === 'off' ? `${offPct}%` : cur === 'online' ? `${onlinePct}%` : '0%';
  const label = cur === 'offline' ? 'MẤT KẾT NỐI' : cur === 'off' ? 'ĐANG TẮT' : cur === 'online' ? 'HOẠT ĐỘNG' : 'CHƯA CÓ CAMERA';
  const color = cur === 'offline' ? 'text-rose-600 dark:text-rose-400' : cur === 'off' ? 'text-slate-600 dark:text-slate-300' : cur === 'online' ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400';
  return (
    <div className="relative w-28 h-28 flex items-center justify-center shrink-0" data-testid="system-health-donut"
      aria-label={total > 0 ? `Đang hoạt động ${onlinePct}%, Đang tắt ${offPct}%, Mất kết nối ${offlinePct}%` : 'Chưa có dữ liệu'}>
      <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible -rotate-90" aria-hidden="true">
        <circle className="stroke-slate-100 dark:stroke-slate-800" cx="60" cy="60" r={R} fill="none" strokeWidth="8.5" />
        {arcs.map((a) => {
          const active = hover === a.key;
          return (
            <circle key={`arc-${a.key}`} cx="60" cy="60" r={R} fill="none" stroke={a.stroke} strokeWidth={active ? 10 : 8.5} strokeLinecap="round"
              strokeDasharray={`${a.len.toFixed(2)} ${C.toFixed(2)}`} strokeDashoffset={a.offset.toFixed(2)}
              style={{ pointerEvents: 'none', transformBox: 'view-box', transformOrigin: '60px 60px', transition: 'transform .22s cubic-bezier(.22,1,.36,1), stroke-width .22s ease, filter .22s ease, opacity .2s ease, stroke-dasharray .5s ease, stroke-dashoffset .5s ease', transform: active ? 'scale(1.07)' : undefined, filter: active ? `drop-shadow(0 3px 6px ${a.glow})` : undefined, opacity: hover && !active ? 0.35 : 1 }} />
          );
        })}
        {arcs.map((a) => (
          <circle key={`hit-${a.key}`} className="cursor-pointer" cx="60" cy="60" r={R} fill="none" stroke="transparent" strokeWidth="26" pointerEvents="stroke"
            strokeDasharray={`${a.raw.toFixed(2)} ${C.toFixed(2)}`} strokeDashoffset={a.hitOffset.toFixed(2)}
            onMouseEnter={() => onHover(a.key)} onMouseLeave={() => onHover(null)} />
        ))}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
        <span className="text-lg font-bold tracking-tight text-slate-900 dark:text-white font-mono tabular-nums leading-none">{center}</span>
        <span className={`${NANO} font-bold uppercase tracking-wider mt-1 leading-none transition-colors ${color}`}>{label}</span>
      </div>
    </div>
  );
}

function HealthBar({ value, display, label, detail, color, icon: Icon }) {
  const v = clampPct(value);
  const w = v > 0 ? Math.max(v, 2) : 0;
  return (
    <div className="flex flex-col gap-1 w-full">
      <div className={`flex justify-between items-center gap-2 ${SUBMICRO} font-semibold`}>
        <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-200 min-w-0">
          {Icon && <Icon size={13} className="shrink-0" style={{ color }} />}
          <span className="truncate">{label}</span>
        </div>
        <span className="font-bold font-mono tabular-nums shrink-0" style={{ color }}>{display ?? fmtPct(v)}</span>
      </div>
      <div className="h-2 bg-slate-100 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700 rounded-full overflow-hidden p-0.5">
        <div className="h-full rounded-full transition-all duration-500 ease-out" style={{ width: `${w}%`, backgroundColor: color }} />
      </div>
      {detail && <div className={`${NANO} text-slate-500 dark:text-slate-400 font-medium truncate`}>{detail}</div>}
    </div>
  );
}

function LegendItem({ dot, label, count, pct, active, onHover, enabled }) {
  return (
    <button type="button" onMouseEnter={() => enabled && onHover()} onMouseLeave={() => onHover(null)} onFocus={() => enabled && onHover()} onBlur={() => onHover(null)}
      className={`inline-flex items-center gap-1.5 px-1.5 py-0.5 rounded-md transition-colors cursor-pointer ${active ? 'bg-slate-100 dark:bg-slate-800' : 'hover:bg-slate-100/70 dark:hover:bg-slate-800/70'}`}>
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dot}`} aria-hidden="true" />
      <span>{label}: <strong className="font-mono tabular-nums text-slate-900 dark:text-white">{count}</strong> ({pct}%)</span>
    </button>
  );
}

export function SystemHealthCard({ stats, loading, aiModules, storage, showAi, disconnectedCenters = 0 }) {
  const [hover, setHover] = useState(null);
  const { total, online, off, disconnected } = stats;
  const exact = total > 0 ? [online / total * 100, off / total * 100, disconnected / total * 100] : [0, 0, 0];
  const pcts = total > 0 ? roundPcts([online, off, disconnected], total) : [0, 0, 0];
  const [onlinePct, offPct, offlinePct] = pcts;
  const active = activeModules(aiModules).length;
  const aiPct = aiModules.length > 0 ? Math.round(active / aiModules.length * 100) : 0;
  const disk = storage?.disks?.find((d) => d.device === '/dev/sdb1' || d.is_nvr_storage) || storage?.primary_disk;
  const diskPct = clampPct(disk?.percent ?? disk?.usage_percent ?? 0);
  const mount = disk?.mount_point || disk?.mount || '';
  const diskDetail = disk && (disk.used_human || disk.size_human)
    ? `${disk.used_human || '0 GB'} / ${disk.size_human || '0 GB'}${mount ? ` (${mount})` : ''}`
    : storage ? 'Đã kết nối NVR' : 'Chưa có thông tin ổ cứng';

  const healthyPct = total > 0 ? Math.round((total - disconnected) / total * 100) : 0;
  let pill;
  if (total === 0) pill = { dot: 'bg-slate-400', pulse: false, cls: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700', label: 'Chưa có dữ liệu' };
  else if (disconnected === 0) pill = online === 0 && off > 0
    ? { dot: 'bg-slate-400 dark:bg-slate-500', pulse: false, cls: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200/90 dark:border-slate-700', label: 'Đang tắt' }
    : { dot: 'bg-emerald-500', pulse: false, cls: 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 border-emerald-200/80 dark:border-emerald-800', label: 'Hoạt động ổn định' };
  else if (healthyPct < 70) pill = { dot: 'bg-rose-500', pulse: true, cls: 'bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-800', label: 'Cảnh báo mất kết nối' };
  else pill = { dot: 'bg-amber-500', pulse: true, cls: 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800', label: 'Cần kiểm tra' };

  const alert = disconnected > 0 || disconnectedCenters > 0;
  const allOff = online === 0 && off > 0;

  return (
    <div className="flex flex-col h-full bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-3.5 sm:px-4 sm:py-3.5 shadow-xs min-h-[380px]" data-testid="system-health-card">
      <div className="flex flex-wrap sm:flex-nowrap justify-between items-center gap-2 pb-2.5 mb-2.5 border-b border-slate-100 dark:border-slate-800 shrink-0">
        <h3 className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-100 min-w-0">
          <Activity size={15} className="text-blue-600 dark:text-blue-400 shrink-0" />
          <span className="truncate">Tổng quan Sức khỏe Hệ thống</span>
        </h3>
        {!loading && (
          <span className={`inline-flex items-center gap-1.5 ${NANO} font-bold px-2 py-0.5 rounded-md border uppercase tracking-wide whitespace-nowrap shrink-0 ${pill.cls}`}>
            <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${pill.dot} ${pill.pulse ? 'animate-pulse' : ''}`} aria-hidden="true" />
            <span>{pill.label}</span>
          </span>
        )}
      </div>
      {loading ? (
        <div className="flex flex-col items-center justify-center flex-1 gap-3 py-2">
          <Skeleton className="!rounded-full" style={{ width: '7rem', height: '7rem' }} />
          <Skeleton style={{ width: '70%', height: '0.85rem' }} />
          <Skeleton style={{ width: '100%', height: '2.25rem' }} />
          <Skeleton style={{ width: '100%', height: '2.5rem' }} />
          <Skeleton style={{ width: '100%', height: '2.5rem' }} />
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center flex-1 gap-2.5 py-0.5">
          <HealthDonut total={total} online={online} off={off} offline={disconnected} pcts={pcts} exact={exact} hover={hover} onHover={setHover} />
          <div className={`flex items-center justify-center flex-wrap gap-x-2.5 gap-y-1 ${SUBMICRO} text-slate-600 dark:text-slate-300`}>
            <LegendItem dot="bg-emerald-500" label="Đang hoạt động" count={online} pct={onlinePct} active={hover === 'online'} enabled={online > 0} onHover={(v) => setHover(v === null ? null : 'online')} />
            <LegendItem dot="bg-slate-400 dark:bg-slate-500" label="Đang tắt" count={off} pct={offPct} active={hover === 'off'} enabled={off > 0} onHover={(v) => setHover(v === null ? null : 'off')} />
            <LegendItem dot="bg-rose-500" label="Mất kết nối" count={disconnected} pct={offlinePct} active={hover === 'offline'} enabled={disconnected > 0} onHover={(v) => setHover(v === null ? null : 'offline')} />
          </div>
          {alert ? (
            <div role="alert" className={`w-full px-2.5 py-2 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/60 border-l-[3px] border-l-rose-600 dark:border-l-rose-400 text-rose-700 dark:text-rose-300 ${SUBMICRO} leading-snug`}>
              <strong>Cảnh báo mất kết nối:</strong>{' '}
              {disconnectedCenters > 0
                ? `${disconnected}/${total} camera mất kết nối (> 7 ngày), ${disconnectedCenters} trung tâm VMS mất kết nối liên tục > 7 ngày — Cần kiểm tra ngay.`
                : `${disconnected}/${total} camera mất kết nối liên tục > 7 ngày — Cần kiểm tra ngay.`}
            </div>
          ) : total > 0 ? (
            <div className={`w-full px-2.5 py-2 rounded-lg border border-l-[3px] ${SUBMICRO} leading-snug ${allOff ? 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 border-l-slate-500 dark:border-l-slate-400 text-slate-700 dark:text-slate-300' : 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/60 border-l-emerald-600 dark:border-l-emerald-400 text-emerald-700 dark:text-emerald-300'}`}>
              <strong>{allOff ? 'Không có mất kết nối:' : 'Hệ thống ổn định:'}</strong>{' '}
              {off > 0
                ? `${online}/${total} camera đang hoạt động, ${off}/${total} camera đang tắt (< 7 ngày) — Không có camera mất kết nối > 7 ngày.`
                : `Toàn bộ ${online}/${total} camera đang hoạt động.`}
            </div>
          ) : null}
          <div className="flex flex-col gap-2.5 w-full">
            <HealthBar value={exact[2]} display={`${offlinePct}%`} label="Camera Mất kết nối" color="var(--color-danger, #ef4444)" icon={WifiOff}
              detail={disconnected > 0 ? `${disconnected}/${total} camera mất kết nối (> 7 ngày)` : 'Không có camera lỗi > 7 ngày'} />
            <HealthBar value={exact[1]} display={`${offPct}%`} label="Camera Đang tắt" color="#64748b" icon={Power}
              detail={off > 0 ? `${off}/${total} camera đang tắt (< 7 ngày)` : 'Không có camera đang tắt'} />
            <HealthBar value={exact[0]} display={`${onlinePct}%`} label="Camera Đang hoạt động" color="var(--brand-green, #0f8540)" icon={Wifi}
              detail={`${online}/${total} camera đang truyền hình ảnh`} />
            <HealthBar value={diskPct} display={fmtPct(diskPct)} label="Lưu trữ NVR" color="var(--color-primary, #0284c7)" icon={HardDrive} detail={diskDetail} />
            {showAi && (
              <HealthBar value={aiPct} display={`${aiPct}%`} label="Hiệu suất AI" color="#8b5cf6" icon={Brain} detail={`${active}/${aiModules.length} module hoạt động`} />
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/* ----------------------------------------------------------- AI modules */
export function AiModulesCard({ modules, onToggle }) {
  const navigate = useNavigate();
  const list = modules.filter((m) => !isCategory(m));
  const running = activeModules(modules).length;
  return (
    <Panel title="Hệ thống AI" icon={Brain} iconClassName="text-purple-600 dark:text-purple-400"
      actions={<span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-400 border border-purple-200/60 dark:border-purple-800 shrink-0">{running} Đang chạy</span>}>
      <div className="flex-1 min-h-0 overflow-y-auto max-h-[340px] pr-1">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {list.length > 0 ? list.map((m) => {
            const code = String(m.code || '').toUpperCase();
            const Icon = MODULE_ICONS[code] || Brain;
            const color = (MODULE_ICONS[code] && MODULE_COLORS[code]) || '#0284c7';
            const on = moduleEnabled(m);
            return (
              <div key={m.id} onClick={() => navigate(on ? modulePath(m.code) : '/system?tab=ai_modules')}
                className={`flex flex-col justify-between p-3 border rounded-xl cursor-pointer transition-all duration-200 relative overflow-hidden group ${on ? 'bg-slate-50/70 dark:bg-slate-800/60 hover:bg-slate-50 dark:hover:bg-slate-800 border-slate-200/80 dark:border-slate-700/80 hover:border-blue-300 dark:hover:border-blue-500 shadow-2xs' : 'bg-slate-100/50 dark:bg-slate-900/50 border-slate-200/50 dark:border-slate-800/50 opacity-60 hover:opacity-85'}`}>
                <div>
                  <div className="flex justify-between items-start gap-2">
                    <div className="w-9 h-9 flex items-center justify-center rounded-xl shrink-0" style={{ backgroundColor: `${color}15`, color }}><Icon size={18} /></div>
                    <div className="flex items-center gap-2">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${on ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-800' : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700'}`}>
                        {on ? 'Đang chạy' : 'Tạm dừng'}
                      </span>
                      <button type="button" role="switch" aria-checked={on} title={on ? 'Tạm dừng mô-đun' : 'Kích hoạt mô-đun'}
                        onClick={(e) => { e.stopPropagation(); onToggle(m, !on); }}
                        className={`w-8 h-4 rounded-full p-0.5 transition-colors cursor-pointer shrink-0 ${on ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-700'}`}>
                        <span className={`block w-3 h-3 bg-white rounded-full transition-transform ${on ? 'translate-x-4' : 'translate-x-0'}`} />
                      </button>
                    </div>
                  </div>
                  <div className="flex flex-col mt-2.5 min-w-0">
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-100 leading-tight group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">{moduleLabel(m)}</span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 line-clamp-2 leading-relaxed">{moduleDesc(m)}</span>
                  </div>
                </div>
                <div className="absolute bottom-0 left-0 right-0 h-[2.5px] transition-all duration-200 opacity-60 group-hover:opacity-100" style={{ backgroundColor: color }} />
              </div>
            );
          }) : (
            <div className="col-span-2 flex flex-col items-center justify-center p-8 text-center text-slate-400 dark:text-slate-500 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-dashed border-slate-200 dark:border-slate-700">
              <Brain size={32} className="text-slate-400 dark:text-slate-500 mb-2" />
              <span className="text-xs font-bold text-slate-600 dark:text-slate-300">Chưa có mô-đun AI</span>
              <span className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">Các mô-đun AI đang được chuẩn bị</span>
            </div>
          )}
        </div>
      </div>
    </Panel>
  );
}

/* --------------------------------------------------------- Live preview */
const GRID = { 2: 'grid-cols-1 sm:grid-cols-2', 3: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3', 4: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4' };
const camOnline = (c) => String(c?.status || '').toUpperCase() === 'ONLINE';

export function LivePreviewCard({ cameras, count = 4, columns = 2, minHeight }) {
  const navigate = useNavigate();
  const shown = useMemo(() => [...cameras.filter(camOnline), ...cameras.filter((c) => !camOnline(c))].slice(0, count), [cameras, count]);
  return (
    <Panel title="Xem trước Camera Trực tiếp" icon={Eye} iconClassName="text-emerald-600 dark:text-emerald-400" minHeight={minHeight}
      actions={(
        <div className="flex items-center gap-2 shrink-0">
          {cameras.length > 0 && (
            <span className={`${NANO} font-bold px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700`}>{shown.length}/{cameras.length}</span>
          )}
          <button type="button" onClick={() => navigate('/monitoring')}
            className="inline-flex items-center gap-1.5 py-1.5 px-3 bg-emerald-50 dark:bg-emerald-900/30 border border-emerald-200/80 dark:border-emerald-700 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 text-xs font-semibold rounded-lg transition-all cursor-pointer shadow-2xs shrink-0">
            <span>Xem tất cả</span><ChevronRight size={14} />
          </button>
        </div>
      )}>
      <div className="flex-1 min-h-0">
        {shown.length > 0 ? (
          <div className={`grid ${GRID[columns] || GRID[2]} gap-3 h-full`} data-testid="live-preview-grid">
            {shown.map((m) => {
              const on = camOnline(m);
              return (
                <div key={m.id || m.camera_id} onClick={() => navigate('/monitoring')}
                  className="aspect-video rounded-xl bg-slate-950 border-2 border-red-500/80 hover:border-red-400 shadow-md shadow-red-500/20 overflow-hidden relative group cursor-pointer hover:scale-[1.01] transition-all flex items-center justify-center">
                  {on ? (
                    <div className="w-full h-full relative overflow-hidden bg-black">
                      <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-white z-10 bg-black">
                        <Loader className="animate-spin" size={32} />
                        <span className="text-xs text-center px-4">Đang kết nối luồng video...</span>
                      </div>
                    </div>
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-900 to-slate-950 text-slate-400 gap-1.5 p-2">
                      <Camera size={26} className="text-slate-500" />
                      <span className="text-[10px] text-slate-300 font-mono text-center truncate max-w-[90%]">{m.ip_address || m.rtsp_url || 'RTSP Stream'}</span>
                    </div>
                  )}
                  <div className="absolute top-2 left-2 z-10 bg-red-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-md flex items-center gap-1.5 shadow-sm">
                    <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" /><span>TRỰC TIẾP</span>
                  </div>
                  <div className="absolute top-2 right-2 z-10">
                    <span className={`inline-block w-2.5 h-2.5 rounded-full ${on ? 'bg-emerald-400 ring-2 ring-emerald-500/20' : 'bg-rose-500'}`} />
                  </div>
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center z-20 backdrop-blur-[1px] pointer-events-none">
                    <div className="w-9 h-9 rounded-full bg-blue-600 text-white flex items-center justify-center shadow-lg transform group-hover:scale-110 transition-transform"><Maximize2 size={16} /></div>
                  </div>
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/50 to-transparent p-2.5 flex flex-col z-10 pointer-events-none">
                    <span className="text-xs font-bold text-white truncate drop-shadow-sm">{m.name}</span>
                    <span className="text-[10px] text-slate-300 truncate drop-shadow-xs">{m.admin_area_name || m.area_name || 'Điểm giám sát'}</span>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="h-full flex flex-col items-center justify-center p-6 text-center text-slate-400 dark:text-slate-500 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-dashed border-slate-200 dark:border-slate-700">
            <Camera size={36} className="text-slate-400 dark:text-slate-500 mb-2" />
            <span className="text-xs font-bold text-slate-600 dark:text-slate-300">Không tìm thấy camera khả dụng</span>
            <span className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">Tài khoản chưa có quyền truy cập camera nào.</span>
            <button type="button" onClick={() => navigate('/devices')}
              className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-700 text-blue-600 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900/50 rounded-lg text-xs font-semibold transition-all cursor-pointer shadow-2xs">
              <Camera size={14} /><span>Kết nối camera</span>
            </button>
          </div>
        )}
      </div>
    </Panel>
  );
}

