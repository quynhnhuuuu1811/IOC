import { useState } from 'react';
import { Maximize2, Minimize2, Plus, WifiOff, X } from 'lucide-react';
import clsx from 'clsx';
import { CAMERA_STATUS } from '../data/mockData';
import { streamOf } from '../data/liveLayout';

const RING = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sky-400';
const TOOL = 'grid h-7 w-7 cursor-pointer place-items-center rounded-lg bg-black/55 text-white/90 transition-colors hover:bg-[#0284c7] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white';
const DOT = { online: 'bg-emerald-500', offline: 'bg-rose-500' };

/** Hình trực tiếp: tự phát, không có tua hay tạm dừng */
function Stream({ src, fit, onFail }) {
  return <video src={src} autoPlay loop muted playsInline disablePictureInPicture onError={onFail} className={clsx('absolute inset-0 h-full w-full', fit === 'contain' ? 'object-contain' : 'object-cover')} />;
}

/**
 * Một ô trên màn giám sát — thiết kế đồng bộ với GridCell của Demo ATIN HCM:
 * thanh phủ gradient mảnh ở đầu/cuối, ô trống gọn tối giản, viền sky khi chọn.
 */
export function LiveCell({ index, row, time, small, fit = 'cover', targeted, zoomed, hidden, onTarget, onZoom, onRemove, onDropCamera }) {
  const [over, setOver] = useState(false);
  const [failed, setFailed] = useState('');
  const { camera, area, center } = row ?? {};
  const src = camera && streamOf(camera, area);
  const live = camera?.status === 'online' && failed !== src;
  const iconSize = small ? 20 : 28;
  const drop = {
    onDragOver: (e) => { e.preventDefault(); setOver(true); },
    onDragLeave: (e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOver(false); },
    onDrop: (e) => { e.preventDefault(); setOver(false); onDropCamera(e.dataTransfer.getData('text/plain')); },
  };
  return (
    <li {...drop} draggable={Boolean(camera) && !zoomed} onDragStart={(e) => e.dataTransfer.setData('text/plain', camera.id)}
      className={clsx('group relative box-border min-h-0 min-w-0 overflow-hidden rounded-lg border bg-black transition-all duration-200 max-xl:aspect-video',
        over || targeted ? 'z-20 border-sky-400 shadow-[0_0_12px_rgba(56,189,248,0.4)]' : 'border-slate-900',
        hidden && 'hidden')}>
      {!camera ? (
        <button type="button" onClick={onTarget} aria-pressed={targeted} aria-label={`Ô ${index + 1}, chọn camera`}
          className={clsx(RING, 'flex h-full w-full cursor-pointer flex-col items-center justify-center gap-1 p-2 text-center text-white/70 transition-colors hover:bg-white/[0.03] hover:text-white')}>
          <Plus size={iconSize} strokeWidth={1.75} aria-hidden />
          <span className={clsx('font-medium', small ? 'text-[10.5px]' : 'text-xs')}>{targeted ? 'Chọn camera từ danh sách' : 'Chọn Camera'}</span>
          {!small && <span className="text-[10.5px] text-white/40 max-sm:hidden">Nhấn hoặc kéo thả từ danh sách</span>}
        </button>
      ) : (
        <>
          {live ? <Stream key={src} src={src} fit={fit} onFail={() => setFailed(src)} /> : (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-3 text-center text-white/60">
              <WifiOff size={iconSize} aria-hidden />
              <span className="text-xs">{camera.status === 'online' ? 'Không nhận được tín hiệu camera' : `Không có tín hiệu camera (${CAMERA_STATUS[camera.status]})`}</span>
            </div>
          )}
          <button type="button" onClick={onTarget} onDoubleClick={onZoom} aria-pressed={targeted} aria-label={`Ô ${index + 1}, ${camera.id}, ${camera.name}`} title="Nhấn để chọn ô, nhấn đúp để phóng to" className={clsx(RING, 'absolute inset-0 cursor-pointer rounded-lg')} />

          <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between gap-2 bg-gradient-to-b from-black/80 via-black/45 to-transparent px-2.5 py-1.5 text-white">
            <span className="flex min-w-0 items-center gap-1.5">
              <span className={clsx('h-2 w-2 shrink-0 rounded-full', DOT[live || camera.status !== 'online' ? camera.status : 'offline'])} aria-hidden />
              <span className="truncate text-xs font-semibold leading-tight"><span className="font-mono">{camera.id}</span> · {camera.name}</span>
            </span>
            {live && (
              <time className="shrink-0 font-mono text-[10.5px] tabular-nums text-white/85 max-sm:hidden">
                {!small && <span className="max-2xl:hidden">{time.slice(0, 11)}</span>}{time.slice(11)}
              </time>
            )}
          </div>

          <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 bg-gradient-to-t from-black/80 via-black/35 to-transparent px-2.5 py-1.5 text-white">
            <span className="min-w-0 truncate text-[10.5px] font-medium text-white/85 max-sm:invisible">{area ? `${area.name}, ${center.name}` : 'Chưa gán khu vực'}</span>
            <span className="pointer-events-auto flex shrink-0 gap-1 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100">
              <button type="button" onClick={onZoom} aria-label={`${zoomed ? 'Thu nhỏ' : 'Phóng to'} ${camera.id}`} title={zoomed ? 'Thu nhỏ' : 'Phóng to'} className={TOOL}>
                {zoomed ? <Minimize2 size={14} aria-hidden /> : <Maximize2 size={14} aria-hidden />}
              </button>
              <button type="button" onClick={onRemove} aria-label={`Bỏ ${camera.id} khỏi màn hình`} title="Gỡ camera" className={clsx(TOOL, 'hover:!bg-rose-600')}>
                <X size={15} aria-hidden />
              </button>
            </span>
          </div>
        </>
      )}
    </li>
  );
}
