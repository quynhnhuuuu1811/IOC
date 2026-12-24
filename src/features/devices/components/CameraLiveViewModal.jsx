// Xem trực tiếp camera — cấu trúc theo CameraLiveViewModal gốc; bản mirror không có luồng video thật.
import { useEffect, useState } from 'react';
import clsx from 'clsx';
import { Camera, Loader, Maximize2, PlayCircle, RefreshCw, VideoOff, X } from 'lucide-react';
import { Portal } from './ui';
import { STATUS_LABEL, statusOf } from '../cameraMeta';

const HEAD_BTN = 'w-8 h-8 flex items-center justify-center bg-slate-100 dark:bg-white/10 border border-slate-200/80 dark:border-transparent rounded-md text-slate-600 dark:text-white/80 cursor-pointer transition-all duration-150 hover:bg-slate-200 dark:hover:bg-white/20 hover:text-slate-900 dark:hover:text-white disabled:opacity-50 disabled:cursor-not-allowed';

const BADGE = {
  ONLINE: ['bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20', 'bg-emerald-500'],
  OFFLINE: ['bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20', 'bg-rose-500'],
  MAINTENANCE: ['bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20', 'bg-amber-500'],
};

export default function CameraLiveViewModal({ camera, onClose }) {
  const [phase, setPhase] = useState('connecting');
  const [now, setNow] = useState(() => new Date());
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    setPhase('connecting');
    const t = setTimeout(() => setPhase('unavailable'), 1800);
    return () => clearTimeout(t);
  }, [attempt]);
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => { clearInterval(t); window.removeEventListener('keydown', onKey); };
  }, [onClose]);

  if (!camera) return null;
  const st = statusOf(camera);
  const [badge, dot] = BADGE[st] ?? ['bg-slate-500/10 text-slate-500 border border-slate-500/20', 'bg-slate-400'];

  return (
    <Portal>
      <div className="devices-scope dev-backdrop fixed inset-0 bg-black/85 flex items-center justify-center z-[215000] backdrop-blur-[8px]"
        onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
        <div role="dialog" aria-modal="true" aria-label={camera.name}
          className="dev-dialog bg-white dark:bg-ioc-panel border border-slate-200 dark:border-ioc-border shadow-2xl rounded-xl overflow-hidden flex flex-col w-[90%] max-w-[900px] max-h-[85vh]">
          <div className="flex justify-between items-center px-4 py-2.5 sm:py-3 bg-white dark:bg-ioc-panel border-b border-slate-200 dark:border-ioc-border">
            <div className="flex items-center gap-2 text-slate-800 dark:text-white min-w-0 mr-3">
              <Camera size={16} className="text-slate-500 dark:text-white/80 shrink-0" />
              <span className="text-sm font-semibold tracking-tight text-slate-800 dark:text-white truncate" title={camera.name}>{camera.name}</span>
              <span className={clsx('inline-flex items-center gap-1.5 text-[10px] font-bold px-2 py-0.5 rounded border uppercase tracking-wider shrink-0', badge)}>
                <span className={clsx('w-1.5 h-1.5 rounded-full shrink-0', dot)} />
                {STATUS_LABEL[st] ?? st}
              </span>
            </div>
            <div className="flex gap-1.5">
              <button type="button" title="Làm mới" aria-label="Làm mới" className={HEAD_BTN} onClick={() => setAttempt((a) => a + 1)}><RefreshCw size={16} /></button>
              <button type="button" title="Chụp ảnh" aria-label="Chụp ảnh" className={HEAD_BTN} disabled={phase !== 'playing'}><Camera size={16} /></button>
              <button type="button" title="Phát lại" aria-label="Phát lại" className={HEAD_BTN}><PlayCircle size={16} /></button>
              <button type="button" title="Toàn màn hình" aria-label="Toàn màn hình" className={HEAD_BTN}><Maximize2 size={16} /></button>
              <button type="button" title="Đóng" aria-label="Đóng" onClick={onClose}
                className="w-8 h-8 flex items-center justify-center bg-slate-100 dark:bg-white/10 border border-slate-200/80 dark:border-transparent rounded-md text-slate-600 dark:text-white/80 cursor-pointer transition-all duration-150 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/40 dark:hover:text-red-200">
                <X size={16} />
              </button>
            </div>
          </div>
          <div className="flex-1 relative bg-black flex items-center justify-center min-h-[400px]">
            <div className="absolute inset-0 w-full h-full min-w-0 min-h-0 bg-black flex items-center justify-center overflow-hidden">
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-white z-10 bg-black">
                {phase === 'connecting' ? (
                  <>
                    <Loader size={32} className="animate-spin" />
                    <span className="text-xs text-center px-4">Đang kết nối luồng video...</span>
                  </>
                ) : (
                  <>
                    <VideoOff size={32} className="text-white/60" />
                    <span className="text-xs text-center px-4 text-white/80">Bản mirror không có luồng video thật</span>
                  </>
                )}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-4 p-2.5 px-4 bg-slate-50 dark:bg-ioc-panel border-t border-slate-200 dark:border-ioc-border text-xs text-slate-600 dark:text-ioc-muted">
            <span className="flex items-center gap-1">
              Mã:
              <code className="bg-slate-200/80 dark:bg-white/10 text-slate-800 dark:text-white p-0.5 px-1.5 rounded text-[11px] font-mono">{camera.code}</code>
            </span>
            <span className="ml-auto text-slate-400 dark:text-white/40">{now.toLocaleString('en-US')}</span>
          </div>
        </div>
      </div>
    </Portal>
  );
}
