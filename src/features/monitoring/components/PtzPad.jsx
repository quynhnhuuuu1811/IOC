import { useState } from 'react';
import clsx from 'clsx';
import { ArrowUp, ArrowUpRight, ArrowRight, ArrowDownRight, ArrowDown, ArrowDownLeft, ArrowLeft, ArrowUpLeft, ZoomIn, ZoomOut, Square } from 'lucide-react';
import { api } from '@/lib/api';

const DIRS = [
  ['up_left', ArrowUpLeft, 'Giữ để di chuyển lên-trái'], ['up', ArrowUp, 'Giữ để di chuyển lên'], ['up_right', ArrowUpRight, 'Giữ để di chuyển lên-phải'],
  ['left', ArrowLeft, 'Giữ để di chuyển trái'], null, ['right', ArrowRight, 'Giữ để di chuyển phải'],
  ['down_left', ArrowDownLeft, 'Giữ để di chuyển xuống-trái'], ['down', ArrowDown, 'Giữ để di chuyển xuống'], ['down_right', ArrowDownRight, 'Giữ để di chuyển xuống-phải'],
];
const BTN = 'flex h-8 w-8 cursor-pointer select-none items-center justify-center rounded-lg text-white/85 transition-all hover:bg-white/15 hover:text-white active:scale-95';

/** Bàn điều khiển PTZ: giữ nút để quay, thả để dừng (POST /cameras/:id/ptz/move, /ptz/stop). */
export function PtzPad({ cameraId }) {
  const [speed, setSpeed] = useState(0.5);
  const [active, setActive] = useState(null);
  const move = (direction) => { setActive(direction); api.post(`/cameras/${cameraId}/ptz/move`, { direction, velocity: speed, timeout: 10 }).catch(() => {}); };
  const stop = () => { if (!active) return; setActive(null); api.post(`/cameras/${cameraId}/ptz/stop`).catch(() => {}); };
  const hold = (dir) => ({ onPointerDown: () => move(dir), onPointerUp: stop, onPointerLeave: stop });

  return (
    <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-black/60 p-2.5 text-white shadow-xl backdrop-blur-md">
      <div className="grid grid-cols-3 gap-1">
        {DIRS.map((d, i) => (d ? (() => {
          const [dir, Icon, label] = d;
          return (
            <button key={dir} type="button" title={label} aria-label={label} {...hold(dir)} className={clsx(BTN, active === dir && 'bg-blue-600 text-white')}>
              <Icon size={16} />
            </button>
          );
        })() : (
          <button key={i} type="button" title="Dừng" aria-label="Dừng" onClick={() => api.post(`/cameras/${cameraId}/ptz/stop`).catch(() => {})} className={clsx(BTN, 'bg-white/10')}><Square size={12} /></button>
        )))}
      </div>
      <div className="flex flex-col items-center gap-1.5">
        <button type="button" title="Giữ để phóng to" aria-label="Phóng To" {...hold('zoom_in')} className={clsx(BTN, active === 'zoom_in' && 'bg-blue-600')}><ZoomIn size={16} /></button>
        <button type="button" title="Giữ để thu nhỏ" aria-label="Thu Nhỏ" {...hold('zoom_out')} className={clsx(BTN, active === 'zoom_out' && 'bg-blue-600')}><ZoomOut size={16} /></button>
        <label className="flex flex-col items-center gap-0.5 text-[10px] font-semibold text-white/70">
          Tốc Độ
          <input type="range" min="0.1" max="1" step="0.1" value={speed} onChange={(e) => setSpeed(Number(e.target.value))} className="h-1 w-16 cursor-pointer accent-blue-500" />
        </label>
      </div>
    </div>
  );
}
