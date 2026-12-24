import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import clsx from 'clsx';
import { CheckCircle2, AlertTriangle, Info, X } from 'lucide-react';

const TONE = {
  success: {
    box: 'border-[#34d399] bg-[#f0fdf4] text-[#064e3b] shadow-[0_14px_34px_-10px_rgba(5,150,105,.28),0_4px_12px_-2px_rgba(15,23,42,.08)] dark:border-emerald-500/50 dark:bg-[#062e22] dark:text-emerald-50',
    icon: 'border-[#86efac] bg-[#dcfce7] text-[#059669] dark:border-emerald-500/40 dark:bg-emerald-500/20 dark:text-emerald-300',
    close: 'text-[#047857]/80 hover:bg-[#dcfce7] hover:text-[#064e3b] dark:text-emerald-300/80 dark:hover:bg-emerald-500/20 dark:hover:text-emerald-100',
    track: 'bg-[#bbf7d0]/75 dark:bg-emerald-950/90',
    bar: 'bg-[#059669] dark:bg-emerald-400',
    Icon: CheckCircle2,
  },
  info: {
    box: 'border-[#7dd3fc] bg-[#eff8ff] text-[#0c4a6e] shadow-[0_14px_34px_-10px_rgba(2,132,199,.25),0_4px_12px_-2px_rgba(15,23,42,.08)] dark:border-sky-500/50 dark:bg-[#082438] dark:text-sky-50',
    icon: 'border-[#7dd3fc] bg-[#e0f2fe] text-[#0284c7] dark:border-sky-500/40 dark:bg-sky-500/20 dark:text-sky-300',
    close: 'text-[#0369a1]/80 hover:bg-[#e0f2fe] hover:text-[#0c4a6e] dark:text-sky-300/80 dark:hover:bg-sky-500/20 dark:hover:text-sky-100',
    track: 'bg-[#bae6fd]/75 dark:bg-sky-950/90',
    bar: 'bg-[#0284c7] dark:bg-sky-400',
    Icon: Info,
  },
  error: {
    box: 'border-[#fda4af] bg-[#fff1f2] text-[#881337] shadow-[0_14px_34px_-10px_rgba(225,29,72,.25),0_4px_12px_-2px_rgba(15,23,42,.08)] dark:border-rose-500/50 dark:bg-[#350c17] dark:text-rose-50',
    icon: 'border-[#fda4af] bg-[#ffe4e6] text-[#e11d48] dark:border-rose-500/40 dark:bg-rose-500/20 dark:text-rose-300',
    close: 'text-[#be123c]/80 hover:bg-[#ffe4e6] hover:text-[#881337] dark:text-rose-300/80 dark:hover:bg-rose-500/20 dark:hover:text-rose-100',
    track: 'bg-[#fecdd3]/75 dark:bg-rose-950/90',
    bar: 'bg-[#e11d48] dark:bg-rose-400',
    Icon: AlertTriangle,
  },
};

export function Snackbar({ item, onClose }) {
  const [paused, setPaused] = useState(false);
  const timerRef = useRef(null);
  const startRef = useRef(0);
  const remainRef = useRef(3000);

  const duration = item?.duration ?? 3000;

  useEffect(() => {
    if (!item) return undefined;
    setPaused(false);
    remainRef.current = duration;
    startRef.current = Date.now();
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => onClose(), duration);
    return () => clearTimeout(timerRef.current);
  }, [item, duration, onClose]);

  const handlePause = () => {
    if (!item || paused) return;
    clearTimeout(timerRef.current);
    remainRef.current = Math.max(0, remainRef.current - (Date.now() - startRef.current));
    setPaused(true);
  };

  const handleResume = () => {
    if (!item || !paused) return;
    setPaused(false);
    startRef.current = Date.now();
    timerRef.current = setTimeout(() => onClose(), remainRef.current);
  };

  if (!item) return null;

  const t = TONE[item.tone] || TONE.success;
  const Icon = t.Icon;

  const el = (
    <div
      key={item.id}
      role="status"
      aria-live="polite"
      onMouseEnter={handlePause}
      onMouseLeave={handleResume}
      className={clsx(
        'atin-snackbar fixed right-[20px] top-[72px] sm:top-[76px] z-[300001] w-[min(390px,calc(100vw-32px))] overflow-hidden rounded-[14px] border-[1.5px]',
        t.box,
      )}
    >
      <div className="flex items-center gap-[11px] px-[14px] py-[12px]">
        <span className={clsx('flex h-[32px] w-[32px] shrink-0 items-center justify-center rounded-[10px] border', t.icon)}>
          <Icon size={17} strokeWidth={2.2} aria-hidden />
        </span>
        <div className="min-w-0 flex-1 text-[13.5px] font-semibold leading-[19px]">
          {item.message}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng thông báo"
          title="Đóng"
          className={clsx(
            'flex h-[26px] w-[26px] shrink-0 cursor-pointer items-center justify-center rounded-[8px] border-0 bg-transparent transition-colors',
            t.close,
          )}
        >
          <X size={15} strokeWidth={2.2} />
        </button>
      </div>
      <div className={clsx('h-[3.5px] w-full overflow-hidden', t.track)}>
        <div
          className={clsx('atin-snackbar-bar h-full w-full origin-left', t.bar)}
          style={{
            animationDuration: `${duration}ms`,
            animationPlayState: paused ? 'paused' : 'running',
          }}
        />
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(el, document.body) : el;
}

/** Hook dùng chung cho thông báo snackbar góc trên phải, trượt từ phải vào, đếm ngược 3s. */
export function useSnackbar(defaultDuration = 3000) {
  const [item, setItem] = useState(null);
  const seqRef = useRef(0);

  const dismiss = useCallback(() => setItem(null), []);
  const show = useCallback(
    (message, tone = 'success', duration = defaultDuration) => {
      if (!message) return;
      seqRef.current += 1;
      setItem({ id: `${Date.now()}-${seqRef.current}`, message, tone, duration });
    },
    [defaultDuration],
  );

  const node = <Snackbar item={item} onClose={dismiss} />;
  return [show, node, dismiss];
}
