import { useState } from 'react';
import { Maximize2, Minimize2, Plus, VideoOff, Wrench, X } from 'lucide-react';
import clsx from 'clsx';
import { CAMERA_STATUS } from '../data/mockData';
import { streamOf } from '../data/liveLayout';

const RING = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sky-400';
const TOOL = 'grid h-8 w-8 place-items-center rounded-md bg-black/60 text-white transition-colors hover:bg-black/85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white';
const DOT = { online: 'bg-emerald-400', offline: 'bg-red-500', bao_tri: 'bg-amber-400' };

/** Hình trực tiếp: tự phát, không có tua hay tạm dừng */
function Stream({ src, onFail }) {
  return <video src={src} autoPlay loop muted playsInline disablePictureInPicture onError={onFail} className="absolute inset-0 h-full w-full object-cover" />;
}

/**
 * Một ô trên màn giám sát. row: { camera, area, center }, bỏ trống là ô chưa chọn camera.
 * small: ô nhỏ thì chỉ hiện giờ, không hiện ngày. onDropCamera(mã camera) khi thả từ danh sách hoặc từ ô khác.
 */
export function LiveCell({ index, row, time, small, targeted, zoomed, hidden, onTarget, onZoom, onRemove, onDropCamera }) {
  const [over, setOver] = useState(false);
  const [failed, setFailed] = useState(''); // nguồn hình bị lỗi
  const { camera, area, center } = row ?? {};
  const src = camera && streamOf(camera, area);
  const live = camera?.status === 'online' && failed !== src;
  const Icon = camera?.status === 'bao_tri' ? Wrench : VideoOff;
  const drop = {
    onDragOver: (e) => { e.preventDefault(); setOver(true); },
    onDragLeave: (e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOver(false); },
    onDrop: (e) => { e.preventDefault(); setOver(false); onDropCamera(e.dataTransfer.getData('text/plain')); },
  };
  return (
    <li {...drop} draggable={Boolean(camera) && !zoomed} onDragStart={(e) => e.dataTransfer.setData('text/plain', camera.id)}
      className={clsx('group relative min-h-0 min-w-0 overflow-hidden rounded-md bg-[#0d1526] max-xl:aspect-video', hidden && 'hidden')}>
      {!camera ? (
        <button type="button" onClick={onTarget} aria-pressed={targeted} aria-label={`Ô ${index + 1}, chọn camera`} className={clsx(RING, 'flex h-full w-full flex-col items-center justify-center gap-1 rounded-md p-2 text-center transition-colors hover:bg-white/5')}>
          <span className="mb-1 grid h-9 w-9 place-items-center rounded-full border border-dashed border-slate-500 text-slate-200"><Plus size={17} aria-hidden /></span>
          <span className="text-[13px] font-medium text-slate-200">{targeted ? 'Chọn camera trong danh sách' : 'Chọn camera'}</span>
          <span className="text-[12px] text-slate-400 max-sm:hidden">Nhấn hoặc kéo thả từ danh sách</span>
        </button>
      ) : (
        <>
          {live ? <Stream key={src} src={src} onFail={() => setFailed(src)} /> : (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-slate-300">
              <Icon size={26} aria-hidden /><span className="text-[13px]">{camera.status === 'online' ? 'Không nhận được hình' : CAMERA_STATUS[camera.status]}</span>
            </div>
          )}
          <button type="button" onClick={onTarget} onDoubleClick={onZoom} aria-pressed={targeted} aria-label={`Ô ${index + 1}, ${camera.id}, ${camera.name}`} title="Nhấn để chọn ô, nhấn đúp để phóng to" className={clsx(RING, 'absolute inset-0 rounded-md')} />
          <div className="pointer-events-none absolute inset-x-2 top-2 flex items-start justify-between gap-2 text-white">
            <span className="flex min-w-0 items-center gap-1.5 rounded-md bg-black/60 px-2 py-1 text-[12px] font-medium"><span className={clsx('h-2 w-2 shrink-0 rounded-full', DOT[live || camera.status !== 'online' ? camera.status : 'offline'])} aria-hidden /><span className="truncate">{camera.id}, {camera.name.toLowerCase()}</span></span>
            {live && <time className="shrink-0 rounded-md bg-black/60 px-2 py-1 text-[12px] tabular-nums max-sm:hidden">{!small && <span className="max-2xl:hidden">{time.slice(0, 11)}</span>}{time.slice(11)}</time>}
          </div>
          <div className="pointer-events-none absolute inset-x-2 bottom-2 flex items-end justify-between gap-2">
            <span className="min-w-0 truncate rounded-md bg-black/60 px-2 py-1 text-[12px] text-white max-sm:invisible">{area ? `${area.name}, ${center.name}` : 'Chưa gán khu vực'}</span>
            <span className="pointer-events-auto flex shrink-0 gap-1 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100">
              <button type="button" onClick={onZoom} aria-label={`${zoomed ? 'Thu nhỏ' : 'Phóng to'} ${camera.id}`} title={zoomed ? 'Thu nhỏ' : 'Phóng to'} className={TOOL}>{zoomed ? <Minimize2 size={16} aria-hidden /> : <Maximize2 size={16} aria-hidden />}</button>
              <button type="button" onClick={onRemove} aria-label={`Bỏ ${camera.id} khỏi màn hình`} title="Bỏ khỏi màn hình" className={TOOL}><X size={17} aria-hidden /></button>
            </span>
          </div>
        </>
      )}
      {(over || targeted) && <span className="pointer-events-none absolute inset-0 rounded-md ring-2 ring-inset ring-sky-400" />}
    </li>
  );
}
