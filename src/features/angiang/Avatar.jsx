import clsx from 'clsx';
import { photoOf, initials } from './photos';
import { TONE } from './ui';

/** Ảnh khuôn mặt của một người, chưa có ảnh thì hiện chữ viết tắt */
export default function Avatar({ p }) {
  const src = photoOf(p); const box = 'h-8 w-8 shrink-0 rounded-full border';
  if (src) return <img src={src} alt="" className={clsx(box, 'border-slate-200 object-cover dark:border-ioc-border')} />;
  return <span className={clsx(box, 'flex items-center justify-center text-2xs font-bold', TONE.sky.soft)} aria-hidden>{initials(p.name)}</span>;
}
