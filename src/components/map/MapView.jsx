import { useEffect, useRef } from 'react';
import { Map as MlMap, Marker, Popup, NavigationControl, LngLatBounds, setWorkerUrl } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import 'maplibre-gl/dist/maplibre-gl.css';

// MapLibre 6 tìm worker cạnh file của nó; sau khi đóng gói phải chỉ rõ đường dẫn.
setWorkerUrl(workerUrl);

/** Nền OSM (cần Internet). Đổi URL tile tại đây nếu dùng máy chủ bản đồ riêng. */
const STYLE = {
  version: 8,
  sources: { osm: { type: 'raster', tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'], tileSize: 256, attribution: '© OpenStreetMap' } },
  layers: [{ id: 'osm', type: 'raster', source: 'osm' }],
};

/**
 * polygons: [{ id, name, coords: [[lng,lat],...], color }]
 * markers:  [{ id, lngLat: [lng,lat], label, color }]
 */
export function MapView({ center, zoom = 13, polygons = [], markers = [], className = 'h-80' }) {
  const el = useRef(null);
  const map = useRef(null);

  useEffect(() => {
    const m = new MlMap({ container: el.current, style: STYLE, center: center ?? [106.7, 20.91], zoom, attributionControl: { compact: true } });
    m.addControl(new NavigationControl({ showCompass: false }), 'top-right');
    map.current = m;
    return () => m.remove();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const m = map.current; if (!m) return;
    const draw = () => {
      const fc = { type: 'FeatureCollection', features: polygons.map((p) => ({ type: 'Feature', properties: { name: p.name, color: p.color ?? '#0284c7' }, geometry: { type: 'Polygon', coordinates: [[...p.coords, p.coords[0]]] } })) };
      if (m.getSource('areas')) m.getSource('areas').setData(fc);
      else {
        m.addSource('areas', { type: 'geojson', data: fc });
        m.addLayer({ id: 'areas-fill', type: 'fill', source: 'areas', paint: { 'fill-color': ['get', 'color'], 'fill-opacity': 0.18 } });
        m.addLayer({ id: 'areas-line', type: 'line', source: 'areas', paint: { 'line-color': ['get', 'color'], 'line-width': 2 } });
      }
      const all = polygons.flatMap((p) => p.coords).concat(markers.map((mk) => mk.lngLat));
      if (all.length > 1) {
        const b = all.reduce((acc, c) => acc.extend(c), new LngLatBounds(all[0], all[0]));
        m.fitBounds(b, { padding: 40, duration: 0, maxZoom: 16 });
      }
    };
    if (m.isStyleLoaded()) draw(); else m.once('load', draw);
    const mks = markers.map((mk) => {
      const dot = document.createElement('div');
      dot.className = 'h-3.5 w-3.5 rounded-full border-2 border-white shadow';
      dot.style.background = mk.color ?? '#0284c7';
      return new Marker({ element: dot }).setLngLat(mk.lngLat).setPopup(new Popup({ offset: 10 }).setText(mk.label)).addTo(m);
    });
    return () => mks.forEach((x) => x.remove());
  }, [polygons, markers]);

  return <div ref={el} className={`${className} w-full overflow-hidden rounded-lg`} role="region" aria-label="Bản đồ" />;
}
