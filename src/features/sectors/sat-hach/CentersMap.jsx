import { useEffect, useMemo, useRef, useState } from 'react';
import { LngLatBounds, Map as MlMap, Marker, NavigationControl, setWorkerUrl } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import 'maplibre-gl/dist/maplibre-gl.css';
import { ArrowLeft, Building2, Layers, Map as MapIcon, MapPin, Maximize2, Tag, X } from 'lucide-react';
import { HCM_RING } from './hcmBoundary';
import { countCenters, useCenters } from './centers';
import { CardShell } from './CardShell';

setWorkerUrl(workerUrl);
const google = (q) => `https://mt1.google.com/vt/lyrs=${q}`;
const XYZ = '&hl=vi&gl=VN&x={x}&y={y}&z={z}';
const BASE = { standard: google(`m${XYZ}`), standard_clean: google(`m${XYZ}&apistyle=s.e%3Al%7Cp.v%3Aoff`), satellite: google(`s${XYZ}`), satellite_labels: google(`y${XYZ}`) };
const FIT = { padding: 20, maxZoom: 15.5 };
const WORLD = [[-180, -85], [180, -85], [180, 85], [-180, 85], [-180, -85]];
const poly = (coordinates) => ({ type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates } });
const AREA = HCM_RING.reduce((b, p) => b.extend(p), new LngLatBounds());
const boundsOf = (list) => list.reduce((b, c) => b.extend([c.lng, c.lat]), new LngLatBounds());

function Details({ c, pinned, selected, onSelect, onClose }) {
  const on = c.status === 'active'; const tone = on ? 'online' : 'offline';
  return (
    <div data-testid="map-center-details" className={`vms-map-popup exam-centers-map-details pointer-events-none absolute left-2 top-2 z-20 flex flex-col max-h-[calc(100%-1rem)] max-w-[calc(100%-3.5rem)] rounded-[0.75rem] border border-slate-200 bg-white text-slate-900 shadow-lg dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 ${pinned ? 'w-96' : 'w-72'}`}>
      {pinned && <button type="button" aria-label="Đóng" onClick={onClose} className="pointer-events-auto absolute right-2 top-2 grid size-6 place-items-center rounded hover:bg-slate-100 dark:hover:bg-slate-800"><X size={14} aria-hidden /></button>}
      <div className="vms-map-popup-body pointer-events-auto">
        <div className={pinned ? 'vms-map-popup-header' : ''}>
          {pinned && <div className={`vms-map-popup-icon vms-map-popup-icon--${tone}`}><Building2 size={15} aria-hidden /></div>}
          <div className="vms-map-popup-heading">
            <div className="vms-map-popup-title">{c.name}</div>
            <div className={`vms-map-popup-status vms-map-popup-status--${tone}`}><span className="vms-map-popup-status-dot" /><span>{on ? 'Đang hoạt động' : 'Không hoạt động'}</span></div>
          </div>
        </div>
        <dl className="m-0 mt-2 grid grid-cols-[1fr_auto] gap-x-3 gap-y-1 border-t border-slate-200 pt-2 text-xs dark:border-slate-700">
          {[['Tổng Camera', c.n.total], ['Trực tuyến', c.n.active], ['Ngoại tuyến', c.n.total - c.n.active]].map(([k, v]) => <div key={k} className="contents"><dt>{k}</dt><dd className="m-0 text-right font-semibold tabular-nums">{v}</dd></div>)}
        </dl>
        {pinned && (
          <button type="button" onClick={() => onSelect(selected ? null : c.id)}
            className={`mt-2 w-full cursor-pointer rounded-lg px-2.5 py-1.5 text-[0.6875rem] font-bold ${selected ? 'border border-blue-600 bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-300' : 'bg-blue-600 text-white'}`}>{selected ? 'Đang chọn — Bỏ lọc' : 'Xem thống kê trung tâm này'}</button>
        )}
        {pinned && c.address && <div className="vms-map-popup-meta"><MapPin size={14} className="vms-map-popup-meta-icon" aria-hidden /><span>{c.address}</span></div>}
      </div>
    </div>
  );
}

export function CentersMap() {
  const { centers, regions, region, selected, onSelect, onClear } = useCenters();
  const el = useRef(null); const map = useRef(null);
  const [ready, setReady] = useState(false);
  const [base, setBase] = useState('standard');
  const [labels, setLabels] = useState({ standard: true, satellite: false });
  const [hover, setHover] = useState(null); const [pin, setPin] = useState(null);
  const [opened, setOpened] = useState(null); // khu vực mở bằng cách bấm trên bản đồ, không lọc số liệu
  const [points, setPoints] = useState(false); // tự phóng to đủ gần thì hiện hết trung tâm
  const openZoom = useRef(null);
  const selId = selected?.id ?? null;
  const regId = region?.id ?? selected?.region ?? opened; const drilled = regId != null || points;
  const view = useRef(null); view.current = { drilled, opened, locked: !!(region || selected) };
  const sum = useMemo(() => countCenters(centers), [centers]);
  const on = labels[base];

  useEffect(() => {
    const m = new MlMap({
      container: el.current, attributionControl: false, dragRotate: false, pitchWithRotate: false, minZoom: 3.5, maxZoom: 18,
      bounds: AREA, fitBoundsOptions: FIT,
      style: { version: 8, sources: Object.fromEntries(Object.entries(BASE).map(([k, u]) => [k, { type: 'raster', tiles: [u], tileSize: 256, maxzoom: 20 }])),
        layers: Object.keys(BASE).map((k) => ({ id: k, type: 'raster', source: k, layout: { visibility: k === 'standard' ? 'visible' : 'none' } })) },
    });
    m.touchZoomRotate.disableRotation();
    m.addControl(new NavigationControl({ showCompass: false }), 'top-right');
    // Khoá khung nhìn quanh ranh giới thành phố
    const frame = () => { m.setMaxBounds(null); m.setMinZoom(3.5); m.fitBounds(AREA, { ...FIT, duration: 0 }); m.setMinZoom(m.getZoom()); m.setMaxBounds(m.getBounds()); };
    m.on('load', () => {
      m.addSource('exam-mask', { type: 'geojson', data: poly([WORLD, HCM_RING]) });
      m.addLayer({ id: 'exam-mask', type: 'fill', source: 'exam-mask', paint: { 'fill-color': '#0f172a', 'fill-opacity': 0.68, 'fill-antialias': false } });
      m.addSource('exam-outline', { type: 'geojson', data: poly([HCM_RING]) });
      m.addLayer({ id: 'exam-outline', type: 'line', source: 'exam-outline', layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': '#38bdf8', 'line-width': 1.5, 'line-opacity': 0.9 } });
      frame(); setReady(true);
    });
    m.on('resize', () => {
      if (!view.current.drilled) { frame(); return; }
      const keep = { center: m.getCenter(), zoom: m.getZoom() }; frame(); m.jumpTo(keep);
    });
    // Người dùng tự phóng to / thu nhỏ: chuyển giữa cụm khu vực và từng trung tâm
    m.on('zoomend', (e) => {
      if (!e.originalEvent || view.current.locked) return;
      const z = m.getZoom(); const min = m.getMinZoom();
      if (view.current.opened != null) {
        const from = openZoom.current ?? z;
        if (z <= min + 0.01 || z < from - Math.min(1, Math.max(from - min, 0) / 2)) { setOpened(null); setPoints(false); }
      } else setPoints((p) => (z >= min + 2 ? true : z <= min + 0.75 ? false : p));
    });
    m.on('click', () => setPin(null));
    map.current = m;
    return () => { m.remove(); map.current = null; };
  }, []);

  useEffect(() => {
    if (!ready) return;
    const active = base === 'standard' ? (on ? 'standard' : 'standard_clean') : on ? 'satellite_labels' : 'satellite';
    Object.keys(BASE).forEach((k) => map.current.setLayoutProperty(k, 'visibility', k === active ? 'visible' : 'none'));
  }, [ready, base, on]);

  useEffect(() => {
    if (!ready) return undefined;
    const m = map.current; let marks = [];
    const dot = (c) => {
      const b = document.createElement('div'); const live = c.status === 'active'; const size = c.id === selId ? 20 : 16;
      b.className = 'vms-map-marker-wrap'; b.style.cssText = 'display:flex;align-items:center;justify-content:center;padding:3px;cursor:pointer';
      Object.assign(b.dataset, { testid: `map-center-marker-${c.id}`, centerStatus: live ? 'active' : 'inactive', ...(c.id === selId && { selected: 'true' }) });
      b.setAttribute('role', 'button'); b.setAttribute('aria-label', c.name); b.tabIndex = 0;
      const s = document.createElement('span'); s.className = 'vms-map-marker-dot'; s.style.cssText = `width:${size}px;height:${size}px;background:${live ? 'var(--brand-green, #0f8540)' : 'var(--color-danger, #ef4444)'}`; b.append(s);
      const open = (e) => { e.stopPropagation(); setPin(c.id); setHover(null); };
      b.addEventListener('mouseenter', () => setHover(c.id)); b.addEventListener('mouseleave', () => setHover(null));
      b.addEventListener('focus', () => setHover(c.id)); b.addEventListener('blur', () => setHover(null));
      b.addEventListener('click', open); b.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(e); } });
      return new Marker({ element: b }).setLngLat([c.lng, c.lat]).addTo(m);
    };
    const group = (g) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'vms-map-center-group'; b.textContent = g.centers.length; b.title = `${g.name}, ${g.centers.length} trung tâm`; b.setAttribute('aria-label', b.title); b.dataset.testid = `map-site-group-${g.id}`;
      b.addEventListener('click', (e) => { e.stopPropagation(); setPin(null); setOpened(g.id); });
      return new Marker({ element: b }).setLngLat([g.lng, g.lat]).addTo(m);
    };
    marks = drilled ? centers.filter((c) => regId == null || c.region === regId).map(dot) : regions.map(group);
    return () => marks.forEach((x) => x.remove());
  }, [ready, centers, regions, regId, drilled, selId]);

  // Đưa khung nhìn tới trung tâm / khu vực đang chọn, hoặc về toàn thành phố
  const target = selId ? `c:${selId}` : regId != null ? `r:${regId}` : ''; const last = useRef('');
  const home = () => map.current?.fitBounds(AREA, { ...FIT, duration: 450 });
  useEffect(() => {
    if (!ready || last.current === target) return;
    const m = map.current; last.current = target; setPin((p) => (selId && p === selId ? p : null));
    if (selId) { const c = centers.find((x) => x.id === selId); m.flyTo({ center: [c.lng, c.lat], zoom: 14, duration: 500 }); return; }
    if (!target) { if (m.getZoom() > m.getMinZoom() + 0.01) home(); return; }
    const cam = m.cameraForBounds(boundsOf(regions.find((r) => r.id === regId).centers), { padding: 60, maxZoom: 13 });
    openZoom.current = cam.zoom; m.easeTo({ center: cam.center, zoom: cam.zoom, duration: 450 });
  }, [ready, target]); // eslint-disable-line react-hooks/exhaustive-deps
  const reset = () => { setPin(null); setOpened(null); setPoints(false); if (selected || region) onClear(); else home(); };

  const shown = centers.find((c) => c.id === hover) ?? centers.find((c) => c.id === pin);
  const pinned = !!shown && shown.id === pin;
  const btn = (active) => `px-2 py-1 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer text-[0.6875rem] shrink-0 ${active ? 'bg-blue-600 text-white shadow-xs font-semibold border border-blue-600 dark:bg-ioc-accent dark:text-ioc-accent-ink dark:border-ioc-accent' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/90 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-800/80 border border-transparent'}`;
  return (
    <CardShell title="Bản đồ trung tâm sát hạch" icon={MapIcon} minHeight="min-h-[420px]" actions={(
      <button type="button" data-testid="map-reset-view-btn" title={drilled ? 'Quay lại toàn bộ khu vực' : 'Thu gọn bản đồ'} onClick={reset}
        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-nano font-semibold text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-blue-300 dark:hover:border-blue-600 hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer">
        {drilled ? <ArrowLeft size={12} aria-hidden /> : <Maximize2 size={12} aria-hidden />}<span>{drilled ? 'Quay lại' : 'Thu gọn bản đồ'}</span>
      </button>
    )}>
      <div data-testid="dashboard-map-viewport" className="relative flex-1 rounded-[0.75rem] overflow-hidden min-h-[300px] border border-slate-200 dark:border-slate-800">
        <div ref={el} className="!absolute inset-0 w-full h-full" />
        <div data-testid="map-basemap-switcher" className="absolute top-2.5 right-12 z-10 flex items-center flex-wrap gap-1 max-w-[calc(100%-3.75rem)] p-1 rounded-[0.75rem] bg-white/95 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200/90 dark:border-slate-700/80 shadow-md text-[0.6875rem] font-medium">
          <button type="button" aria-pressed={base === 'standard'} title="Bản đồ Tiêu chuẩn" onClick={() => setBase('standard')} className={btn(base === 'standard')}><Layers size={12} className="shrink-0" aria-hidden /><span>Tiêu chuẩn</span></button>
          <button type="button" aria-pressed={base === 'satellite'} title="Bản đồ Vệ tinh" onClick={() => setBase('satellite')} className={btn(base === 'satellite')}><MapIcon size={12} className="shrink-0" aria-hidden /><span>Vệ tinh</span></button>
          <div className="w-px h-3.5 bg-slate-200 dark:bg-slate-700/80 mx-0.5 shrink-0" />
          <button type="button" aria-pressed={on} title={on ? 'Tắt nhãn địa danh Google' : 'Bật nhãn địa danh Google'} onClick={() => setLabels((l) => ({ ...l, [base]: !l[base] }))} className={btn(on).replace('gap-1.5', 'gap-1')}><Tag size={11} className="shrink-0" aria-hidden /><span>{on ? 'Nhãn: Bật' : 'Nhãn: Tắt'}</span></button>
        </div>
        <div data-testid="map-status-legend" className="absolute bottom-5 sm:bottom-2.5 left-2.5 z-10 flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-1.5 rounded-[0.75rem] bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm border border-slate-200/90 dark:border-slate-700/90 shadow-sm text-nano font-semibold text-slate-700 dark:text-slate-200">
          <span className="inline-flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-[#0f8540] ring-2 ring-emerald-500/20 shrink-0" aria-hidden /><span>Trung tâm đang hoạt động</span><span className="font-mono font-bold text-[#0c7237] dark:text-emerald-400">({sum.active})</span></span>
          <span className="inline-flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-rose-500 ring-2 ring-rose-500/20 shrink-0" aria-hidden /><span>Trung tâm không hoạt động</span><span className="font-mono font-bold text-rose-600 dark:text-rose-400">({sum.total - sum.active})</span></span>
        </div>
        <span className="absolute bottom-1 right-1.5 z-10 rounded px-1 text-[0.5625rem] leading-tight bg-white/80 text-slate-600 dark:bg-slate-900/80 dark:text-slate-300">Ranh giới © OpenStreetMap</span>
        {shown && <Details c={shown} pinned={pinned} selected={shown.id === selId} onSelect={onSelect} onClose={() => setPin(null)} />}
      </div>
    </CardShell>
  );
}
