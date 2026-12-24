// Bản đồ GIS của Dashboard Xã Phường (HierarchyMap gốc, mapMode "gis"): nền Google vệ tinh / tiêu chuẩn,
// ranh giới Site (cam nét đứt) + Thôn/Khu vực (xanh lơ nét đứt) + Phân khu, nhãn tên, marker camera,
// chip địa bàn đang xem và bộ chuyển nền bản đồ ở góc trên.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Map as MlMap, Marker, NavigationControl, LngLatBounds, setWorkerUrl } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import 'maplibre-gl/dist/maplibre-gl.css';
import { ChevronRight, Layers, Map as MapIcon, Tag } from 'lucide-react';
import { closeRing, centroid, zoneColor } from '@/features/floorplan/gisUtils';

setWorkerUrl(workerUrl);

const GOOGLE = (lyrs) => `https://mt1.google.com/vt/lyrs=${lyrs}&hl=vi&gl=VN&x={x}&y={y}&z={z}`;
const BASEMAPS = { standard: GOOGLE('m'), satellite: GOOGLE('s'), satellite_hybrid: GOOGLE('y') };
const DEFAULT_CENTER = [106.558491, 20.317133];
const fc = (features) => ({ type: 'FeatureCollection', features });
const poly = (it, props = {}) => ({ type: 'Feature', properties: { id: String(it.id), name: it.name ?? '', ...props }, geometry: { type: 'Polygon', coordinates: closeRing(it.gps_polygon) } });

function addLayers(m) {
  for (const id of ['dashboard-org-src', 'dashboard-site-src', 'dashboard-area-src', 'dashboard-zones-src']) m.addSource(id, { type: 'geojson', data: fc([]) });
  const sel = (a, b) => ['case', ['boolean', ['get', 'isSelected'], false], a, b];
  m.addLayer({ id: 'dashboard-org-fill', type: 'fill', source: 'dashboard-org-src', paint: { 'fill-color': '#10b981', 'fill-opacity': 0.08 } });
  m.addLayer({ id: 'dashboard-org-stroke-bg', type: 'line', source: 'dashboard-org-src', paint: { 'line-color': '#020617', 'line-width': 5, 'line-opacity': 0.45 } });
  m.addLayer({ id: 'dashboard-org-stroke', type: 'line', source: 'dashboard-org-src', paint: { 'line-color': '#10b981', 'line-width': 3.5, 'line-dasharray': [10 / 3.5, 5 / 3.5] } });
  m.addLayer({ id: 'dashboard-site-fill', type: 'fill', source: 'dashboard-site-src', paint: { 'fill-color': '#f59e0b', 'fill-opacity': sel(0.2, 0.09) } });
  m.addLayer({ id: 'dashboard-site-stroke-bg', type: 'line', source: 'dashboard-site-src', paint: { 'line-color': '#020617', 'line-width': 4.5, 'line-opacity': 0.35 } });
  m.addLayer({ id: 'dashboard-site-stroke', type: 'line', source: 'dashboard-site-src', paint: { 'line-color': sel('#f59e0b', '#fbbf24'), 'line-width': sel(3.8, 2.6), 'line-opacity': sel(1, 0.78), 'line-dasharray': [8 / 3.8, 5 / 3.8] } });
  m.addLayer({ id: 'dashboard-area-fill', type: 'fill', source: 'dashboard-area-src', paint: { 'fill-color': '#06b6d4', 'fill-opacity': sel(0.32, 0.22) } });
  m.addLayer({ id: 'dashboard-area-stroke-bg', type: 'line', source: 'dashboard-area-src', paint: { 'line-color': '#020617', 'line-width': 4, 'line-opacity': 0.3 } });
  m.addLayer({ id: 'dashboard-area-stroke', type: 'line', source: 'dashboard-area-src', paint: { 'line-color': sel('#22d3ee', '#0891b2'), 'line-width': sel(3.5, 3), 'line-dasharray': [6 / 3, 3 / 3] } });
  m.addLayer({ id: 'dashboard-zones-fill', type: 'fill', source: 'dashboard-zones-src', paint: { 'fill-color': ['get', 'color'], 'fill-opacity': sel(0.5, 0.35) } });
  m.addLayer({ id: 'dashboard-zones-stroke-bg', type: 'line', source: 'dashboard-zones-src', paint: { 'line-color': '#020617', 'line-width': 3.8, 'line-opacity': 0.35 } });
  m.addLayer({ id: 'dashboard-zones-stroke', type: 'line', source: 'dashboard-zones-src', paint: { 'line-color': sel('#fde047', ['get', 'color']), 'line-width': sel(3.8, 3), 'line-opacity': sel(1, 0.9) } });
}

/** Lớp marker camera như Sr() của bản gốc */
function camClass({ problem, online, active, hovered }) {
  if (hovered) return 'w-7 h-7 rounded-full flex items-center justify-center border-2 border-sky-300 dark:border-sky-400 shadow-xl cursor-pointer scale-125 transition-transform bg-sky-500 text-white font-bold ring-4 ring-sky-300/80';
  const base = active
    ? 'w-7 h-7 rounded-full flex items-center justify-center border-2 border-slate-200 dark:border-ioc-panel shadow-xl cursor-pointer scale-125 transition-transform'
    : 'w-7 h-7 rounded-full flex items-center justify-center border-2 border-slate-200 dark:border-ioc-panel shadow-lg cursor-pointer group-hover:scale-125 transition-transform';
  if (problem) return `${base} bg-red-600 text-white ring-4 ring-red-400/80 animate-pulse`;
  return online ? `${base} bg-emerald-600 text-white ring-2 ring-emerald-400/50` : `${base} bg-slate-600 text-white ring-2 ring-slate-400/50`;
}
const CAM_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/></svg>';

function fitPoints(m, pts, { padding = 40, maxZoom = 16, duration = 600 } = {}) {
  if (!m || !pts?.length) return false;
  if (pts.length === 1) { m.flyTo({ center: pts[0], zoom: maxZoom, duration }); return true; }
  const b = pts.reduce((acc, p) => acc.extend(p), new LngLatBounds(pts[0], pts[0]));
  m.fitBounds(b, { padding, maxZoom, duration });
  return true;
}

export default function PsGisMap({ organization, sites = [], selectedSite, areas = [], selectedArea = null, zones = [], cameras = [], allowOrgMap = false, onSelectCamera }) {
  const el = useRef(null);
  const mapRef = useRef(null);
  const [ready, setReady] = useState(false);
  const [basemap, setBasemap] = useState('satellite');
  const [labels, setLabels] = useState(false);
  const [activeCam, setActiveCam] = useState(null);
  const [, setTick] = useState(0);
  const selRef = useRef(onSelectCamera); selRef.current = onSelectCamera;

  const level = selectedArea ? 'area' : 'site';
  const shownAreas = useMemo(() => (selectedArea ? areas.filter((a) => String(a.id) === String(selectedArea.id)) : areas).filter((a) => a.gps_polygon?.length >= 3), [areas, selectedArea]);
  const shownZones = useMemo(() => (selectedArea ? zones.filter((z) => String(z.area_id) === String(selectedArea.id) && z.gps_polygon?.length >= 3) : []), [zones, selectedArea]);

  useEffect(() => {
    const style = {
      version: 8,
      sources: Object.fromEntries(Object.entries(BASEMAPS).map(([k, url]) => [`bm-${k}`, { type: 'raster', tiles: [url], tileSize: 256, maxzoom: 20 }])),
      layers: [
        { id: 'bg', type: 'background', paint: { 'background-color': '#0f172a' } },
        ...Object.keys(BASEMAPS).map((k) => ({ id: `bm-${k}`, type: 'raster', source: `bm-${k}`, layout: { visibility: k === 'satellite' ? 'visible' : 'none' } })),
      ],
    };
    const center = selectedSite?.longitude != null ? [Number(selectedSite.longitude), Number(selectedSite.latitude)] : DEFAULT_CENTER;
    const m = new MlMap({ container: el.current, style, center, zoom: 14.8, attributionControl: false, maxZoom: 21 });
    m.addControl(new NavigationControl({ showCompass: true }), 'top-right');
    m.on('load', () => { addLayers(m); setReady(true); });
    m.on('click', () => setActiveCam(null));
    let raf = 0;
    const bump = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => setTick((t) => t + 1)); };
    m.on('move', bump); m.on('resize', bump); m.on('load', bump);
    mapRef.current = m;
    const ro = new ResizeObserver(() => m.resize());
    ro.observe(el.current);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); m.remove(); mapRef.current = null; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const m = mapRef.current; if (!m || !ready) return;
    const active = basemap === 'satellite' ? (labels ? 'satellite_hybrid' : 'satellite') : 'standard';
    for (const k of Object.keys(BASEMAPS)) m.setLayoutProperty(`bm-${k}`, 'visibility', k === active ? 'visible' : 'none');
  }, [ready, basemap, labels]);

  // Ranh giới + nhãn
  useEffect(() => {
    const m = mapRef.current; if (!m || !ready) return undefined;
    const orgPts = organization?.gps_polygon || [];
    const siteFeats = sites.filter((s) => s.gps_polygon?.length >= 3 && (allowOrgMap || String(s.id) === String(selectedSite?.id)))
      .map((s) => poly(s, { isSelected: String(s.id) === String(selectedSite?.id) }));
    m.getSource('dashboard-org-src')?.setData(fc(allowOrgMap && orgPts.length >= 3 ? [poly({ ...organization, gps_polygon: orgPts })] : []));
    m.getSource('dashboard-site-src')?.setData(fc(siteFeats));
    m.getSource('dashboard-area-src')?.setData(fc(shownAreas.map((a) => poly(a, { isSelected: String(a.id) === String(selectedArea?.id) }))));
    m.getSource('dashboard-zones-src')?.setData(fc(shownZones.map((z, i) => poly(z, { color: zoneColor(z, i) }))));
    return undefined;
  }, [ready, organization, sites, selectedSite, shownAreas, shownZones, selectedArea, allowOrgMap, level]);

  // Khung nhìn theo cấp đang xem
  useEffect(() => {
    const m = mapRef.current; if (!m || !ready) return;
    m.resize();
    if (level === 'area') {
      const pts = selectedArea?.gps_polygon?.length >= 3 ? selectedArea.gps_polygon : [];
      if (!fitPoints(m, pts, { padding: 32, maxZoom: 17.5 })) {
        const c = selectedSite?.longitude != null ? [Number(selectedSite.longitude), Number(selectedSite.latitude)] : DEFAULT_CENTER;
        m.flyTo({ center: c, zoom: 17.2, duration: 600 });
      }
      return;
    }
    if (allowOrgMap) {
      const pts = [...(organization?.gps_polygon || []), ...sites.flatMap((s) => (s.gps_polygon?.length >= 3 ? s.gps_polygon : []))];
      if (pts.length >= 3) {
        const xs = pts.map((p) => p[0]); const ys = pts.map((p) => p[1]);
        const rect = [[Math.min(...xs), Math.min(...ys)], [Math.max(...xs), Math.min(...ys)], [Math.max(...xs), Math.max(...ys)], [Math.min(...xs), Math.max(...ys)]];
        fitPoints(m, rect, { padding: 42, maxZoom: 15.8 });
        return;
      }
    }
    if (!fitPoints(m, selectedSite?.gps_polygon?.length >= 3 ? selectedSite.gps_polygon : shownAreas.flatMap((a) => a.gps_polygon), { padding: 36, maxZoom: 16 }) && selectedSite?.longitude != null) {
      m.flyTo({ center: [Number(selectedSite.longitude), Number(selectedSite.latitude)], zoom: 15.6, duration: 600 });
    }
  }, [ready, level, selectedSite?.id, selectedArea?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Marker camera
  useEffect(() => {
    const m = mapRef.current; if (!m || !ready) return undefined;
    const mks = cameras.filter((c) => Number.isFinite(Number(c.lng)) && Number.isFinite(Number(c.lat))).map((c) => {
      const online = c.status !== 'offline';
      const problem = (c.alerts || 0) > 0;
      const root = document.createElement('div');
      root.style.cssText = 'width:28px;height:28px;cursor:pointer;user-select:none;';
      root.classList.add('group');
      root.dataset.testid = `dashboard-gis-cam-${c.id ?? c.code}`;
      const inner = document.createElement('div');
      inner.style.cssText = 'cursor:pointer;transform-origin:center center;';
      inner.innerHTML = CAM_SVG;
      root.appendChild(inner);
      let hovered = false;
      const active = activeCam != null && String(activeCam) === String(c.id);
      const sync = () => {
        root.style.zIndex = active ? (hovered ? '46' : '45') : hovered ? '42' : problem ? '38' : '30';
        inner.className = camClass({ problem, online, active, hovered });
      };
      sync();
      root.title = `${c.name || c.code} (${problem ? 'Cảnh báo' : online ? 'Trực tuyến' : 'Ngoại tuyến'})${active ? ' [Đang chọn]' : ''}`;
      root.addEventListener('mouseenter', () => { hovered = true; sync(); });
      root.addEventListener('mouseleave', () => { hovered = false; sync(); });
      root.addEventListener('click', (e) => {
        e.stopPropagation(); hovered = false;
        setActiveCam(c.id);
        m.flyTo({ center: [Number(c.lng), Number(c.lat)], zoom: 18.2, duration: 650, essential: true });
        selRef.current?.(c);
      });
      return new Marker({ element: root, anchor: 'center' }).setLngLat([Number(c.lng), Number(c.lat)]).addTo(m);
    });
    return () => mks.forEach((x) => x.remove());
  }, [ready, cameras, activeCam]);


  // Lớp SVG vẽ đè ranh giới + nhãn (dashboard-gis-polygon-svg-overlay của bản gốc)
  const m = mapRef.current;
  const proj = (p) => { try { const q = m.project(p); return Number.isFinite(q.x) && Number.isFinite(q.y) ? q : null; } catch { return null; } };
  const pts = (arr) => (m ? arr.map(proj).filter(Boolean).map((q) => `${q.x.toFixed(1)},${q.y.toFixed(1)}`).join(' ') : '');
  const TXT = { stroke: 'rgba(15, 23, 42, 0.75)', strokeWidth: '1.7', strokeLinecap: 'round', strokeLinejoin: 'round', paintOrder: 'stroke', letterSpacing: '0.015em', textAnchor: 'middle', dominantBaseline: 'central', className: 'select-none' };
  const siteList = sites.filter((s) => s.gps_polygon?.length >= 3 && (allowOrgMap || String(s.id) === String(selectedSite?.id)));
  const svgLabel = (it, key, props) => { const c = centroid(it.gps_polygon); const q = c && m ? proj(c) : null; return q ? <text key={key} x={q.x.toFixed(1)} y={q.y.toFixed(1)} {...TXT} {...props}>{it.name}</text> : null; };
  const overlay = ready && m ? (
    <svg data-testid="dashboard-gis-polygon-svg-overlay" className="pointer-events-none absolute inset-0 z-[2] w-full h-full">
      {siteList.map((s) => {
        const on = String(s.id) === String(selectedSite?.id); const p = pts(s.gps_polygon);
        return (
          <g key={`s${s.id}`} data-testid={`dashboard-gis-site-${s.id}`} data-active={on ? 'true' : 'false'}>
            <polygon points={p} fill={on && level === 'site' ? 'rgba(245, 158, 11, 0.14)' : 'rgba(245, 158, 11, 0.05)'} />
            <polygon points={p} fill="none" stroke="#020617" strokeWidth={on ? '4.5' : '3.8'} strokeOpacity="0.55" strokeLinejoin="round" strokeLinecap="round" />
            <polygon points={p} fill="none" stroke={on ? '#f59e0b' : '#fbbf24'} strokeWidth={on ? '3.2' : '2.4'} strokeOpacity={on ? '1' : '0.82'} strokeDasharray="8 5" strokeLinejoin="round" strokeLinecap="round" />
          </g>
        );
      })}
      {selectedSite && shownAreas.map((a) => {
        const on = String(a.id) === String(selectedArea?.id); const p = pts(a.gps_polygon);
        return (
          <g key={`a${a.id}`} data-testid={`dashboard-gis-area-${a.id}`}>
            <polygon points={p} fill={on ? 'rgba(6, 182, 212, 0.18)' : 'rgba(6, 182, 212, 0.12)'} />
            <polygon points={p} fill="none" stroke="#020617" strokeWidth="4" strokeOpacity="0.55" strokeLinejoin="round" strokeLinecap="round" />
            <polygon points={p} fill="none" stroke={on ? '#22d3ee' : '#0891b2'} strokeWidth={on ? '3.2' : '2.5'} strokeDasharray="6 3" strokeLinejoin="round" strokeLinecap="round" />
          </g>
        );
      })}
      {shownZones.map((z, i) => {
        const p = pts(z.gps_polygon); const c = zoneColor(z, i);
        return (
          <g key={`z${z.id}`} data-testid={`dashboard-gis-zone-${z.id}`}>
            <polygon points={p} fill={c} fillOpacity="0.16" />
            <polygon points={p} fill="none" stroke="#020617" strokeWidth="3.5" strokeOpacity="0.65" strokeLinejoin="round" strokeLinecap="round" />
            <polygon points={p} fill="none" stroke={c} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" />
          </g>
        );
      })}
      {allowOrgMap && level === 'site' && !shownAreas.length && siteList.map((s) => svgLabel(s, `sl${s.id}`, { fill: '#f8fafc', fontSize: '11', fontWeight: String(s.id) === String(selectedSite?.id) ? '600' : '400' }))}
      {selectedSite && shownAreas.filter((a) => !(selectedArea && String(a.id) === String(selectedArea.id) && shownZones.length)).map((a) => svgLabel(a, `al${a.id}`, { fill: '#f8fafc', fontSize: '10.5', fontWeight: '400' }))}
      {level === 'area' && shownZones.map((z) => svgLabel(z, `zl${z.id}`, { fill: '#ffffff', fontSize: '10.5', fontWeight: '400' }))}
    </svg>
  ) : null;

  const tab = (on) => `px-2 py-0.5 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer text-[11px] shrink-0 ${on ? 'bg-ioc-accent text-ioc-accent-ink shadow-xs font-medium border border-ioc-accent' : 'text-slate-300 hover:text-white hover:bg-slate-800/80 border border-transparent'}`;

  return (
    <div className="absolute inset-0 rounded-ioc-3 overflow-hidden border border-ioc-border bg-ioc-panel2">
      <div ref={el} className="absolute inset-0 w-full h-full" />
      {overlay}
      <div data-testid="hierarchy-map-top-overlay" className="absolute top-2.5 left-2.5 right-12 sm:top-3 sm:left-3 sm:right-14 z-20 pointer-events-none flex flex-wrap items-start justify-between gap-1.5">
        <div className="pointer-events-auto flex items-center gap-1 bg-slate-900/90 backdrop-blur-md px-2 py-1 rounded-xl border border-slate-700/70 shadow-xl text-[11px] font-normal flex-wrap max-w-full min-w-0">
          {selectedSite ? (
            <button type="button" title={`Xem Cơ sở: ${selectedSite.name}`}
              className={`px-2 py-0.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 max-w-full min-w-0 ${level === 'site' ? 'bg-ioc-accent text-ioc-accent-ink shadow-xs border border-ioc-accent font-medium' : 'text-slate-300 hover:text-white hover:bg-slate-800/80 active:scale-95 border border-transparent'}`}>
              <Layers size={12} className={`shrink-0 ${level === 'site' ? 'text-ioc-accent-ink' : 'text-sky-400'}`} />
              <span className="truncate max-w-[165px] sm:max-w-[240px]">{selectedSite.name}</span>
            </button>
          ) : (
            <span className="px-2 py-0.5 rounded-lg flex items-center gap-1.5 text-slate-300 max-w-full min-w-0"><Layers size={12} className="text-sky-400 shrink-0" /><span className="truncate">Chưa có site</span></span>
          )}
          {selectedArea && (
            <>
              <ChevronRight size={12} className="text-slate-400 shrink-0" />
              <button type="button" title={`Xem chi tiết Khu vực: ${selectedArea.name}`} className="px-2 py-0.5 rounded-lg transition-all cursor-pointer truncate max-w-[140px] sm:max-w-[200px] bg-ioc-accent text-ioc-accent-ink shadow-xs border border-ioc-accent font-medium">{selectedArea.name}</button>
            </>
          )}
        </div>
        <div data-testid="hierarchy-map-basemap-switcher" className="pointer-events-auto flex items-center flex-wrap bg-slate-900/90 backdrop-blur-md p-1 rounded-xl border border-slate-700/70 shadow-xl text-[11px] font-normal gap-1 max-w-full">
          <button type="button" onClick={() => setBasemap('standard')} className={tab(basemap === 'standard')} title="Bản đồ Tiêu chuẩn"><Layers size={12} className="shrink-0" /><span>Tiêu chuẩn</span></button>
          <button type="button" onClick={() => setBasemap('satellite')} className={tab(basemap === 'satellite')} title="Bản đồ Vệ tinh"><MapIcon size={12} className="shrink-0" /><span>Vệ tinh</span></button>
          {basemap === 'satellite' && (
            <>
              <div className="w-px h-3.5 bg-slate-700/80 mx-0.5 shrink-0" />
              <button type="button" onClick={() => setLabels((v) => !v)} title={labels ? 'Tắt nhãn địa danh Google' : 'Bật nhãn địa danh Google'}
                className={`px-2 py-0.5 rounded-lg transition-all flex items-center gap-1 cursor-pointer text-[11px] shrink-0 ${labels ? 'bg-ioc-accent text-ioc-accent-ink shadow-xs font-medium border border-ioc-accent' : 'text-slate-400 hover:text-white hover:bg-slate-800/80 border border-transparent'}`}>
                <Tag size={11} className="shrink-0" /><span>{labels ? 'Nhãn: Bật' : 'Nhãn: Tắt'}</span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
