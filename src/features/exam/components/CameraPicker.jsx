import { useMemo, useState } from 'react';
import { Building2, Camera, Check, ChevronRight, ChevronsDownUp, ChevronsUpDown, List, ListTree, MapPin } from 'lucide-react';
import clsx from 'clsx';
import { SearchInput } from '@/components/ui/Field';
import { CAMERA_STATUS } from '../data/mockData';
import { fold } from '../data/sheetTable';
import { FOCUS, ICON_TONE, KIND_ICON, KIND_TONE, PANEL } from './parts';

const DOT = { online: 'bg-emerald-500', offline: 'bg-red-500', bao_tri: 'bg-amber-500' };
const NONE = 'none';
const VIEWS = [['tree', 'Xem dạng cây', ListTree], ['list', 'Xem dạng danh sách', List]];

function CameraRow({ row: { camera, area, center }, shown, detailed, onPick }) {
  return (
    <button type="button" draggable onDragStart={(e) => e.dataTransfer.setData('text/plain', camera.id)} onClick={() => onPick(camera.id)} aria-label={`${camera.id}, ${camera.name}, ${CAMERA_STATUS[camera.status]}${shown ? ', đang hiện trên màn hình' : ''}`}
      className={clsx(FOCUS, 'flex min-h-[36px] w-full cursor-grab items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-[13px] transition-colors active:cursor-grabbing', shown ? 'bg-brand/10 text-brand-primary dark:text-ioc-accent' : 'text-ink hover:bg-bg-muted')}>
      <span className={clsx('h-2 w-2 shrink-0 rounded-full', DOT[camera.status])} title={CAMERA_STATUS[camera.status]} />
      <span className="min-w-0 flex-1">
        <span className="block truncate"><b className="font-semibold">{camera.id}</b>, {camera.name.toLowerCase()}</span>
        {detailed && <span className="block truncate text-[12px] text-ink-soft">{area ? `${area.name}, ${center.name}` : 'Chưa gán khu vực'}</span>}
      </span>
      {shown && <Check size={16} className="shrink-0" aria-hidden />}
    </button>
  );
}

function Branch({ icon: Icon, tone, label, count, open, onToggle, children }) {
  return (
    <li>
      <button type="button" onClick={onToggle} aria-expanded={open} className={clsx(FOCUS, 'flex min-h-[40px] w-full items-center gap-2 rounded-lg px-1.5 py-1 text-left hover:bg-bg-muted')}>
        <ChevronRight size={16} className={clsx('shrink-0 text-ink-soft transition-transform motion-reduce:transition-none', open && 'rotate-90')} aria-hidden />
        <span className={clsx('grid h-7 w-7 shrink-0 place-items-center rounded-md', ICON_TONE[tone])}><Icon size={15} aria-hidden /></span>
        <span className="min-w-0 flex-1 truncate text-[13.5px] font-medium text-ink">{label}</span>
        <span className="shrink-0 rounded-full bg-bg-muted px-2 py-0.5 text-[12px] tabular-nums text-ink-soft" title={`${count} camera`}>{count}</span>
      </button>
      {open && <ul className="ml-[13px] border-l border-line-strong pl-2.5">{children}</ul>}
    </li>
  );
}

/** Danh sách camera để đưa lên màn giám sát. rows: [{ camera, area, center }], shown: mã các camera đang hiện. */
export function CameraPicker({ rows, shown, message, onPick, className }) {
  const [query, setQuery] = useState('');
  const [view, setView] = useState('tree');
  const [opened, setOpened] = useState(() => new Set(rows.filter((r) => r.center?.id === rows.find((x) => x.center)?.center.id).flatMap((r) => [r.center.id, r.area.id])));

  const words = fold(query);
  const found = useMemo(() => rows.filter(({ camera, area, center }) => !words || fold(`${camera.id} ${camera.name} ${area?.name ?? 'Chưa gán khu vực'} ${center?.name ?? ''}`).includes(words)), [rows, words]);
  const groups = useMemo(() => {
    const byCenter = new Map();
    found.forEach((row) => {
      const id = row.center?.id ?? NONE;
      if (!byCenter.has(id)) byCenter.set(id, { id, center: row.center, count: 0, areas: new Map() });
      const group = byCenter.get(id);
      group.count += 1;
      group.areas.set(row.area?.id, [...(group.areas.get(row.area?.id) ?? []), row]);
    });
    return [...byCenter.values()].sort((a, b) => (a.id === NONE) - (b.id === NONE) || a.id.localeCompare(b.id, 'vi', { numeric: true }));
  }, [found]);
  const branches = groups.flatMap((g) => [g.id, ...(g.center ? g.areas.keys() : [])]);
  const isOpen = (id) => Boolean(words) || opened.has(id); // đang tìm thì mở hết để thấy kết quả
  const toggle = (id) => setOpened((set) => { const next = new Set(set); if (!next.delete(id)) next.add(id); return next; });
  const allOpen = branches.every(isOpen);
  const list = (items, detailed) => items.map((row) => <li key={row.camera.id}><CameraRow {...{ row, detailed, onPick }} shown={shown.has(row.camera.id)} /></li>);

  return (
    <aside className={clsx(PANEL, 'flex min-h-0 flex-col', className)} aria-label="Danh sách camera">
      <div className="flex items-center gap-2 p-3">
        <SearchInput value={query} onChange={setQuery} placeholder="Tìm camera, khu vực" className="min-w-0 flex-1" />
        <div className="flex shrink-0 rounded-lg border border-line p-0.5" role="group" aria-label="Cách xem danh sách">
          {VIEWS.map(([key, label, Icon]) => <button key={key} type="button" onClick={() => setView(key)} aria-pressed={view === key} aria-label={label} title={label} className={clsx(FOCUS, 'grid h-8 w-8 place-items-center rounded-md', view === key ? 'bg-brand/10 text-brand-primary dark:text-ioc-accent' : 'text-ink-soft hover:text-ink')}><Icon size={17} aria-hidden /></button>)}
        </div>
      </div>
      <div className="flex min-h-[40px] items-center justify-between gap-2 border-y border-line px-3.5">
        <h2 className="text-[14px] font-semibold text-ink">{found.length} camera</h2>
        {view === 'tree' && !words && <button type="button" onClick={() => setOpened(new Set(allOpen ? [] : branches))} className={clsx(FOCUS, 'inline-flex items-center gap-1.5 rounded text-[13px] font-medium text-brand-primary hover:underline dark:text-ioc-accent')}>{allOpen ? <ChevronsDownUp size={15} aria-hidden /> : <ChevronsUpDown size={15} aria-hidden />}{allOpen ? 'Thu gọn' : 'Mở tất cả'}</button>}
      </div>
      <p role="status" className={message ? 'border-b border-line bg-amber-50 px-3.5 py-2.5 text-[13px] text-amber-800 dark:bg-amber-900/40 dark:text-amber-200' : 'sr-only'}>{message}</p>
      <div className="min-h-0 flex-1 overflow-y-auto p-2 max-xl:max-h-[420px]">
        {!found.length && <p className="px-2 py-6 text-center text-[13px] text-ink-soft">Không có camera nào khớp.</p>}
        <ul className="flex flex-col gap-0.5">
          {view === 'list' ? list(found, true) : groups.map((g) => (
            <Branch key={g.id} icon={g.center ? Building2 : Camera} tone="sky" label={g.center?.name ?? 'Chưa gán khu vực'} count={g.count} open={isOpen(g.id)} onToggle={() => toggle(g.id)}>
              {!g.center ? list(found.filter((r) => !r.center)) : [...g.areas.values()].map((items) => {
                const { area } = items[0];
                return <Branch key={area.id} icon={KIND_ICON[area.kind] ?? MapPin} tone={KIND_TONE[area.kind]} label={area.name} count={items.length} open={isOpen(area.id)} onToggle={() => toggle(area.id)}>{list(items)}</Branch>;
              })}
            </Branch>
          ))}
        </ul>
      </div>
    </aside>
  );
}
