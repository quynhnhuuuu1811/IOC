// Thành phần riêng của màn Nhật ký hệ thống (bám class của chunk AdminSystemLogs gốc).
import { useEffect, useRef, useState } from 'react';
import clsx from 'clsx';
import { Check, ChevronDown, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Hash, X } from 'lucide-react';
import { vnDay } from '@/lib/format';

export const STATUS_GROUPS = [
  { group: '2xx', label: '2xx Thành công', dot: 'bg-emerald-500', codes: [[200, 'OK'], [201, 'Created'], [204, 'No Content']] },
  { group: '3xx', label: '3xx Chuyển hướng', dot: 'bg-sky-500', codes: [[301, 'Moved Permanently'], [302, 'Found'], [304, 'Not Modified']] },
  { group: '4xx', label: '4xx Lỗi Client', dot: 'bg-amber-500', codes: [[400, 'Bad Request'], [401, 'Unauthorized'], [403, 'Forbidden'], [404, 'Not Found'], [405, 'Method Not Allowed'], [408, 'Request Timeout'], [409, 'Conflict'], [422, 'Unprocessable Entity'], [429, 'Too Many Requests']] },
  { group: '5xx', label: '5xx Lỗi Server', dot: 'bg-rose-500', codes: [[500, 'Internal Server Error'], [502, 'Bad Gateway'], [503, 'Service Unavailable'], [504, 'Gateway Timeout']] },
];
export const QUICK_CODES = [200, 304, 400, 401, 403, 404, 422, 429, 500, 502, 503, 504];

export function matchType(code, type) {
  const n = Number(code);
  if (!Number.isInteger(n)) return false;
  switch (type) {
    case 'error': return n >= 400;
    case '2xx': return n >= 200 && n < 300;
    case '3xx': return n >= 300 && n < 400;
    case '4xx': return n >= 400 && n < 500;
    case '5xx': return n >= 500 && n < 600;
    default: return true;
  }
}

/** Màu nhãn mã HTTP trong bảng. */
export const statusTone = (s) => (s >= 500 ? 'border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-400'
  : s >= 400 ? 'border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400'
    : s >= 300 ? 'border-sky-200 dark:border-sky-900 bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-400'
      : 'border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400');

/** Màu nút lọc nhanh. */
export const quickTone = (s, on) => (!on ? 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800'
  : s >= 500 ? 'border-rose-400 dark:border-rose-600 bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 shadow-sm'
    : s >= 400 ? 'border-amber-400 dark:border-amber-600 bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 shadow-sm'
      : s >= 300 ? 'border-sky-400 dark:border-sky-600 bg-sky-100 dark:bg-sky-950 text-sky-700 dark:text-sky-300 shadow-sm'
        : 'border-emerald-400 dark:border-emerald-600 bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 shadow-sm');

export const LBL = 'mb-1 flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300';
export const FIELD = 'h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100';
export const SBTN = 'inline-flex items-center justify-center gap-2 rounded-lg border font-semibold transition-all disabled:pointer-events-none disabled:opacity-50';
export const SBTN_SECONDARY = 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 shadow-sm';
export const SBTN_PRIMARY = 'bg-blue-600 hover:bg-blue-700 text-white border-transparent shadow-sm';

/** Thẻ số liệu có biểu tượng bên trái. */
export const InfoCard = ({ icon: Icon, iconClass, label, value }) => (
  <div className="flex h-full items-center gap-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-[#0f172a]">
    <div className={clsx('flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border', iconClass)}><Icon size={18} /></div>
    <div><p className="m-0 text-xs font-medium text-slate-500 dark:text-slate-400">{label}</p><p className="m-0 mt-0.5 text-sm font-bold text-slate-900 dark:text-white">{value}</p></div>
  </div>
);

/** Thẻ chỉ số lớn. */
export const MetricCard = ({ icon: Icon, iconClass, label, value }) => (
  <div className="flex h-full flex-col justify-between rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-[#0f172a]">
    <div className="flex items-center justify-between"><span className="text-xs font-bold text-slate-500 dark:text-slate-400">{label}</span><Icon size={16} className={iconClass} /></div>
    <div className="mt-2 text-xl font-bold text-slate-900 dark:text-white">{value}</div>
  </div>
);

/** Chọn nhiều mã HTTP (popover có nhóm + nhập mã tùy ý). */
export function StatusCodePicker({ selected, onToggle, onAdd, onClear }) {
  const [open, setOpen] = useState(false);
  const [custom, setCustom] = useState('');
  const [err, setErr] = useState('');
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const down = (e) => { if (ref.current && !ref.current.contains(e.target)) { setOpen(false); setErr(''); } };
    const key = (e) => { if (e.key === 'Escape') { setOpen(false); setErr(''); } };
    document.addEventListener('mousedown', down); document.addEventListener('keydown', key);
    return () => { document.removeEventListener('mousedown', down); document.removeEventListener('keydown', key); };
  }, [open]);
  const add = () => {
    const t = custom.trim();
    if (!t) return setErr('');
    if (!/^\d{3}$/.test(t) || +t < 100 || +t > 599) return setErr('Mã HTTP phải từ 100 đến 599');
    setErr(''); setCustom(''); onAdd(+t);
  };
  const summary = selected.length === 0 ? 'Tất cả mã HTTP' : selected.length <= 2 ? selected.join(', ') : `${selected.slice(0, 2).join(', ')} +${selected.length - 2}`;

  return (
    <div className="relative w-full lg:w-48" ref={ref}>
      <label className={LBL}><Hash size={14} className="text-blue-500" /> Mã HTTP</label>
      <button type="button" aria-haspopup="listbox" aria-expanded={open} onClick={() => { setOpen((v) => !v); setErr(''); }}
        className={clsx('flex h-9 w-full items-center justify-between gap-2 rounded-lg border bg-white px-3 text-sm font-semibold text-slate-900 shadow-sm transition-all dark:bg-slate-900 dark:text-slate-100',
          selected.length ? 'border-blue-600 text-blue-700 dark:text-sky-300' : 'border-slate-200 hover:border-slate-300 dark:border-slate-700')}>
        <span className="truncate font-mono text-xs sm:text-sm">{summary}</span>
        <span className="flex shrink-0 items-center gap-1">
          {selected.length > 0 && <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-blue-50 px-1.5 text-xs font-bold text-blue-700 dark:text-blue-300 dark:bg-blue-950/60">{selected.length}</span>}
          <ChevronDown size={15} className={clsx('text-slate-500 dark:text-slate-400 transition-transform duration-200', open && 'rotate-180')} />
        </span>
      </button>
      {open && (
        <div className="absolute left-0 top-full z-50 mt-1.5 w-72 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-900 dark:shadow-black/60 sm:w-80">
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-3 py-2 dark:border-slate-800">
            <span className="text-xs font-bold text-slate-600 dark:text-slate-100">{selected.length ? `Đã chọn ${selected.length} mã` : 'Mã HTTP'}</span>
            {selected.length > 0 && <button type="button" onClick={() => { onClear(); setCustom(''); setErr(''); }} className="text-xs font-semibold text-rose-700 hover:underline dark:text-rose-400">Xóa chọn</button>}
          </div>
          <div className="border-b border-slate-100 bg-slate-50/70 p-2.5 dark:border-slate-800 dark:bg-slate-900/40">
            <div className="flex items-center gap-2">
              <input type="text" inputMode="numeric" maxLength={3} placeholder="Nhập mã (100-599)..." value={custom} aria-label="Mã HTTP tùy chọn"
                onChange={(e) => { setCustom(e.target.value.replace(/\D/g, '').slice(0, 3)); if (err) setErr(''); }}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } }} className={clsx(FIELD, 'h-8 font-mono text-xs')} />
              <button type="button" onClick={add} className={clsx(SBTN, SBTN_SECONDARY, 'h-8 shrink-0 px-3 text-xs')}>Thêm</button>
            </div>
            {err && <p role="alert" className="mb-0 mt-1 text-xs font-medium text-rose-700 dark:text-rose-400">{err}</p>}
          </div>
          <div className="flex max-h-72 flex-col gap-2.5 overflow-y-auto p-2">
            {STATUS_GROUPS.map((g) => (
              <div key={g.group} className="flex flex-col gap-1">
                <div className="flex items-center gap-1.5 px-1.5 text-xs font-bold text-slate-500 dark:text-slate-400"><span className={clsx('h-2 w-2 rounded-full', g.dot)} /><span>{g.label}</span></div>
                <div className="grid grid-cols-1 gap-0.5">
                  {g.codes.map(([code, label]) => {
                    const on = selected.includes(code);
                    return (
                      <button key={code} type="button" aria-pressed={on} onClick={() => onToggle(code)}
                        className={clsx('flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-xs transition-colors', on ? 'bg-blue-50 font-semibold text-blue-700 dark:bg-blue-950/50 dark:text-blue-300' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-100 dark:hover:bg-slate-800/70')}>
                        <span className="flex min-w-0 items-center gap-2"><span className={clsx('inline-flex items-center justify-center rounded border px-1.5 py-0.5 font-mono text-xs font-bold', statusTone(code))}>{code}</span><span className="truncate">{label}</span></span>
                        {on && <Check size={14} className="shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

const RANGES = [['all', 'Tất cả'], ['today', 'Ngày'], ['week', 'Tuần'], ['month', 'Tháng'], ['custom', 'Khoảng thời gian']];
/** Khoảng ngày (YYYY-MM-DD) theo giờ Việt Nam cho Ngày/Tuần/Tháng. */
export function rangeOf(id) {
  const today = vnDay();
  const d = new Date(`${today}T00:00:00`);
  if (id === 'today') return { from: today, to: today };
  if (id === 'week') { const s = new Date(d); s.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return { from: vnDay(s), to: today }; }
  if (id === 'month') return { from: `${today.slice(0, 8)}01`, to: today };
  return null;
}

/** Nhóm nút chọn khung thời gian + ô ngày khi chọn "Khoảng thời gian". */
export function DateRangePills({ value, onChange, from, to, setFrom, setTo }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-700 dark:bg-slate-800">
        {RANGES.map(([id, label]) => (
          <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)}
            className={clsx('h-8 rounded-md px-4 text-xs font-semibold transition-colors', value === id ? 'bg-sky-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white')}>{label}</button>
        ))}
      </div>
      {value === 'custom' && (
        <div className="flex items-center gap-1.5">
          <input type="date" aria-label="Từ ngày" value={from} onChange={(e) => setFrom(e.target.value)} className={clsx(FIELD, 'w-36 text-xs')} />
          <span className="text-slate-500 dark:text-slate-400">–</span>
          <input type="date" aria-label="Đến ngày" value={to} onChange={(e) => setTo(e.target.value)} className={clsx(FIELD, 'w-36 text-xs')} />
        </div>
      )}
    </div>
  );
}

/** Phân trang kiểu TablePagination gốc. */
export function LogPager({ page, pageSize, total, count, onPage, onSize }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const from = total ? (page - 1) * pageSize + 1 : 0;
  const to = total ? (page - 1) * pageSize + count : 0;
  const nb = 'flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 dark:text-slate-400 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:hover:bg-slate-800';
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 px-3 py-2.5 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-400">
      <div className="flex flex-wrap items-center gap-4">
        <span>Hiển thị {from} – {to} trên tổng số {total.toLocaleString('vi-VN')} nhật ký</span>
        <label className="flex items-center gap-2">Hiển thị mỗi trang
          <select value={pageSize} onChange={(e) => onSize(Number(e.target.value))} className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">
            {[10, 20, 50, 100].map((n) => <option key={n} value={n}>{n} / trang</option>)}
          </select>
        </label>
      </div>
      <div className="flex items-center gap-1.5">
        <button type="button" aria-label="Trang đầu" className={nb} disabled={page <= 1} onClick={() => onPage(1)}><ChevronsLeft size={14} /></button>
        <button type="button" aria-label="Trang trước" className={nb} disabled={page <= 1} onClick={() => onPage(page - 1)}><ChevronLeft size={14} /></button>
        <span className="flex h-8 min-w-8 items-center justify-center rounded-lg bg-sky-600 px-2 font-semibold text-white">{page}</span>
        <button type="button" aria-label="Trang sau" className={nb} disabled={page >= pages} onClick={() => onPage(page + 1)}><ChevronRight size={14} /></button>
        <button type="button" aria-label="Trang cuối" className={nb} disabled={page >= pages} onClick={() => onPage(pages)}><ChevronsRight size={14} /></button>
      </div>
    </div>
  );
}

export const ClearX = (props) => <button type="button" {...props}><X size={15} /></button>;
