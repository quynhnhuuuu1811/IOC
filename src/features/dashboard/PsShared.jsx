// Thành phần dùng chung của PublicSecurityDashboard gốc: danh sách cảnh báo mới nhất, danh sách điểm chốt camera,
// modal chi tiết sự kiện.
import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle, ArrowRight, Ban, Camera, Car, CheckCircle2, Clock, Eye, Flame, MapPin, Play, ScanFace,
  Search, Shield, ShieldAlert, Users, WifiOff, X,
} from 'lucide-react';

export const Skeleton = ({ className = '' }) => <div className={`animate-pulse bg-slate-200/60 dark:bg-slate-700/40 rounded-md ${className}`} />;

export const CATEGORY_META = {
  vehicles: { label: 'Phương tiện', color: '#3b82f6', icon: Car, textColor: 'text-blue-600 dark:text-blue-400', badgeBg: 'bg-blue-50 dark:bg-blue-950/60' },
  violations: { label: 'Vi phạm', color: '#ef4444', icon: AlertTriangle, textColor: 'text-rose-600 dark:text-rose-400', badgeBg: 'bg-rose-50 dark:bg-rose-950/60' },
  faces: { label: 'Khuôn mặt', color: '#a855f7', icon: ScanFace, textColor: 'text-purple-600 dark:text-purple-400', badgeBg: 'bg-purple-50 dark:bg-purple-950/60' },
  restrictedZones: { label: 'Vùng cấm', color: '#f97316', icon: Ban, textColor: 'text-amber-600 dark:text-amber-400', badgeBg: 'bg-amber-50 dark:bg-amber-950/60' },
  fights: { label: 'Ẩu đả', color: '#e11d48', icon: Flame, textColor: 'text-rose-600 dark:text-rose-400', badgeBg: 'bg-rose-50 dark:bg-rose-950/60' },
  crowds: { label: 'Đám đông', color: '#14b8a6', icon: Users, textColor: 'text-teal-600 dark:text-teal-400', badgeBg: 'bg-teal-50 dark:bg-teal-950/60' },
};

const SEVERITY = {
  critical: { label: 'Khẩn cấp', className: 'bg-rose-100 text-rose-700 dark:bg-ioc-danger-bg dark:text-rose-300', accentBorder: 'border-l-rose-500' },
  high: { label: 'Cao', className: 'bg-amber-100 text-amber-700 dark:bg-ioc-warn-bg dark:text-amber-300', accentBorder: 'border-l-amber-500' },
  medium: { label: 'Trung bình', className: 'bg-blue-100 text-blue-700 dark:bg-ioc-accent-bg dark:text-blue-300', accentBorder: 'border-l-blue-500' },
  low: { label: 'Thông tin', className: 'bg-slate-100 text-slate-600 dark:bg-ioc-panel2 dark:text-ioc-muted', accentBorder: 'border-l-slate-300 dark:border-l-slate-700' },
};

const isCritical = (e) => { const s = String(e.severity || '').toLowerCase(); return s === 'critical' || s === 'high'; };
const isPending = (e) => (e.processingStatus || 'pending') === 'pending';
const chip = (on, onCls, offCls = 'bg-slate-100 dark:bg-ioc-panel2 text-slate-600 dark:text-ioc-muted hover:bg-slate-200 dark:hover:bg-slate-800') =>
  `px-2 py-1 rounded-lg text-micro font-bold transition-colors cursor-pointer ${on ? onCls : offCls}`;

function Thumb({ src, alt, color }) {
  const [err, setErr] = useState(false);
  if (!src || err) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-slate-100 dark:bg-ioc-panel2 text-slate-400 dark:text-ioc-dim" style={{ borderColor: color }}>
        <Camera size={16} />
      </div>
    );
  }
  return <img src={src} alt={alt} loading="lazy" className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-105" onError={() => setErr(true)} />;
}

/** "Cảnh báo mới nhất" (RecentEvents gốc) */
export function AlertList({
  events = [], loading = false, communeName = '', onSelectEvent, onPlayCamera, cameraLookup = null, maxItems = 10,
  listClassName = 'flex-1 min-h-0', quickFilter, onChangeQuickFilter, showQuickFilters = true, canViewEventsPage = true, embedded = false,
}) {
  const navigate = useNavigate();
  const [own, setOwn] = useState('all');
  const filter = quickFilter !== undefined ? quickFilter : own;
  const setFilter = (v) => (typeof onChangeQuickFilter === 'function' ? onChangeQuickFilter(v) : setOwn(v));
  const all = useMemo(() => (Array.isArray(events) ? events : []), [events]);
  const pending = useMemo(() => all.filter(isPending).length, [all]);
  const critical = useMemo(() => all.filter(isCritical).length, [all]);
  const shown = useMemo(() => (filter === 'pending' ? all.filter(isPending) : filter === 'critical' ? all.filter(isCritical) : all).slice(0, maxItems), [all, filter, maxItems]);
  const camOf = (e) => {
    if (!cameraLookup?.get) return null;
    return cameraLookup.get(String(e.camera_id || ''))?.camera || cameraLookup.get(String(e.camera_code || '').toLowerCase())?.camera || null;
  };

  return (
    <div data-testid="xaphuong-recent-events" className={embedded ? 'flex flex-col flex-1 min-h-0 overflow-hidden' : 'flex flex-col h-full min-h-0 overflow-hidden rounded-2xl border border-slate-200/90 dark:border-ioc-border bg-white dark:bg-ioc-panel p-3.5 shadow-xs'}>
      <div className={`flex items-center justify-between gap-2 pb-2.5 border-b border-slate-100 dark:border-ioc-border shrink-0 ${embedded ? 'pt-1' : ''}`}>
        <div className="flex items-center gap-2 min-w-0">
          {!embedded && (
            <div className="w-7 h-7 rounded-lg bg-rose-50 dark:bg-ioc-danger-bg text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0"><ShieldAlert size={15} /></div>
          )}
          <div className="flex items-center gap-2 min-w-0">
            <h2 className="text-sm font-bold text-slate-900 dark:text-ioc-text m-0 truncate">Cảnh báo mới nhất</h2>
            <span data-testid="recent-events-count" className="px-1.5 py-0.5 text-micro font-bold rounded-md bg-rose-50 text-rose-600 dark:bg-ioc-danger-bg dark:text-rose-400 shrink-0 tabular-nums">{shown.length}</span>
          </div>
        </div>
        {canViewEventsPage && (
          <button type="button" data-testid="recent-events-view-all" onClick={() => navigate('/events')} className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-ioc-accent hover:underline cursor-pointer shrink-0 whitespace-nowrap">
            <span>Xem tất cả</span><ArrowRight size={13} />
          </button>
        )}
      </div>
      {showQuickFilters && (
        <div className="flex items-center gap-1.5 py-2 border-b border-slate-100 dark:border-ioc-border shrink-0 flex-wrap">
          <button type="button" data-testid="recent-filter-all" onClick={() => setFilter('all')} className={chip(filter === 'all', 'bg-blue-600 text-white')}>Tất cả ({all.length})</button>
          <button type="button" data-testid="recent-filter-pending" onClick={() => setFilter('pending')} className={chip(filter === 'pending', 'bg-amber-600 text-white')}>Chờ xử lý ({pending})</button>
          <button type="button" data-testid="recent-filter-critical" onClick={() => setFilter('critical')} className={chip(filter === 'critical', 'bg-rose-600 text-white')}>Khẩn cấp ({critical})</button>
        </div>
      )}
      <div className={`flex-1 min-h-0 overflow-y-auto space-y-1.5 pt-2 pr-1 ${listClassName}`}>
        {loading && shown.length === 0 ? (
          <div className="py-2 space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex items-start gap-3 px-2">
                <Skeleton className="w-14 h-12 rounded-lg shrink-0" />
                <div className="flex-1 space-y-1.5"><Skeleton className="h-3.5 w-24 rounded" /><Skeleton className="h-4 w-full rounded" /><Skeleton className="h-3 w-2/3 rounded" /></div>
              </div>
            ))}
          </div>
        ) : shown.length === 0 ? (
          <div data-testid="recent-events-empty" className="py-12 flex flex-col items-center justify-center text-center text-xs text-slate-400 dark:text-ioc-dim gap-1.5">
            <ShieldAlert size={22} className="text-slate-300 dark:text-slate-600" />
            <span>{filter !== 'all' && all.length > 0 ? 'Không có cảnh báo phù hợp bộ lọc đang chọn' : communeName ? `Chưa ghi nhận cảnh báo mới tại ${communeName}` : 'Chưa ghi nhận cảnh báo mới'}</span>
          </div>
        ) : shown.map((ev) => {
          const cat = CATEGORY_META[ev.category] || CATEGORY_META.violations;
          const Icon = cat.icon;
          const sev = SEVERITY[String(ev.severity || 'medium').toLowerCase()] || SEVERITY.medium;
          const snap = ev.snapshot || ev.image || null;
          const st = ev.processingStatus || 'pending';
          const cam = onPlayCamera ? camOf(ev) : null;
          return (
            <div key={ev.id} data-testid={`recent-event-item-${ev.id}`} onClick={() => onSelectEvent?.({ ...ev, label: cat.label, color: cat.color, snapshot: snap })}
              className={`group flex items-start gap-2.5 p-2 rounded-xl border border-slate-100 dark:border-ioc-border/80 border-l-2 ${sev.accentBorder} bg-slate-50/40 dark:bg-ioc-panel2/50 hover:bg-slate-100/70 dark:hover:bg-ioc-panel2 transition-colors cursor-pointer`}>
              <div className="relative w-14 h-12 rounded-lg overflow-hidden bg-slate-100 dark:bg-slate-800 shrink-0 border border-slate-200/70 dark:border-ioc-border">
                <Thumb src={snap} alt={ev.title} color={cat.color} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1 min-w-0 flex-wrap">
                    <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-nano font-bold ${cat.badgeBg} ${cat.textColor}`}><Icon size={10} /><span>{cat.label}</span></span>
                    <span className={`px-1.5 py-0.5 rounded text-nano font-bold ${sev.className}`}>{sev.label}</span>
                  </div>
                  <span className="text-nano font-mono text-slate-400 dark:text-ioc-dim shrink-0 tabular-nums">{ev.time}</span>
                </div>
                <p className="text-xs font-bold text-slate-800 dark:text-ioc-text line-clamp-1 m-0 mt-1 group-hover:text-blue-600 dark:group-hover:text-ioc-accent transition-colors">{ev.title}</p>
                <div className="flex items-center justify-between gap-1.5 text-micro text-slate-500 dark:text-ioc-muted mt-1">
                  <div className="flex items-center gap-1 min-w-0">
                    <MapPin size={10} className="shrink-0 text-slate-400 dark:text-ioc-dim" />
                    <span className="truncate">{ev.cameraName && ev.location && !ev.location.includes(ev.cameraName) ? `${ev.cameraName} • ${ev.location}` : ev.location}</span>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {cam && (
                      <button type="button" onClick={(e) => { e.stopPropagation(); onPlayCamera(cam); }} title="Xem trực tiếp camera" className="p-1 rounded-md text-blue-600 dark:text-ioc-accent hover:bg-blue-100 dark:hover:bg-ioc-accent-bg transition-colors cursor-pointer">
                        <Play size={10} fill="currentColor" />
                      </button>
                    )}
                    <span title={ev.statusLabel} className={`inline-flex items-center gap-0.5 text-nano font-semibold ${st === 'resolved' ? 'text-emerald-600 dark:text-emerald-400' : st === 'verifying' ? 'text-blue-600 dark:text-ioc-accent' : 'text-amber-600 dark:text-amber-400'}`}>
                      {st === 'resolved' ? <CheckCircle2 size={11} /> : st === 'verifying' ? <Eye size={11} /> : <Clock size={11} />}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** Danh sách "Điểm chốt" camera (CameraRail gốc) */
export function CameraRail({ cameras = [], loading = false, isAiEnabled = true, selectedCameraId = null, statusFilter, onChangeStatusFilter, onFocusCamera, onPlayCamera, embedded = false }) {
  const [q, setQ] = useState('');
  const [own, setOwn] = useState('all');
  const filter = statusFilter !== undefined ? statusFilter : own;
  const setFilter = (v) => (typeof onChangeStatusFilter === 'function' ? onChangeStatusFilter(v) : setOwn(v));
  const list = useMemo(() => (Array.isArray(cameras) ? cameras : []), [cameras]);
  const off = (c) => String(c.status || 'online').toLowerCase() === 'offline';
  const stats = useMemo(() => {
    let online = 0; let offline = 0; let alerting = 0;
    list.forEach((c) => { if (off(c)) offline += 1; else online += 1; if ((c.alerts || 0) > 0) alerting += 1; });
    return { total: list.length, online, offline, alerting };
  }, [list]);
  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return list.filter((c) => {
      const o = off(c);
      if ((filter === 'online' && o) || (filter === 'offline' && !o) || (filter === 'alert' && !(c.alerts > 0))) return false;
      return s ? `${c.name || ''} ${c.code || ''} ${c.areaName || ''} ${c.address || ''}`.toLowerCase().includes(s) : true;
    }).sort((a, b) => {
      const x = off(a) ? 1 : 0; const y = off(b) ? 1 : 0;
      if (x !== y) return y - x;
      if (isAiEnabled && (b.alerts || 0) !== (a.alerts || 0)) return (b.alerts || 0) - (a.alerts || 0);
      return String(a.name || '').localeCompare(String(b.name || ''), 'vi');
    });
  }, [list, filter, q, isAiEnabled]);

  return (
    <div data-testid="xaphuong-camera-rail" className={embedded ? 'flex flex-col flex-1 min-h-0 overflow-hidden' : 'flex flex-col h-full min-h-0 overflow-hidden rounded-2xl border border-slate-200/90 dark:border-ioc-border bg-white dark:bg-ioc-panel p-3.5 shadow-xs'}>
      {!embedded && (
        <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-100 dark:border-ioc-border shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-blue-50 dark:bg-ioc-accent-bg text-blue-600 dark:text-ioc-accent flex items-center justify-center shrink-0"><Camera size={15} /></div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-ioc-text m-0 truncate">Điểm chốt Camera</h2>
            <span className="px-1.5 py-0.5 text-micro font-bold rounded-md bg-slate-100 dark:bg-ioc-panel2 text-slate-600 dark:text-ioc-muted tabular-nums shrink-0">{stats.online}/{stats.total}</span>
          </div>
        </div>
      )}
      <div className="space-y-2 py-2 border-b border-slate-100 dark:border-ioc-border shrink-0">
        <div className="relative">
          <Search size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-ioc-dim" />
          <input type="text" data-testid="camera-rail-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm camera, mã hoặc thôn..."
            className="w-full h-8 pl-8 pr-2.5 rounded-lg border border-slate-200 dark:border-ioc-border bg-slate-50 dark:bg-ioc-panel2 text-xs text-slate-800 dark:text-ioc-text placeholder:text-slate-400 dark:placeholder:text-ioc-dim focus:outline-none focus:border-blue-500" />
        </div>
        <div className="flex items-center gap-1 flex-wrap">
          <button type="button" data-testid="camera-rail-filter-all" onClick={() => setFilter('all')} className={chip(filter === 'all', 'bg-blue-600 text-white')}>Tất cả ({stats.total})</button>
          <button type="button" data-testid="camera-rail-filter-online" onClick={() => setFilter('online')} className={chip(filter === 'online', 'bg-emerald-600 text-white')}>Trực tuyến ({stats.online})</button>
          {stats.offline > 0 && (
            <button type="button" data-testid="camera-rail-filter-offline" onClick={() => setFilter('offline')} className={chip(filter === 'offline', 'bg-rose-600 text-white', 'bg-rose-50 dark:bg-ioc-danger-bg text-rose-600 dark:text-rose-400 hover:bg-rose-100')}>Mất tín hiệu ({stats.offline})</button>
          )}
          {isAiEnabled && stats.alerting > 0 && (
            <button type="button" data-testid="camera-rail-filter-alert" onClick={() => setFilter('alert')} className={chip(filter === 'alert', 'bg-amber-600 text-white', 'bg-amber-50 dark:bg-ioc-warn-bg text-amber-700 dark:text-amber-300 hover:bg-amber-100')}>Có cảnh báo ({stats.alerting})</button>
          )}
        </div>
      </div>
      <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-slate-100 dark:divide-ioc-border pr-1">
        {loading && list.length === 0 ? (
          <div className="py-3 space-y-2.5">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex items-center gap-2.5 p-2"><Skeleton className="w-8 h-8 rounded-lg shrink-0" /><div className="flex-1 space-y-1.5"><Skeleton className="h-3.5 w-3/4 rounded" /><Skeleton className="h-3 w-1/2 rounded" /></div></div>
            ))}
          </div>
        ) : shown.length === 0 ? (
          <div data-testid="camera-rail-empty" className="py-10 flex flex-col items-center justify-center text-center text-xs text-slate-400 dark:text-ioc-dim gap-1.5">
            <Camera size={22} className="text-slate-300 dark:text-slate-600" />
            <span>{list.length === 0 ? 'Chưa có camera nào thuộc địa bàn này' : 'Không tìm thấy camera phù hợp bộ lọc'}</span>
          </div>
        ) : shown.map((c) => {
          const on = !off(c);
          const sel = selectedCameraId != null && String(selectedCameraId) === String(c.id);
          const alert = isAiEnabled && (c.alerts || 0) > 0;
          const traffic = c.type === 'traffic';
          return (
            <div key={c.id} data-testid={`camera-rail-item-${c.id}`} onClick={() => onFocusCamera?.(c)}
              className={`group flex items-center justify-between gap-2 py-2.5 px-2 rounded-xl transition-colors cursor-pointer ${sel ? 'bg-blue-50/70 dark:bg-ioc-accent-bg' : 'hover:bg-slate-50 dark:hover:bg-ioc-panel2/80'}`}>
              <div className="flex items-start gap-2.5 min-w-0 flex-1">
                <div className={`relative w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${on ? (alert ? 'bg-amber-50 dark:bg-ioc-warn-bg text-amber-600 dark:text-amber-400' : 'bg-emerald-50 dark:bg-ioc-ok-bg text-emerald-600 dark:text-emerald-400') : 'bg-rose-50 dark:bg-ioc-danger-bg text-rose-600 dark:text-rose-400'}`}>
                  {on ? <Camera size={15} /> : <WifiOff size={15} />}
                  <span className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-white dark:border-ioc-panel ${on ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-slate-800 dark:text-ioc-text truncate group-hover:text-blue-600 dark:group-hover:text-ioc-accent">{c.name}</span>
                  </div>
                  <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-nano font-semibold bg-slate-100 dark:bg-ioc-panel2 text-slate-600 dark:text-ioc-muted">
                      {traffic ? <Car size={10} /> : <Shield size={10} />}<span>{traffic ? 'Giao thông' : 'An ninh'}</span>
                    </span>
                    {!on && <span className="px-1.5 py-0.5 rounded text-nano font-bold bg-rose-50 text-rose-600 dark:bg-ioc-danger-bg dark:text-rose-400">Mất tín hiệu</span>}
                    {alert && (
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-nano font-bold bg-amber-50 text-amber-700 dark:bg-ioc-warn-bg dark:text-amber-300 tabular-nums">
                        <AlertTriangle size={10} /><span>{c.alerts} cảnh báo</span>
                      </span>
                    )}
                  </div>
                  {(c.areaName || c.address) && (
                    <div className="flex items-center gap-1 text-micro text-slate-500 dark:text-ioc-dim mt-0.5"><MapPin size={10} className="shrink-0" /><span className="truncate">{c.areaName || c.address}</span></div>
                  )}
                </div>
              </div>
              {onPlayCamera && (
                <button type="button" data-testid={`camera-rail-play-${c.id}`} onClick={(e) => { e.stopPropagation(); onPlayCamera(c); }} title="Xem trực tiếp" aria-label={`Xem trực tiếp ${c.name}`}
                  className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 bg-blue-50 dark:bg-ioc-accent-bg text-blue-600 dark:text-ioc-accent hover:bg-blue-600 hover:text-white transition-colors cursor-pointer">
                  <Play size={13} fill="currentColor" />
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

const SEV_BADGE = { critical: ['bg-rose-100 text-rose-700 dark:bg-ioc-danger-bg dark:text-rose-300', 'Khẩn cấp'], high: ['bg-amber-100 text-amber-700 dark:bg-ioc-warn-bg dark:text-amber-300', 'Cao'], medium: ['bg-blue-100 text-blue-700 dark:bg-ioc-accent-bg dark:text-blue-300', 'Trung bình'] };

/** Modal "Chi tiết sự kiện" */
export function EventDetailModal({ event, matchedCamera = null, updating = false, onClose, onOpenCamera, onUpdateStatus }) {
  useEffect(() => {
    if (!event) return undefined;
    const k = (e) => e.key === 'Escape' && onClose?.();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [event, onClose]);
  if (!event) return null;
  const sevKey = String(event.severity || 'medium').toLowerCase();
  const [sevCls, sevLabel] = SEV_BADGE[sevKey] || ['bg-slate-100 text-slate-600 dark:bg-ioc-panel2 dark:text-ioc-muted', 'Thông tin'];
  const step = event.processingStatus === 'resolved' ? 2 : event.processingStatus === 'verifying' ? 1 : 0;
  const conf = event.confidence != null ? `${Math.round(Number(event.confidence) <= 1 ? Number(event.confidence) * 100 : Number(event.confidence))}%` : '—';
  const box = 'p-2.5 rounded-xl bg-slate-50 dark:bg-ioc-panel2 border border-slate-100 dark:border-ioc-border';
  const cap = 'text-nano font-bold uppercase tracking-wide text-slate-400 dark:text-ioc-dim';
  return createPortal(
    <div data-testid="event-detail-modal" role="dialog" aria-modal="true" onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}
      className="fixed inset-0 z-[210000] flex items-center justify-center p-4 bg-black/75 backdrop-blur-md">
      <div className="relative w-[95vw] max-w-4xl rounded-2xl border border-slate-200 dark:border-ioc-border bg-white dark:bg-ioc-panel shadow-2xl overflow-hidden flex flex-col max-h-[90dvh]">
        <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-slate-100 dark:border-ioc-border shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: event.color || '#3b82f6' }} />
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-ioc-text m-0 truncate">Chi tiết sự kiện: {event.label || event.category || 'An ninh'}</h3>
            <span className={`px-2 py-0.5 rounded-md text-nano font-bold shrink-0 ${sevCls}`}>{sevLabel}</span>
          </div>
          <button type="button" onClick={onClose} aria-label="Đóng" className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-ioc-panel2 transition-colors cursor-pointer"><X size={18} /></button>
        </div>
        <div className="p-4 overflow-y-auto grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-7 flex flex-col gap-3">
            <div className="relative aspect-video w-full rounded-xl overflow-hidden bg-slate-950 border border-slate-200 dark:border-ioc-border">
              {event.snapshot || event.image ? <img src={event.snapshot || event.image} alt={event.title} className="w-full h-full object-contain" /> : (
                <div className="w-full h-full flex flex-col items-center justify-center text-slate-500 gap-2 text-xs"><Camera size={28} /><span>Không có ảnh chụp sự kiện</span></div>
              )}
              <div className="absolute bottom-2 left-2 px-2 py-1 rounded-lg bg-black/70 backdrop-blur-xs text-micro font-mono text-white flex items-center gap-1.5 tabular-nums"><Clock size={12} /><span>{event.time}</span></div>
              {event.confidence != null && <div className="absolute top-2 right-2 px-2 py-1 rounded-lg bg-black/70 backdrop-blur-xs text-micro font-bold text-emerald-300 tabular-nums">AI {conf}</div>}
            </div>
            <div className="p-3 rounded-xl border border-slate-100 dark:border-ioc-border bg-slate-50/70 dark:bg-ioc-panel2">
              <div className="text-micro font-bold text-slate-500 dark:text-ioc-muted mb-2">Tiến độ xử lý trực ban</div>
              <div className="grid grid-cols-3 gap-2">
                {['Tiếp nhận', 'Xác minh', 'Hoàn tất'].map((s, i) => (
                  <div key={s} className="flex flex-col gap-1">
                    <div className={`h-1.5 rounded-full transition-colors ${i <= step ? (i === 2 ? 'bg-emerald-500' : i === 1 ? 'bg-blue-500' : 'bg-amber-500') : 'bg-slate-200 dark:bg-ioc-bg'}`} />
                    <span className={`text-nano font-bold ${i === step ? 'text-slate-900 dark:text-ioc-text' : i <= step ? 'text-slate-600 dark:text-ioc-muted' : 'text-slate-400 dark:text-ioc-dim'}`}>{s}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <div className="md:col-span-5 flex flex-col justify-between gap-3">
            <div className="space-y-3">
              <div>
                <h4 className="text-base font-bold text-slate-900 dark:text-ioc-text m-0 leading-snug">{event.title}</h4>
                {event.description && <p className="text-xs text-slate-600 dark:text-ioc-muted mt-1.5 mb-0 leading-relaxed">{event.description}</p>}
              </div>
              <div className="space-y-2 text-xs">
                <div className={box}>
                  <span className={`${cap} block`}>Vị trí / Camera</span>
                  <div className="flex items-start gap-1.5 mt-1 font-semibold text-slate-800 dark:text-ioc-text"><MapPin size={13} className="text-rose-500 shrink-0 mt-0.5" /><span>{event.cameraName ? `${event.cameraName} • ${event.location}` : event.location}</span></div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className={box}><span className={`${cap} block`}>Phân loại AI</span><span className="font-bold text-slate-800 dark:text-ioc-text mt-1 block truncate">{event.moduleName || event.label || event.category}</span></div>
                  <div className={box}><span className={`${cap} block`}>Trạng thái xử lý</span><span className="font-bold text-slate-800 dark:text-ioc-text mt-1 block truncate">{event.statusLabel}</span></div>
                </div>
                <div className={`${box} flex items-center justify-between`}>
                  <span className={`${cap} flex items-center gap-1`}><ShieldAlert size={12} />Độ tin cậy AI</span>
                  <span className="font-extrabold text-slate-900 dark:text-ioc-text tabular-nums">{conf}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-t border-slate-100 dark:border-ioc-border bg-slate-50/70 dark:bg-ioc-panel2/70 shrink-0">
          <div className="flex flex-wrap items-center gap-2">
            {matchedCamera && onOpenCamera && (
              <button type="button" onClick={() => onOpenCamera(matchedCamera)} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors cursor-pointer">
                <Play size={13} fill="currentColor" /><span>Xem Camera Trực Tiếp</span>
              </button>
            )}
            {event.processingStatus !== 'verifying' && event.processingStatus !== 'resolved' && (
              <button type="button" disabled={updating} onClick={() => onUpdateStatus?.('PROCESSING')} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 dark:bg-ioc-warn-bg border border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300 text-xs font-bold transition-colors cursor-pointer disabled:opacity-60">
                <Eye size={13} /><span>Tiếp nhận xác minh</span>
              </button>
            )}
            {event.processingStatus !== 'resolved' && (
              <button type="button" disabled={updating} onClick={() => onUpdateStatus?.('RESOLVED')} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-60">
                <CheckCircle2 size={13} /><span>Đánh dấu đã xử lý</span>
              </button>
            )}
          </div>
          <button type="button" onClick={onClose} className="px-4 py-1.5 rounded-xl border border-slate-200 dark:border-ioc-border bg-white dark:bg-ioc-panel text-xs font-bold text-slate-700 dark:text-ioc-text hover:bg-slate-50 dark:hover:bg-ioc-panel2 transition-colors cursor-pointer">Đóng</button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

