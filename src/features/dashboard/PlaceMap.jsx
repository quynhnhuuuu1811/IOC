import { useEffect, useRef, useState } from 'react';
import clsx from 'clsx';
import { Video, VideoOff } from 'lucide-react';
import { LngLatBounds, Map as MlMap, Marker, NavigationControl, setWorkerUrl } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import 'maplibre-gl/dist/maplibre-gl.css';
import { FOCUS } from './parts';

setWorkerUrl(workerUrl);
const TILES = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

/** Mặt bằng dạng khối. places: { id, name, x, y, w, h (%), open }. info[id] = { count, critical } */
export function FloorPlan({ places, info, selected, onSelect, camStatus = {} }) {
  return (
    <div className="relative h-full min-h-[340px] w-full rounded-xl bg-ioc-panel2">
      {places.map((p) => {
        const { count = 0, critical } = info[p.id] ?? {};
        const on = selected === p.id;
        return (
          <button key={p.id} type="button" aria-pressed={on} onClick={() => onSelect(on ? null : p.id)}
            style={{ left: `${p.x}%`, top: `${p.y}%`, width: `${p.w}%`, height: `${p.h}%` }}
            className={clsx('absolute flex cursor-pointer rounded-lg flex-col items-start p-2.5 text-left transition-colors sm:p-3', FOCUS,
              critical ? 'border-2 border-ioc-danger bg-ioc-danger-bg' : p.open ? 'border border-dashed border-ioc-border2 bg-transparent hover:bg-ioc-panel' : 'border-2 border-ioc-border2 bg-ioc-panel hover:border-ioc-accent',
              on && !critical && '!border-solid !border-ioc-accent')}>
            {camStatus[p.id] && (camStatus[p.id] === 'online'
              ? <Video size={17} className="absolute bottom-2.5 right-2.5 text-ioc-ok dark:text-emerald-400" aria-label="Camera trực tuyến" />
              : <VideoOff size={17} className="absolute bottom-2.5 right-2.5 text-ioc-danger" aria-label="Camera không có hình" />)}
            <span className="text-sm font-semibold text-ioc-text">{p.name}</span>
            {count > 0 && <span className={clsx('text-sm', critical ? 'font-semibold text-ioc-danger' : 'text-ioc-warn')}>{critical ? 'Khẩn cấp' : `${count} việc cần xử lý`}</span>}
          </button>
        );
      })}
    </div>
  );
}

/** Bản đồ điểm giám sát. places: { id, name, lng, lat } */
export function PointMap({ places, info, selected, onSelect, camStatus = {} }) {
  const box = useRef(null);
  const markers = useRef({});
  const pick = useRef(onSelect); pick.current = onSelect;
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const bounds = places.reduce((b, p) => b.extend([p.lng, p.lat]), new LngLatBounds());
    const map = new MlMap({
      container: box.current, bounds, fitBoundsOptions: { padding: { top: 40, bottom: 50, left: 30, right: 170 }, maxZoom: 15.5 }, maxZoom: 18, attributionControl: { compact: false },
      style: { version: 8, sources: { osm: { type: 'raster', tiles: [TILES], tileSize: 256, maxzoom: 19, attribution: '© OpenStreetMap' } },
        layers: [{ id: 'bg', type: 'background', paint: { 'background-color': '#e4e9f0' } }, { id: 'osm', type: 'raster', source: 'osm', paint: { 'raster-saturation': -0.7, 'raster-opacity': 0.85 } }] },
    });
    map.scrollZoom.disable();
    map.addControl(new NavigationControl({ showCompass: false }), 'top-right');
    map.on('error', () => setFailed(true));
    map.on('data', (e) => { if (e.tile && e.dataType === 'source') setFailed(false); });
    places.forEach((p) => {
      const el = document.createElement('button');
      el.type = 'button';
      el.addEventListener('click', () => pick.current(p.id));
      new Marker({ element: el, anchor: 'left', offset: [-10, 0] }).setLngLat([p.lng, p.lat]).addTo(map);
      markers.current[p.id] = el;
    });
    const ro = new ResizeObserver(() => map.resize());
    ro.observe(box.current);
    return () => { ro.disconnect(); map.remove(); markers.current = {}; };
  }, [places]);

  useEffect(() => {
    places.forEach((p) => {
      const el = markers.current[p.id];
      if (!el) return;
      const { count = 0, critical } = info[p.id] ?? {};
      // Giữ class của MapLibre: thiếu nó nhãn mất position:absolute và lệch khỏi toạ độ
      el.className = clsx('maplibregl-marker', 'dash-point', camStatus[p.id] && camStatus[p.id] !== 'online' && `is-cam-${camStatus[p.id]}`, critical && 'is-critical', !critical && count > 0 && 'is-open', selected === p.id && 'is-selected');
      el.setAttribute('aria-pressed', String(selected === p.id));
      const cam = { offline: ', mất kết nối', off: ', đang tắt' }[camStatus[p.id]] ?? '';
      const label = p.short ?? p.name;
      el.textContent = critical ? `${label}: khẩn cấp` : (count ? `${label}: ${count} việc` : label) + cam;
    });
  }, [places, info, selected, camStatus]);

  return (
    <div className="relative h-full min-h-[340px] w-full overflow-hidden rounded-xl">
      <div ref={box} className="!absolute inset-0" />
      {failed && <p role="status" className="absolute bottom-2 left-2 m-0 rounded bg-ioc-panel px-2.5 py-1.5 text-sm text-ioc-text">Không tải được nền bản đồ. Vị trí các điểm vẫn đúng.</p>}
    </div>
  );
}
