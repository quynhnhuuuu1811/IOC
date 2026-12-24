import { useEffect, useRef, useState } from 'react';
import { CalendarDays, Clock, RotateCw } from 'lucide-react';
import clsx from 'clsx';
import { refreshData } from '../data/examStore';
import { pad } from '../data/mockData';
import { FOCUS } from './parts';

const BOX = 'h-10 rounded-lg border border-line-strong bg-bg-card';

/** Đồng hồ chạy theo giây và ngày hôm nay của máy đang mở */
export function NowPill() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    let timer;
    const tick = () => { setNow(new Date()); timer = window.setTimeout(tick, 1000 - (Date.now() % 1000)); }; // bám đúng lúc sang giây mới
    timer = window.setTimeout(tick, 1000 - (Date.now() % 1000));
    return () => window.clearTimeout(timer);
  }, []);
  return (
    <div className={clsx(BOX, '!rounded-full flex items-center whitespace-nowrap px-4 text-[14px]')}>
      <Clock size={16} className="mr-2 shrink-0 text-brand" aria-hidden />
      <time className="tabular-nums text-ink"><b className="font-semibold">{pad(now.getHours(), 2)}:{pad(now.getMinutes(), 2)}</b><span className="text-sky-500 dark:text-sky-400" aria-hidden>:{pad(now.getSeconds(), 2)}</span></time>
      <span className="mx-3 h-4 w-px bg-line-strong" aria-hidden />
      <CalendarDays size={16} className="mr-2 shrink-0 text-brand" aria-hidden />
      <span className="text-ink">{now.toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</span>
    </div>
  );
}

/** Nạp lại số liệu của Dashboard, biểu tượng quay một vòng để biết đã bấm */
export function RefreshButton() {
  const icon = useRef(null);
  const [done, setDone] = useState('');
  const refresh = () => {
    refreshData();
    setDone(`Số liệu cập nhật lúc ${new Date().toLocaleTimeString('vi-VN')}`);
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) icon.current.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(360deg)' }], { duration: 600, easing: 'ease-in-out' });
  };
  return (
    <>
      <button type="button" onClick={refresh} aria-label="Làm mới" title={done || 'Làm mới'} className={clsx(FOCUS, BOX, 'grid w-10 place-items-center text-ink-soft transition-colors hover:border-brand hover:text-brand')}><span ref={icon} className="grid"><RotateCw size={17} aria-hidden /></span></button>
      <span role="status" className="sr-only">{done}</span>
    </>
  );
}
