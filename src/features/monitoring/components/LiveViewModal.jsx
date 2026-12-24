import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import clsx from 'clsx';
import { useNavigate } from 'react-router-dom';
import { Camera, RefreshCw, History, Maximize2, Minimize2, X } from 'lucide-react';
import { PtzPad } from './PtzPad';
import { SpeakerButton } from './SpeakerButton';
import { assetUrl } from '@/lib/api';

const HEAD_BTN = 'flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-slate-200/80 bg-slate-100 text-slate-600 transition-all duration-150 hover:bg-slate-200 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-50 dark:border-transparent dark:bg-white/10 dark:text-white/80 dark:hover:bg-white/20 dark:hover:text-white';
const STATUS = {
  online: { label: 'Trực tuyến', badge: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20', dot: 'bg-emerald-500' },
  offline: { label: 'Ngoại tuyến', badge: 'bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-500/15 dark:text-rose-400 dark:border-rose-500/30', dot: 'bg-rose-500' },
  maintenance: { label: 'Bảo trì', badge: 'bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-amber-500/15 dark:text-amber-400 dark:border-amber-500/30', dot: 'bg-amber-500' },
};

/** Xem trực tiếp một camera (bản gốc: CameraLiveViewModal). Không có luồng thật: hiển thị ảnh minh họa. */
export function LiveViewModal({ camera, speakers, onClose }) {
  const navigate = useNavigate();
  const [full, setFull] = useState(false);
  const [nonce, setNonce] = useState(0);
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);
  if (!camera) return null;
  const st = STATUS[String(camera.status).toLowerCase()] ?? { label: camera.status ?? '—', badge: 'bg-slate-100 text-slate-700 border-slate-200', dot: 'bg-slate-400' };
  const online = String(camera.status).toUpperCase() === 'ONLINE';

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={camera.name || camera.code} onMouseDown={(e) => e.target === e.currentTarget && onClose()}
      className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/85 backdrop-blur-[8px]">
      <div className={clsx('flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900',
        full ? 'h-full max-h-full w-full max-w-full rounded-none' : 'max-h-[85vh] w-[90%] max-w-[900px]')}>
        <div className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-2.5 dark:border-slate-800 dark:bg-slate-900 sm:py-3">
          <div className="mr-3 flex min-w-0 items-center gap-2 text-slate-800 dark:text-white">
            <Camera size={16} className="shrink-0 text-slate-500 dark:text-white/80" />
            <span className="truncate text-sm font-semibold tracking-tight" title={camera.name || camera.code}>{camera.name || camera.code}</span>
            <span className={clsx('inline-flex shrink-0 items-center gap-1.5 rounded border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider', st.badge)}>
              <span className={clsx('h-1.5 w-1.5 shrink-0 rounded-full', st.dot)} />{st.label}
            </span>
          </div>
          <div className="flex gap-1.5">
            <SpeakerButton camera={camera} options={speakers} />
            <button type="button" onClick={() => setNonce((n) => n + 1)} title="Làm mới" className={HEAD_BTN}><RefreshCw size={16} /></button>
            <a href={assetUrl(`/api/v1/cameras/${camera.id}/snapshot`)} download={`${camera.code}.svg`} title="Chụp ảnh" className={HEAD_BTN}><Camera size={16} /></a>
            <button type="button" onClick={() => navigate(`/playback?camera=${encodeURIComponent(camera.code)}`)} title="Phát lại" className={HEAD_BTN}><History size={16} /></button>
            <button type="button" onClick={() => setFull((f) => !f)} title={full ? 'Thoát toàn màn hình' : 'Toàn màn hình'} className={HEAD_BTN}>{full ? <Minimize2 size={16} /> : <Maximize2 size={16} />}</button>
            <button type="button" onClick={onClose} title="Đóng" className={clsx(HEAD_BTN, 'hover:bg-rose-50 hover:text-rose-600')}><X size={16} /></button>
          </div>
        </div>
        <div className={clsx('relative flex flex-1 items-center justify-center bg-black', full ? 'min-h-0' : 'min-h-[400px]')}>
          {online ? (
            <img key={nonce} src={camera.snapshot_url || assetUrl(`/api/v1/cameras/${camera.id}/snapshot?t=${nonce}`)} alt={camera.name || camera.code} className="absolute inset-0 h-full w-full object-contain" />
          ) : (
            <div className="flex flex-col items-center justify-center gap-3 p-10 text-white/60">
              <Camera size={40} /><span className="text-center text-sm">Không có tín hiệu camera (Mất kết nối hoặc thiết bị ngoại tuyến)</span>
            </div>
          )}
          {camera.is_ptz && online && <div className="absolute bottom-4 right-4 z-10"><PtzPad cameraId={camera.id} /></div>}
        </div>
        <div className="flex items-center gap-4 border-t border-slate-200 bg-slate-50 p-2.5 px-4 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
          <span className="flex items-center gap-1">Mã: <code className="rounded bg-slate-200/80 p-0.5 px-1.5 font-mono text-[11px] text-slate-800 dark:bg-white/10 dark:text-white">{camera.code}</code></span>
          {(camera.zone_name || camera.area_name) && <span>Vị trí: {[camera.area_name, camera.zone_name].filter(Boolean).join(' / ')}</span>}
          <span className="ml-auto text-slate-400 dark:text-white/40">{new Date().toLocaleString('vi-VN')}</span>
        </div>
      </div>
    </div>,
    document.body,
  );
}
