import { useEffect, useRef } from 'react';
import { Map as MlMap, Marker, NavigationControl, LngLatBounds } from 'maplibre-gl';
import '@/components/map/MapView'; // đặt đường dẫn worker và CSS của MapLibre

const STYLE = { version: 8, sources: { osm: { type: 'raster', tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'], tileSize: 256, attribution: '© OpenStreetMap' } }, layers: [{ id: 'osm', type: 'raster', source: 'osm' }] };
const pin = (text, bg) => { const d = document.createElement('div'); d.textContent = text; d.style.cssText = `background:${bg};color:#fff;font:700 12px Inter,sans-serif;min-width:24px;height:24px;padding:0 6px;border-radius:12px;border:2px solid #fff;display:flex;align-items:center;justify-content:center;box-shadow:0 1px 4px rgba(0,0,0,.4)`; return d; };

/** Bản đồ lộ trình: stops = [[lng, lat]], pos = vị trí chạy mô phỏng (số thực, 0 = điểm đầu) */
export default function RouteMap({ stops, pos, mark = 'Xe' }) {
  const el = useRef(null); const map = useRef(null); const car = useRef(null); const key = JSON.stringify(stops);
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
    if (!car.current) car.current = new Marker({ element: pin(mark, '#0f172a') }).setLngLat(at).addTo(map.current); else car.current.setLngLat(at);
  }, [pos, key, mark]); // eslint-disable-line react-hooks/exhaustive-deps
  return <div ref={el} className="h-full min-h-[20rem] w-full overflow-hidden rounded-lg" role="region" aria-label="Bản đồ lộ trình" />;
}
