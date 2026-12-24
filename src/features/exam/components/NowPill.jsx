import { useEffect, useState } from 'react';
import { CalendarDays, Clock, RotateCw } from 'lucide-react';
import { refreshData } from '../data/examStore';
import { pad } from '../data/mockData';
import { IconButton } from './parts';

/** Đồng hồ chạy theo giây và ngày hôm nay đồng bộ HeaderClock của AIOC Dashboard */
export function NowPill() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    let timer;
    const tick = () => { setNow(new Date()); timer = window.setTimeout(tick, 1000 - (Date.now() % 1000)); }; // bám đúng lúc sang giây mới
    timer = window.setTimeout(tick, 1000 - (Date.now() % 1000));
    return () => window.clearTimeout(timer);
  }, []);
  return (
    <div className={"inline-flex h-9 items-center gap-2.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 text-[13px] shadow-2xs dark:border-ioc-border dark:bg-ioc-panel"}>
      <span className="inline-flex items-center gap-2">
        <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-sky-200/70 bg-sky-50 text-[#0284c7] dark:border-sky-800/60 dark:bg-sky-950/70 dark:text-ioc-accent" aria-hidden>
          <Clock size={14} strokeWidth={2.2} />
        </span>
        <time className="font-mono tabular-nums tracking-tight leading-none">
          <b className="text-[14px] font-bold text-slate-900 dark:text-ioc-text">{pad(now.getHours(), 2)}:{pad(now.getMinutes(), 2)}</b>
          <span className="text-[14px] font-semibold text-sky-700 dark:text-ioc-accent" aria-hidden>:{pad(now.getSeconds(), 2)}</span>
        </time>
      </span>
      <span className="h-4 w-px shrink-0 bg-slate-200 dark:bg-ioc-border" aria-hidden />
      <span className="inline-flex items-center gap-1.5 leading-none">
        <CalendarDays size={14} className="shrink-0 text-slate-400 dark:text-ioc-dim" aria-hidden />
        <span className="text-xs font-medium text-slate-600 dark:text-ioc-muted">{now.toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</span>
      </span>
    </div>
  );
}

/** Nạp lại số liệu của Dashboard, biểu tượng quay một vòng để biết đã bấm */
export function RefreshButton() {
  const [done, setDone] = useState('');
  const refresh = (e) => {
    refreshData();
    setDone(`Số liệu cập nhật lúc ${new Date().toLocaleTimeString('vi-VN')}`);
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) e.currentTarget.querySelector('svg').animate([{ transform: 'rotate(0)' }, { transform: 'rotate(360deg)' }], { duration: 600, easing: 'ease-in-out' });
  };
  return (
    <>
      <IconButton icon={RotateCw} label="Làm mới" title={done || 'Làm mới'} onClick={refresh} />
      <span role="status" className="sr-only">{done}</span>
    </>
  );
}
