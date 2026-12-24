import { useEffect, useState } from 'react';
import clsx from 'clsx';
import { ArrowDownRight, ArrowUpRight, ChevronDown } from 'lucide-react';
import { SOLUTION_STATUS } from './sectors';

export const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ioc-accent';
export const BTN = `inline-flex h-10 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-full border px-4 text-sm font-semibold transition-colors ${FOCUS}`;
export const BTN_PRIMARY = 'border-transparent bg-ioc-accent text-ioc-accent-ink hover:opacity-90';
export const BTN_PLAIN = 'border-ioc-border bg-ioc-panel text-ioc-text hover:border-ioc-accent hover:text-ioc-accent';
export const CARD = 'rounded-[18px] border border-ioc-border bg-ioc-panel';

export function Panel({ title, note, aside, children, className }) {
  return (
    <section className={clsx('flex min-w-0 flex-col p-4 sm:p-5', CARD, className)}>
      <header className="mb-4 flex min-h-[36px] flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <div className="min-w-0">
          <h2 className="m-0 text-base font-semibold text-ioc-text">{title}</h2>
          {note && <p className="m-0 text-sm text-ioc-muted">{note}</p>}
        </div>
        {aside}
      </header>
      <div className="min-h-0 flex-1">{children}</div>
    </section>
  );
}

/** Mức tăng giảm so với hôm qua. better = chiều được coi là tốt; bỏ trống thì trung tính. */
export function Delta({ cur, prev, better }) {
  if (cur === prev) return <span className="inline-flex whitespace-nowrap rounded-full bg-ioc-panel2 px-2 py-0.5 text-sm font-semibold text-ioc-muted">Không đổi</span>;
  const pct = ((cur - prev) / prev) * 100;
  const up = pct >= 0;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  const good = better ? (better === 'up') === up : null;
  return (
    <span className={clsx('inline-flex items-center gap-0.5 whitespace-nowrap rounded-full px-2 py-0.5 text-sm font-semibold tabular-nums',
      good === null ? 'bg-ioc-accent-bg text-ioc-accent' : good ? 'bg-ioc-ok-bg text-ioc-ok dark:text-emerald-400' : 'bg-ioc-danger-bg text-ioc-danger')}>
      <Icon size={14} aria-hidden />{Math.abs(pct).toLocaleString('vi-VN', { maximumFractionDigits: 1 })}%
      <span className="sr-only">{up ? 'tăng' : 'giảm'} so với kỳ trước</span>
    </span>
  );
}

export function IconDot({ icon: Icon, tone = 'accent' }) {
  return (
    <span className={clsx('grid h-10 w-10 shrink-0 place-items-center rounded-full', { accent: 'bg-ioc-accent-bg text-ioc-accent', danger: 'bg-ioc-danger-bg text-ioc-danger', warn: 'bg-ioc-warn-bg text-ioc-warn' }[tone])}>
      <Icon size={18} aria-hidden />
    </span>
  );
}

/** Thẻ chỉ số: nhãn, số lớn, tăng giảm hoặc thanh tỉ lệ, ghi chú. */
export function KpiCard({ label, value, of, note, icon, tone, cur, prev, better, bar }) {
  return (
    <div className={clsx('flex flex-col p-4 sm:p-5', CARD)}>
      <div className="flex items-start justify-between gap-2">
        <h3 className="m-0 pt-1 text-sm font-semibold text-ioc-text">{label}</h3>
        {icon && <IconDot icon={icon} tone={tone} />}
      </div>
      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
        <p className={clsx('m-0 text-[28px] font-semibold leading-9 tracking-tight tabular-nums', tone === 'danger' ? 'text-ioc-danger' : 'text-ioc-text')}>
          {value}{of && <span className="ml-1 text-lg font-medium text-ioc-dim">/{of}</span>}
        </p>
        {prev != null && <Delta cur={cur} prev={prev} better={better} />}
      </div>
      {bar != null && <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-ioc-accent-bg" aria-hidden><span className="block h-full rounded-full bg-ioc-accent" style={{ width: `${bar}%` }} /></span>}
      <p className="m-0 mt-auto pt-2 text-sm text-ioc-muted">{note}</p>
    </div>
  );
}

export function PillSelect({ label, value, onChange, options }) {
  return (
    <span className="relative inline-flex">
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}
        className={`h-9 cursor-pointer appearance-none rounded-full border border-ioc-border bg-ioc-panel pl-3.5 pr-8 text-sm font-semibold text-ioc-text hover:border-ioc-accent ${FOCUS}`}>
        {options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
      </select>
      <ChevronDown size={15} className="pointer-events-none absolute right-3 top-2.5 text-ioc-muted" aria-hidden />
    </span>
  );
}

/** Nhóm nút lọc dạng viên. items: [id, nhãn, số lượng] */
export function Segments({ label, items, value, onChange }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1 rounded-[20px] border border-ioc-border bg-ioc-panel2 p-1">
      {items.map(([id, text, n]) => (
        <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)}
          className={clsx('h-8 cursor-pointer whitespace-nowrap rounded-full px-3 text-sm font-semibold', FOCUS, value === id ? 'bg-ioc-accent text-ioc-accent-ink' : 'text-ioc-muted hover:text-ioc-text')}>
          {text}{n != null && <span className="ml-1.5 tabular-nums">{n}</span>}
        </button>
      ))}
    </div>
  );
}

export function Switch({ on, label, onChange }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} className={`grid h-10 w-12 shrink-0 cursor-pointer place-items-center rounded-full ${FOCUS}`}>
      <span className={clsx('flex h-6 w-11 items-center rounded-full p-0.5 transition-colors', on ? 'justify-end bg-ioc-ok' : 'justify-start bg-ioc-border2')}><span className="h-5 w-5 rounded-full bg-white" /></span>
    </button>
  );
}

export function StatusText({ status }) {
  return (
    <span className={clsx('inline-flex items-center gap-1.5 whitespace-nowrap text-sm', status === 'ready' ? 'text-ioc-ok dark:text-emerald-400' : status === 'device' ? 'text-ioc-warn' : 'text-ioc-muted')}>
      <span className="h-2 w-2 rounded-full bg-current" aria-hidden />{SOLUTION_STATUS[status]}
    </span>
  );
}

/** Đồng hồ cập nhật mỗi 30 giây để nhãn "x phút trước" không bị cũ. */
export function useNow() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 30e3); return () => clearInterval(t); }, []);
  return now;
}
export function agoText(at, now) {
  const m = Math.max(0, Math.floor((now - at) / 60e3));
  return m < 1 ? 'Vừa xong' : m < 60 ? `${m} phút trước` : m < 1440 ? `${Math.floor(m / 60)} giờ trước` : `${Math.floor(m / 1440)} ngày trước`;
}
export const clock = (at) => new Date(at).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
