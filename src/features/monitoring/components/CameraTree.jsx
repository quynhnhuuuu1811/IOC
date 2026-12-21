import { useMemo, useState } from 'react';
import clsx from 'clsx';
import { Search, X, Building2, MapPin, Layers, Video } from 'lucide-react';
import { buildTree, isOnline, offlineSubtitle } from '../utils';

const CHECKBOX = 'h-4 w-4 shrink-0 cursor-pointer rounded border-slate-400 accent-blue-600 dark:border-slate-500 disabled:cursor-not-allowed disabled:opacity-40';
const LEVEL_ICON = { site: Building2, area: MapPin, zone: Layers };
const LEVEL_TONE = { site: 'text-blue-600 dark:text-blue-400', area: 'text-emerald-600 dark:text-emerald-400', zone: 'text-amber-600 dark:text-amber-400' };
const LABEL_TONE = [
  'text-xs font-extrabold uppercase tracking-wide text-slate-800 dark:text-slate-100',
  'text-xs font-bold text-slate-700 dark:text-slate-200',
  'text-xs font-semibold text-slate-600 dark:text-slate-300',
];

/** Cột trái: danh sách camera theo cây tổ chức (bản gốc: LiveMonitoring → monitoring-left-camera-sidebar). */
export function CameraTree({ collapsed, cameras, hierarchy, selectedIds, onToggle, onToggleGroup, onOpen }) {
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('all');
  const [closed, setClosed] = useState({});

  const counts = useMemo(() => ({ all: cameras.length, online: cameras.filter(isOnline).length, offline: cameras.filter((c) => !isOnline(c)).length }), [cameras]);
  const visible = useMemo(() => {
    const s = q.trim().toLowerCase();
    return cameras.filter((c) => (status === 'online' ? isOnline(c) : status === 'offline' ? !isOnline(c) : true)
      && (!s || [c.name, c.code, c.area_name, c.zone_name, c.site_name].some((v) => String(v ?? '').toLowerCase().includes(s))));
  }, [cameras, q, status]);
  const { nodes, branchKeys } = useMemo(() => buildTree(hierarchy, visible), [hierarchy, visible]);
  const allOpen = branchKeys.every((k) => !closed[k]);
  const allClosed = branchKeys.length > 0 && branchKeys.every((k) => closed[k]);

  const renderCamera = (c, i, n) => {
    const sel = selectedIds.has(c.id);
    const on = isOnline(c);
    const sub = offlineSubtitle(c);
    const dot = on ? 'bg-emerald-500' : String(c.status).toUpperCase() === 'MAINTENANCE' ? 'bg-amber-500' : 'bg-slate-400';
    return (
      <div key={c.id} title={sub ? `${c.name || c.code} — ${sub}` : c.name || c.code}
        onClick={(e) => { if (e.detail <= 1) onToggle(c.id); }} onDoubleClick={() => onOpen(c)}
        className={clsx('group relative flex min-w-0 cursor-pointer select-none items-center gap-1.5 overflow-hidden rounded-r-lg py-1.5 pl-3.5 pr-2 text-xs transition-colors',
          sel ? 'bg-blue-50/80 font-semibold text-slate-900 dark:bg-blue-950/40 dark:text-white' : 'font-medium text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800/50')}>
        <span aria-hidden className={clsx('pointer-events-none absolute left-0 top-0 w-px bg-slate-200 dark:bg-slate-700', i === n - 1 ? 'h-1/2' : 'bottom-0')} />
        <span aria-hidden className="pointer-events-none absolute left-0 top-1/2 h-px w-2.5 bg-slate-200 dark:bg-slate-700" />
        <input type="checkbox" checked={sel} onClick={(e) => e.stopPropagation()} onChange={() => onToggle(c.id)} className={CHECKBOX} aria-label={c.name || c.code} />
        <Video size={14} className={clsx('pointer-events-none shrink-0', sel ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400 dark:text-slate-500')} />
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="block truncate leading-tight">{c.name || c.code}</span>
          {sub && <span className="mt-0.5 block truncate text-[10px] font-medium tabular-nums leading-tight text-slate-500 dark:text-slate-400">{sub}</span>}
        </div>
        <span className={clsx('pointer-events-none h-2 w-2 shrink-0 rounded-full', dot)} />
      </div>
    );
  };

  const renderNode = (g, depth = 0) => {
    const open = !closed[g.key];
    const Icon = LEVEL_ICON[g.level];
    const ids = g.all.map((c) => c.id);
    const nSel = ids.filter((id) => selectedIds.has(id)).length;
    const all = ids.length > 0 && nSel === ids.length;
    const title = all ? `Bỏ chọn tất cả ${ids.length} camera khỏi bố cục` : `Chọn tất cả ${ids.length} camera vào bố cục`;
    return (
      <div key={g.key} className="flex w-full min-w-0 flex-col">
        <div className="grid w-full min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center overflow-hidden transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50">
          <button type="button" aria-expanded={open} onClick={() => setClosed((s) => ({ ...s, [g.key]: !s[g.key] }))}
            style={{ paddingLeft: `${8 + depth * 10}px` }} className="flex w-full min-w-0 cursor-pointer items-start gap-1 overflow-hidden py-2 pr-0.5 text-left">
            <span aria-hidden className={clsx('mt-0.5 flex w-2.5 shrink-0 items-center justify-center text-[10px] text-slate-600 transition-transform duration-200 dark:text-slate-300', open ? 'rotate-0' : '-rotate-90')}>▼</span>
            {Icon && <Icon size={13} className={clsx('mt-0.5 shrink-0', LEVEL_TONE[g.level])} />}
            <div className="flex min-w-0 flex-1 flex-col gap-0.5 overflow-hidden">
              <span className={clsx('block w-full min-w-0 whitespace-normal break-words leading-snug', LABEL_TONE[Math.min(depth, 2)], g.level === 'unassigned' && 'uppercase')}>{g.label} ({g.total})</span>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] font-semibold tabular-nums leading-tight">
                <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400"><span aria-hidden className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />{g.online} Trực tuyến</span>
                <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400"><span aria-hidden className="h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400" />{g.offline} Ngoại tuyến</span>
              </div>
            </div>
          </button>
          <label title={title} onClick={(e) => e.stopPropagation()} className="mr-1 flex h-7 w-6 shrink-0 cursor-pointer items-center justify-center rounded transition-colors hover:bg-blue-50 dark:hover:bg-blue-950/60">
            <input type="checkbox" checked={all} ref={(el) => { if (el) el.indeterminate = nSel > 0 && !all; }}
              onChange={() => onToggleGroup(ids, !all)} aria-label={`${g.label}: ${title}`} className={CHECKBOX} />
          </label>
        </div>
        {open && (
          <div className="flex min-w-0 flex-col">
            {g.children.map((ch) => renderNode(ch, depth + 1))}
            {g.cameras.length > 0 && (
              <div style={{ paddingLeft: `${12 + depth * 10}px` }} className="flex min-w-0 flex-col pb-2 pr-1">
                {g.cameras.map((c, i) => renderCamera(c, i, g.cameras.length))}
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <aside aria-hidden={collapsed}
      className={clsx('z-10 flex h-full max-h-full min-h-0 shrink-0 select-none flex-col overflow-hidden border-line bg-bg-card transition-[width,opacity,transform] duration-300',
        collapsed ? 'pointer-events-none w-0 -translate-x-4 border-r-0 opacity-0' : 'w-64 translate-x-0 border-r opacity-100 sm:w-72')}>
      <div className="flex h-full max-h-full min-h-0 w-64 min-w-[16rem] shrink-0 flex-col sm:w-72 sm:min-w-[18rem]">
        <div className="shrink-0 border-b border-line p-2.5">
          <div className="relative flex items-center">
            <input type="text" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm camera..."
              className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-3 pr-8 text-xs text-ink outline-none transition-colors placeholder:text-ink-mute focus:border-blue-500 focus:bg-white dark:border-slate-700/80 dark:bg-slate-800/70 dark:focus:bg-slate-800" />
            {q ? <button type="button" onClick={() => setQ('')} className="absolute right-2.5 cursor-pointer text-ink-mute hover:text-ink" aria-label="Xóa"><X size={13} /></button>
              : <Search size={14} className="pointer-events-none absolute right-2.5 text-ink-mute" />}
          </div>
          <div className="mt-2 grid grid-cols-3 gap-1 rounded-lg border border-slate-200/70 bg-slate-100 p-0.5 dark:border-slate-700/70 dark:bg-slate-800/80">
            {[{ v: 'all', l: 'Tất cả', n: counts.all }, { v: 'online', l: 'Trực tuyến', n: counts.online, dot: 'bg-emerald-500' }, { v: 'offline', l: 'Ngoại tuyến', n: counts.offline, dot: 'bg-slate-400' }].map((o) => (
              <button key={o.v} type="button" aria-pressed={status === o.v} onClick={() => setStatus(o.v)}
                className={clsx('inline-flex h-7 cursor-pointer items-center justify-center gap-1 truncate rounded-md px-1.5 text-[11px] font-semibold transition-all',
                  status === o.v ? 'bg-white text-blue-600 shadow-sm ring-1 ring-slate-200/80 dark:bg-slate-900 dark:text-blue-400 dark:ring-slate-700' : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200')}>
                {o.dot && <span className={clsx('h-1.5 w-1.5 shrink-0 rounded-full', o.dot)} />}
                <span className="truncate">{o.l}</span>
                <span className="text-[10px] tabular-nums opacity-75">({o.n})</span>
              </button>
            ))}
          </div>
        </div>
        <div className="flex shrink-0 items-center justify-between gap-1.5 border-b border-line bg-bg-muted px-3 py-2">
          <span className="truncate text-[11px] font-bold uppercase tracking-wide text-slate-600 dark:text-slate-300">Danh sách camera ({visible.length})</span>
          {nodes.length > 0 && (
            <div className="flex shrink-0 items-center gap-1">
              <button type="button" onClick={() => setClosed({})} disabled={allOpen} className="cursor-pointer rounded px-1.5 py-0.5 text-[11px] font-semibold text-blue-600 transition-colors hover:bg-blue-50 disabled:pointer-events-none disabled:opacity-40 dark:text-blue-400 dark:hover:bg-blue-950/50">Mở hết</button>
              <span className="text-[10px] text-slate-300 dark:text-slate-700">|</span>
              <button type="button" onClick={() => setClosed(Object.fromEntries(branchKeys.map((k) => [k, true])))} disabled={allClosed} className="cursor-pointer rounded px-1.5 py-0.5 text-[11px] font-semibold text-slate-600 transition-colors hover:bg-slate-200/70 disabled:pointer-events-none disabled:opacity-40 dark:text-slate-400 dark:hover:bg-slate-800">Thu gọn</button>
            </div>
          )}
        </div>
        <div className="min-h-0 flex-1 divide-y divide-line overflow-y-auto overflow-x-hidden overscroll-contain">
          {nodes.length ? nodes.map((g) => renderNode(g, 0)) : <div className="p-6 text-center text-xs italic text-ink-mute">Không tìm thấy camera</div>}
        </div>
      </div>
    </aside>
  );
}
