import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Map as MlMap, Marker, NavigationControl, LngLatBounds } from 'maplibre-gl';
import '@/components/map/MapView'; // đặt đường dẫn worker và CSS của MapLibre

const STYLE = { version: 8, sources: { osm: { type: 'raster', tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'], tileSize: 256, attribution: '© OpenStreetMap' } }, layers: [{ id: 'osm', type: 'raster', source: 'osm' }] };
const pin = (text, bg) => { const d = document.createElement('div'); d.textContent = text; d.style.cssText = `background:${bg};color:#fff;font:700 12px Inter,sans-serif;min-width:24px;height:24px;padding:0 6px;border-radius:12px;border:2px solid #fff;display:flex;align-items:center;justify-content:center;box-shadow:0 1px 4px rgba(0,0,0,.4)`; return d; };

/* Hình người và xe màu vàng, viền đậm và bóng đổ để nổi trên nền bản đồ */
const SHAPE = {
  'Người': 'M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z',
  Xe: 'M18.92 6.01C18.72 5.42 18.16 5 17.5 5h-11c-.66 0-1.21.42-1.42 1.01L3 12v8c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-1h12v1c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-8l-2.08-5.99zM6.5 16c-.83 0-1.5-.67-1.5-1.5S5.67 13 6.5 13s1.5.67 1.5 1.5S7.33 16 6.5 16zm11 0c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zM5 11l1.5-4.5h11L19 11H5z',
};
const Mark = ({ mark }) => <svg viewBox="0 0 24 24" width="30" height="30" role="img" aria-label={mark} style={{ display: 'block', overflow: 'visible', filter: 'drop-shadow(0 3px 3px rgba(15,23,42,.55))' }}><path d={SHAPE[mark]} fill="#0f172a" stroke="#0f172a" strokeWidth="2.5" strokeLinejoin="round" /><path d={SHAPE[mark]} fill="#facc15" /></svg>;

/** Bản đồ lộ trình: stops = [[lng, lat]], pos = vị trí chạy mô phỏng (số thực, 0 = điểm đầu), mark = 'Xe' hoặc 'Người', hiện bằng biểu tượng */
export default function RouteMap({ stops, pos, mark = 'Xe' }) {
  const el = useRef(null); const map = useRef(null); const car = useRef(null); const key = JSON.stringify(stops);
  const [dot] = useState(() => { const d = document.createElement('div'); d.style.zIndex = '1'; return d; });
  useEffect(() => {
    const m = new MlMap({ container: el.current, style: STYLE, center: stops[0], zoom: 17, attributionControl: { compact: true } }); map.current = m; m.addControl(new NavigationControl({ showCompass: false }), 'top-right');
    const spots = {}; stops.forEach((s, i) => (spots[s.join()] ??= []).push(i + 1));
    Object.entries(spots).forEach(([k, ns]) => new Marker({ element: pin(ns.length > 4 ? `${ns.slice(0, 3).join(',')}…${ns[ns.length - 1]}` : ns.join(','), '#0369a1') }).setLngLat(k.split(',').map(Number)).addTo(m));
    if (Object.keys(spots).length > 1) m.fitBounds(stops.reduce((b, s) => b.extend(s), new LngLatBounds(stops[0], stops[0])), { padding: 60, duration: 0, maxZoom: 18 });
    m.on('load', () => { m.addSource('r', { type: 'geojson', data: { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: stops } } }); m.addLayer({ id: 'r', type: 'line', source: 'r', paint: { 'line-color': '#0284c7', 'line-width': 4, 'line-opacity': 0.75 } }); });
    return () => { car.current = null; m.remove(); };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!map.current) return; if (pos == null) { car.current?.remove(); car.current = null; return; }
    const i = Math.min(stops.length - 1, Math.floor(pos)), j = Math.min(stops.length - 1, i + 1), f = pos - i; const at = [0, 1].map((k) => stops[i][k] + (stops[j][k] - stops[i][k]) * f);
    if (!car.current) car.current = new Marker({ element: dot }).setLngLat(at).addTo(map.current); else car.current.setLngLat(at);
  }, [pos, key]); // eslint-disable-line react-hooks/exhaustive-deps
  return <><div ref={el} className="h-full min-h-[20rem] w-full overflow-hidden rounded-lg" role="region" aria-label="Bản đồ lộ trình" />{createPortal(<Mark mark={mark} />, dot)}</>;
}
