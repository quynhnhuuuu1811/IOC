import { createContext, useContext, useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import clsx from 'clsx';
import { useSearchParams } from 'react-router-dom';
import { AlertTriangle, Building2, MapPin, Layers, X, ChevronDown, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Search, Check, CheckCircle2, Info, Upload, Download, Image as ImageIcon, Video, FileSpreadsheet, Play, Pause } from 'lucide-react';
import { Select as ListSelect } from '@/features/exam/components/Select';
import { FileBox } from '@/features/exam/components/inputs';
import { FieldError, INVALID, REQUIRED } from '@/features/exam/components/parts';
import { startOfDay, DAY } from './data';

/* ---------- Màu theo nghĩa ---------- */
/* Theo docs/design-system.html. sky, emerald, amber, rose, slate nói trạng thái; crit là mức khẩn cấp;
   teal, purple chỉ để phân loại, không nói tốt xấu. hex cho biểu đồ, solid cho nền có chữ trắng. */
export const TONE = {
  sky: { soft: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800', text: 'text-sky-700 dark:text-sky-300', bar: 'bg-sky-500', edge: 'border-l-sky-500 dark:border-l-sky-500', hex: '#0ea5e9', solid: '#0369a1' },
  emerald: { soft: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800', text: 'text-emerald-700 dark:text-emerald-300', bar: 'bg-emerald-500', edge: 'border-l-emerald-500 dark:border-l-emerald-500', hex: '#10b981', solid: '#047857' },
  amber: { soft: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800', text: 'text-amber-700 dark:text-amber-300', bar: 'bg-amber-500', edge: 'border-l-amber-500 dark:border-l-amber-500', hex: '#f59e0b', solid: '#b45309' },
  rose: { soft: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800', text: 'text-rose-700 dark:text-rose-300', bar: 'bg-rose-500', edge: 'border-l-rose-500 dark:border-l-rose-500', hex: '#f43f5e', solid: '#be123c' },
  slate: { soft: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700', text: 'text-slate-600 dark:text-slate-300', bar: 'bg-slate-400', edge: 'border-l-slate-400 dark:border-l-slate-400', hex: '#94a3b8', solid: '#475569' },
  mute: { soft: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700', text: 'text-slate-600 dark:text-slate-300', bar: 'bg-slate-300 dark:bg-slate-600', edge: 'border-l-slate-300 dark:border-l-slate-300', hex: '#cbd5e1', solid: '#64748b' },
  crit: { soft: 'bg-ioc-risk-crit text-ioc-risk-crit-ink border-transparent', text: 'text-rose-700 dark:text-rose-300', bar: 'bg-white', edge: 'border-l-rose-500 dark:border-l-rose-500', hex: '#e61919', solid: '#be123c' },
  teal: { soft: 'bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-800', text: 'text-teal-700 dark:text-teal-300', bar: 'bg-teal-500', edge: 'border-l-teal-500 dark:border-l-teal-500', hex: '#14b8a6', solid: '#0f766e' },
  purple: { soft: 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800', text: 'text-purple-700 dark:text-purple-300', bar: 'bg-purple-500', edge: 'border-l-purple-500 dark:border-l-purple-500', hex: '#a855f7', solid: '#7e22ce' },
};
export const T1 = 'text-slate-900 dark:text-slate-100';
export const T2 = 'text-slate-600 dark:text-slate-300';
export const T3 = 'text-slate-500 dark:text-slate-400';
export const LINE = 'border-slate-200 dark:border-ioc-border';
export const BOX = `rounded-xl border ${LINE} bg-slate-50 dark:bg-ioc-panel2`;

/* ---------- Định dạng ---------- */
const p2 = (n) => String(n).padStart(2, '0');
export const fmtDate = (t) => { const d = new Date(t); return `${p2(d.getDate())}/${p2(d.getMonth() + 1)}/${d.getFullYear()}`; };
export const fmtTime = (t) => { const d = new Date(t); return `${p2(d.getHours())}:${p2(d.getMinutes())}:${p2(d.getSeconds())}`; };
export const fmtFull = (t) => `${fmtTime(t)} ${fmtDate(t)}`;
export const isoDay = (t) => { const d = new Date(t); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`; };
export const isoMin = (t) => `${isoDay(t)}T${fmtTime(t).slice(0, 5)}`;
export const ago = (t) => { const m = Math.max(0, Math.floor((Date.now() - t) / 60000)); return m < 1 ? 'vừa xong' : m < 60 ? `${m} phút trước` : m < 1440 ? `${Math.floor(m / 60)} giờ trước` : `${Math.floor(m / 1440)} ngày trước`; };
export const plain = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
export const match = (q, ...fields) => !q.trim() || fields.some((f) => plain(f).includes(plain(q.trim())));
export const slug = (s, sep = '-') => plain(s).replace(/[^a-z0-9]+/g, sep).replace(new RegExp(`^${sep}|${sep}$`, 'g'), '');
export const pct = (a, b) => (b ? Math.round((a / b) * 1000) / 10 : 0);

/* ---------- Khối ---------- */
/** page: thẻ mang tiêu đề của cả trang, chữ lớn hơn một bậc */
export function Card({ title, sub, icon: Icon, right, className, body = 'p-4', page, tile, children }) {
  return (
    <section className={clsx('min-w-0 rounded-xl border bg-white shadow-xs dark:bg-ioc-panel', LINE, className)}>
      {title && (
        <header className={clsx('mx-4 flex flex-wrap items-center justify-between gap-2 border-b py-3', LINE)}>
          <div className="flex min-w-0 items-center gap-2.5">
            {Icon && (tile ? <Tile icon={Icon} className="!h-8 !w-8" size={16} /> : <Icon size={page ? 20 : 18} className={clsx('shrink-0', TONE.sky.text)} aria-hidden />)}
            <div className="min-w-0"><h2 className={clsx('font-bold', page ? 'text-lg' : 'text-base', T1)}>{title}</h2>{sub && <p className={clsx('text-xs', T3)}>{sub}</p>}</div>
          </div>
          {right}
        </header>
      )}
      <div className={body}>{children}</div>
    </section>
  );
}
export const Tile = ({ icon: Icon, tone = 'sky', size = 18, className }) => <span className={clsx('inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border', TONE[tone].soft, className)}><Icon size={size} aria-hidden /></span>;

/** Màu nằm ở vạch nhấn và ô biểu tượng. Con số dùng màu chữ thường; alert: tô đỏ khi số lớn hơn 0 */
export function Kpi({ label, value, unit, note, icon, tone = 'sky', bar, onClick, active, alert, lead, action }) {
  const El = onClick ? 'button' : 'div';
  return (
    <El {...(onClick ? { type: 'button', onClick, 'aria-pressed': active } : {})}
      className={clsx('flex min-w-0 flex-col rounded-xl border border-l-4 bg-white p-4 text-left shadow-xs dark:bg-ioc-panel', LINE, TONE[tone].edge,
        onClick && 'transition-shadow hover:shadow-md', active && 'ring-2 ring-sky-500/50')}>
      <div className={clsx('flex gap-3', lead ? 'items-center' : 'items-start justify-between')}>
        {lead && <Tile icon={icon} tone={tone} className="!h-11 !w-11" size={20} />}
        <div className={clsx('min-w-0', lead && 'flex flex-1 flex-col', lead === 'value' && 'flex-col-reverse')}>
          <div className={clsx('text-xs font-semibold', T2)}>{label}</div>
          <div className={clsx('flex flex-wrap items-baseline gap-x-1.5', lead !== 'value' && 'mt-1')}><span className={clsx('text-xl font-bold tabular-nums', alert && value > 0 ? TONE.rose.text : T1)}>{value}</span>{unit && <span className={clsx('text-xs', T3)}>{unit}</span>}</div>
        </div>
        {icon && !lead && <Tile icon={icon} tone={tone} />}{action}
      </div>
      {note && <div className={clsx('text-xs', lead ? 'mt-2.5' : 'mt-1.5', T3)}>{note}</div>}
      {bar != null && <Bar value={bar} tone={tone} className="mt-2.5" />}
    </El>
  );
}
export const Bar = ({ value, tone = 'sky', className, h = 'h-1.5' }) => (
  <div className={clsx('w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-700/50', h, className)}><div className={clsx('h-full rounded-full', TONE[tone].bar)} style={{ width: `${Math.min(100, value)}%` }} /></div>
);
/** Dòng chú thích có chấm màu: [[tone, chữ], ...] */
export const Dots = ({ items }) => <span className="flex flex-wrap gap-x-3 gap-y-1">{items.map(([t, l]) => <span key={l} className="inline-flex items-center gap-1.5"><span className={clsx('h-1.5 w-1.5 rounded-full', TONE[t].bar)} />{l}</span>)}</span>;
export const Badge = ({ tone = 'slate', icon: Icon, dot, pill, children, className }) => (
  <span className={clsx('inline-flex items-center gap-1 whitespace-nowrap border px-2 py-0.5 text-2xs font-semibold', pill ? 'rounded-full px-2.5' : 'rounded-md', TONE[tone].soft, className)}>
    {dot && <span className={clsx('h-1.5 w-1.5 rounded-full', TONE[tone].bar)} />}{Icon && <Icon size={12} aria-hidden />}{children}
  </span>
);
export const Empty = ({ icon: Icon = Info, title, text, action, className }) => (
  <div className={clsx('flex flex-col items-center justify-center gap-2 px-4 py-12 text-center', className)}>
    <Tile icon={Icon} tone="slate" className="!h-11 !w-11 !rounded-full" size={20} />
    <p className={clsx('text-sm font-semibold', T1)}>{title}</p>{text && <p className={clsx('max-w-xl text-xs', T3)}>{text}</p>}{action}
  </div>
);

/* ---------- Nút và ô nhập ---------- */
const FOCUS = 'focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500/50';
export function Btn({ variant = 'outline', icon: Icon, iconTone, sm, className, children, ...p }) {
  return (
    <button type="button" {...p} className={clsx('inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50', FOCUS, sm ? 'h-8 px-2.5 text-xs' : 'h-9 px-3 text-sm',
      variant === 'primary' && 'bg-sky-600 text-white hover:bg-brand-hover', variant === 'danger' && 'bg-rose-600 text-white hover:bg-rose-700',
      variant === 'outline' && ['border bg-white hover:bg-slate-50 dark:bg-ioc-panel dark:hover:bg-ioc-panel2', LINE, T2], variant === 'soft' && ['border hover:shadow-xs', TONE.sky.soft], variant === 'ghost' && ['hover:bg-slate-100 dark:hover:bg-ioc-panel2', T2], variant === 'link' && '!h-auto !px-0 text-sky-700 hover:underline dark:text-sky-300', className)}>
      {Icon && <Icon size={sm ? 14 : 16} className={iconTone && variant === 'outline' ? TONE[iconTone].text : undefined} aria-hidden />}{children}
    </button>
  );
}
export const IconBtn = ({ icon: Icon, label, tone, active, className, size = 16, ...p }) => (
  <button type="button" aria-label={label} title={label} {...p} className={clsx('inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-colors disabled:cursor-not-allowed disabled:opacity-40', FOCUS,
    active ? TONE.sky.soft : ['bg-white hover:bg-slate-100 dark:bg-ioc-panel dark:hover:bg-ioc-panel2', LINE, tone ? TONE[tone].text : T2], className)}><Icon size={size} aria-hidden /></button>
);
/** Ô nằm trong Field đang báo lỗi thì tự có viền đỏ */
const Bad = createContext(false);
const useBad = () => { const bad = useContext(Bad); return [bad && INVALID, bad || undefined]; };
export function Field({ label, icon: Icon, required, error, hint, group, className, children }) {
  const El = group ? 'div' : 'label';
  return (
    <El className={clsx('block min-w-0', className)} {...(group ? { role: 'group', 'aria-label': label } : {})}>
      <span className={clsx('mb-1 flex items-center gap-1.5 text-xs font-semibold', T2)}>{Icon && <Icon size={13} className={T3} aria-hidden />}<span className={clsx(required && REQUIRED)}>{label}</span></span>
      <Bad.Provider value={Boolean(error)}>{children}</Bad.Provider>
      {error ? <FieldError>{error}</FieldError> : hint ? <span className={clsx('mt-1 block text-xs', T3)}>{hint}</span> : null}
    </El>
  );
}
/** Nút đang mở danh sách thả xuống: viền giống ô đang được chọn */
export const OPENED = 'aria-expanded:border-sky-500 dark:aria-expanded:border-sky-500 aria-expanded:ring-2 aria-expanded:ring-sky-500/30';
const INPUT = clsx('h-9 w-full min-w-0 rounded-lg border bg-white text-sm placeholder:text-slate-500 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/30 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:opacity-60 dark:bg-ioc-panel2 dark:placeholder:text-slate-400', LINE, T1);
export const Input = ({ icon: Icon, className, ...p }) => {
  const [red, bad] = useBad();
  return Icon
    ? <span className={clsx('relative block', className)}><Icon size={15} className={clsx('absolute left-3 top-1/2 -translate-y-1/2', T3)} aria-hidden /><input aria-invalid={bad} {...p} className={clsx(INPUT, red, 'pl-9 pr-3')} /></span>
    : <input aria-invalid={bad} {...p} className={clsx(INPUT, red, 'px-3', className)} />;
};
export const SearchInput = ({ value, onChange, ...p }) => <Input icon={Search} type="search" value={value} onChange={(e) => onChange(e.target.value)} {...p} />;
export const Area = ({ className, ...p }) => { const [red, bad] = useBad(); return <textarea rows={3} aria-invalid={bad} {...p} className={clsx(INPUT, red, '!h-auto resize-y px-3 py-2', className)} />; };
/** Biểu tượng từng cấp vị trí, giống cây camera ở trang Giám sát trực tiếp */
const PLACE = { site: [Building2, 'sky'], area: [MapPin, 'teal'], zone: [Layers, 'slate'] };
const optOf = (o) => { if (!Array.isArray(o)) return [o, o]; const [v, l, note, at] = o; return at ? [v, l, note, { level: at.level, icon: PLACE[at.type][0], iconClass: TONE[PLACE[at.type][1]].text }] : o; };
/** options: ['a', 'b'] hoặc [['giá trị', 'nhãn']]; danh sách vị trí nhiều cấp lấy từ placeOpts */
export const Select = ({ options, onChange, className, ...p }) => { const [red, bad] = useBad(); return (
  // Danh sách mở ra nằm ngoài khung này, nên khi bấm Tab phải trả con trỏ về nút để đi tiếp đúng thứ tự
  <span className={clsx('relative block', className)} onKeyDown={(e) => e.key === 'Tab' && e.currentTarget.querySelector('button').focus()}>
    <ListSelect aria-invalid={bad} {...p} options={options.map(optOf)} onChange={(v) => onChange(String(v))} className={clsx(INPUT, OPENED, red, 'pl-3 pr-2.5 font-medium [&>span>span]:text-inherit')} />
  </span>
); };
const TWO = (n) => Array.from({ length: n }, (_, i) => p2(i));
/** Chọn giờ 24 giờ, giống ô giờ của phân hệ sát hạch. Đặt trong Field có group */
export const TimeInput = ({ label, value, onChange, className }) => {
  const [h, m] = value.split(':');
  return <span className={clsx('flex items-center gap-1.5 tabular-nums', className)}><Select aria-label={`${label}, giờ`} className="min-w-0 flex-1" value={h} onChange={(x) => onChange(`${x}:${m}`)} options={TWO(24)} /><span className={T3} aria-hidden>:</span><Select aria-label={`${label}, phút`} className="min-w-0 flex-1" value={m} onChange={(x) => onChange(`${h}:${x}`)} options={TWO(60)} /></span>;
};
export const Switch = ({ on, onChange, label, tone = 'emerald', disabled }) => (
  <button type="button" role="switch" aria-checked={!!on} aria-label={label} disabled={disabled} onClick={() => onChange(!on)} className={clsx('relative h-5 w-9 shrink-0 rounded-full transition-colors disabled:opacity-50', FOCUS, on ? TONE[tone].bar : 'bg-slate-300 dark:bg-slate-600')}>
    <span className={clsx('absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform', on && 'translate-x-4')} />
  </button>
);
export const Tick = ({ checked, onChange, children, className, ...p }) => (
  <label className={clsx('inline-flex cursor-pointer items-center gap-2 text-sm', T2, className)}>
    <input type="checkbox" checked={!!checked} onChange={(e) => onChange(e.target.checked)} className="h-4 w-4 shrink-0 rounded accent-sky-600" {...p} />{children}
  </label>
);
export const Auto = ({ on, onChange }) => <Tick checked={on} onChange={onChange} className={clsx('h-9 whitespace-nowrap rounded-lg border bg-white px-3 font-semibold dark:bg-ioc-panel', LINE)}>Tự động cập nhật</Tick>;
export const Seg = ({ options, value, onChange, sm, label, className }) => (
  <div role="group" aria-label={label} className={clsx('inline-flex max-w-full overflow-x-auto rounded-lg border bg-slate-50 p-0.5 dark:bg-ioc-panel2', LINE, className)}>
    {options.map(([v, l, Icon]) => (
      <button key={v} type="button" aria-pressed={v === value} onClick={() => onChange(v)} className={clsx('inline-flex items-center gap-1.5 whitespace-nowrap rounded-md font-semibold transition-colors', FOCUS, sm ? 'h-7 px-2.5 text-xs' : 'h-8 px-3 text-sm', v === value ? 'bg-sky-600 text-white shadow-xs' : [T2, 'hover:bg-white dark:hover:bg-ioc-panel'])}>
        {Icon && <Icon size={14} aria-hidden />}{l}
      </button>
    ))}
  </div>
);

/* ---------- Khung thời gian ---------- */
export const newPeriod = (k = 'day') => ({ k, from: isoDay(Date.now()), to: isoDay(Date.now()) });
export function periodRange({ k, from, to }) {
  const end = startOfDay() + DAY;
  if (k === 'all') return [0, end];
  if (k === 'range') return [from ? startOfDay(new Date(`${from}T00:00`)) : 0, to ? startOfDay(new Date(`${to}T00:00`)) + DAY : end];
  return [end - DAY * { day: 1, week: 7, month: 30 }[k], end];
}
export const inPeriod = (p) => { const [a, b] = periodRange(p); return (t) => t >= a && t < b; };
export function Period({ value, onChange, all }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Seg sm label="Khung thời gian" options={[...(all ? [['all', 'Tất cả']] : []), ['day', 'Ngày'], ['week', 'Tuần'], ['month', 'Tháng'], ['range', 'Khoảng thời gian']]} value={value.k} onChange={(k) => onChange({ ...value, k })} />
      {value.k === 'range' && <span className="flex items-center gap-1.5"><Input type="date" aria-label="Từ ngày" value={value.from} max={value.to} onChange={(e) => onChange({ ...value, from: e.target.value })} className="!w-36" /><span className={T3}>–</span><Input type="date" aria-label="Đến ngày" value={value.to} min={value.from} onChange={(e) => onChange({ ...value, to: e.target.value })} className="!w-36" /></span>}
    </div>
  );
}

/* ---------- Bảng ---------- */
const TD = 'px-3 py-2.5 align-middle';
/** cols: [{ h, r(row, i), c: class, sort(row) }] */
export function Table({ cols, rows, id = (x) => x.id, empty, size = 10, sizes = [10, 20, 50, 100], noun = 'mục', pager = true, onRow, minW = 'min-w-[900px]', flat }) {
  const [page, setPage] = useState(1); const [per, setPer] = useState(size); const [sort, setSort] = useState(null);
  const sorted = useMemo(() => {
    if (!sort) return rows;
    const f = cols[sort.i].sort;
    return [...rows].sort((a, b) => { const x = f(a), y = f(b); return (typeof x === 'number' ? x - y : String(x).localeCompare(String(y), 'vi')) * sort.d; });
  }, [rows, sort]); // eslint-disable-line react-hooks/exhaustive-deps
  const pages = Math.max(1, Math.ceil(rows.length / per)); const cur = Math.min(page, pages);
  const from = (cur - 1) * per; const view = pager ? sorted.slice(from, from + per) : sorted;
  const nums = Array.from({ length: Math.min(5, pages) }, (_, i) => Math.min(Math.max(1, cur - 2), Math.max(1, pages - 4)) + i);
  return (
    <div className={clsx('min-w-0', !flat && 'space-y-3')}>
      <div className={clsx('overflow-x-auto', !flat && ['rounded-xl border', LINE])}>
        <table className={clsx('[&_td.ag-pin]:bg-white [&_th.ag-pin]:!bg-slate-50 dark:[&_td.ag-pin]:bg-ioc-panel dark:[&_th.ag-pin]:!bg-ioc-panel2', 'w-full border-collapse text-sm', rows.length > 0 && minW)}>
          <thead className="bg-slate-50 dark:bg-ioc-panel2 [&_tr_th]:!px-3">
            <tr>{cols.map((c, i) => (
              <th key={i} className={clsx('text-left', c.c)} aria-sort={sort?.i === i ? (sort.d > 0 ? 'ascending' : 'descending') : undefined}>
                {c.sort ? <button type="button" className="inline-flex items-center gap-1 uppercase" onClick={() => setSort((s) => (s?.i !== i ? { i, d: 1 } : s.d > 0 ? { i, d: -1 } : null))}>{c.h}<ChevronDown size={12} className={clsx('transition-transform', sort?.i === i ? ['text-sky-700 dark:text-sky-300', sort.d > 0 && 'rotate-180'] : 'opacity-50')} aria-hidden /></button> : c.h}
              </th>
            ))}</tr>
          </thead>
          <tbody>
            {view.map((x, i) => (
              <tr key={id(x)} onClick={onRow ? () => onRow(x) : undefined} className={clsx('border-t bg-white hover:bg-slate-50 dark:bg-ioc-panel dark:hover:bg-ioc-panel2', LINE, onRow && 'cursor-pointer')}>
                {cols.map((c, k) => <td key={k} className={clsx(TD, T2, c.c)}>{c.r(x, from + i)}</td>)}
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={cols.length}>{empty ?? <Empty title="Chưa có dữ liệu" />}</td></tr>}
          </tbody>
        </table>
      </div>
      {pager && rows.length > 0 && (
        <footer className={clsx('flex flex-wrap items-center justify-between gap-3 bg-white px-3 py-2.5 text-xs dark:bg-ioc-panel', flat ? 'border-t' : 'rounded-xl border', LINE, T2)}>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <span>Hiển thị <b>{from + 1} – {Math.min(from + per, rows.length)}</b> trên tổng số <b>{rows.length}</b> {noun}</span>
            <label className={clsx('flex items-center gap-2 border-l pl-4 max-sm:border-0 max-sm:pl-0', LINE)}>Hiển thị mỗi trang<Select aria-label="Số dòng mỗi trang" className="w-32" value={per} onChange={(v) => { setPer(+v); setPage(1); }} options={sizes.map((n) => [n, `${n} / trang`])} /></label>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <IconBtn icon={ChevronsLeft} label="Trang đầu" disabled={cur === 1} onClick={() => setPage(1)} />
            <IconBtn icon={ChevronLeft} label="Trang trước" disabled={cur === 1} onClick={() => setPage(cur - 1)} />
            {nums.map((n) => <button key={n} type="button" aria-label={`Trang ${n}`} aria-current={n === cur ? 'page' : undefined} onClick={() => setPage(n)} className={clsx('h-8 min-w-8 rounded-lg border px-2 font-semibold tabular-nums', FOCUS, n === cur ? 'border-sky-600 bg-sky-600 text-white' : [LINE, 'hover:bg-slate-100 dark:hover:bg-ioc-panel2'])}>{n}</button>)}
            <IconBtn icon={ChevronRight} label="Trang sau" disabled={cur === pages} onClick={() => setPage(cur + 1)} />
            <IconBtn icon={ChevronsRight} label="Trang cuối" disabled={cur === pages} onClick={() => setPage(pages)} />
          </div>
        </footer>
      )}
    </div>
  );
}
export const stt = { h: 'STT', c: 'w-14 !text-center', r: (_, i) => <span className="tabular-nums">{i + 1}</span> };
export const Strong = ({ children }) => <span className={clsx('font-semibold', T1)}>{children}</span>;

/* ---------- Hộp thoại ---------- */
export function Modal({ title, sub, icon: Icon, badges, right, footer, onClose, size = 'max-w-2xl', body = 'p-5', onSubmit, children }) {
  const Shell = onSubmit ? 'form' : 'div'; const id = useId(); const ref = useRef(null); const close = useRef(onClose); close.current = onClose;
  useEffect(() => {
    const back = document.activeElement; (ref.current?.querySelector('form [data-body] :is(input, textarea, [role=combobox]):not(:disabled)') ?? ref.current)?.focus();
    const key = (e) => {
      const all = document.querySelectorAll('[data-ag-modal]'); if (all[all.length - 1] !== ref.current) return;
      if (e.key === 'Escape') { if (ref.current.parentElement.querySelector('[data-popover]')) return; e.stopPropagation(); close.current(); return; }
      if (e.key !== 'Tab') return;
      const f = [...ref.current.querySelectorAll('button,input,select,textarea,a[href]')].filter((x) => !x.disabled && x.offsetParent); if (!f.length) return;
      if (e.shiftKey && (document.activeElement === f[0] || document.activeElement === ref.current)) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    };
    document.addEventListener('keydown', key); return () => { document.removeEventListener('keydown', key); back?.focus?.(); };
  }, []);
  return createPortal(
    <div data-popover className="fixed inset-0 z-[200000] flex items-center justify-center bg-slate-950/65 p-3 backdrop-blur-[4px]" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} data-ag-modal tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby={id} className={clsx('flex max-h-[92vh] w-full flex-col overflow-hidden rounded-2xl border bg-white shadow-2xl outline-none dark:bg-ioc-panel', LINE, size)}>
        <Shell className="flex min-h-0 flex-1 flex-col" {...(onSubmit && { noValidate: true, onSubmit: (e) => { e.preventDefault(); onSubmit(); }, onKeyDown: (e) => { if (e.key === 'Enter' && e.target.type === 'search') e.preventDefault(); } })}>
        <header className={clsx('flex shrink-0 items-center gap-3 border-b bg-slate-50/70 px-5 py-4 dark:bg-ioc-panel2', LINE)}>
          {Icon && <Tile icon={Icon} size={20} className="!h-10 !w-10 !rounded-xl" />}
          <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h2 id={id} className={clsx('text-lg font-bold', T1)}>{title}</h2>{badges}</div>{sub && <p className={clsx('text-xs', T3)}>{sub}</p>}</div>
          {right}<IconBtn icon={X} label="Đóng" onClick={onClose} className="!border-0 !bg-transparent hover:!bg-slate-200/70 dark:hover:!bg-slate-800" />
        </header>
        <div data-body className={clsx('min-h-0 flex-1 overflow-y-auto', body)}>{children}</div>
        {footer && <footer className={clsx('flex shrink-0 flex-wrap justify-end gap-2 border-t bg-slate-50/80 px-5 py-3.5 dark:bg-ioc-panel2', LINE)}>{footer}</footer>}
        </Shell>
      </div>
    </div>, document.body);
}
/** Hộp thoại nhập liệu. need: điều còn thiếu, hiện ở chân hộp thoại; disabled: chưa lưu được */
export const FormModal = ({ submit = 'Lưu', need, disabled, onClose, ...p }) => (
  <Modal {...p} onClose={onClose} footer={<>{need && <span className={clsx('mr-auto self-center text-xs', T2)}>{need}</span>}<Btn onClick={onClose}>Hủy</Btn><Btn type="submit" variant="primary" className="min-w-[8.57rem]" disabled={Boolean(need || disabled)} title={need || disabled ? 'Điền đủ và đúng các ô bắt buộc để tiếp tục' : undefined}>{submit}</Btn></>} />
);
export const Confirm = ({ title, children, ok = 'Xóa', danger = true, onOk, onClose }) => (
  <Modal title={title} size="max-w-md" onClose={onClose} footer={<><Btn onClick={onClose}>Hủy</Btn><Btn variant={danger ? 'danger' : 'primary'} onClick={() => { onOk(); onClose(); }}>{ok}</Btn></>}><p className={clsx('text-sm', T2)}>{children}</p></Modal>
);

/* ---------- Thông báo nhỏ ---------- */
let push = () => {};
export const toast = (text, bad = /^Không /.test(text)) => push(text, bad);
export function Toaster() {
  const [list, setList] = useState([]);
  useEffect(() => { push = (text, bad) => { const id = Math.random(); setList((l) => [{ id, text, bad }]); setTimeout(() => setList((l) => l.filter((x) => x.id !== id)), 3200); }; return () => { push = () => {}; }; }, []);
  // nằm trên thanh đầu trang để không che nội dung, mỗi lúc chỉ một thông báo
  return createPortal(<div aria-live="polite" className="pointer-events-none fixed right-3 top-1.5 z-[200010] flex max-w-[min(24rem,calc(100vw-1.5rem))] flex-col sm:right-4">{list.map((x) => <div key={x.id} className={clsx('atin-snackbar flex items-start gap-2 rounded-lg border bg-white px-3 py-2.5 text-sm font-medium shadow-lg dark:bg-ioc-panel', LINE, T1)}>{x.bad ? <AlertTriangle size={18} className="shrink-0 text-rose-700 dark:text-rose-300" aria-hidden /> : <CheckCircle2 size={18} className="shrink-0 text-emerald-700 dark:text-emerald-300" aria-hidden />}{x.text}</div>)}</div>, document.body);
}

/* ---------- Xuất / nhập tệp ---------- */
export function download(name, text, type = 'text/csv') {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff', text], { type: `${type};charset=utf-8` })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
const cell = (v) => { let s = String(v ?? ''); if (/^[=+\-@]/.test(s)) s = `'${s}`; return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
export function exportCsv(name, head, rows) {
  download(`${name}_${isoDay(Date.now())}.csv`, [head, ...rows].map((r) => r.map(cell).join(',')).join('\n')); toast(`Đã xuất ${rows.length} dòng ra tệp ${name}`);
}
function parseCsv(text) {
  const out = [[]]; let cur = '', q = false; const src = text.replace(/^\ufeff/, '');
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (q) { if (ch === '"' && src[i + 1] === '"') { cur += '"'; i++; } else if (ch === '"') q = false; else cur += ch; } else if (ch === '"') q = true; else if (ch === ',') { out[out.length - 1].push(cur.trim()); cur = ''; } else if (ch === '\n') { out[out.length - 1].push(cur.trim()); cur = ''; out.push([]); } else if (ch !== '\r') cur += ch;
  }
  out[out.length - 1].push(cur.trim()); return out.filter((r) => r.some(Boolean));
}
/** cols: tên cột của tệp mẫu; onRows nhận mảng dòng và trả về số dòng đã thêm. */
export function ImportDialog({ title, name, cols, sample, onRows, onClose }) {
  const [rows, setRows] = useState(null); const [err, setErr] = useState(''); const [file, setFile] = useState();
  const read = async (f) => { if (!f) return; setFile(f.name); const [head, ...data] = parseCsv(await f.text()); if (cols.some((c, i) => plain(head?.[i]) !== plain(c))) { setRows(null); setErr(`Tệp không đúng mẫu. Cần các cột theo thứ tự: ${cols.join(', ')}.`); } else { setErr(data.length ? '' : 'Tệp chưa có dòng dữ liệu nào.'); setRows(data); } };
  return (
    <FormModal title={title} icon={FileSpreadsheet} onClose={onClose} size="max-w-lg" submit="Nhập dữ liệu" disabled={!rows?.length} onSubmit={() => { toast(`Đã nhập ${onRows(rows)} dòng`); onClose(); }}>
      <div className="space-y-4">
        <Field label="Chọn tệp" required group hint="Tệp .csv, mở và lưu được bằng Excel." error={err}><div className="flex"><FileBox icon={Upload} name={file} placeholder="Bấm để chọn tệp" invalid={Boolean(err)} accept=".csv,text/csv" aria-label="Chọn tệp" onFiles={([f]) => read(f)} /></div></Field>
        {!!rows?.length && <p className={clsx('text-sm', T2)}>Đọc được <Strong>{rows.length} dòng</Strong>, bấm Nhập dữ liệu để thêm vào danh sách.</p>}
        <Btn icon={Download} iconTone="sky" onClick={() => download(`mau_${name}.csv`, [cols, sample].map((r) => r.map(cell).join(',')).join('\n'))}>Tải tệp mẫu</Btn>
      </div>
    </FormModal>
  );
}

/* ---------- Hình minh họa thay cho ảnh camera thật ---------- */
const CarShape = ({ x, y, s = 1, fill }) => <g transform={`translate(${x} ${y}) scale(${s})`}><rect x="0" y="8" width="44" height="14" rx="4" fill={fill} /><path d="M8 9 L14 0 H32 L38 9Z" fill={fill} /><path d="M12 8 L16 2 H22 V8Z M24 8 V2 H31 L35 8Z" fill="#0f172a" opacity=".55" /><circle cx="11" cy="22" r="4" fill="#0f172a" /><circle cx="33" cy="22" r="4" fill="#0f172a" /></g>;
const Man = ({ x, y, s = 1, fill }) => <g transform={`translate(${x} ${y}) scale(${s})`}><circle cx="8" cy="5" r="5" fill="#d6b48f" /><path d="M0 30 V18 Q0 11 8 11 Q16 11 16 18 V30Z" fill={fill} /><path d="M3 30 V48 M13 30 V48" stroke="#1e293b" strokeWidth="5" /></g>;
export function Scene({ kind = 'gate', box, className }) {
  return (
    <svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" className={clsx('block h-full w-full bg-slate-800', className)} role="img" aria-label="Hình minh họa khung hình camera">
      {kind === 'door' ? <><rect width="320" height="180" fill="#cbd5e1" /><path d="M0 130 H320 V180 H0Z" fill="#94a3b8" /><rect x="120" y="22" width="84" height="110" fill="#64748b" /><rect x="126" y="28" width="35" height="104" fill="#93c5fd" /><rect x="164" y="28" width="35" height="104" fill="#bfdbfe" /><rect x="18" y="76" width="70" height="54" fill="#78716c" /><rect x="240" y="60" width="56" height="70" fill="#a8a29e" /><Man x={150} y={76} s={1.3} fill="#0369a1" /></>
        : kind === 'yard' ? <><rect width="320" height="180" fill="#b8c0c9" /><path d="M0 0 H320 V54 H0Z" fill="#94a3b8" /><path d="M20 10 H52 V34 H20Z M68 10 H100 V34 H68Z M220 10 H252 V34 H220Z M268 10 H300 V34 H268Z" fill="#bfdbfe" /><path d="M136 8 H184 V54 H136Z" fill="#64748b" /><path d="M141 14 H158 V54 H141Z M162 14 H179 V54 H162Z" fill="#93c5fd" /><path d="M0 54 H122 L88 78 H0Z M198 54 H320 V78 H232Z" fill="#7d9270" /><path d="M0 112 H320 M0 150 H320 M160 78 V180 M70 78 L30 180 M250 78 L290 180" stroke="#a3adb8" strokeWidth="1.5" /><g fill="#56704a"><circle cx="30" cy="58" r="15" /><circle cx="292" cy="58" r="15" /></g><Man x={116} y={90} s={0.8} fill="#b45309" /><Man x={136} y={96} s={0.8} fill="#0369a1" /><Man x={156} y={88} s={0.8} fill="#7c3aed" /><Man x={174} y={97} s={0.8} fill="#0f8540" /><Man x={194} y={91} s={0.8} fill="#e2e8f0" /></>
          : <><rect width="320" height="180" fill="#a3adb8" /><path d="M0 0 H320 V64 H0Z" fill="#b8c7d6" /><path d="M0 26 H84 V72 H0Z" fill="#8795a5" /><path d="M10 36 H34 V52 H10Z M46 36 H70 V52 H46Z" fill="#bfdbfe" /><path d="M84 48 H320 V72 H84Z" fill="#7d9270" /><path d="M0 72 H96 L40 180 H0Z M262 72 H320 V180 H306Z" fill="#7d9270" /><rect x="246" y="38" width="52" height="66" fill="#e2e8f0" /><rect x="240" y="32" width="64" height="8" fill="#475569" /><rect x="253" y="48" width="38" height="24" fill="#93c5fd" /><rect x="232" y="82" width="8" height="36" fill="#475569" /><path d="M236 88 H78" stroke="#f8fafc" strokeWidth="5" /><path d="M236 88 H78" stroke="#be123c" strokeWidth="5" strokeDasharray="14 14" /><CarShape x={122} y={104} s={1.7} fill="#0369a1" /></>}
      {box && <g fill="none" stroke="#22c55e" strokeWidth="2"><rect {...{ door: { x: 146, y: 72, width: 30, height: 70 }, yard: { x: 112, y: 84, width: 100, height: 56 }, gate: { x: 118, y: 100, width: 84, height: 48 } }[kind]} /></g>}
    </svg>
  );
}
export const Thumb = ({ kind, onClick }) => <button type="button" onClick={onClick} aria-label="Xem ảnh" className="block h-9 w-16 overflow-hidden rounded-md">{<Scene kind={kind} box />}</button>;

export const Info2 = ({ icon: Icon, label, children }) => <div className={clsx(BOX, 'min-w-0 px-3 py-2.5')}><div className={clsx('flex items-center gap-1.5 text-xs', T3)}>{Icon && <Icon size={13} className="shrink-0" aria-hidden />}{label}</div><div className={clsx('mt-0.5 break-words text-sm font-semibold', T1)}>{children || '—'}</div></div>;
/** Đoạn video ngắn quanh lúc nhận diện (mô phỏng) */
function Clip({ kind }) {
  const [run, setRun] = useState(false); const [s, setS] = useState(0);
  useEffect(() => { if (!run) return undefined; const i = setInterval(() => setS((v) => { if (v >= 10) { setRun(false); return 10; } return Math.round((v + 0.1) * 10) / 10; }), 100); return () => clearInterval(i); }, [run]);
  return <div className="w-full"><Scene kind={kind} box={s >= 3 && s <= 8} className="!h-auto aspect-video" /><div className="flex items-center gap-3 px-4 py-2.5"><button type="button" aria-label={run ? 'Tạm dừng video' : 'Phát video'} onClick={() => { if (s >= 10) setS(0); setRun(!run); }} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/15 hover:bg-white/25">{run ? <Pause size={15} aria-hidden /> : <Play size={15} aria-hidden />}</button><input type="range" min="0" max="10" step="0.1" value={s} aria-label="Vị trí video" onChange={(e) => setS(+e.target.value)} className="h-1.5 flex-1 accent-sky-500" /><span className="text-xs tabular-nums">{s.toFixed(0)} / 10 giây</span></div></div>;
}
/** Hộp thoại chi tiết: ảnh / video bên trái, thông tin bên phải */
export function MediaDialog({ title, badges, kind, camera, place, time, fields, extra, clip, onClose }) {
  const [tab, setTab] = useState('img');
  return (
    <Modal title={title} badges={badges} onClose={onClose} size="max-w-5xl" body="" right={<Seg sm label="Loại hình" options={[['img', 'Hình ảnh', ImageIcon], ['vid', 'Video', Video]]} value={tab} onChange={setTab} />}>
      <div className="grid md:min-h-[26rem] md:grid-cols-2">
        <div className="flex min-h-[15rem] flex-col bg-ioc-media-bg text-white">
          <div className="flex min-h-0 flex-1 items-center justify-center">{tab === 'img' ? <Scene kind={kind} box className="!h-auto aspect-video" /> : clip ? <Clip kind={kind} /> : <div className="p-6 text-center"><Video size={28} className="mx-auto mb-2 text-amber-300" aria-hidden /><p className="text-sm font-semibold">Video không khả dụng</p><p className="text-xs text-slate-300">Camera chưa bật ghi hình tại thời điểm này.</p></div>}</div>
          <div className="border-t border-white/10 px-4 py-2.5 text-xs"><div className="flex justify-between gap-2"><b>{camera}</b><span className="text-slate-300">{fmtFull(time)}</span></div><div className="text-slate-300">{place}</div></div>
        </div>
        <div className="space-y-3 p-4"><div className="grid grid-cols-2 gap-2.5">{fields.map(([l, v, I]) => <Info2 key={l} label={l} icon={I}>{v}</Info2>)}</div>{extra}</div>
      </div>
    </Modal>
  );
}

/* ---------- Tiện ích ---------- */
export function useTab(def) { const [sp, set] = useSearchParams(); return [sp.get('tab') ?? def, (t) => set({ tab: t })]; }
export function useNow(ms = 1000) { const [n, set] = useState(Date.now()); useEffect(() => { const i = setInterval(() => set(Date.now()), ms); return () => clearInterval(i); }, [ms]); return n; }
export const refreshed = () => toast('Đã làm mới dữ liệu');
/** Danh sách bấm bật/tắt từng mục */
export const Chips = ({ options, value, onChange }) => <div className="flex flex-wrap gap-1.5">{options.map((o) => { const [v, l] = Array.isArray(o) ? o : [o, o]; const on = value.includes(v); return <button key={v} type="button" aria-pressed={on} onClick={() => onChange(on ? value.filter((x) => x !== v) : [...value, v])} className={clsx('inline-flex h-7 items-center gap-1 rounded-md border px-2 text-xs font-semibold', FOCUS, on ? TONE.sky.soft : [LINE, T2])}>{on && <Check size={12} aria-hidden />}{l}</button>; })}</div>;
