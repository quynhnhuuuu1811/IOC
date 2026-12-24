import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { FastForward, Maximize, Minimize, Pause, PictureInPicture2, Play, Rewind, Video, Volume2, VolumeX, X } from 'lucide-react';
import clsx from 'clsx';
import { FOCUS, Pill } from './parts';

const SPEEDS = [1, 1.5, 2, 0.5];
const STEP = 2; // số giây mỗi lần tua
const two = (n) => String(Math.floor(n)).padStart(2, '0');
const clock = (s) => `${two(s / 60)}:${two(s % 60)}`;
const stamp = (ms) => { const d = new Date(ms); return `${two(d.getDate())}/${two(d.getMonth() + 1)}/${d.getFullYear()} ${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())}`; };
const BUTTON = 'grid h-10 w-10 shrink-0 place-items-center rounded-lg text-white transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white';
const RANGE = 'h-1 cursor-pointer appearance-none rounded-full [&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white';
const filled = (ratio) => ({ background: `linear-gradient(to right, #0284c7 ${ratio * 100}%, rgba(255,255,255,.45) ${ratio * 100}%)` });

/** Popup phát lại video sự kiện. startAt: thời điểm thực (ms) của khung hình đầu tiên, để hiện giờ camera trên hình. */
export function VideoDialog({ src, title = 'Xem video', description, startAt, onClose }) {
  const dialog = useRef(null);
  const stage = useRef(null);
  const video = useRef(null);
  const titleId = useId();
  const [playing, setPlaying] = useState(false);
  const [now, setNow] = useState(0);
  const [length, setLength] = useState(0);
  const [volume, setVolume] = useState(1);
  const [speed, setSpeed] = useState(1);
  const [full, setFull] = useState(false);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState('');

  useEffect(() => {
    const d = dialog.current;
    if (!d.open) d.showModal();
    const onFull = () => setFull(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFull);
    return () => { document.removeEventListener('fullscreenchange', onFull); d.close(); };
  }, []);
  // Đoạn ghi hình chỉ dài vài giây nên tải trọn rồi mới phát, nhờ vậy tua được cả khi máy chủ không hỗ trợ tải từng phần
  useEffect(() => {
    let url;
    let gone = false;
    fetch(src).then((res) => (res.ok ? res.blob() : Promise.reject(new Error(res.statusText)))).then((blob) => {
      if (!gone) { url = URL.createObjectURL(blob); setReady(url); }
    }).catch(() => { if (!gone) setReady(src); });
    return () => { gone = true; if (url) URL.revokeObjectURL(url); };
  }, [src]);
  // Thanh thời gian chạy mượt theo từng khung hình
  useEffect(() => {
    if (!playing) return undefined;
    let frame;
    const tick = () => { setNow(video.current?.currentTime ?? 0); frame = window.requestAnimationFrame(tick); };
    tick();
    return () => window.cancelAnimationFrame(frame);
  }, [playing]);

  const toggle = () => (video.current.paused ? video.current.play().catch(() => {}) : video.current.pause());
  const seek = (t) => { const to = Math.min(length, Math.max(0, t)); video.current.currentTime = to; setNow(to); };
  const loud = (v) => { video.current.volume = v; video.current.muted = v === 0; setVolume(v); };
  const faster = () => { const next = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length]; video.current.playbackRate = next; setSpeed(next); };
  const fullscreen = () => (document.fullscreenElement ? document.exitFullscreen() : stage.current.requestFullscreen());
  const floating = () => (document.pictureInPictureElement ? document.exitPictureInPicture() : video.current.requestPictureInPicture()).catch(() => {});
  const ended = length > 0 && now >= length - 0.05;

  return createPortal(
    <dialog ref={dialog} aria-labelledby={titleId} onCancel={(e) => { if (e.target === dialog.current) onClose(); }} onClick={(e) => { if (e.target === dialog.current) onClose(); }}
      className="m-auto w-[min(1240px,calc(100vw-2rem),calc((100vh-160px)*16/9+40px))] max-w-none overflow-hidden rounded-2xl border border-line bg-bg-card p-0 text-ink shadow-2xl backdrop:bg-slate-900/60">
      <header className="flex items-center gap-3 border-b border-line px-5 py-3.5">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-blue-200 bg-blue-50 text-blue-600 dark:border-blue-800 dark:bg-blue-900/40 dark:text-blue-300"><Video size={22} aria-hidden /></span>
        <div className="min-w-0 flex-1">
          <h2 id={titleId} className="text-[17px] font-bold text-ink">{title}</h2>
          <p className="truncate text-xs font-medium text-ink-soft">{description}</p>
        </div>
        <span className="max-sm:hidden"><Pill tone={failed ? 'danger' : playing ? 'success' : 'neutral'}>{failed ? 'Không phát được' : playing ? 'Đang phát' : ended ? 'Đã phát hết' : 'Tạm dừng'}</Pill></span>
        <button type="button" onClick={onClose} aria-label="Đóng" title="Đóng" className={clsx(FOCUS, 'grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-100 dark:border-ioc-border dark:bg-ioc-panel dark:text-ioc-muted dark:hover:bg-ioc-panel2')}><X size={20} aria-hidden /></button>
      </header>
      <div className="p-3 sm:p-5">
        <div ref={stage} className="relative grid aspect-video w-full place-items-center overflow-hidden rounded-xl bg-black">
          <video ref={video} src={ready || undefined} autoPlay playsInline onClick={toggle} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)} onError={() => setFailed(true)}
            onLoadedMetadata={(e) => setLength(e.currentTarget.duration)} onTimeUpdate={(e) => setNow(e.currentTarget.currentTime)} className="h-full w-full cursor-pointer object-contain" />
          <time className="pointer-events-none absolute right-[3%] top-[4%] text-[clamp(13px,1.7vw,24px)] tabular-nums text-white [text-shadow:0_0_3px_#000,0_1px_2px_#000]">{stamp(startAt + now * 1000)}</time>
          {failed && <p role="alert" className="absolute px-6 text-center text-[14px] font-medium text-white">Không phát được video này. Đóng popup rồi mở lại.</p>}
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent px-3 pb-3 pt-10 sm:px-5">
            <input type="range" aria-label="Vị trí phát" aria-valuetext={`${clock(now)} trên ${clock(length)}`} min="0" max={length || 1} step="0.05" value={now} onChange={(e) => seek(Number(e.target.value))} className={clsx(RANGE, 'block w-full')} style={filled(length ? now / length : 0)} />
            <div className="mt-2.5 flex items-center gap-1 sm:gap-1.5">
              <button type="button" onClick={toggle} aria-label={playing ? 'Tạm dừng' : 'Phát'} title={playing ? 'Tạm dừng' : 'Phát'} className={clsx(BUTTON, 'bg-blue-600/70 hover:!bg-blue-600')}>{playing ? <Pause size={19} fill="currentColor" aria-hidden /> : <Play size={19} fill="currentColor" aria-hidden />}</button>
              <button type="button" onClick={() => seek(now - STEP)} aria-label={`Lùi ${STEP} giây`} title={`Lùi ${STEP} giây`} className={BUTTON}><Rewind size={19} aria-hidden /></button>
              <button type="button" onClick={() => seek(now + STEP)} aria-label={`Tới ${STEP} giây`} title={`Tới ${STEP} giây`} className={BUTTON}><FastForward size={19} aria-hidden /></button>
              <button type="button" onClick={() => loud(volume ? 0 : 1)} aria-label={volume ? 'Tắt tiếng' : 'Bật tiếng'} title={volume ? 'Tắt tiếng' : 'Bật tiếng'} className={clsx(BUTTON, 'max-sm:hidden')}>{volume ? <Volume2 size={19} aria-hidden /> : <VolumeX size={19} aria-hidden />}</button>
              <input type="range" aria-label="Âm lượng" min="0" max="1" step="0.05" value={volume} onChange={(e) => loud(Number(e.target.value))} className={clsx(RANGE, 'w-20 max-sm:hidden')} style={filled(volume)} />
              <span className="ml-1 whitespace-nowrap rounded-lg bg-black/40 px-2.5 py-1.5 text-[13px] tabular-nums text-white/80 sm:ml-2"><b className="font-semibold text-white">{clock(now)}</b> / {clock(length)}</span>
              <button type="button" onClick={faster} aria-label={`Tốc độ phát ${speed}x`} title="Đổi tốc độ phát" className={clsx(BUTTON, 'ml-auto !w-12 bg-black/40 text-[13px] font-semibold tabular-nums')}>{String(speed).replace('.', ',')}x</button>
              {document.pictureInPictureEnabled && <button type="button" onClick={floating} aria-label="Xem trong cửa sổ nổi" title="Xem trong cửa sổ nổi" className={clsx(BUTTON, 'max-sm:hidden')}><PictureInPicture2 size={19} aria-hidden /></button>}
              <button type="button" onClick={fullscreen} aria-label={full ? 'Thu nhỏ' : 'Toàn màn hình'} title={full ? 'Thu nhỏ' : 'Toàn màn hình'} className={BUTTON}>{full ? <Minimize size={19} aria-hidden /> : <Maximize size={19} aria-hidden />}</button>
            </div>
          </div>
        </div>
      </div>
    </dialog>,
    document.body,
  );
}
