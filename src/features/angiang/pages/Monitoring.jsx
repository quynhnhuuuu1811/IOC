import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import clsx from 'clsx';
import { PanelLeft, ChevronLeft, ChevronRight, ChevronDown, Save, LayoutGrid, RefreshCw, Expand, Shrink, Maximize, Building2, Video, MapPin, Layers, Camera, Plus, X, Trash2 } from 'lucide-react';
import { useDb, setDb, uid, log } from '../store';
import { placeOf } from '../data';
import { OPENED, Btn, IconBtn, Select, SearchInput, Input, Seg, Scene, Modal, Field, toast, refreshed, match, T1, T2, T3, LINE, TONE, Badge, useNow, fmtFull } from '../ui';

const GRIDS = [1, 4, 6, 8, 9, 16, 25, 36, 49, 64, 81, 100];
const shape = (n) => (n === 6 ? [3, 2] : n === 8 ? [4, 2] : [Math.sqrt(n), Math.sqrt(n)]);
const Stamp = () => fmtFull(useNow());

const isOn = (c) => c.status === 'online';
function Node({ shut, setShut, n, icon: I, tone, up, children, list, picked, many }) {
  const closed = shut.includes(n.id); const on = list.filter(isOn).length; const got = list.filter((c) => picked.includes(c.id)).length; const all = list.length > 0 && got === list.length;
  return (
    <li><div className="flex items-center rounded-md pr-1.5 hover:bg-slate-50 dark:hover:bg-ioc-panel2"><button type="button" aria-expanded={!closed} onClick={() => setShut((s) => (closed ? s.filter((x) => x !== n.id) : [...s, n.id]))} className="flex min-w-0 flex-1 items-start gap-1.5 px-1 py-1.5 text-left"><ChevronDown size={14} className={clsx('mt-0.5 shrink-0 transition-transform', T3, closed && '-rotate-90')} aria-hidden /><I size={15} className={clsx('mt-0.5 shrink-0', TONE[tone].text)} aria-hidden /><span className="min-w-0 flex-1"><span className={clsx('block truncate text-sm', up ? 'font-bold' : 'font-semibold', T1)}>{n.name} ({list.length})</span><span className="mt-0.5 flex gap-2.5 whitespace-nowrap text-2xs"><span className={clsx('flex items-center gap-1', TONE.emerald.text)}><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />{on} Trực tuyến</span><span className={clsx('flex items-center gap-1', T3)}><span className="h-1.5 w-1.5 rounded-full bg-slate-400" />{list.length - on} Ngoại tuyến</span></span></span></button>
      <input type="checkbox" aria-label={`Chọn tất cả camera của ${n.name}`} className="h-4 w-4 shrink-0 accent-sky-600" disabled={!list.length} checked={all} ref={(e) => { if (e) e.indeterminate = got > 0 && !all; }} onChange={() => many(list.map((c) => c.id), !all)} /></div>{!closed && <ul className={clsx('ml-3 border-l pl-1', LINE)}>{children}</ul>}</li>
  );
}
function Tree({ db, cams, picked, toggle, many }) {
  const [shut, setShut] = useState([]);
  const nd = { shut, setShut, picked, many }; const kids = (p) => db.nodes.filter((n) => n.parent === p); const inside = (id) => cams.filter((c) => { const pl = placeOf(db, c); return [pl.site?.id, pl.area?.id, pl.zone?.id].includes(id); });
  return (
    <>
      <div className="flex items-center justify-between px-3 py-2"><b className={clsx('text-xs', T2)}>Danh sách camera ({cams.length})</b><span className="flex gap-2"><Btn variant="link" sm onClick={() => setShut([])}>Mở hết</Btn><Btn variant="link" sm onClick={() => setShut(db.nodes.map((n) => n.id))}>Thu gọn</Btn></span></div>
      <ul className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">{kids('org').map((s) => <Node {...nd} key={s.id} n={s} icon={Building2} tone="sky" up list={inside(s.id)}>{kids(s.id).map((a) => <Node {...nd} key={a.id} n={a} icon={MapPin} tone="teal" list={inside(a.id)}>{kids(a.id).map((z) => <Node {...nd} key={z.id} n={z} icon={Layers} tone="slate" list={inside(z.id)}>{inside(z.id).map((c) => (
        <li key={c.id}><label draggable onDragStart={(e) => e.dataTransfer.setData('text/plain', c.id)} className="flex cursor-pointer items-center gap-2 rounded-md px-1.5 py-1.5 hover:bg-slate-50 dark:hover:bg-ioc-panel2"><input type="checkbox" data-cam className="h-4 w-4 accent-sky-600" checked={picked.includes(c.id)} onChange={() => toggle(c.id)} /><Video size={14} className={T3} aria-hidden /><span className={clsx('min-w-0 flex-1 truncate text-sm', T2)} title={c.name}>{c.name}</span><span className={clsx('h-2 w-2 rounded-full', c.status === 'online' ? 'bg-emerald-500' : 'bg-slate-400')} title={c.status === 'online' ? 'Trực tuyến' : 'Ngoại tuyến'} /></label></li>))}</Node>)}</Node>)}</Node>)}{!cams.length && <li className={clsx('py-8 text-center text-sm', T3)}>Không có camera phù hợp</li>}</ul>
    </>
  );
}

export default function Monitoring() {
  const db = useDb(); const [sp] = useSearchParams(); const wrap = useRef(null);
  const [panel, setPanel] = useState(() => window.innerWidth >= 1024); const [n, setN] = useState(4); const [page, setPage] = useState(0); const [fill, setFill] = useState(false); const [full, setFull] = useState(false);
  const [slots, setSlots] = useState(() => (sp.get('cam') ? { 0: sp.get('cam') } : {})); const [q, setQ] = useState(''); const [st, setSt] = useState('all'); const [f, setF] = useState({ site: '', area: '', zone: '' }); const [pop, setPop] = useState(null); const [lq, setLq] = useState(''); const [saving, setSaving] = useState(null); const [pq, setPq] = useState(''); const [ps, setPs] = useState('all');
  useEffect(() => { const h = () => setFull(!!document.fullscreenElement); document.addEventListener('fullscreenchange', h); return () => document.removeEventListener('fullscreenchange', h); }, []);
  useEffect(() => { if (!pop) return undefined; const h = (e) => !e.target.closest('[data-pop]') && setPop(null); const k = (e) => e.key === 'Escape' && setPop(null); document.addEventListener('mousedown', h); document.addEventListener('keydown', k); return () => { document.removeEventListener('mousedown', h); document.removeEventListener('keydown', k); }; }, [pop]);
  const scoped = useMemo(() => db.cams.filter((c) => { const p = placeOf(db, c); return (!f.site || p.site?.id === f.site) && (!f.area || p.area?.id === f.area) && (!f.zone || p.zone?.id === f.zone); }), [db, f]);
  const cams = scoped.filter((c) => match(q, c.name, c.code) && (st === 'all' || (c.status === 'online') === (st === 'on')));
  const picked = Object.values(slots).filter(Boolean); const last = Math.max(0, ...Object.keys(slots).filter((k) => slots[k]).map(Number)); const pages = Math.max(1, Math.floor(last / n) + 1, page + 1);
  const put = (i, id) => setSlots((s) => { const o = Object.fromEntries(Object.entries(s).filter(([, v]) => v !== id)); if (id) o[i] = id; else delete o[i]; return o; });
  const toggle = (id) => { const at = Object.keys(slots).find((k) => slots[k] === id); if (at) return put(at, null); let i = page * n; while (slots[i]) i++; put(i, id); setPage(Math.floor(i / n)); return undefined; };
  const many = (ids, on) => setSlots((s) => { const o = Object.fromEntries(Object.entries(s).filter(([, v]) => !ids.includes(v))); if (!on) return o; const old = Object.fromEntries(Object.entries(s).map(([k, v]) => [v, k])); let i = page * n; ids.forEach((id) => { if (old[id] != null) { o[old[id]] = id; return; } while (o[i] || s[i]) i++; o[i] = id; }); return o; });
  const listed = scoped.filter((c) => match(pq, c.name, c.code) && (ps === 'all' || isOn(c) === (ps === 'on')));
  const segOf = (l) => [['all', `Tất cả (${l.length})`], ['on', `Trực tuyến (${l.filter(isOn).length})`], ['off', `Ngoại tuyến (${l.filter((c) => !isOn(c)).length})`]];
  const opts = (type, parent, all) => [['', all], ...db.nodes.filter((x) => x.type === type && (!parent || x.parent === parent)).map((x) => [x.id, x.name])];
  const [cols, rows] = shape(n); const on = db.cams.filter((c) => c.status === 'online').length;
  const Pop = ({ children, className }) => <div data-pop className={clsx('absolute right-0 top-10 z-20 w-72 rounded-xl border bg-white p-2 shadow-xl dark:bg-ioc-panel', LINE, className)}>{children}</div>;
  return (
    <div ref={wrap} className={clsx('flex h-full min-h-[34rem] flex-col rounded-xl border bg-white dark:bg-ioc-panel', LINE)}>
      <div className={clsx('flex flex-wrap items-center gap-2 border-b p-2.5', LINE)}>
        <IconBtn icon={PanelLeft} label={panel ? 'Ẩn danh sách camera' : 'Hiện danh sách camera'} active={panel} onClick={() => setPanel(!panel)} />
        <span className="flex items-center gap-1.5 text-xs font-bold tabular-nums" aria-label={`${on} trực tuyến, ${db.cams.length - on} ngoại tuyến, tổng ${db.cams.length} camera`}><span className={clsx('rounded-md border px-2 py-1', TONE.emerald.soft)} title="Trực tuyến">{on}</span><span className={clsx('rounded-md border px-2 py-1', TONE[db.cams.length - on ? 'rose' : 'slate'].soft)} title="Ngoại tuyến">{db.cams.length - on}</span><span className={T2} title="Tổng camera">/ {db.cams.length}</span></span>
        <Select aria-label="Địa điểm" className="w-40" value={f.site} onChange={(site) => setF({ site, area: '', zone: '' })} options={opts('site', '', 'Tất cả địa điểm')} />
        <Select aria-label="Khu vực" className="w-40" value={f.area} onChange={(area) => setF({ ...f, area, zone: '' })} options={opts('area', f.site, 'Tất cả khu vực')} />
        <Select aria-label="Phân khu" className="w-40" value={f.zone} onChange={(zone) => setF({ ...f, zone })} options={opts('zone', f.area, 'Tất cả phân khu')} />
        <span className="relative" data-pop><Btn icon={Camera} className={OPENED} aria-expanded={pop === 'cam'} onClick={() => setPop(pop === 'cam' ? null : 'cam')}>Chọn camera<span className={clsx('rounded border px-1.5 text-2xs font-bold tabular-nums', TONE.sky.soft)}>{picked.length}/{n}</span><ChevronDown size={14} className={clsx('transition-transform', pop === 'cam' && 'rotate-180')} aria-hidden /></Btn>
          {pop === 'cam' && Pop({ className: 'left-0 !right-auto !w-80 !p-3 max-sm:fixed max-sm:!left-3 max-sm:!right-3 max-sm:!top-40 max-sm:!w-auto', children: <><div className="mb-2 flex items-center justify-between"><b className={clsx('text-sm', T1)}>Danh sách camera</b><span className="flex gap-2.5"><Btn variant="link" sm onClick={() => many(listed.map((c) => c.id), true)}>Chọn tất cả</Btn><Btn variant="link" sm disabled={!picked.length} onClick={() => setSlots({})}>Bỏ chọn</Btn></span></div><SearchInput aria-label="Tìm camera để chọn" placeholder="Tìm camera..." value={pq} onChange={setPq} /><Seg sm className="mt-2 w-full [&>button]:flex-1 [&>button]:justify-center [&>button]:!px-1" label="Trạng thái camera để chọn" value={ps} onChange={setPs} options={segOf(scoped)} />
            <ul className="mt-2 max-h-72 overflow-y-auto">{listed.map((c) => { const p = placeOf(db, c); return <li key={c.id}><label className="flex cursor-pointer items-center gap-2.5 rounded-lg px-1.5 py-2 hover:bg-sky-50 dark:hover:bg-ioc-accent-bg"><input type="checkbox" className="h-4 w-4 shrink-0 accent-sky-600" checked={picked.includes(c.id)} onChange={() => toggle(c.id)} /><span className={clsx('h-2 w-2 shrink-0 rounded-full', isOn(c) ? 'bg-emerald-500' : 'bg-slate-400')} /><span className="min-w-0 flex-1"><span className="flex items-baseline gap-2"><span className={clsx('min-w-0 flex-1 truncate text-sm font-medium', T1)}>{c.name}</span><span className={clsx('text-2xs', T3)}>{c.code}</span></span><span className={clsx('block truncate text-2xs', T3)}>{[p.site, p.area, p.zone].filter(Boolean).map((x) => x.name).join(' › ')}</span></span></label></li>; })}{!listed.length && <li className={clsx('py-6 text-center text-sm', T3)}>Không có camera phù hợp</li>}</ul></> })}</span>
        <span className={clsx('flex items-center rounded-lg border', LINE)}><IconBtn icon={ChevronLeft} className="!border-0" label="Trang trước" disabled={!page} onClick={() => setPage(page - 1)} /><span className={clsx('px-1 text-xs font-semibold tabular-nums', T2)}>{page + 1} / {pages}</span><IconBtn icon={ChevronRight} className="!border-0" label="Trang sau" disabled={page + 1 >= pages && !slots[(page + 1) * n - 1]} onClick={() => setPage(page + 1)} /></span>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <Select aria-label="Số ô" className="w-24" value={n} onChange={(v) => { setN(+v); setPage(0); }} options={GRIDS.map((g) => [g, `${g} ô`])} />
          <IconBtn icon={Save} label="Lưu bố cục" disabled={!picked.length} onClick={() => setSaving('')} />
          <span className="relative" data-pop><Btn icon={LayoutGrid} className={OPENED} aria-expanded={pop === 'lay'} onClick={() => setPop(pop === 'lay' ? null : 'lay')}>Bố cục<ChevronDown size={14} className={clsx('transition-transform', pop === 'lay' && 'rotate-180')} aria-hidden /></Btn>{pop === 'lay' && Pop({ children: <><SearchInput aria-label="Tìm bố cục" placeholder="Tìm bố cục..." value={lq} onChange={setLq} /><ul className="mt-2 max-h-60 overflow-y-auto">{db.layouts.filter((l) => match(lq, l.name)).map((l) => <li key={l.id} className="flex items-center gap-1"><button type="button" onClick={() => { setN(l.n); setSlots(l.slots); setPage(0); setPop(null); }} className={clsx('min-w-0 flex-1 rounded-lg px-2 py-2 text-left text-sm hover:bg-sky-50 dark:hover:bg-ioc-accent-bg', T1)}><b className="block truncate">{l.name}</b><span className={clsx('text-xs', T3)}>{l.n} ô · {Object.keys(l.slots).length} camera</span></button><IconBtn icon={Trash2} tone="rose" label={`Xóa bố cục ${l.name}`} onClick={() => setDb((s) => ({ layouts: s.layouts.filter((x) => x.id !== l.id) }))} /></li>)}{!db.layouts.length && <li className={clsx('py-6 text-center text-sm', T3)}>Chưa có bố cục</li>}</ul></> })}</span>
          <IconBtn icon={RefreshCw} label="Làm mới" onClick={refreshed} /><IconBtn icon={fill ? Shrink : Expand} active={fill} label={fill ? 'Giữ tỷ lệ khung video' : 'Dãn đầy khung video'} onClick={() => setFill(!fill)} /><IconBtn icon={Maximize} active={full} label={full ? 'Thoát toàn màn hình' : 'Toàn màn hình'} onClick={() => (document.fullscreenElement ? document.exitFullscreen() : wrap.current.requestFullscreen?.())} />
        </div>
      </div>
      <div className="flex min-h-0 flex-1 overflow-hidden rounded-b-xl max-lg:flex-col">
        {panel && (
          <aside className={clsx('flex w-80 shrink-0 flex-col border-r max-lg:max-h-64 max-lg:w-full max-lg:border-b max-lg:border-r-0', LINE)}>
            <div className={clsx('space-y-2 border-b p-3', LINE)}><SearchInput aria-label="Tìm camera" placeholder="Tìm camera..." value={q} onChange={setQ} /><Seg sm className="w-full [&>button]:flex-1 [&>button]:justify-center [&>button]:!px-1" label="Trạng thái" value={st} onChange={setSt} options={segOf(scoped)} /></div>
            <Tree db={db} cams={cams} picked={picked} toggle={toggle} many={many} />
          </aside>
        )}
        <div className="grid min-h-[20rem] min-w-0 flex-1 gap-0.5 bg-slate-600" style={{ gridTemplateColumns: `repeat(${cols},minmax(0,1fr))`, gridTemplateRows: `repeat(${rows},minmax(0,1fr))` }}>
          {Array.from({ length: n }, (_, k) => { const i = page * n + k; const c = db.cams.find((x) => x.id === slots[i]); return (
            <div key={i} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); const id = e.dataTransfer.getData('text/plain'); if (db.cams.some((x) => x.id === id)) put(i, id); }} className="group relative min-h-0 min-w-0 overflow-hidden bg-black text-white">
              {c ? <div draggable onDragStart={(e) => e.dataTransfer.setData('text/plain', c.id)} className="flex h-full items-center justify-center">
                {c.status === 'online' ? <Scene kind={c.scene} className={clsx('!bg-transparent', !fill && '!h-auto max-h-full aspect-video')} /> : <span className="text-sm">Mất tín hiệu</span>}
                {n <= 25 && <><span className="absolute left-2 top-2 rounded bg-ioc-media-scrim px-2 py-0.5 text-xs font-semibold">{c.name}</span>{n <= 9 && <span className="absolute bottom-2 left-2 rounded bg-ioc-media-scrim px-2 py-0.5 text-2xs tabular-nums"><Stamp /></span>}</>}
                <button type="button" aria-label={`Bỏ ${c.name} khỏi ô ${k + 1}`} title="Bỏ khỏi ô" onClick={() => put(i, null)} className="absolute right-1.5 top-1.5 rounded bg-ioc-media-scrim p-1 opacity-0 focus:opacity-100 group-hover:opacity-100"><X size={14} aria-hidden /></button></div>
                : <button type="button" aria-label={`Chọn camera cho ô ${k + 1}`} onClick={() => setPop({ slot: i })} className="flex h-full w-full flex-col items-center justify-center gap-2 text-sm font-medium text-slate-300 hover:bg-white/5"><Plus size={n <= 16 ? 26 : 16} strokeWidth={1.5} aria-hidden />{n <= 16 && 'Chọn camera'}</button>}
            </div>); })}
        </div>
      </div>
      {pop?.slot != null && <Modal title={`Chọn camera cho ô ${(pop.slot % n) + 1}`} size="max-w-md" onClose={() => setPop(null)} body="p-3"><ul data-pop>{db.cams.map((c) => <li key={c.id}><button type="button" onClick={() => { put(pop.slot, c.id); setPop(null); }} className="flex w-full items-center gap-3 rounded-lg p-2 text-left hover:bg-slate-50 dark:hover:bg-ioc-panel2"><span className="h-10 w-16 overflow-hidden rounded"><Scene kind={c.scene} /></span><span className="flex-1"><b className={clsx('block text-sm', T1)}>{c.name}</b><span className={clsx('text-xs', T3)}>{placeOf(db, c).text}</span></span>{picked.includes(c.id) && <Badge tone="sky">Đang xem</Badge>}</button></li>)}</ul></Modal>}
      {saving != null && <Modal title="Lưu bố cục" size="max-w-md" onClose={() => setSaving(null)} footer={<><Btn onClick={() => setSaving(null)}>Hủy</Btn><Btn variant="primary" disabled={!saving.trim()} onClick={() => { setDb((s) => ({ layouts: [{ id: uid('lay'), name: saving.trim(), n, slots }, ...s.layouts] })); log('config', 'Bố cục', `Lưu bố cục ${saving.trim()}`, 'POST', '/api/v1/layouts'); toast('Đã lưu bố cục'); setSaving(null); }}>Lưu</Btn></>}><Field label="Tên bố cục" required hint={`${n} ô · ${picked.length} camera`}><Input value={saving} maxLength={60} onChange={(e) => setSaving(e.target.value)} placeholder="Ví dụ: Ca đêm" /></Field></Modal>}
    </div>
  );
}
