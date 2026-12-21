import { useMemo, useState } from 'react';
import clsx from 'clsx';
import { Camera, ChevronDown, Search, X, GripVertical, FolderOpen, Loader2, Check } from 'lucide-react';
import { usePopover, PopoverPanel } from './Popover';
import { GRID_SIZES, gridLabel, isOnline } from '../utils';

const POPUP = 'flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-[#0f172a]';
export const TOOL_BTN = 'inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-100 p-2 text-xs font-semibold text-slate-700 transition-all hover:bg-slate-200 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 dark:hover:text-white';

/** Số camera trực tuyến / ngoại tuyến / tổng */
export function StatusCounts({ cameras }) {
  const on = cameras.filter(isOnline).length;
  return (
    <div className="flex items-center gap-1.5 text-xs font-semibold tabular-nums" title={`${on} trực tuyến · ${cameras.length - on} ngoại tuyến`}>
      <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-md border border-emerald-200 bg-emerald-50 px-1.5 font-bold text-emerald-600 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-400">{on}</span>
      <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-md border border-rose-200 bg-rose-50 px-1.5 font-bold text-rose-600 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-400">{cameras.length - on}</span>
      <span className="text-slate-500 dark:text-slate-400">/ {cameras.length}</span>
    </div>
  );
}

/** Ô chọn Địa điểm / Khu vực / Phân khu */
export function FilterSelect({ value, onChange, allLabel, options, label }) {
  return (
    <div className="relative flex min-w-[130px] max-w-[190px] items-center">
      <select value={value} onChange={(e) => onChange(e.target.value)} aria-label={label}
        className="h-9 w-full cursor-pointer appearance-none truncate rounded-lg border border-slate-200 bg-white pl-3 pr-8 text-xs font-semibold text-slate-700 outline-none transition-colors hover:border-slate-300 focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200">
        <option value="all">{allLabel}</option>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      <ChevronDown size={14} className="pointer-events-none absolute right-2.5 text-slate-500" />
    </div>
  );
}

/** Nút "Chọn Camera n/N" và danh sách camera để đưa vào lưới (bản gốc: PtzPad → camera-selector) */
export function CameraSelector({ cameras, selectedIds, gridSize, onToggle, onSelectAll, onClearAll }) {
  const pop = usePopover(340);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('all');
  const counts = { all: cameras.length, online: cameras.filter(isOnline).length, offline: cameras.filter((c) => !isOnline(c)).length };
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return cameras.filter((c) => (status === 'online' ? isOnline(c) : status === 'offline' ? !isOnline(c) : true)
      && (!s || `${c.name} ${c.code} ${c.area_name ?? ''} ${c.zone_name ?? ''}`.toLowerCase().includes(s)));
  }, [cameras, q, status]);

  return (
    <div className="relative">
      <button ref={pop.triggerRef} type="button" onClick={() => pop.setOpen((o) => !o)} title="Chọn hoặc kéo thả camera vào khung ô giám sát"
        className="box-border inline-flex min-h-9 shrink-0 select-none items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-100 p-2 px-3 text-xs font-semibold text-slate-700 outline-none transition-all hover:bg-slate-200 hover:text-slate-900 active:scale-95 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
        <Camera size={16} className="text-blue-600" />
        <span>Chọn Camera</span>
        <span className="min-w-5 rounded-full bg-blue-100 px-1.5 py-0.5 text-center text-[10px] font-bold text-blue-700">{selectedIds.size}/{gridSize}</span>
        <ChevronDown size={14} className={clsx('transition-transform duration-200', pop.open && 'rotate-180')} />
      </button>
      <PopoverPanel pop={pop} className={POPUP}>
        <div className="flex shrink-0 flex-col gap-2 border-b border-slate-200 bg-slate-50 p-2.5 px-3 dark:border-slate-800 dark:bg-slate-900/80">
          <div className="flex min-w-0 items-center justify-between gap-2">
            <span className="truncate text-xs font-bold text-slate-800 dark:text-slate-200">Danh sách camera</span>
            <div className="flex shrink-0 items-center gap-1.5 whitespace-nowrap text-[11px]">
              <button type="button" disabled={!list.length} onClick={() => onSelectAll(list.map((c) => c.id))} className="cursor-pointer font-semibold text-blue-600 hover:text-blue-700 hover:underline disabled:pointer-events-none disabled:opacity-40 dark:text-blue-400">Chọn tất cả</button>
              <span className="text-slate-400">|</span>
              <button type="button" onClick={onClearAll} className="cursor-pointer font-normal text-slate-400 hover:text-red-600 hover:underline">Bỏ chọn</button>
            </div>
          </div>
          <div className="relative flex items-center">
            <Search size={14} className="pointer-events-none absolute left-2.5 text-slate-400" />
            <input type="text" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm camera..." autoFocus
              className="h-8 w-full rounded-lg border border-slate-200 bg-white pl-8 pr-7 text-xs text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100 dark:border-slate-800 dark:bg-[#0f172a] dark:text-slate-100 dark:focus:ring-blue-900/30" />
            {q && <button type="button" onClick={() => setQ('')} className="absolute right-2 cursor-pointer text-slate-400 hover:text-slate-600" aria-label="Xóa"><X size={13} /></button>}
          </div>
          <div className="grid grid-cols-3 gap-1 rounded-lg border border-slate-200/70 bg-slate-100 p-0.5 dark:border-slate-700/70 dark:bg-slate-800/80">
            {[{ v: 'all', l: 'Tất cả' }, { v: 'online', l: 'Trực tuyến', dot: 'bg-emerald-500' }, { v: 'offline', l: 'Ngoại tuyến', dot: 'bg-slate-400' }].map((o) => (
              <button key={o.v} type="button" aria-pressed={status === o.v} onClick={() => setStatus(o.v)}
                className={clsx('inline-flex h-7 cursor-pointer items-center justify-center gap-1 truncate rounded-md px-1.5 text-[11px] font-semibold transition-all',
                  status === o.v ? 'bg-white text-blue-600 shadow-sm ring-1 ring-slate-200/80 dark:bg-slate-900 dark:text-blue-400 dark:ring-slate-700' : 'text-slate-600 hover:text-slate-900 dark:text-slate-400')}>
                {o.dot && <span className={clsx('h-1.5 w-1.5 shrink-0 rounded-full', o.dot)} />}
                <span className="truncate">{o.l}</span><span className="text-[10px] tabular-nums opacity-75">({counts[o.v]})</span>
              </button>
            ))}
          </div>
        </div>
        <div className="max-h-[300px] flex-1 divide-y divide-slate-100 overflow-y-auto bg-white p-1.5 dark:divide-slate-800/50 dark:bg-[#0f172a]">
          {list.length ? list.map((c) => {
            const sel = selectedIds.has(c.id);
            return (
              <div key={c.id} onClick={() => onToggle(c.id)} title="Kéo thả hoặc nhấp để chọn camera"
                className={clsx('group flex cursor-pointer select-none items-center gap-2 rounded-lg p-2 px-2.5 text-xs transition-all',
                  sel ? 'bg-blue-50 font-semibold text-blue-900 dark:bg-blue-950/60 dark:text-blue-300' : 'text-slate-700 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-200 dark:hover:bg-slate-800')}>
                <GripVertical size={14} className="shrink-0 text-ink-soft" />
                <span className={clsx('h-2 w-2 shrink-0 rounded-full', isOnline(c) ? 'bg-emerald-500' : 'bg-slate-400')} />
                <span className="min-w-0 flex-1 truncate">{c.name || c.code}</span>
                {sel && <Check size={14} className="shrink-0 text-blue-600" />}
              </div>
            );
          }) : <div className="p-4 text-center text-xs italic text-ink-soft">Không có camera</div>}
        </div>
      </PopoverPanel>
    </div>
  );
}

/** Chọn số ô lưới ("4 ô") */
export function GridSizeSelect({ value, onChange }) {
  const pop = usePopover(150);
  return (
    <div className="relative">
      <button ref={pop.triggerRef} type="button" onClick={() => pop.setOpen((o) => !o)} aria-haspopup="listbox" aria-expanded={pop.open}
        className="inline-flex h-9 min-w-[72px] cursor-pointer items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-800 transition-colors hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100">
        <span>{value} ô</span><ChevronDown size={14} className={clsx('text-slate-500 transition-transform', pop.open && 'rotate-180')} />
      </button>
      <PopoverPanel pop={pop} className={clsx(POPUP, 'p-1')}>
        {GRID_SIZES.map((n) => (
          <button key={n} type="button" onClick={() => { onChange(n); pop.setOpen(false); }}
            className={clsx('flex items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs transition-colors',
              n === value ? 'bg-blue-50 font-semibold text-blue-600 dark:bg-blue-950/60 dark:text-blue-400' : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800')}>
            <span>{n} ô</span><span className="text-[10px] text-slate-400">{gridLabel(n)}</span>
          </button>
        ))}
      </PopoverPanel>
    </div>
  );
}

/** Danh sách bố cục đã lưu (GET /layouts) — bản gốc: LayoutSelector */
export function LayoutSelector({ layouts, loading, activeId, onApply }) {
  const pop = usePopover(280);
  const [q, setQ] = useState('');
  const list = layouts.filter((l) => !q.trim() || `${l.name} ${l.group_name ?? ''}`.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <div className="relative">
      <button ref={pop.triggerRef} type="button" onClick={() => pop.setOpen((o) => !o)} aria-expanded={pop.open} aria-haspopup="listbox"
        className={clsx('box-border inline-flex min-h-9 shrink-0 select-none items-center justify-center gap-1.5 rounded-lg border p-2 px-3 text-xs font-semibold outline-none transition-all',
          pop.open ? 'border-indigo-200 bg-indigo-50 text-indigo-600' : 'border-slate-200 bg-slate-100 text-slate-700 hover:border-slate-300 hover:bg-slate-200 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200')}>
        <FolderOpen size={18} /><span>Bố cục</span><ChevronDown size={14} />
      </button>
      <PopoverPanel pop={pop} className={POPUP}>
        <div className="relative border-b border-slate-200 dark:border-slate-800">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input type="text" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm bố cục..." autoFocus
            className="w-full border-0 bg-white p-2.5 pl-9 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none dark:bg-[#0f172a] dark:text-slate-100" />
        </div>
        <div className="max-h-[260px] overflow-y-auto bg-white p-1.5 dark:bg-[#0f172a]">
          {loading ? (
            <div className="flex items-center justify-center gap-2 p-4 text-xs text-slate-500"><Loader2 size={16} className="animate-spin" /><span>Đang tải...</span></div>
          ) : list.length ? list.map((l) => (
            <div key={l.id} onClick={() => { onApply(l); pop.setOpen(false); }}
              className={clsx('flex cursor-pointer items-center justify-between gap-2.5 rounded-lg p-2 px-2.5 text-xs transition-all',
                activeId === l.id ? 'bg-blue-50 font-semibold text-blue-600 dark:bg-blue-950/60 dark:text-blue-400' : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-200 dark:hover:bg-slate-800')}>
              <span className="min-w-0 flex-1 truncate font-bold">{l.name}{l.is_default && <span className="ml-1.5 text-[10px] font-semibold text-amber-500">★</span>}</span>
              <span className="shrink-0 rounded-full bg-slate-100 p-0.5 px-1.5 text-[10px] text-ink-soft dark:bg-slate-800">{gridLabel(l.grid_size)}</span>
            </div>
          )) : <div className="p-4 text-center text-xs italic text-ink-soft">Không tìm thấy bố cục</div>}
        </div>
      </PopoverPanel>
    </div>
  );
}
