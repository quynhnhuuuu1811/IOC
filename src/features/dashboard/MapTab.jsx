// Tab "Bản đồ" (XaPhuongMapCanvas gốc): dải KPI vận hành, bản đồ GIS địa bàn + bộ lọc lớp camera,
// cột trực ban (Cảnh báo / Điểm chốt) và dải camera trực tiếp.
import { useEffect, useMemo, useState } from 'react';
import { Activity, BellRing, Camera, Car, Flame, Layers, MapPin, PanelBottomClose, PanelBottomOpen, Radio, Shield, ShieldAlert, WifiOff, Map as MapIcon } from 'lucide-react';
import PsGisMap from './PsGisMap';
import LiveCamStrip from './LiveCamStrip';
import { AlertList, CameraRail } from './PsShared';
import { cameraType, parseMeta } from './psUtils';

const KPI = 'flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-left transition-all cursor-pointer shadow-xs';
const KPI_IDLE = 'border-slate-200/90 dark:border-ioc-border bg-white dark:bg-ioc-panel';
const ICON = 'w-8 h-8 rounded-lg flex items-center justify-center shrink-0';
const LABEL = 'text-micro font-semibold text-slate-500 dark:text-ioc-muted truncate';
const VALUE = 'text-base font-extrabold text-slate-900 dark:text-ioc-text tabular-nums leading-tight';

/** Dải KPI vận hành (tr gốc) */
function OperationalStrip({ totalCameras = 0, onlineCameras = 0, securityCameras = 0, trafficCameras = 0, totalAreas = 0, pendingAlerts = 0, criticalAlerts = 0, todayEvents = 0, isRealtimeConnected = false, isAiEnabled = true, activeAlertFilter = 'all', activeRailTab = 'alerts', onSelectAlertFilter, onOpenCameraRail }) {
  const offline = Math.max(0, totalCameras - onlineCameras);
  const pct = totalCameras > 0 ? Math.round((onlineCameras / totalCameras) * 100) : 0;
  return (
    <div data-testid="xaphuong-operational-strip" className="flex flex-col xl:flex-row xl:items-stretch gap-2.5 shrink-0">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 flex-1 min-w-0">
        <button type="button" data-testid="op-kpi-cameras" onClick={() => onOpenCameraRail?.(offline > 0 ? 'offline' : 'all')}
          className={`${KPI} ${activeRailTab === 'cameras' ? 'border-blue-500 ring-1 ring-blue-500/40 bg-blue-50/40 dark:bg-ioc-accent-bg' : `${KPI_IDLE} hover:border-blue-400/70 dark:hover:border-ioc-accent/60`}`}>
          <div className="flex items-center gap-2.5 min-w-0">
            <div className={`${ICON} bg-emerald-50 dark:bg-ioc-ok-bg text-emerald-600 dark:text-emerald-400`}><Camera size={16} /></div>
            <div className="min-w-0">
              <div className={LABEL}>Camera trực tuyến</div>
              <div className="flex items-baseline gap-1.5">
                <span className={VALUE}>{onlineCameras}/{totalCameras}</span>
                <span className="text-micro font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">{pct}%</span>
              </div>
            </div>
          </div>
          {offline > 0 ? (
            <span className="px-2 py-0.5 rounded-md text-nano font-bold bg-rose-50 text-rose-600 dark:bg-ioc-danger-bg dark:text-rose-400 shrink-0 tabular-nums">{offline} mất tín hiệu</span>
          ) : totalCameras > 0 && (
            <span className="hidden sm:inline-flex px-2 py-0.5 rounded-md text-nano font-bold bg-emerald-50 text-emerald-700 dark:bg-ioc-ok-bg dark:text-emerald-300 shrink-0">100% ổn định</span>
          )}
        </button>
        {isAiEnabled ? (
          <>
            <button type="button" data-testid="op-kpi-pending" onClick={() => onSelectAlertFilter?.(activeRailTab === 'alerts' && activeAlertFilter === 'pending' ? 'all' : 'pending')}
              className={`${KPI} ${activeRailTab === 'alerts' && activeAlertFilter === 'pending' ? 'border-amber-500 ring-1 ring-amber-500/40 bg-amber-50/50 dark:bg-ioc-warn-bg' : `${KPI_IDLE} hover:border-amber-400/70`}`}>
              <div className="flex items-center gap-2.5 min-w-0">
                <div className={`${ICON} bg-amber-50 dark:bg-ioc-warn-bg text-amber-600 dark:text-amber-400`}><BellRing size={16} /></div>
                <div className="min-w-0"><div className={LABEL}>Chờ tiếp nhận xử lý</div><div className={VALUE}>{pendingAlerts}</div></div>
              </div>
              {pendingAlerts > 0 && <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse shrink-0" />}
            </button>
            <button type="button" data-testid="op-kpi-critical" onClick={() => onSelectAlertFilter?.(activeRailTab === 'alerts' && activeAlertFilter === 'critical' ? 'all' : 'critical')}
              className={`${KPI} ${activeRailTab === 'alerts' && activeAlertFilter === 'critical' ? 'border-rose-500 ring-1 ring-rose-500/40 bg-rose-50/50 dark:bg-ioc-danger-bg' : `${KPI_IDLE} hover:border-rose-400/70`}`}>
              <div className="flex items-center gap-2.5 min-w-0">
                <div className={`${ICON} bg-rose-50 dark:bg-ioc-danger-bg text-rose-600 dark:text-rose-400`}><Flame size={16} /></div>
                <div className="min-w-0"><div className={LABEL}>Mức độ cao / Khẩn cấp</div><div className="text-base font-extrabold text-rose-600 dark:text-rose-400 tabular-nums leading-tight">{criticalAlerts}</div></div>
              </div>
              {criticalAlerts > 0 && <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping shrink-0" />}
            </button>
            <button type="button" data-testid="op-kpi-today" onClick={() => onSelectAlertFilter?.('all')} className={`${KPI} ${KPI_IDLE} hover:border-blue-400/70 dark:hover:border-ioc-accent/60`}>
              <div className="flex items-center gap-2.5 min-w-0">
                <div className={`${ICON} bg-blue-50 dark:bg-ioc-accent-bg text-blue-600 dark:text-ioc-accent`}><Activity size={16} /></div>
                <div className="min-w-0"><div className={LABEL}>Sự kiện 24h qua</div><div className={VALUE}>{todayEvents}</div></div>
              </div>
              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-nano font-bold shrink-0 ${isRealtimeConnected ? 'bg-emerald-50 text-emerald-700 dark:bg-ioc-ok-bg dark:text-emerald-300' : 'bg-slate-100 text-slate-500 dark:bg-ioc-panel2 dark:text-ioc-muted'}`}>
                <Radio size={10} className={isRealtimeConnected ? 'animate-pulse' : ''} /><span>{isRealtimeConnected ? 'Trực tiếp' : 'Đồng bộ'}</span>
              </span>
            </button>
          </>
        ) : (
          <>
            <button type="button" data-testid="op-kpi-offline" onClick={() => onOpenCameraRail?.('offline')} className={`${KPI} ${KPI_IDLE} hover:border-rose-400/70`}>
              <div className="flex items-center gap-2.5 min-w-0">
                <div className={`${ICON} bg-rose-50 dark:bg-ioc-danger-bg text-rose-600 dark:text-rose-400`}><WifiOff size={16} /></div>
                <div className="min-w-0"><div className={LABEL}>Camera mất tín hiệu</div><div className={VALUE}>{offline}</div></div>
              </div>
            </button>
            <div data-testid="op-kpi-areas" className={`${KPI.replace(' cursor-pointer', '')} ${KPI_IDLE}`}>
              <div className="flex items-center gap-2.5 min-w-0">
                <div className={`${ICON} bg-blue-50 dark:bg-ioc-accent-bg text-blue-600 dark:text-ioc-accent`}><MapPin size={16} /></div>
                <div className="min-w-0"><div className={LABEL}>Thôn / Khu vực quản lý</div><div className={VALUE}>{totalAreas}</div></div>
              </div>
            </div>
            <div data-testid="op-kpi-camera-split" className={`${KPI.replace(' cursor-pointer', '')} ${KPI_IDLE}`}>
              <div className="flex items-center gap-2.5 min-w-0">
                <div className={`${ICON} bg-slate-100 dark:bg-ioc-panel2 text-slate-600 dark:text-ioc-muted`}><Shield size={16} /></div>
                <div className="min-w-0"><div className={LABEL}>Cơ cấu điểm chốt</div><div className="text-xs font-bold text-slate-900 dark:text-ioc-text tabular-nums truncate">{securityCameras} An ninh · {trafficCameras} Giao thông</div></div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

const LAYER_BTN = (on) => `inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${on ? 'bg-white dark:bg-ioc-panel text-blue-600 dark:text-ioc-accent shadow-xs' : 'text-slate-600 dark:text-ioc-muted hover:text-slate-900 dark:hover:text-ioc-text'}`;
const RAIL_TAB = (on) => `inline-flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${on ? 'bg-white dark:bg-ioc-panel text-blue-600 dark:text-ioc-accent shadow-xs' : 'text-slate-600 dark:text-ioc-muted hover:text-slate-900 dark:hover:text-ioc-text'}`;
const MOBILE_TAB = (on) => `flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${on ? 'bg-blue-600 text-white' : 'text-slate-600 dark:text-ioc-muted hover:bg-slate-100 dark:hover:bg-ioc-panel2'}`;

export default function MapTab({
  commune, organization, sites = [], areas = [], zones = [], cameras = [], events = [], cameraLookup = null,
  loadingEvents = false, isRealtimeConnected = false, isAiEnabled = true, canShowLiveCam = true, canViewEventsPage = true,
  onSelectCamera, onSelectEvent, toast,
}) {
  const [layer, setLayer] = useState('all');
  const [alertFilter, setAlertFilter] = useState('all');
  const [camFilter, setCamFilter] = useState('all');
  const [railTab, setRailTab] = useState(() => (isAiEnabled ? 'alerts' : 'cameras'));
  const [mobileView, setMobileView] = useState('map');
  const [wallCollapsed, setWallCollapsed] = useState(false);
  const [areaId, setAreaId] = useState('all');
  const [focusCam, setFocusCam] = useState(null);

  const siteNum = useMemo(() => { const n = Number(commune?.siteId ?? commune?.id); return Number.isFinite(n) ? n : null; }, [commune]);
  useEffect(() => { setAreaId('all'); setFocusCam(null); }, [commune?.id]);
  const site = useMemo(() => sites.find((s) => Number(s.id) === siteNum) || null, [sites, siteNum]);
  const siteAreas = useMemo(() => (siteNum == null ? areas : areas.filter((a) => Number(a.site_id ?? a.parent_id) === siteNum)), [areas, siteNum]);
  const selectedArea = areaId !== 'all' ? siteAreas.find((a) => String(a.id) === String(areaId)) || null : null;

  const alertCount = useMemo(() => {
    const m = {};
    if (isAiEnabled) events.forEach((e) => { [e.camera_code, e.camera_id, e.cameraName].map((x) => String(x || '').trim()).filter(Boolean).forEach((k) => { m[k] = (m[k] || 0) + 1; }); });
    return m;
  }, [events, isAiEnabled]);

  // Camera của địa bàn đang chọn (G gốc)
  const camList = useMemo(() => {
    const areaMap = new Map(siteAreas.map((a) => [Number(a.id), a]));
    const zoneMap = new Map(zones.map((z) => [Number(z.id), z]));
    const lat0 = Number(commune?.lat ?? 16.0544); const lng0 = Number(commune?.lng ?? 108.2772);
    return cameras.filter((c) => !((siteNum != null && c.site_id != null && Number(c.site_id) !== siteNum) || (areaId !== 'all' && c.area_id != null && String(c.area_id) !== String(areaId))))
      .map((c, i) => {
        const meta = parseMeta(c.device_filters || c.meta);
        const code = c.code || String(c.id || `cam-${i}`);
        const areaName = c.area_name || areaMap.get(Number(c.area_id))?.name || '';
        const zoneName = c.zone_name || zoneMap.get(Number(c.zone_id))?.name || '';
        const lat = Number(c.latitude ?? c.lat ?? lat0); const lng = Number(c.longitude ?? c.lng ?? lng0);
        return {
          id: c.id || code, code, name: c.name || code, type: cameraType(c), status: String(c.status || 'ONLINE').toLowerCase() === 'offline' ? 'offline' : 'online',
          address: meta.address || c.location || [zoneName, areaName, commune?.name].filter(Boolean).join(', '), areaId: c.area_id, areaName, zoneId: c.zone_id, zoneName, zone_name: zoneName, siteId: c.site_id,
          alerts: alertCount[code] || alertCount[String(c.id)] || alertCount[String(c.name || '')] || 0, lat, lng, latitude: lat, longitude: lng, rawCamera: c,
        };
      });
  }, [cameras, siteNum, areaId, commune, siteAreas, zones, alertCount]);
  const securityCount = camList.filter((c) => c.type === 'security').length;
  const trafficCount = camList.filter((c) => c.type === 'traffic').length;
  const perArea = useMemo(() => {
    const m = new Map();
    cameras.forEach((c) => { if (siteNum != null && c.site_id != null && Number(c.site_id) !== siteNum) return; const k = String(c.area_id ?? ''); if (k) m.set(k, (m.get(k) || 0) + 1); });
    return m;
  }, [cameras, siteNum]);
  const shownCams = useMemo(() => (layer === 'all' ? camList : camList.filter((c) => c.type === layer)), [camList, layer]);
  const onlineCount = shownCams.filter((c) => c.status === 'online').length;

  const railEvents = useMemo(() => {
    if (!isAiEnabled) return [];
    if (areaId === 'all' && layer === 'all') return events;
    const ids = new Set(shownCams.map((c) => String(c.id)));
    const codes = new Set(shownCams.map((c) => String(c.code || '').toLowerCase()).filter(Boolean));
    const names = new Set(shownCams.map((c) => String(c.name || '').toLowerCase()).filter(Boolean));
    return events.filter((e) => {
      const id = String(e.camera_id || ''); const code = String(e.camera_code || '').toLowerCase(); const nm = String(e.cameraName || '').toLowerCase();
      return (id && ids.has(id)) || (code && codes.has(code)) || (nm && names.has(nm));
    });
  }, [events, isAiEnabled, areaId, layer, shownCams]);
  const pending = railEvents.filter((e) => (e.processingStatus || 'pending') === 'pending').length;
  const critical = railEvents.filter((e) => ['critical', 'high'].includes(String(e.severity || '').toLowerCase())).length;
  const last24 = railEvents.filter((e) => !Number.isFinite(e.timestampMs) || e.timestampMs >= Date.now() - 864e5).length;
  const tab = isAiEnabled ? railTab : 'cameras';

  return (
    <div className="flex flex-col gap-2.5 h-full min-h-0">
      <OperationalStrip totalCameras={shownCams.length} onlineCameras={onlineCount} securityCameras={securityCount} trafficCameras={trafficCount} totalAreas={siteAreas.length}
        pendingAlerts={pending} criticalAlerts={critical} todayEvents={last24} isRealtimeConnected={isRealtimeConnected} isAiEnabled={isAiEnabled}
        activeAlertFilter={alertFilter} activeRailTab={tab}
        onSelectAlertFilter={(f) => { setAlertFilter(f); setRailTab('alerts'); setMobileView('alerts'); }}
        onOpenCameraRail={(f = 'all') => { setRailTab('cameras'); setCamFilter(f); setMobileView('cameras'); }} />
      <div data-testid="xaphuong-mobile-switcher" className="flex lg:hidden items-center gap-1 p-1 rounded-xl border border-slate-200/90 dark:border-ioc-border bg-white dark:bg-ioc-panel shrink-0">
        <button type="button" onClick={() => setMobileView('map')} className={MOBILE_TAB(mobileView === 'map')}><MapIcon size={14} /><span>Bản đồ</span></button>
        {isAiEnabled && (
          <button type="button" onClick={() => { setMobileView('alerts'); setRailTab('alerts'); }} className={MOBILE_TAB(mobileView === 'alerts')}>
            <ShieldAlert size={14} /><span>Cảnh báo</span>{pending > 0 && <span className="px-1.5 py-0.5 rounded-full text-nano font-extrabold bg-rose-500 text-white tabular-nums">{pending}</span>}
          </button>
        )}
        <button type="button" onClick={() => { setMobileView('cameras'); setRailTab('cameras'); }} className={MOBILE_TAB(mobileView === 'cameras')}>
          <Camera size={14} /><span>Điểm chốt</span><span className="text-nano opacity-80 tabular-nums">({shownCams.length})</span>
        </button>
      </div>
      <div className="grid grid-cols-12 gap-2.5 items-stretch flex-1 min-h-0">
        <div className={`col-span-12 lg:col-span-8 xl:col-span-9 min-w-0 flex-col h-full min-h-[420px] lg:min-h-0 rounded-2xl border border-slate-200/90 dark:border-ioc-border bg-white dark:bg-ioc-panel shadow-xs overflow-hidden ${mobileView === 'map' ? 'flex' : 'hidden lg:flex'}`}>
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-b border-slate-100 dark:border-ioc-border bg-slate-50/70 dark:bg-ioc-panel2/80 shrink-0">
            <div className="flex items-center gap-2 flex-wrap">
              {siteAreas.length > 0 && (
                <div className="relative flex items-center">
                  <MapPin size={13} className="pointer-events-none absolute left-2.5 text-slate-400 dark:text-ioc-dim" />
                  <select data-testid="map-area-select" aria-label="Chọn thôn / khu vực" value={areaId} onChange={(e) => { setAreaId(e.target.value); setFocusCam(null); }}
                    className="h-8 pl-7 pr-3 rounded-lg text-xs font-semibold bg-white dark:bg-ioc-panel text-slate-700 dark:text-ioc-text border border-slate-200 dark:border-ioc-border focus:outline-none focus:border-blue-500 cursor-pointer">
                    <option value="all">Tất cả thôn / khu vực ({siteAreas.length})</option>
                    {siteAreas.map((a) => { const n = perArea.get(String(a.id)) || 0; return <option key={a.id} value={String(a.id)}>{n > 0 ? `${a.name} (${n})` : a.name}</option>; })}
                  </select>
                </div>
              )}
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <div className="inline-flex items-center rounded-lg bg-slate-200/70 dark:bg-ioc-bg p-0.5 border border-slate-200/80 dark:border-ioc-border">
                <button type="button" data-testid="map-layer-all" onClick={() => setLayer('all')} className={LAYER_BTN(layer === 'all')}><Layers size={12} /><span>Tất cả</span><span className="text-nano opacity-75 tabular-nums">({camList.length})</span></button>
                <button type="button" data-testid="map-layer-security" onClick={() => setLayer('security')} className={LAYER_BTN(layer === 'security')}><Shield size={12} /><span>An ninh</span><span className="text-nano opacity-75 tabular-nums">({securityCount})</span></button>
                <button type="button" data-testid="map-layer-traffic" onClick={() => setLayer('traffic')} className={LAYER_BTN(layer === 'traffic')}><Car size={12} /><span>Giao thông</span><span className="text-nano opacity-75 tabular-nums">({trafficCount})</span></button>
              </div>
              {canShowLiveCam && (
                <button type="button" data-testid="map-toggle-live-wall" onClick={() => setWallCollapsed((v) => !v)} title={wallCollapsed ? 'Hiện tường camera trực tiếp' : 'Thu gọn tường camera trực tiếp'}
                  className={`hidden lg:inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${wallCollapsed ? 'bg-white dark:bg-ioc-panel border-slate-200 dark:border-ioc-border text-slate-600 dark:text-ioc-muted hover:text-slate-900 dark:hover:text-ioc-text' : 'bg-blue-50 dark:bg-ioc-accent-bg border-blue-200 dark:border-ioc-accent/50 text-blue-700 dark:text-ioc-accent'}`}>
                  {wallCollapsed ? <PanelBottomOpen size={14} /> : <PanelBottomClose size={14} />}<span>Tường camera</span>
                </button>
              )}
            </div>
          </div>
          <div data-testid="xaphuong-gis-container" className="relative flex-1 min-h-[360px] lg:min-h-0 h-full bg-slate-950 overflow-hidden">
            <PsGisMap organization={organization} sites={sites} selectedSite={site} areas={siteAreas} selectedArea={selectedArea} zones={zones} cameras={shownCams}
              allowOrgMap={!!organization?.meta?.allow_org_map} onSelectCamera={(c) => { setFocusCam(c); onSelectCamera?.(c); }} />
          </div>
        </div>
        <div data-testid="xaphuong-duty-rail" className={`col-span-12 lg:col-span-4 xl:col-span-3 min-w-0 flex-col h-full min-h-[420px] lg:min-h-0 rounded-2xl border border-slate-200/90 dark:border-ioc-border bg-white dark:bg-ioc-panel p-3 shadow-xs overflow-hidden ${mobileView !== 'map' ? 'flex' : 'hidden lg:flex'}`}>
          {isAiEnabled && (
            <div className="grid grid-cols-2 gap-1 p-1 mb-2 rounded-xl bg-slate-100 dark:bg-ioc-panel2 border border-slate-200/70 dark:border-ioc-border shrink-0">
              <button type="button" data-testid="duty-rail-tab-alerts" onClick={() => setRailTab('alerts')} className={RAIL_TAB(tab === 'alerts')}>
                <ShieldAlert size={13} /><span>Cảnh báo</span><span className="px-1.5 py-0.5 rounded-md text-nano font-extrabold bg-rose-50 dark:bg-ioc-danger-bg text-rose-600 dark:text-rose-400 tabular-nums">{railEvents.length}</span>
              </button>
              <button type="button" data-testid="duty-rail-tab-cameras" onClick={() => setRailTab('cameras')} className={RAIL_TAB(tab === 'cameras')}>
                <Camera size={13} /><span>Điểm chốt</span><span className="px-1.5 py-0.5 rounded-md text-nano font-extrabold bg-slate-200/70 dark:bg-ioc-bg text-slate-700 dark:text-ioc-text tabular-nums">{shownCams.length}</span>
              </button>
            </div>
          )}
          {tab === 'alerts' && isAiEnabled ? (
            <AlertList events={railEvents} loading={loadingEvents} communeName={commune?.name || ''} onSelectEvent={onSelectEvent} onPlayCamera={onSelectCamera} cameraLookup={cameraLookup}
              maxItems={14} quickFilter={alertFilter} onChangeQuickFilter={setAlertFilter} canViewEventsPage={canViewEventsPage} embedded />
          ) : (
            <CameraRail cameras={shownCams} loading={loadingEvents} isAiEnabled={isAiEnabled} selectedCameraId={focusCam?.id ?? null} statusFilter={camFilter} onChangeStatusFilter={setCamFilter}
              onFocusCamera={(c) => { setFocusCam(c); onSelectCamera?.(c); }} onPlayCamera={onSelectCamera} embedded={isAiEnabled} />
          )}
        </div>
      </div>
      {canShowLiveCam && (
        <LiveCamStrip cameras={shownCams} communeName={commune?.name || ''} onSelectCamera={onSelectCamera} isCollapsed={wallCollapsed} onToggleCollapse={setWallCollapsed} toast={toast} />
      )}
    </div>
  );
}
