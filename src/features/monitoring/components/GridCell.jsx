import clsx from 'clsx';
import { Plus, X, WifiOff } from 'lucide-react';
import { cellSpan, isOnline } from '../utils';
import { assetUrl } from '@/lib/api';

/** Một ô trong lưới giám sát: ô trống "Chọn Camera" hoặc ảnh minh họa + tên + trạng thái. */
export function GridCell({ camera, index = -1, gridSize, fit, nonce, active, onPick, onOpen, onRemove, onDropCamera }) {
  const iconSize = gridSize >= 64 ? 16 : gridSize >= 36 ? 20 : 32;
  const onDrop = (e) => {
    e.preventDefault();
    const raw = e.dataTransfer.getData('text/plain');
    let id = raw;
    try { id = JSON.parse(raw).cameraId ?? raw; } catch { /* id thuần */ }
    if (id) onDropCamera(id);
  };
  return (
    <div onDragOver={(e) => { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; }} onDrop={onDrop}
      onClick={() => camera && onOpen(camera)}
      className={clsx('group relative box-border flex h-full max-h-full min-h-0 w-full min-w-0 flex-col overflow-hidden rounded-lg border bg-black transition-all duration-200',
        cellSpan(gridSize, index),
        active ? 'z-20 border-sky-400 shadow-[0_0_12px_rgba(56,189,248,0.4)]' : 'border-slate-900', camera ? 'cursor-pointer' : 'cursor-default')}>
      {camera ? (
        <>
          {isOnline(camera) ? (
            <img src={assetUrl(`/api/v1/cameras/${camera.id}/snapshot?t=${nonce}`)} alt={camera.name || camera.code} draggable={false}
              className={clsx('absolute inset-0 h-full w-full', fit === 'fill' ? 'object-fill' : 'object-contain')} />
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-3 text-center text-white/60">
              <WifiOff size={iconSize} /><span className="text-xs">Không có tín hiệu camera (Mất kết nối hoặc thiết bị ngoại tuyến)</span>
            </div>
          )}
          <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center gap-1.5 bg-gradient-to-b from-black/80 to-transparent px-2.5 py-1.5 text-white">
            <span className={clsx('h-2 w-2 shrink-0 rounded-full', isOnline(camera) ? 'bg-emerald-500' : 'bg-slate-400')} />
            <span className="truncate text-xs font-semibold">{camera.name || camera.code}</span>
          </div>
          <button type="button" onClick={(e) => { e.stopPropagation(); onRemove(); }} title="Gỡ camera" aria-label="Gỡ camera"
            className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-lg bg-black/50 text-white/85 opacity-0 transition-all hover:bg-rose-600 hover:text-white group-hover:opacity-100">
            <X size={15} />
          </button>
        </>
      ) : (
        <button type="button" onClick={(e) => { e.stopPropagation(); onPick(); }} title="Chọn Camera" aria-label="Chọn Camera"
          className="flex h-full w-full flex-col items-center justify-center gap-1 text-white/70 transition-colors hover:text-white">
          <Plus size={iconSize} />
          {gridSize < 64 && <span className={gridSize >= 36 ? 'text-[10px]' : ''}>Chọn Camera</span>}
        </button>
      )}
    </div>
  );
}
