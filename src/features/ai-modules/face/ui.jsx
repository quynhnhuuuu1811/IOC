// Bộ thành phần bám kiểu bản gốc (Panel, Select, Input, Button, Table, TablePagination, DateRangeSelector…)
// dùng chung cho các tab FACE và PLATE. Class Tailwind lấy từ các chunk gốc (Table/Button/Input/DateRangeSelector/TablePagination).
import { useState } from 'react';
import clsx from 'clsx';
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Search, X, ImageOff, Loader2 } from 'lucide-react';
import { useTab } from '@/components/ui/Tabs';
import { vnDay, vnDayRange, fmtNumber } from '@/lib/format';
import { Modal } from '@/components/ui/Modal';

/* ---------- Thanh tab module (dạng nhóm nút như trên header bản gốc) ---------- */
export function ModuleTabs({ tabs }) {
  const [tab, setTab] = useTab(tabs);
  const active = tabs.find((t) => t.key === tab);
  return (
    <>
      <div role="tablist" className="mb-4 flex w-fit max-w-full items-center gap-1 overflow-x-auto rounded-xl border border-slate-200/80 bg-slate-50 p-1 dark:border-slate-700/80 dark:bg-slate-800/80">
        {tabs.map((t) => (
          <button key={t.key} type="button" role="tab" aria-selected={tab === t.key} onClick={() => setTab(t.key)}
            className={clsx('inline-flex h-[30px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 text-sm transition-all',
              tab === t.key ? 'border-blue-500 bg-blue-50 font-semibold text-blue-600 shadow-sm dark:bg-blue-500/10 dark:text-blue-400'
                : 'border-transparent font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white')}>
            {t.icon && <t.icon size={14} aria-hidden className="shrink-0" />}{t.label}
          </button>
        ))}
      </div>
      {active?.element}
    </>
  );
}

/* ---------- Khung trang ---------- */
export const Panel = ({ className, children }) => (
  <div className={clsx('box-border flex w-full flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5 dark:border-line dark:bg-bg-card', className)}>{children}</div>
);

export const PanelTitle = ({ icon: Icon, title, actions, iconClass = 'text-blue-600 dark:text-blue-400' }) => (
  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line/50 pb-3">
    <div className="flex items-center gap-2.5">
      {Icon && <Icon size={22} className={clsx('shrink-0', iconClass)} aria-hidden />}
      <h2 className="m-0 text-xl font-bold text-slate-800 dark:text-slate-100">{title}</h2>
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
  </div>
);

export const FilterField = ({ icon: Icon, label, children, className, iconClass = 'text-blue-500' }) => (
  <div className={clsx('flex min-w-0 flex-col', className)}>
    <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-ink-soft">
      {Icon && <Icon size={14} className={clsx('shrink-0', iconClass)} aria-hidden />}<span>{label}</span>
    </label>
    {children}
  </div>
);

/* ---------- Ô nhập / chọn ---------- */
const FIELD = 'w-full rounded-lg border border-slate-200 bg-white font-sans text-slate-900 shadow-sm outline-none transition-colors duration-150 placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 disabled:cursor-not-allowed disabled:opacity-50 dark:border-line dark:bg-bg-card dark:text-ink';

export function KSelect({ value, onChange, options, className, size = 'md', ...rest }) {
  return (
    <div className={clsx('relative w-full', className)}>
      <select value={value ?? ''} onChange={(e) => onChange(e.target.value)} {...rest}
        className={clsx(FIELD, 'appearance-none truncate pr-9 font-semibold', size === 'sm' ? 'h-8 px-2.5 text-xs' : 'h-9 px-3 text-sm')}>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      <ChevronDown size={15} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#0284c7]" aria-hidden />
    </div>
  );
}

export function KInput({ value, onChange, placeholder, icon: Icon = Search, clearable = true, className, ...rest }) {
  return (
    <div className={clsx('relative flex w-full items-center', className)}>
      {Icon && <Icon size={15} className="pointer-events-none absolute left-[10px] top-1/2 z-[1] -translate-y-1/2 text-slate-400" aria-hidden />}
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} {...rest}
        className={clsx(FIELD, 'h-9 px-3 text-sm font-medium', Icon && 'pl-[34px]', clearable && value && 'pr-9')} />
      {clearable && value ? (
        <button type="button" onClick={() => onChange('')} aria-label="Xóa tìm kiếm" title="Xóa"
          className="absolute right-2.5 top-1/2 z-10 -translate-y-1/2 p-1 text-slate-400 transition-colors hover:text-slate-600 dark:hover:text-slate-200"><X size={15} /></button>
      ) : null}
    </div>
  );
}

export const inputCls = clsx(FIELD, 'h-9 px-3 text-sm font-medium');

/* ---------- Nút ---------- */
const BTN_VARIANTS = {
  primary: 'bg-[#0284c7] hover:bg-[#0369a1] active:bg-[#075985] text-white border-transparent shadow-sm focus-visible:ring-sky-500',
  secondary: 'bg-slate-50/90 dark:bg-bg-card border-slate-300 dark:border-line text-slate-800 dark:text-ink hover:bg-slate-100 hover:border-slate-400 dark:hover:bg-bg-muted shadow-xs focus-visible:ring-slate-400',
  soft: 'bg-sky-50 dark:bg-sky-500/15 text-[#0369a1] dark:text-sky-300 border-sky-300/80 dark:border-sky-500/35 hover:bg-sky-100 hover:border-sky-400 dark:hover:bg-sky-500/25 shadow-xs focus-visible:ring-sky-500',
  danger: 'bg-red-600 hover:bg-red-700 active:bg-red-800 text-white border-transparent shadow-sm focus-visible:ring-red-500',
  dangerSoft: 'bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400 border-red-200/60 dark:border-red-500/20 hover:bg-red-100 dark:hover:bg-red-500/20',
  ghost: 'bg-transparent border-transparent text-slate-600 dark:text-ink-soft hover:text-slate-900 dark:hover:text-ink hover:bg-slate-100 dark:hover:bg-bg-muted',
};
const BTN_SIZES = { xs: 'h-7 px-2 text-xs gap-1 rounded-md', sm: 'h-8 px-2.5 text-xs gap-1.5 rounded-lg', md: 'h-9 px-3.5 text-sm gap-2 rounded-lg' };
const ICON_SIZES = { xs: 'h-7 w-7 p-0 text-xs rounded-md', sm: 'h-8 w-8 p-0 text-xs rounded-lg', md: 'h-9 w-9 p-0 text-sm rounded-lg' };

export function Btn({ variant = 'secondary', size = 'sm', icon: Icon, iconOnly, loading, className, children, ...rest }) {
  return (
    <button type="button" disabled={loading || rest.disabled} {...rest}
      className={clsx('inline-flex shrink-0 cursor-pointer select-none items-center justify-center border font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 disabled:pointer-events-none disabled:opacity-50',
        BTN_VARIANTS[variant], (iconOnly ? ICON_SIZES : BTN_SIZES)[size], className)}>
      {loading ? <Loader2 size={14} className="shrink-0 animate-spin" /> : Icon && <Icon size={14} className="shrink-0" aria-hidden />}
      {children}
    </button>
  );
}

/** Nút hành động nhỏ trong bảng (viền, bo góc). */
export const RowAction = ({ icon: Icon, title, onClick, tone = 'slate' }) => (
  <button type="button" title={title} aria-label={title} onClick={(e) => { e.stopPropagation(); onClick?.(); }}
    className={clsx('inline-flex cursor-pointer items-center justify-center rounded-lg border border-line bg-bg-muted p-1.5 text-ink-soft transition-colors',
      tone === 'red' ? 'hover:border-rose-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40' : 'hover:border-blue-400 hover:bg-blue-50 hover:text-blue-600 dark:hover:bg-blue-950/40')}>
    <Icon size={14} aria-hidden />
  </button>
);

export const Checkbox = ({ checked, onChange, label, className }) => (
  <label className={clsx('inline-flex h-8 cursor-pointer select-none items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 shadow-sm dark:border-line dark:bg-bg-card dark:text-ink', className)}>
    <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="h-3.5 w-3.5 rounded border-slate-300 accent-blue-600" />{label}
  </label>
);

/* ---------- Khung thời gian (DateRangeSelector) ---------- */
export const RANGE_PRESETS = [
  { value: 'today', label: 'Ngày' }, { value: 'week', label: 'Tuần' }, { value: 'month', label: 'Tháng' }, { value: 'custom', label: 'Khoảng thời gian' },
];
const addDays = (day, n) => { const d = new Date(`${day}T12:00:00+07:00`); d.setDate(d.getDate() + n); return vnDay(d); };

export function rangeOf(preset, custom = {}) {
  const today = vnDay();
  if (preset === 'week') {
    const dow = (new Date(`${today}T12:00:00+07:00`).getDay() + 6) % 7;
    return { from: vnDayRange(addDays(today, -dow)).from, to: vnDayRange(today).to };
  }
  if (preset === 'month') return { from: `${today.slice(0, 8)}01T00:00:00+07:00`, to: vnDayRange(today).to };
  if (preset === 'custom' && (custom.from || custom.to)) {
    const iso = (v) => (v ? `${v.length === 16 ? `${v}:00` : v}+07:00` : undefined);
    return { from: iso(custom.from), to: iso(custom.to) };
  }
  return vnDayRange(today);
}

export function useRange(initial = 'today') {
  const [preset, setPreset] = useState(initial);
  const today = vnDay();
  const [custom, setCustom] = useState({ from: `${today}T00:00`, to: `${today}T23:59` });
  return { preset, setPreset, custom, setCustom, range: rangeOf(preset, custom) };
}

export function RangeSelector({ state, onChange, withTime = true }) {
  const { preset, setPreset, custom, setCustom } = state;
  const type = withTime ? 'datetime-local' : 'date';
  const cut = (v) => (withTime ? v : v?.slice(0, 10));
  const pick = (v) => { setPreset(v); onChange?.(); };
  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <div className="inline-flex h-9 max-w-full shrink-0 items-center gap-0.5 overflow-x-auto rounded-xl border border-slate-200/80 bg-slate-100 p-0.5 shadow-sm dark:border-slate-700/80 dark:bg-slate-800" role="group" aria-label="Khung thời gian">
        {RANGE_PRESETS.map((p) => (
          <button key={p.value} type="button" aria-pressed={preset === p.value} onClick={() => pick(p.value)}
            className={clsx('inline-flex h-[30px] min-w-[64px] cursor-pointer items-center justify-center whitespace-nowrap rounded-lg border-0 px-3 text-xs font-bold transition-all duration-150',
              preset === p.value ? 'bg-[#0284c7] text-white hover:opacity-90 hover:shadow-sm' : 'text-slate-600 hover:bg-white hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-white')}>
            {p.label}
          </button>
        ))}
      </div>
      {preset === 'custom' && (
        <div className="inline-flex items-center gap-2">
          <input type={type} aria-label="Từ thời gian" className={clsx(FIELD, 'h-9 w-auto px-2.5 text-xs')} value={cut(custom.from)}
            onChange={(e) => { setCustom((c) => ({ ...c, from: withTime ? e.target.value : `${e.target.value}T00:00` })); onChange?.(); }} />
          <span className="text-slate-400">→</span>
          <input type={type} aria-label="Đến thời gian" className={clsx(FIELD, 'h-9 w-auto px-2.5 text-xs')} value={cut(custom.to)}
            onChange={(e) => { setCustom((c) => ({ ...c, to: withTime ? e.target.value : `${e.target.value}T23:59` })); onChange?.(); }} />
        </div>
      )}
    </div>
  );
}

/** Hàng "Khung thời gian" + các nút bên phải. */
export const RangeRow = ({ state, onChange, children, withTime }) => (
  <div className="flex flex-wrap items-end justify-between gap-4 pt-1">
    <FilterField icon={CalendarDays} label="Khung thời gian"><RangeSelector state={state} onChange={onChange} withTime={withTime} /></FilterField>
    <div className="ml-auto flex flex-wrap items-center gap-2.5">{children}</div>
  </div>
);

/* ---------- Bảng ---------- */
export const TableWrap = ({ children, className }) => (
  <div className={clsx('w-full min-w-0 max-w-full overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-[#0f172a]', className)}>
    <table className="w-full min-w-max border-collapse whitespace-nowrap text-left text-sm text-slate-800 dark:text-slate-100">{children}</table>
  </div>
);
export const Th = ({ children, align, className, ...rest }) => (
  <th scope="col" {...rest} className={clsx('select-none whitespace-nowrap border-b border-slate-200 bg-slate-100/90 px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-700 dark:border-slate-800 dark:bg-[#1e293b] dark:text-slate-200',
    align === 'center' && 'text-center', align === 'right' && 'text-right', className)}>{children}</th>
);
export const Tr = ({ children, onClick, className }) => (
  <tr onClick={onClick} className={clsx('border-b border-slate-200/80 transition-colors hover:bg-slate-100/70 dark:border-slate-800 dark:hover:bg-[#1e293b]', onClick && 'cursor-pointer', className)}>{children}</tr>
);
export const Td = ({ children, align, className, ...rest }) => (
  <td {...rest} className={clsx('whitespace-nowrap px-4 py-3.5 text-sm font-normal text-slate-800 dark:text-slate-100', align === 'center' && 'text-center', align === 'right' && 'text-right', className)}>{children}</td>
);

export function EmptyBlock({ icon: Icon, title, description, action }) {
  return (
    <div className="mx-auto flex w-full flex-col items-center justify-center gap-2.5 py-4 text-center">
      {Icon && <div className="flex h-12 w-12 items-center justify-center rounded-full border border-slate-200 bg-slate-100 text-slate-500 shadow-sm dark:border-slate-700/80 dark:bg-slate-800/80"><Icon size={22} className="text-blue-500 dark:text-blue-400" aria-hidden /></div>}
      <p className="m-0 w-full text-center text-sm font-bold text-slate-800 dark:text-slate-100">{title}</p>
      {description && <p className="m-0 w-full text-center text-xs text-slate-500 dark:text-slate-400">{description}</p>}
      {action}
    </div>
  );
}
export const EmptyRow = ({ colSpan, ...p }) => <tr><td colSpan={colSpan} className="px-4 py-12 text-center align-middle sm:py-16"><EmptyBlock {...p} /></td></tr>;
export const LoadingRow = ({ colSpan, text = 'Đang tải dữ liệu...' }) => (
  <tr><td colSpan={colSpan} className="whitespace-nowrap px-4 py-8 text-center text-sm italic text-slate-500 dark:text-slate-400"><Loader2 size={16} className="mr-2 inline animate-spin" />{text}</td></tr>
);

/* ---------- Phân trang (TablePagination) ---------- */
const PG_BTN = 'flex h-8 w-8 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-800 hover:border-slate-400 hover:bg-slate-100 disabled:border-slate-200 disabled:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700';

export function TablePagination({ page, pageSize, total, onChange, onPageSize, sizes = [10, 20, 50, 100], unit = 'mục', className }) {
  const pages = Math.max(1, Math.ceil((total || 0) / pageSize));
  const from = total ? (page - 1) * pageSize + 1 : 0;
  const to = Math.min(page * pageSize, total || 0);
  const nums = [];
  for (let i = 1; i <= pages; i++) if (i === 1 || i === pages || Math.abs(i - page) <= 1) nums.push(i); else if (nums[nums.length - 1] !== '…') nums.push('…');
  return (
    <div className={clsx('flex select-none flex-col items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:flex-row dark:border-line dark:bg-bg-card', className)}>
      <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-slate-700 dark:text-ink">
        <span>Hiển thị {fmtNumber(from)} – {fmtNumber(to)} trên tổng số {fmtNumber(total || 0)} {unit}</span>
        {onPageSize && (
          <span className="ml-1 flex items-center gap-1.5 sm:ml-2">
            <span className="text-slate-600 dark:text-slate-400">Hiển thị mỗi trang</span>
            <select value={pageSize} onChange={(e) => onPageSize(Number(e.target.value))} aria-label="Số dòng mỗi trang"
              className="cursor-pointer rounded-lg border border-slate-300 bg-slate-50 px-2 py-1 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
              {sizes.map((s) => <option key={s} value={s}>{s} / trang</option>)}
            </select>
          </span>
        )}
      </div>
      <div className="flex select-none items-center gap-1.5">
        <button type="button" className={PG_BTN} disabled={page <= 1} onClick={() => onChange(1)} aria-label="Trang đầu"><ChevronsLeft size={14} /></button>
        <button type="button" className={PG_BTN} disabled={page <= 1} onClick={() => onChange(page - 1)} aria-label="Trang trước"><ChevronLeft size={14} /></button>
        {nums.map((n, i) => n === '…' ? <span key={`e${i}`} className="select-none px-1.5 text-xs font-bold text-slate-400">…</span> : (
          <button key={n} type="button" onClick={() => onChange(n)} aria-current={n === page ? 'page' : undefined}
            className={clsx('flex h-8 min-w-[32px] cursor-pointer items-center justify-center rounded-lg px-2 text-xs font-bold transition-all',
              n === page ? 'border border-[#0284c7] bg-[#0284c7] text-white shadow-sm' : 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100')}>{n}</button>
        ))}
        <button type="button" className={PG_BTN} disabled={page >= pages} onClick={() => onChange(page + 1)} aria-label="Trang sau"><ChevronRight size={14} /></button>
        <button type="button" className={PG_BTN} disabled={page >= pages} onClick={() => onChange(pages)} aria-label="Trang cuối"><ChevronsRight size={14} /></button>
      </div>
    </div>
  );
}

/* ---------- Ảnh thu nhỏ bấm để phóng to (SnapshotThumb / PhotoZoomModal) ---------- */
export function PhotoThumb({ src, alt = 'Ảnh', title, className = 'h-11 w-16 rounded-md', round, meta }) {
  const [open, setOpen] = useState(false);
  const [broken, setBroken] = useState(false);
  if (!src || broken) {
    return <div className={clsx('flex items-center justify-center bg-slate-100 text-slate-400 dark:bg-slate-800', round ? 'rounded-full' : '', className)}><ImageOff size={14} aria-hidden /></div>;
  }
  return (
    <>
      <button type="button" onClick={(e) => { e.stopPropagation(); setOpen(true); }} title="Bấm để phóng to ảnh"
        className={clsx('inline-block shrink-0 overflow-hidden border border-slate-200 bg-slate-900 dark:border-slate-700', round && 'rounded-full', className)}>
        <img src={src} alt={alt} loading="lazy" onError={() => setBroken(true)} className="h-full w-full object-cover" />
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title={title ?? 'Chi tiết ảnh'} size="lg">
        <img src={src} alt={alt} className="max-h-[65vh] w-full rounded-lg bg-slate-900 object-contain" />
        {meta && <DetailList className="mt-3" items={meta} />}
      </Modal>
    </>
  );
}

/* ---------- Khác ---------- */
export function ConfirmModal({ open, title = 'Xác nhận xóa', message, confirmLabel = 'Xóa', onConfirm, onClose, loading, danger = true }) {
  return (
    <Modal open={open} onClose={onClose} title={title} size="sm"
      footer={<><Btn size="md" onClick={onClose}>Hủy</Btn><Btn size="md" variant={danger ? 'danger' : 'primary'} loading={loading} onClick={onConfirm}>{confirmLabel}</Btn></>}>
      <p className="text-sm text-slate-600 dark:text-ink-soft">{message}</p>
    </Modal>
  );
}

export function DetailList({ items, className }) {
  return (
    <dl className={clsx('grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm', className)}>
      {items.filter(Boolean).map(([k, v]) => (
        <div key={k} className="contents"><dt className="text-slate-500 dark:text-ink-soft">{k}</dt><dd className="min-w-0 break-words font-medium text-slate-800 dark:text-ink">{v ?? '—'}</dd></div>
      ))}
    </dl>
  );
}

/** Ô nhãn + điều khiển trong form modal. */
export const FormField = ({ label, required, children, className, hint }) => (
  <label className={clsx('flex flex-col gap-1.5', className)}>
    <span className="text-xs font-semibold text-slate-600 dark:text-ink-soft">{label}{required && <span className="text-red-500"> *</span>}</span>
    {children}
    {hint && <span className="text-[11px] text-slate-400">{hint}</span>}
  </label>
);

export function useNotice() {
  const [notice, setNotice] = useState(null);
  const show = (text, tone = 'success') => { setNotice({ text, tone }); setTimeout(() => setNotice(null), 3500); };
  const node = notice && (
    <div role="status" className={clsx('fixed bottom-5 right-5 z-50 rounded-lg px-4 py-2.5 text-sm font-medium text-white shadow-lg', notice.tone === 'error' ? 'bg-red-600' : 'bg-emerald-600')}>{notice.text}</div>
  );
  return [node, show];
}

export function downloadCsv(filename, header, rows) {
  const esc = (v) => { const s = v === null || v === undefined ? '' : String(v); return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const text = [header, ...rows].map((r) => r.map(esc).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob(['\ufeff', text], { type: 'text/csv;charset=utf-8' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: filename });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const hms = new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
/** Giờ:phút:giây theo giờ Việt Nam. */
export const fmtHms = (v) => { const d = v ? new Date(v) : null; return d && !isNaN(d) ? hms.format(d) : '—'; };

export const errMsg = (e, fallback = 'Có lỗi xảy ra') => e?.body?.message || e?.body?.detail || e?.message || fallback;
