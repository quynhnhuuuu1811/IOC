// Bản đồ MapLibre của trang Sơ đồ mặt bằng (chế độ GIS) — nền Google như bản gốc (createVmsMap),
// vẽ ranh giới Tổ chức / Site / Khu vực / Phân khu, nhãn tên, marker tâm Địa điểm, Camera, IoT và đa giác nháp.
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { Map as MlMap, Marker, NavigationControl, LngLatBounds, setWorkerUrl } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import 'maplibre-gl/dist/maplibre-gl.css';
import { assetUrl } from '@/lib/api';
import { DEFAULT_CENTER, closeRing, centroid } from './gisUtils';

setWorkerUrl(workerUrl);

const GOOGLE = (lyrs) => `https://mt1.google.com/vt/lyrs=${lyrs}&hl=vi&gl=VN&x={x}&y={y}&z={z}`;
const BASEMAPS = { standard: GOOGLE('m'), satellite: GOOGLE('s'), satellite_hybrid: GOOGLE('y') };
const glyphsUrl = () => `${window.location.origin}${assetUrl('map-fonts/')}{fontstack}/{range}.pbf`;

const fc = (features) => ({ type: 'FeatureCollection', features });
const polyFeatures = (items) => items.filter((it) => it.pts?.length >= 3)
  .map((it) => ({ type: 'Feature', properties: { id: String(it.id), name: it.name ?? '', color: it.color ?? '#06b6d4', sel: it.selected ? 1 : 0 }, geometry: { type: 'Polygon', coordinates: closeRing(it.pts) } }));
const labelFeatures = (items) => items.filter((it) => it.pts?.length >= 3 && !it.noLabel)
  .map((it) => ({ type: 'Feature', properties: { name: it.name ?? '' }, geometry: { type: 'Point', coordinates: centroid(it.pts) } }));

const CASING = { 'line-color': '#0f172a', 'line-opacity': 0.65 };
const ROUND = { 'line-join': 'round', 'line-cap': 'round' };
const HALO = { 'text-color': '#f8fafc', 'text-halo-color': 'rgba(15, 23, 42, 0.85)', 'text-halo-blur': 1 };

function addLayers(m) {
  for (const id of ['org', 'site', 'site-label', 'area', 'area-label', 'zone', 'zone-label', 'draft']) m.addSource(id, { type: 'geojson', data: fc([]) });
  // Tổ chức: xanh lục nét đứt
  m.addLayer({ id: 'org-fill', type: 'fill', source: 'org', paint: { 'fill-color': '#10b981', 'fill-opacity': 0.2 } });
  m.addLayer({ id: 'org-casing', type: 'line', source: 'org', layout: ROUND, paint: { ...CASING, 'line-width': 6 } });
  m.addLayer({ id: 'org-line', type: 'line', source: 'org', layout: ROUND, paint: { 'line-color': '#10b981', 'line-width': 3.5, 'line-dasharray': [10 / 3.5, 6 / 3.5] } });
  // Site: cam nét đứt
  m.addLayer({ id: 'site-fill', type: 'fill', source: 'site', paint: { 'fill-color': '#f59e0b', 'fill-opacity': 0.26 } });
  m.addLayer({ id: 'site-casing', type: 'line', source: 'site', layout: ROUND, paint: { ...CASING, 'line-width': 5 } });
  m.addLayer({ id: 'site-line', type: 'line', source: 'site', layout: ROUND, paint: { 'line-color': '#f59e0b', 'line-width': 3, 'line-dasharray': [8 / 3, 5 / 3] } });
  // Khu vực: xanh lơ nét đứt
  m.addLayer({ id: 'area-fill', type: 'fill', source: 'area', paint: { 'fill-color': '#06b6d4', 'fill-opacity': ['case', ['==', ['get', 'sel'], 1], 0.4, 0.33] } });
  m.addLayer({ id: 'area-casing', type: 'line', source: 'area', layout: ROUND, paint: { ...CASING, 'line-width': ['case', ['==', ['get', 'sel'], 1], 5, 4] } });
  m.addLayer({ id: 'area-line', type: 'line', source: 'area', layout: ROUND, paint: { 'line-color': ['case', ['==', ['get', 'sel'], 1], '#22d3ee', '#0891b2'], 'line-width': ['case', ['==', ['get', 'sel'], 1], 3, 2.2], 'line-dasharray': [6 / 2.2, 4 / 2.2] } });
  // Phân khu: màu riêng, nét liền
  m.addLayer({ id: 'zone-fill', type: 'fill', source: 'zone', paint: { 'fill-color': ['get', 'color'], 'fill-opacity': ['case', ['==', ['get', 'sel'], 1], 0.6, 0.45] } });
  m.addLayer({ id: 'zone-casing', type: 'line', source: 'zone', layout: ROUND, paint: { 'line-color': '#0f172a', 'line-opacity': 0.7, 'line-width': ['case', ['==', ['get', 'sel'], 1], 5, 3.5] } });
  m.addLayer({ id: 'zone-line', type: 'line', source: 'zone', layout: ROUND, paint: { 'line-color': ['get', 'color'], 'line-width': ['case', ['==', ['get', 'sel'], 1], 3.5, 2.2] } });
  // Nhãn tên
  m.addLayer({ id: 'site-label', type: 'symbol', source: 'site-label', maxzoom: 16.5,
    layout: { 'text-field': ['get', 'name'], 'text-size': ['interpolate', ['linear'], ['zoom'], 12, 11, 14, 13, 16, 14], 'text-padding': 10 },
    paint: { ...HALO, 'text-halo-width': 1.5 } });
  m.addLayer({ id: 'area-label', type: 'symbol', source: 'area-label', minzoom: 13, maxzoom: 18.5,
    layout: { 'text-field': ['get', 'name'], 'text-size': ['interpolate', ['linear'], ['zoom'], 13, 11, 15, 12, 17, 13], 'text-padding': 8 },
    paint: { ...HALO, 'text-halo-width': 1.2 } });
  m.addLayer({ id: 'zone-label', type: 'symbol', source: 'zone-label', minzoom: 14.5,
    layout: { 'text-field': ['get', 'name'], 'text-size': ['interpolate', ['linear'], ['zoom'], 14.5, 10, 16, 11, 18, 12], 'text-padding': 6 },
    paint: { ...HALO, 'text-color': '#ffffff', 'text-halo-width': 1.2 } });
  // Đa giác nháp khi vẽ
  m.addLayer({ id: 'draft-fill', type: 'fill', source: 'draft', filter: ['==', ['geometry-type'], 'Polygon'], paint: { 'fill-color': ['get', 'color'], 'fill-opacity': 0.28 } });
  m.addLayer({ id: 'draft-casing', type: 'line', source: 'draft', layout: ROUND, paint: { 'line-color': '#0f172a', 'line-opacity': ['case', ['==', ['geometry-type'], 'Polygon'], ['case', ['==', ['get', 'open'], 1], 0, 0.75], 0.75], 'line-width': 5.5 } });
  m.addLayer({ id: 'draft-line', type: 'line', source: 'draft', layout: ROUND, paint: { 'line-color': ['get', 'color'], 'line-opacity': ['case', ['==', ['get', 'open'], 1], 0, 1], 'line-width': 3.2 } });
}

const CAM_SVG = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/></svg>';
const IOT_SVG = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4.9 19.1C1 15.2 1 8.8 4.9 4.9"/><path d="M7.8 16.2c-2.3-2.3-2.3-6.1 0-8.5"/><circle cx="12" cy="12" r="2"/><path d="M16.2 7.8c2.3 2.3 2.3 6.1 0 8.5"/><path d="M19.1 4.9C23 8.8 23 15.1 19.1 19.1"/></svg>';

function siteMarkerEl(name) {
  const el = document.createElement('div');
  el.style.cssText = 'width:28px;height:28px;cursor:pointer;user-select:none;z-index:30;';
  el.innerHTML = `
    <div style="position:absolute;bottom:calc(100% + 4px);left:50%;transform:translateX(-50%);background-color:#2563eb;color:#ffffff;font-size:10px;font-weight:700;padding:2px 8px;border-radius:9999px;white-space:nowrap;box-shadow:0 4px 6px -1px rgba(0,0,0,0.2);border:1.5px solid #ffffff;display:flex;align-items:center;gap:4px;pointer-events:none;">
      <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect width="16" height="20" x="4" y="2" rx="2" ry="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01"/><path d="M16 6h.01"/><path d="M12 6h.01"/><path d="M12 10h.01"/><path d="M12 14h.01"/><path d="M16 10h.01"/><path d="M16 14h.01"/><path d="M8 10h.01"/><path d="M8 14h.01"/></svg>
      <span class="org-marker-label"></span>
    </div>
    <div style="width:28px;height:28px;border-radius:9999px;background-color:#1d4ed8;color:#ffffff;border:2px solid #ffffff;box-shadow:0 10px 15px -3px rgba(0,0,0,0.3);display:flex;align-items:center;justify-content:center;">
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>
    </div>`;
  el.querySelector('.org-marker-label').textContent = String(name ?? '');
  return el;
}

function deviceMarkerEl(d, kind, interactive) {
  const el = document.createElement('div');
  el.style.cssText = `width:30px;height:30px;user-select:none;z-index:${d.selected ? 9999 : 900};cursor:${interactive ? 'pointer' : 'default'};pointer-events:${interactive ? 'auto' : 'none'};`;
  const inner = document.createElement('div');
  inner.style.cssText = 'width:30px;height:30px;display:flex;align-items:center;justify-content:center;border-radius:50%;';
  const tone = d.selected ? 'ring-4 ring-amber-400 bg-amber-500 text-slate-950 scale-125' : d.isOnline ? 'bg-emerald-600 text-white' : kind === 'iot' ? 'bg-slate-500 text-white' : 'bg-rose-600 text-white';
  inner.className = `border-2 border-white shadow-2xl transition-colors duration-200 select-none ${tone}`;
  inner.innerHTML = kind === 'iot' ? IOT_SVG : CAM_SVG;
  el.appendChild(inner);
  el.title = `${d.name || d.code} (${d.isOnline ? 'Trực tuyến' : 'Ngoại tuyến'})`;
  return el;
}

export const GisMap = forwardRef(function GisMap({
  basemap = 'satellite', showLabels = false, initialPoints = [], initialCenter,
  org, sites = [], areas = [], zones = [], draft, siteMarker, cameras = [], iots = [],
  crosshair = false, onMapClick, onDeviceClick, onSiteMarkerDrag, onDraftMove, onDraftFirstClick,
}, ref) {
  const el = useRef(null);
  const mapRef = useRef(null);
  const [ready, setReady] = useState(false);
  const clickRef = useRef(onMapClick); clickRef.current = onMapClick;
  const devRef = useRef(onDeviceClick); devRef.current = onDeviceClick;
  const dragRef = useRef(onSiteMarkerDrag); dragRef.current = onSiteMarkerDrag;
  const vMoveRef = useRef(onDraftMove); vMoveRef.current = onDraftMove;
  const vFirstRef = useRef(onDraftFirstClick); vFirstRef.current = onDraftFirstClick;

  useImperativeHandle(ref, () => ({
    get map() { return mapRef.current; },
    fitPoints(pts, opts = {}) {
      const m = mapRef.current; if (!m || !pts?.length) return;
      if (pts.length === 1) { m.flyTo({ center: pts[0], zoom: opts.zoom ?? 15.5, duration: 800 }); return; }
      const b = pts.reduce((acc, p) => acc.extend(p), new LngLatBounds(pts[0], pts[0]));
      m.fitBounds(b, { padding: opts.padding ?? 50, maxZoom: opts.maxZoom ?? 17, duration: opts.duration ?? 800 });
    },
    flyTo(center, zoom = 16) { mapRef.current?.flyTo({ center, zoom, duration: 800 }); },
  }), []);

  useEffect(() => {
    const style = {
      version: 8,
      glyphs: glyphsUrl(),
      sources: Object.fromEntries(Object.entries(BASEMAPS).map(([k, url]) => [`bm-${k}`, { type: 'raster', tiles: [url], tileSize: 256, maxzoom: 20 }])),
      layers: [
        { id: 'bg', type: 'background', paint: { 'background-color': '#0f172a' } },
        ...Object.keys(BASEMAPS).map((k) => ({ id: `bm-${k}`, type: 'raster', source: `bm-${k}`, layout: { visibility: 'none' } })),
      ],
    };
    const m = new MlMap({ container: el.current, style, center: initialCenter ?? DEFAULT_CENTER, zoom: 15, attributionControl: false, maxZoom: 21 });
    m.touchZoomRotate?.disableRotation();
    m.addControl(new NavigationControl({ showCompass: true }), 'top-right');
    if (initialPoints.length >= 2) {
      const b = initialPoints.reduce((acc, p) => acc.extend(p), new LngLatBounds(initialPoints[0], initialPoints[0]));
      m.fitBounds(b, { padding: 70, maxZoom: 17, duration: 0 });
    }
    m.on('load', () => { addLayers(m); setReady(true); });
    m.on('click', (e) => clickRef.current?.([e.lngLat.lng, e.lngLat.lat]));
    mapRef.current = m;
    const ro = new ResizeObserver(() => m.resize());
    ro.observe(el.current);
    return () => { ro.disconnect(); m.remove(); mapRef.current = null; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Nền bản đồ: Tiêu chuẩn / Vệ tinh / Vệ tinh + nhãn
  useEffect(() => {
    const m = mapRef.current; if (!m || !ready) return;
    const active = basemap === 'satellite' ? (showLabels ? 'satellite_hybrid' : 'satellite') : 'standard';
    for (const k of Object.keys(BASEMAPS)) m.setLayoutProperty(`bm-${k}`, 'visibility', k === active ? 'visible' : 'none');
  }, [ready, basemap, showLabels]);

  useEffect(() => {
    const m = mapRef.current; if (!m || !ready) return;
    const set = (id, data) => m.getSource(id)?.setData(data);
    set('org', fc(org ? polyFeatures([org]) : []));
    set('site', fc(polyFeatures(sites)));
    set('site-label', fc(labelFeatures(sites)));
    set('area', fc(polyFeatures(areas)));
    set('area-label', fc(labelFeatures(areas)));
    set('zone', fc(polyFeatures(zones)));
    set('zone-label', fc(labelFeatures(zones)));
    const pts = draft?.pts ?? [];
    const color = draft?.color ?? '#06b6d4';
    const feats = [];
    if (pts.length >= 3) feats.push({ type: 'Feature', properties: { color }, geometry: { type: 'Polygon', coordinates: closeRing(pts) }, });
    if (pts.length >= 3 && !draft?.closed) feats[0].properties.open = 1;
    if (pts.length >= 2 && !draft?.closed) feats.push({ type: 'Feature', properties: { color }, geometry: { type: 'LineString', coordinates: pts } });
    set('draft', fc(feats));
  }, [ready, org, sites, areas, zones, draft]);

  // Đỉnh đa giác nháp: vòng tròn đánh số, kéo thả để dời; đỉnh 1 màu xanh khi chưa khép (bấm để hoàn tất)
  useEffect(() => {
    const m = mapRef.current; if (!m || !draft?.pts?.length) return undefined;
    const mks = draft.pts.map((pt, i) => {
      const start = i === 0 && !draft.closed;
      const node = document.createElement('div');
      node.style.cssText = `width:32px;height:32px;z-index:9999;display:flex;align-items:center;justify-content:center;user-select:none;touch-action:none;cursor:${start ? 'pointer' : 'grab'};`;
      const dot = document.createElement('div');
      dot.style.cssText = `width:100%;height:100%;border-radius:50%;border:3px solid #ffffff;box-shadow:0 4px 14px rgba(0,0,0,0.85);display:flex;align-items:center;justify-content:center;background-color:${start ? '#0f8540' : '#f59e0b'};pointer-events:none;`;
      dot.className = `select-none shadow-xl ${start ? 'ring-4 ring-emerald-400/80 ring-offset-2 ring-offset-slate-950 animate-pulse' : 'ring-4 ring-amber-400/80 ring-offset-2 ring-offset-slate-950'}`;
      dot.innerHTML = `<span style="font-size:13px;font-weight:900;color:#ffffff;pointer-events:none;user-select:none;">${i + 1}</span>`;
      node.appendChild(dot);
      node.title = start ? 'Điểm bắt đầu (Bấm để đóng đa giác)' : `Đỉnh ${i + 1} (Kéo thả để dời điểm)`;
      node.addEventListener('click', (e) => { e.stopPropagation(); if (start && draft.pts.length >= 3) vFirstRef.current?.(); });
      const mk = new Marker({ element: node, anchor: 'center', draggable: true }).setLngLat(pt).addTo(m);
      mk.on('dragend', () => { const p = mk.getLngLat(); vMoveRef.current?.(i, [p.lng, p.lat]); });
      return mk;
    });
    return () => mks.forEach((x) => x.remove());
  }, [draft]);

  // Marker tâm Địa điểm
  useEffect(() => {
    const m = mapRef.current; if (!m || !siteMarker?.center) return undefined;
    const mk = new Marker({ element: siteMarkerEl(siteMarker.name), anchor: 'center', draggable: !!siteMarker.draggable }).setLngLat(siteMarker.center).addTo(m);
    mk.on('dragend', () => { const p = mk.getLngLat(); dragRef.current?.([p.lng, p.lat]); });
    return () => mk.remove();
  }, [siteMarker?.center?.[0], siteMarker?.center?.[1], siteMarker?.name, siteMarker?.draggable]); // eslint-disable-line react-hooks/exhaustive-deps

  // Marker Camera / IoT đã ghim
  useEffect(() => {
    const m = mapRef.current; if (!m) return undefined;
    const list = [
      ...cameras.map((d) => ({ d, kind: 'camera' })),
      ...iots.map((d) => ({ d, kind: 'iot' })),
    ].filter(({ d }) => d.lng != null && d.lat != null);
    const mks = list.map(({ d, kind }) => {
      const node = deviceMarkerEl(d, kind, !crosshair);
      node.addEventListener('click', (e) => { e.stopPropagation(); devRef.current?.(d, kind); });
      return new Marker({ element: node, anchor: 'center' }).setLngLat([d.lng, d.lat]).addTo(m);
    });
    return () => mks.forEach((x) => x.remove());
  }, [cameras, iots, crosshair]);

  useEffect(() => {
    const c = mapRef.current?.getCanvas(); if (c) c.style.cursor = crosshair ? 'crosshair' : '';
  }, [crosshair, ready]);

  return <div ref={el} className="w-full h-full" />;
});
