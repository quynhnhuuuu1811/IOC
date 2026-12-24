import { useMemo, useState } from 'react';
import { Building2, Camera, Check, List, ListTree, MapPin, Minus, Search, Video, X } from 'lucide-react';
import clsx from 'clsx';
import { CAMERA_STATUS } from '../data/mockData';
import { fold } from '../data/sheetTable';
import { FOCUS, KIND_ICON } from './parts';

const DOT = { online: 'bg-emerald-500', offline: 'bg-rose-500' };
const INK = { online: 'text-emerald-700 dark:text-emerald-300', offline: 'text-rose-700 dark:text-rose-300' };
const AREA_TONE = { phong: 'text-slate-600 dark:text-slate-300', san: 'text-teal-600 dark:text-teal-300', xe: 'text-purple-600 dark:text-purple-300' };
const NONE = 'none';
const VIEWS = [['tree', 'Xem dạng cây', ListTree], ['list', 'Xem dạng danh sách', List]];
const FILTERS = [['', 'Tất cả', () => true], ['online', 'Trực tuyến', (c) => c.status === 'online'], ['offline', 'Mất kết nối', (c) => c.status !== 'online']];

/** Ô tích, mixed: chỉ một phần của nhóm đang được chọn */
function Tick({ checked, mixed = false, label, onChange }) {
  const Icon = mixed ? Minus : Check;
  return (
    <span className="relative grid h-6 w-6 shrink-0 place-items-center">
      <input type="checkbox" ref={(el) => { if (el) el.indeterminate = mixed; }} checked={checked} onChange={(e) => onChange(e.target.checked)} aria-label={label} className="peer absolute inset-0 z-[1] cursor-pointer opacity-0" />
      <span className={clsx('grid h-4 w-4 place-items-center rounded border transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-[#0284c7] peer-focus-visible:ring-offset-1', checked || mixed ? 'border-[#0284c7] bg-[#0284c7] text-white' : 'border-slate-300 bg-white peer-hover:border-[#0284c7] dark:border-slate-600 dark:bg-ioc-panel')}>{(checked || mixed) && <Icon size={11} strokeWidth={3} aria-hidden />}</span>
    </span>
  );
}

/** Một camera: đồng bộ mật độ & đường nối cây với CameraTree bên Demo ATIN HCM */
function CameraRow({ row: { camera, area, center }, shown, detailed, inTree, last, onPick, onCheck }) {
  const online = camera.status === 'online';
  const sub = !online
    ? (detailed ? `Mất kết nối · ${area ? `${area.name}, ${center.name}` : 'Chưa gán khu vực'}` : 'Mất kết nối')
    : detailed ? (area ? `${area.name}, ${center.name}` : 'Chưa gán khu vực') : '';
  return (
    <div draggable onDragStart={(e) => e.dataTransfer.setData('text/plain', camera.id)}
      className={clsx('group relative flex min-w-0 cursor-grab select-none items-center gap-1.5 overflow-hidden rounded-r-lg py-1.5 pr-2 text-xs transition-colors active:cursor-grabbing',
        inTree ? 'pl-3.5' : 'rounded-lg pl-1.5',
        shown ? 'bg-sky-50/90 font-semibold text-slate-900 dark:bg-sky-950/40 dark:text-white' : 'font-medium text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800/50')}>
      {inTree && (
        <>
          <span aria-hidden className={clsx('pointer-events-none absolute left-0 top-0 w-px bg-slate-200 dark:bg-slate-700', last ? 'h-1/2' : 'bottom-0')} />
          <span aria-hidden className="pointer-events-none absolute left-0 top-1/2 h-px w-2.5 bg-slate-200 dark:bg-slate-700" />
        </>
      )}
      <Tick checked={shown} onChange={(on) => onCheck([camera.id], on)} label={`Hiện ${camera.id}, ${camera.name} trên màn hình`} />
      <Video size={13} className={clsx('pointer-events-none shrink-0', shown ? 'text-[#0284c7] dark:text-sky-400' : 'text-slate-400 dark:text-slate-500')} aria-hidden />
      <button type="button" onClick={() => onPick(camera.id)} title={`${camera.id}, ${camera.name}${sub ? ` — ${sub}` : ''}`} className={clsx(FOCUS, 'flex min-w-0 flex-1 cursor-[inherit] flex-col rounded text-left')}>
        <span className="block truncate leading-tight"><span className="font-mono font-semibold">{camera.id}</span>, {camera.name.toLowerCase()}</span>
        {sub && <span className={clsx('mt-0.5 block truncate text-[10px] font-medium leading-tight', !online ? INK.offline : 'text-slate-500 dark:text-slate-400')}>{sub}</span>}
      </button>
      <span className="grid w-4 shrink-0 place-items-center" title={CAMERA_STATUS[camera.status]}><span className={clsx('h-2 w-2 rounded-full', DOT[camera.status])} /></span>
    </div>
  );
}

/** Cơ sở hoặc khu vực: đồng bộ 1:1 kiểu node cây của Demo ATIN HCM */
function Branch({ icon: Icon, iconClass, label, root, depth = 0, items, shown, full, open, onToggle, onCheck, children }) {
  const ids = items.map((r) => r.camera.id);
  const on = ids.filter((id) => shown.has(id)).length;
  const online = items.filter((r) => r.camera.status === 'online').length;
  const offline = items.length - online;
  return (
    <li className="flex w-full min-w-0 flex-col">
      <div className="grid w-full min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center overflow-hidden transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50">
        <button type="button" onClick={onToggle} aria-expanded={open} style={{ paddingLeft: `${8 + depth * 10}px` }}
          className={clsx(FOCUS, 'flex w-full min-w-0 cursor-pointer items-start gap-1 overflow-hidden py-2 pr-0.5 text-left')}>
          <span aria-hidden className={clsx('mt-0.5 flex w-2.5 shrink-0 items-center justify-center text-[10px] text-slate-600 transition-transform duration-200 dark:text-slate-300', open ? 'rotate-0' : '-rotate-90')}>▼</span>
          <Icon size={13} className={clsx('mt-0.5 shrink-0', iconClass)} aria-hidden />
          <span className="flex min-w-0 flex-1 flex-col gap-0.5 overflow-hidden">
            <span className={clsx('block w-full min-w-0 whitespace-normal break-words leading-snug',
              root ? 'text-xs font-extrabold uppercase tracking-wide text-slate-800 dark:text-slate-100' : 'text-xs font-bold text-slate-700 dark:text-slate-200')}>
              {label} <span className="font-mono tabular-nums">({items.length})</span>
            </span>
            <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] font-semibold tabular-nums leading-tight">
              {online > 0 && <span className={clsx('inline-flex items-center gap-1', INK.online)}><span aria-hidden className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />{online} Trực tuyến</span>}
              {offline > 0 && <span className={clsx('inline-flex items-center gap-1', INK.offline)}><span aria-hidden className="h-1.5 w-1.5 shrink-0 rounded-full bg-rose-500" />{offline} Mất kết nối</span>}
            </span>
          </span>
        </button>
        <div className="mr-1.5 flex shrink-0 items-center justify-center">
          <Tick checked={ids.length > 0 && on === ids.length} mixed={on > 0 && on < ids.length} onChange={(value) => onCheck(ids, value && !(on > 0 && full))} label={`Chọn tất cả camera của ${label}`} />
        </div>
      </div>
      {open && <ul className="m-0 flex min-w-0 list-none flex-col p-0">{children}</ul>}
    </li>
  );
}

/** Danh sách camera cột trái — kích thước & font đồng bộ 1:1 CameraTree của Demo ATIN HCM */
export function CameraPicker({ collapsed = false, rows, scope, shown, message, grow, full, onPick, onCheck, className }) {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [view, setView] = useState('tree');
  const [opened, setOpened] = useState(() => new Set(rows.filter((r) => r.center?.id === rows.find((x) => x.center)?.center.id).flatMap((r) => [r.center.id, r.area.id])));

  const words = fold(query);
  const matched = useMemo(() => rows.filter(({ camera, area, center }) => !words || fold(`${camera.id} ${camera.name} ${area?.name ?? 'Chưa gán khu vực'} ${center?.name ?? ''}`).includes(words)), [rows, words]);
  const found = useMemo(() => { const [, , test] = FILTERS.find(([key]) => key === status); return matched.filter((r) => test(r.camera)); }, [matched, status]);
  const groups = useMemo(() => {
    const byCenter = new Map();
    found.forEach((row) => {
      const id = row.center?.id ?? NONE;
      if (!byCenter.has(id)) byCenter.set(id, { id, center: row.center, items: [], areas: new Map() });
      const group = byCenter.get(id);
      group.items.push(row);
      group.areas.set(row.area?.id, [...(group.areas.get(row.area?.id) ?? []), row]);
    });
    return [...byCenter.values()].sort((a, b) => (a.id === NONE) - (b.id === NONE) || a.id.localeCompare(b.id, 'vi', { numeric: true }));
  }, [found]);
  const branches = groups.flatMap((g) => [g.id, ...(g.center ? g.areas.keys() : [])]);
  const isOpen = (id) => Boolean(words) || opened.has(id);
  const toggle = (id) => setOpened((set) => { const next = new Set(set); if (!next.delete(id)) next.add(id); return next; });
  const openAll = () => setOpened(new Set(rows.flatMap((r) => [r.center?.id ?? NONE, r.area?.id])));
  const [seen, setSeen] = useState(scope);
  if (seen !== scope) { setSeen(scope); if (scope) openAll(); }
  const allOpen = branches.length > 0 && branches.every(isOpen);
  const allClosed = branches.length > 0 && branches.every((id) => !isOpen(id));

  const renderCameras = (items, { detailed = false, inTree = false, depth = 0 } = {}) => (
    <div style={inTree ? { paddingLeft: `${12 + depth * 10}px` } : undefined} className={clsx('flex min-w-0 flex-col', inTree ? 'pb-1.5 pr-1' : 'gap-0.5 p-1.5')}>
      {items.map((row, idx) => (
        <CameraRow key={row.camera.id} row={row} detailed={detailed} inTree={inTree} last={idx === items.length - 1} shown={shown.has(row.camera.id)} onPick={onPick} onCheck={onCheck} />
      ))}
    </div>
  );

  return (
    <aside aria-hidden={collapsed} aria-label="Danh sách camera"
      className={clsx('z-10 flex h-full max-h-full min-h-0 shrink-0 select-none flex-col overflow-hidden border-slate-200/80 bg-white transition-[width,opacity,transform] duration-200 dark:border-ioc-border dark:bg-ioc-panel',
        collapsed ? 'pointer-events-none w-0 -translate-x-4 border-r-0 opacity-0' : 'w-full translate-x-0 opacity-100 xl:w-[280px] xl:border-r', className)}>
      <div className="flex h-full max-h-full min-h-0 w-full shrink-0 flex-col xl:w-[280px] xl:min-w-[280px]">
        <div className="shrink-0 border-b border-slate-200/80 p-2.5 dark:border-ioc-border">
          <div className="flex items-center gap-1.5">
            <div className="relative flex min-w-0 flex-1 items-center">
              <input type="text" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Tìm camera, khu vực..."
                className="h-8 w-full rounded-lg border border-slate-200 bg-slate-50 pl-2.5 pr-7 text-xs text-slate-800 outline-none transition-colors placeholder:text-slate-400 focus:border-[#0284c7] focus:bg-white dark:border-slate-700/80 dark:bg-slate-800/70 dark:text-ioc-text dark:focus:bg-slate-800" />
              {query
                ? <button type="button" onClick={() => setQuery('')} className="absolute right-2 cursor-pointer text-slate-400 hover:text-slate-700 dark:hover:text-slate-200" aria-label="Xóa"><X size={13} /></button>
                : <Search size={13} className="pointer-events-none absolute right-2 text-slate-400" />}
            </div>
            <div className="flex shrink-0 rounded-lg border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-800/70" role="group" aria-label="Cách xem danh sách">
              {VIEWS.map(([key, label, Icon]) => (
                <button key={key} type="button" onClick={() => setView(key)} aria-pressed={view === key} aria-label={label} title={label}
                  className={clsx(FOCUS, 'grid h-[26px] w-[26px] cursor-pointer place-items-center rounded-md transition-colors', view === key ? 'bg-white text-[#0284c7] shadow-2xs dark:bg-slate-900 dark:text-sky-400' : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200')}>
                  <Icon size={14} aria-hidden />
                </button>
              ))}
            </div>
          </div>
          <div role="group" aria-label="Lọc theo trạng thái" className="mt-2 flex gap-0.5 rounded-lg border border-slate-200/70 bg-slate-100 p-0.5 dark:border-slate-700/70 dark:bg-slate-800/80">
            {FILTERS.map(([key, label, test]) => {
              const items = matched.filter((r) => test(r.camera));
              return (
                <button key={key} type="button" onClick={() => { setStatus(key); if (key) openAll(); }} aria-pressed={status === key}
                  className={clsx(FOCUS, 'inline-flex h-7 min-w-0 flex-auto cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-md px-1 text-[10px] font-semibold transition-all',
                    status === key ? 'bg-white text-sky-700 shadow-2xs ring-1 ring-slate-200/80 dark:bg-slate-900 dark:text-sky-400 dark:ring-slate-700' : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200')}>
                  {key && <span className={clsx('h-1.5 w-1.5 shrink-0 rounded-full', DOT[key])} aria-hidden />}
                  <span>{label}</span>
                  <span className="text-[9.5px] tabular-nums opacity-75">({items.length})</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex shrink-0 items-center justify-between gap-1 border-b border-slate-200/80 bg-slate-50/90 px-2.5 py-1.5 dark:border-ioc-border dark:bg-ioc-panel2">
          <h2 className="m-0 truncate text-[10px] font-bold uppercase tracking-wide text-slate-600 dark:text-slate-300">Danh sách camera ({found.length})</h2>
          {view === 'tree' && !words && branches.length > 0 && (
            <div className="flex shrink-0 items-center gap-0.5">
              <button type="button" onClick={openAll} disabled={allOpen} className={clsx(FOCUS, 'cursor-pointer rounded px-1 py-0.5 text-[10px] font-semibold text-sky-700 transition-colors hover:bg-sky-50 disabled:pointer-events-none disabled:opacity-40 dark:text-sky-400 dark:hover:bg-sky-950/50')}>Mở hết</button>
              <span className="text-[10px] text-slate-300 dark:text-slate-700" aria-hidden>|</span>
              <button type="button" onClick={() => setOpened(new Set())} disabled={allClosed} className={clsx(FOCUS, 'cursor-pointer rounded px-1 py-0.5 text-[10px] font-semibold text-slate-600 transition-colors hover:bg-slate-200/70 disabled:pointer-events-none disabled:opacity-40 dark:text-slate-400 dark:hover:bg-slate-800')}>Thu gọn</button>
            </div>
          )}
        </div>

        <p role="status" className={message ? 'border-b border-amber-200 bg-amber-50 px-3 py-1.5 text-xs text-amber-800 dark:border-amber-800/50 dark:bg-amber-950/40 dark:text-amber-200' : 'sr-only'}>
          {message}{grow && <button type="button" onClick={grow.onClick} className={clsx(FOCUS, 'ml-1.5 cursor-pointer rounded font-semibold underline')}>{grow.label}</button>}
        </p>

        <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain [scrollbar-width:thin] max-xl:max-h-[380px]">
          {!found.length ? (
            <p className="p-6 text-center text-xs italic text-slate-500 dark:text-ioc-muted">Không có camera nào khớp.</p>
          ) : view === 'list' ? (
            renderCameras(found, { detailed: true })
          ) : (
            <ul className="m-0 flex list-none flex-col divide-y divide-slate-100 p-0 dark:divide-ioc-border">
              {groups.map((g) => (
                <Branch key={g.id} icon={g.center ? Building2 : Camera} iconClass="text-[#0284c7] dark:text-sky-400" root depth={0}
                  label={g.center?.name ?? 'Chưa gán khu vực'} items={g.items} {...{ shown, full, onCheck }} open={isOpen(g.id)} onToggle={() => toggle(g.id)}>
                  {!g.center ? renderCameras(found.filter((r) => !r.center), { inTree: true, depth: 0 }) : [...g.areas.values()].map((items) => {
                    const { area } = items[0];
                    return (
                      <Branch key={area.id} icon={KIND_ICON[area.kind] ?? MapPin} iconClass={AREA_TONE[area.kind] ?? AREA_TONE.phong} depth={1}
                        label={area.name} items={items} {...{ shown, full, onCheck }} open={isOpen(area.id)} onToggle={() => toggle(area.id)}>
                        {renderCameras(items, { inTree: true, depth: 1 })}
                      </Branch>
                    );
                  })}
                </Branch>
              ))}
            </ul>
          )}
        </div>
      </div>
    </aside>
  );
}
