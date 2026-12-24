import { useEffect, useRef, useSyncExternalStore } from 'react';
import { CircleAlert, CircleCheck, X } from 'lucide-react';
import clsx from 'clsx';
import { FOCUS } from './parts';

/** Thông báo dùng chung cho mọi màn: notify('Đã thêm ...') khi làm xong, notifyError('...') khi chưa làm được. */

const SHOW_FOR = 4000;
let toast = null; // { id, text, tone }, mỗi lúc một thông báo, cái mới thay cái cũ
let next = 1;
const listeners = new Set();
const subscribe = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
const update = (value) => { toast = value; listeners.forEach((fn) => fn()); };
const show = (tone) => (text) => { update({ id: next, text, tone }); next += 1; };

export const notify = show('success');
export const notifyError = show('danger');

const TONE = {
  success: { icon: CircleCheck, box: 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-100', badge: 'bg-emerald-600', bar: 'bg-emerald-500' },
  danger: { icon: CircleAlert, box: 'border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-800 dark:bg-rose-950 dark:text-rose-100', badge: 'bg-rose-600', bar: 'bg-rose-500' },
};
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Trượt vào từ mép phải, biểu tượng nảy nhẹ. Vạch dưới đáy chạy hết thì tự ẩn, rê chuột vào thì vạch dừng để đọc. */
function Toast({ id, text, tone }) {
  const box = useRef(null);
  const badge = useRef(null);
  const bar = useRef(null);
  const timer = useRef(null);
  const { icon: Icon, ...color } = TONE[tone];

  const leave = () => {
    const close = () => { if (toast?.id === id) update(null); };
    if (calm()) { close(); return; }
    box.current.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateX(48px)' }], { duration: 180, easing: 'ease-in', fill: 'forwards' }).onfinish = close;
  };
  useEffect(() => {
    if (!calm()) {
      box.current.animate([{ opacity: 0, transform: 'translateX(110%)' }, { opacity: 1, transform: 'translateX(-10px)', offset: 0.7 }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'ease-out' });
      badge.current.animate([{ transform: 'scale(0)' }, { transform: 'scale(1.25)', offset: 0.65 }, { transform: 'scale(1)' }], { duration: 380, delay: 220, easing: 'ease-out', fill: 'backwards' });
    }
    const running = bar.current.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], { duration: SHOW_FOR, fill: 'forwards' });
    running.onfinish = leave;
    timer.current = running;
    return () => running.cancel();
  }, [id]);

  return (
    <div ref={box} onMouseEnter={() => timer.current.pause()} onMouseLeave={() => { if (timer.current.playState === 'paused') timer.current.play(); }}
      className={clsx('pointer-events-auto relative flex min-w-[21.43rem] items-center gap-3.5 overflow-hidden rounded-xl border py-4 pl-4 pr-3 shadow-xl', color.box)}>
      <span ref={badge} className={clsx('grid h-9 w-9 shrink-0 place-items-center rounded-full text-white', color.badge)}><Icon size={21} aria-hidden /></span>
      <p className="min-w-0 flex-1 break-words text-[14px] font-medium leading-snug">{text}</p>
      <button type="button" aria-label="Đóng thông báo" onClick={leave} className={clsx(FOCUS, 'grid h-8 w-8 shrink-0 place-items-center rounded-lg opacity-70 hover:bg-black/5 hover:opacity-100 dark:hover:bg-white/10')}><X size={16} aria-hidden /></button>
      <span ref={bar} aria-hidden className={clsx('absolute inset-x-0 bottom-0 h-[0.21rem] origin-left', color.bar)} />
    </div>
  );
}

/** Góc trên bên phải, dưới hàng nút đầu màn để không che các nút đó. Là popover để vẫn nằm trên hộp thoại đang mở. */
export function Toaster() {
  const ref = useRef(null);
  const item = useSyncExternalStore(subscribe, () => toast);
  useEffect(() => {
    if (!ref.current.showPopover) return;
    if (ref.current.matches(':popover-open')) ref.current.hidePopover(); // mở lại để lên trên hộp thoại vừa mở
    ref.current.showPopover();
  }, [item?.id]);
  return <div ref={ref} popover="manual" role="status" aria-label="Thông báo" className="pointer-events-none fixed inset-auto right-4 top-[110px] z-[200] m-0 w-max max-w-[min(460px,calc(100vw-2rem))] overflow-visible border-0 bg-transparent p-0">{item && <Toast key={item.id} {...item} />}</div>;
}
