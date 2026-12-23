import { useMemo, useState } from 'react';
import { Building2, Camera, Check, ChevronRight, List, ListTree, MapPin, Minus } from 'lucide-react';
import clsx from 'clsx';
import { SearchInput } from '@/components/ui/Field';
import { CAMERA_STATUS } from '../data/mockData';
import { fold } from '../data/sheetTable';
import { FOCUS, ICON_TONE, KIND_ICON, KIND_TONE, PANEL } from './parts';

const DOT = { online: 'bg-emerald-500', offline: 'bg-red-500', bao_tri: 'bg-amber-500' };
const INK = { online: 'text-emerald-700 dark:text-emerald-300', offline: 'text-red-600 dark:text-red-300', bao_tri: 'text-amber-700 dark:text-amber-300' };
const NOTE = { online: 'Đang hoạt động', offline: 'Mất kết nối', bao_tri: 'Bảo trì' };
const NONE = 'none';
const VIEWS = [['tree', 'Xem dạng cây', ListTree], ['list', 'Xem dạng danh sách', List]];
const FILTERS = [['', 'Tất cả', () => true], ['online', 'Trực tuyến', (c) => c.status === 'online'], ['offline', 'Mất kết nối', (c) => c.status !== 'online']]; // camera bảo trì cũng không có hình nên tính chung với mất kết nối

/** Ô tích, mixed: chỉ một phần của nhóm đang được chọn */
function Tick({ checked, mixed = false, label, onChange }) {
  const Icon = mixed ? Minus : Check;
  return (
    <span className="relative grid h-7 w-6 shrink-0 place-items-center">
      <input type="checkbox" ref={(el) => { if (el) el.indeterminate = mixed; }} checked={checked} onChange={(e) => onChange(e.target.checked)} aria-label={label} className="peer absolute inset-0 z-[1] cursor-pointer opacity-0" />
      <span className={clsx('grid h-4 w-4 place-items-center rounded border transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-brand peer-focus-visible:ring-offset-1', checked || mixed ? 'border-brand-primary bg-brand-primary text-white' : 'border-slate-400 bg-bg-card peer-hover:border-brand-primary dark:border-slate-500')}>{(checked || mixed) && <Icon size={12} strokeWidth={3} aria-hidden />}</span>
    </span>
  );
}

/** Một camera: ô tích đưa lên hoặc bỏ khỏi màn hình, nhấn tên để chọn hay tìm ô đang hiện, kéo thả vào ô */
function CameraRow({ row: { camera, area, center }, shown, detailed, onPick, onCheck }) {
  const place = detailed && (area ? `${area.name}, ${center.name}` : 'Chưa gán khu vực');
  return (
    <div draggable onDragStart={(e) => e.dataTransfer.setData('text/plain', camera.id)} className={clsx('flex min-h-[38px] cursor-grab items-center gap-1.5 rounded-md pl-1 transition-colors active:cursor-grabbing', shown ? 'bg-brand/10' : 'hover:bg-bg-muted')}>
      <Tick checked={shown} onChange={(on) => onCheck([camera.id], on)} label={`Hiện ${camera.id}, ${camera.name} trên màn hình`} />
      <button type="button" onClick={() => onPick(camera.id)} title={`${camera.id}, ${camera.name}`} className={clsx(FOCUS, 'min-w-0 flex-1 cursor-[inherit] rounded py-0.5 text-left leading-tight')}>
        <span className="block truncate text-[12.5px] text-ink"><b className="font-semibold">{camera.id}</b>, {camera.name.toLowerCase()}</span>
        <span className="mt-0.5 block truncate text-[11px] text-ink-soft"><span className={camera.status === 'online' ? undefined : INK[camera.status]}>{NOTE[camera.status]}</span>{place && `, ${place}`}</span>
      </button>
      <span className="grid w-6 shrink-0 place-items-center" title={CAMERA_STATUS[camera.status]}><span className={clsx('h-2 w-2 rounded-full', DOT[camera.status])} /></span>
    </div>
  );
}

/** Cơ sở hoặc khu vực: tên và số camera, dòng phụ đếm theo trạng thái, ô tích chọn cả nhóm */
function Branch({ icon: Icon, tone, label, root, items, shown, full, open, onToggle, onCheck, children }) {
  const ids = items.map((r) => r.camera.id);
  const on = ids.filter((id) => shown.has(id)).length;
  const counts = Object.keys(DOT).map((status) => [status, items.filter((r) => r.camera.status === status).length]).filter(([, n]) => n > 0);
  return (
    <li>
      <div className="flex min-h-[42px] items-center rounded-md transition-colors hover:bg-bg-muted">
        <button type="button" onClick={onToggle} aria-expanded={open} className={clsx(FOCUS, 'flex min-w-0 flex-1 items-center gap-1.5 rounded-md py-1 pl-0.5 text-left leading-tight')}>
          <ChevronRight size={15} className={clsx('shrink-0 text-ink-soft transition-transform motion-reduce:transition-none', open && 'rotate-90')} aria-hidden />
          <span className={clsx('grid h-6 w-6 shrink-0 place-items-center rounded-md', ICON_TONE[tone])}><Icon size={14} aria-hidden /></span>
          <span className="min-w-0 flex-1">
            <span className={clsx('flex text-ink', root ? 'text-[13.5px] font-semibold' : 'text-[13px] font-medium')}><span className="truncate" title={label}>{label}</span><span className="shrink-0 whitespace-pre tabular-nums"> ({items.length})</span></span>
            <span className="mt-0.5 flex flex-wrap items-center text-[11px] font-medium">
              {counts.map(([status, n], i) => <span key={status} className={clsx('flex items-center whitespace-nowrap', INK[status])}>{i > 0 && <span className="mx-1.5 text-ink-soft" aria-hidden>·</span>}<span className={clsx('mr-1 h-1.5 w-1.5 rounded-full', DOT[status])} aria-hidden />{n} {CAMERA_STATUS[status]}</span>)}
            </span>
          </span>
        </button>
        {/* đã chọn một phần mà hết ô trống thì nhấn là bỏ chọn, còn ô thì chọn nốt */}
        <Tick checked={on === ids.length} mixed={on > 0 && on < ids.length} onChange={(value) => onCheck(ids, value && !(on > 0 && full))} label={`Chọn tất cả camera của ${label}`} />
      </div>
      {open && <ul className="ml-[9px] border-l border-line-strong pl-2">{children}</ul>}
    </li>
  );
}

/** Danh sách camera để đưa lên màn giám sát. rows: [{ camera, area, center }], shown: mã các camera đang hiện,
 * scope: bộ lọc cơ sở, khu vực đang chọn, đổi thì cây tự mở ra. full: màn hình hết ô trống, grow: { label, onClick } nút tăng số ô kèm theo message, onCheck(các mã, có chọn hay không). */
export function CameraPicker({ rows, scope, shown, message, grow, full, onPick, onCheck, className }) {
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
  const isOpen = (id) => Boolean(words) || opened.has(id); // đang tìm thì mở hết để thấy kết quả
  const toggle = (id) => setOpened((set) => { const next = new Set(set); if (!next.delete(id)) next.add(id); return next; });
  const openAll = () => setOpened(new Set(rows.flatMap((r) => [r.center?.id ?? NONE, r.area?.id]))); // mở cả nhánh đang bị lọc ẩn, bỏ lọc thì cây vẫn mở đủ
  const [seen, setSeen] = useState(scope);
  if (seen !== scope) { setSeen(scope); if (scope) openAll(); }
  const allOpen = branches.every(isOpen);
  const list = (items, detailed) => items.map((row) => <li key={row.camera.id}><CameraRow {...{ row, detailed, onPick, onCheck }} shown={shown.has(row.camera.id)} /></li>);

  return (
    <aside className={clsx(PANEL, 'flex min-h-0 flex-col', className)} aria-label="Danh sách camera">
      <div className="flex items-center gap-2 p-3">
        <SearchInput value={query} onChange={setQuery} placeholder="Tìm camera, khu vực..." className="min-w-0 flex-1" />
        <div className="flex shrink-0 rounded-lg border border-line p-0.5" role="group" aria-label="Cách xem danh sách">
          {VIEWS.map(([key, label, Icon]) => <button key={key} type="button" onClick={() => setView(key)} aria-pressed={view === key} aria-label={label} title={label} className={clsx(FOCUS, 'grid h-8 w-8 place-items-center rounded-md', view === key ? 'bg-brand/10 text-brand-primary dark:text-ioc-accent' : 'text-ink-soft hover:text-ink')}><Icon size={17} aria-hidden /></button>)}
        </div>
      </div>
      <div role="group" aria-label="Lọc theo trạng thái" className="mx-3 mb-2.5 flex gap-1 rounded-lg bg-bg-muted p-1">
        {FILTERS.map(([key, label, test]) => {
          const items = matched.filter((r) => test(r.camera));
          const repairing = key === 'offline' && items.filter((r) => r.camera.status === 'bao_tri').length;
          return (
            <button key={key} type="button" onClick={() => { setStatus(key); if (key) openAll(); }} aria-pressed={status === key} title={repairing ? `Gồm ${items.length - repairing} mất kết nối và ${repairing} bảo trì` : undefined}
              className={clsx(FOCUS, 'flex h-7 flex-auto items-center justify-center whitespace-nowrap rounded-md px-1.5 text-[12px] font-medium tabular-nums transition-colors', status === key ? 'bg-bg-card text-brand-primary shadow-sm dark:text-ioc-accent' : 'text-ink-soft hover:text-ink')}>
              {key && <span className={clsx('mr-1.5 h-2 w-2 rounded-full', DOT[key])} aria-hidden />}{label} ({items.length})
            </button>
          );
        })}
      </div>
      <div className="flex h-9 shrink-0 items-center justify-between gap-2 border-y border-line px-3.5">
        <h2 className="truncate text-[12px] font-semibold text-ink-soft">DANH SÁCH CAMERA ({found.length})</h2>
        {view === 'tree' && !words && <button type="button" onClick={() => (allOpen ? setOpened(new Set()) : openAll())} className={clsx(FOCUS, 'shrink-0 rounded text-[12.5px] font-medium text-brand-primary hover:underline dark:text-ioc-accent')}>{allOpen ? 'Thu gọn' : 'Mở tất cả'}</button>}
      </div>
      <p role="status" className={message ? 'border-b border-line bg-amber-50 px-3.5 py-2 text-[12.5px] text-amber-800 dark:bg-amber-900/40 dark:text-amber-200' : 'sr-only'}>{message}{grow && <button type="button" onClick={grow.onClick} className={clsx(FOCUS, 'ml-1.5 rounded font-semibold underline')}>{grow.label}</button>}</p>
      <div className="min-h-0 flex-1 overflow-y-auto p-2 [scrollbar-gutter:stable] [scrollbar-width:thin] max-xl:max-h-[420px]">
        {!found.length && <p className="px-2 py-6 text-center text-[13px] text-ink-soft">Không có camera nào khớp.</p>}
        <ul className="flex flex-col gap-0.5">
          {view === 'list' ? list(found, true) : groups.map((g) => (
            <Branch key={g.id} icon={g.center ? Building2 : Camera} tone="sky" root label={g.center?.name ?? 'Chưa gán khu vực'} items={g.items} {...{ shown, full, onCheck }} open={isOpen(g.id)} onToggle={() => toggle(g.id)}>
              {!g.center ? list(found.filter((r) => !r.center)) : [...g.areas.values()].map((items) => {
                const { area } = items[0];
                return <Branch key={area.id} icon={KIND_ICON[area.kind] ?? MapPin} tone={KIND_TONE[area.kind]} label={area.name} items={items} {...{ shown, full, onCheck }} open={isOpen(area.id)} onToggle={() => toggle(area.id)}>{list(items)}</Branch>;
              })}
            </Branch>
          ))}
        </ul>
      </div>
    </aside>
  );
}
