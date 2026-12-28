import { useEffect, useId, useRef, useState } from 'react';
import clsx from 'clsx';
import { Link2, MousePointerClick, Route, Unlink } from 'lucide-react';
import { useDb, getDb, setDb, log } from './store';
import { whoOf } from './data';
import { shotOf } from './shots';
import KindMenu, { MenuRow, PickMenu } from './KindMenu';
import { Btn, TONE, T1, T2, T3 } from './ui';

const W = 800, H = 520, R = 29; const RELS = ['Đi cùng', 'Đồng nghiệp', 'Người thân', 'Quen biết'];
const SPOTS = [130, 260, 400].flatMap((y, r) => [400, 220, 580, 80, 720].map((x) => [x + (r === 1 ? 45 : 0) * (x < 700 ? 1 : 0), y]));
const near = (a, x, y) => Math.hypot(a.x - x, a.y - y); const clamp = (x, y) => [Math.min(W - 60, Math.max(60, x)), Math.min(H - 80, Math.max(45, y))];
const idOf = (a, b) => [a, b].sort().join('|'); const put = (f) => setDb((s) => ({ board: { ...s.board, ...f(s.board) } }));

/** Chỗ xa mọi người nhất, dùng khi các vị trí xếp sẵn đã hết */
const widest = (nodes) => { let best = [W / 2, H / 2], far = -1; for (let x = 60; x <= W - 60; x += 20) for (let y = 45; y <= H - 80; y += 20) { const d = Math.min(...nodes.map((n) => near(n, x, y))); if (d > far) { far = d; best = [x, y]; } } return best; };

/** Đặt người của một lượt nhận diện lên khối. Đã có thì chỉ đổi ảnh sang lượt mới; không chỉ rõ chỗ hoặc chỗ đó có người thì tìm chỗ trống */
export function addToBoard(face, at) {
  const id = whoOf(face);
  put(({ nodes }) => {
    const old = nodes.find((n) => n.id === id); const rest = nodes.filter((n) => n.id !== id); const free = ([x, y]) => rest.every((n) => near(n, x, y) > 95);
    const want = at && clamp(...at); const [x, y] = want && free(want) ? want : old ? [old.x, old.y] : SPOTS.find(free) ?? widest(rest);
    return { nodes: [...rest, { id, face: face.id, x, y }] };
  });
}
export const clearBoard = () => put(() => ({ nodes: [] }));

/** Khối nối mối quan hệ: thả người vào, kéo nút nối từ người này sang người kia rồi chọn mối quan hệ. together(a, b): các lần hai người đi cùng nhau */
export default function RelBoard({ info, together, onSee, onTrace }) {
  const db = useDb(); const { nodes, links } = db.board; const svg = useRef(null); const clip = `khoi${useId().replace(/:/g, '')}`; const last = useRef(null);
  const [drag, setDrag] = useState(null); const [wire, setWire] = useState(null); const [from, setFrom] = useState(''); const [menu, setMenu] = useState(null); const [rel, setRel] = useState(null); const [over, setOver] = useState(false);
  useEffect(() => { if (!from) return undefined; const f = (e) => e.key === 'Escape' && setFrom(''); document.addEventListener('keydown', f); return () => document.removeEventListener('keydown', f); }, [from]);
  const at = Object.fromEntries(nodes.map((n) => [n.id, drag?.id === n.id ? { ...n, x: drag.x, y: drag.y } : n])); const el = (id) => svg.current.querySelector(`[data-node="${id}"]`);
  const pos = (e) => { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.current.getScreenCTM().inverse()); return [p.x, p.y]; };
  const shot = (id) => shotOf(db.faces.find((f) => f.id === at[id]?.face)); const link = (a, b) => links.find((l) => l.id === idOf(a, b));
  const join = (a, b) => { setFrom(''); if (a !== b) setRel({ a, b, el: el(b) }); };
  const save = (a, b, text) => { put((s) => ({ links: [...s.links.filter((l) => l.id !== idOf(a, b)), ...(text ? [{ id: idOf(a, b), a, b, text }] : [])] })); log('config', 'Mối quan hệ', `${text ? `Đặt mối quan hệ ${text.toLowerCase()} giữa` : 'Bỏ mối quan hệ giữa'} ${info(a).name} và ${info(b).name}`, text ? 'PUT' : 'DELETE', '/api/v1/relations'); };
  const act = (id) => (from ? join(from, id) : setMenu({ id, el: el(id) })); const key = (f) => (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); f(); } };
  // kéo người để đổi chỗ; nhấc tay khi chưa kéo thì là bấm
  const down = (id) => (e) => { if (e.button) return; e.currentTarget.setPointerCapture(e.pointerId); const [x, y] = pos(e); last.current = { id, x, y, dx: at[id].x - x, dy: at[id].y - y, moved: false }; };
  const move = (e) => { const l = last.current; if (!l) return; const [x, y] = pos(e); if (!l.moved && near(l, x, y) < 5) return; l.moved = true; if (l.wire) setWire({ a: l.id, x, y }); else { const [nx, ny] = clamp(x + l.dx, y + l.dy); l.to = [nx, ny]; setDrag({ id: l.id, x: nx, y: ny }); } };
  const up = (e) => {
    const l = last.current; last.current = null; setDrag(null); setWire(null); if (!l) return;
    if (l.wire) { if (!l.moved) return setFrom(from === l.id ? '' : l.id); const [x, y] = pos(e); const hit = nodes.find((n) => n.id !== l.id && near(n, x, y) < R + 12); return hit && join(l.id, hit.id); }
    if (!l.moved) return act(l.id); return put((s) => ({ nodes: s.nodes.map((n) => (n.id === l.id ? { ...n, x: l.to[0], y: l.to[1] } : n)) }));
  };
  const stop = () => { last.current = null; setDrag(null); setWire(null); };
  const downWire = (id) => (e) => { if (e.button) return; e.stopPropagation(); e.currentTarget.setPointerCapture(e.pointerId); const [x, y] = pos(e); last.current = { id, x, y, wire: true, moved: false }; };
  const drop = (e) => { e.preventDefault(); setOver(false); const f = getDb().faces.find((x) => x.id === e.dataTransfer.getData('text/plain')); if (f) addToBoard(f, pos(e)); };
  const shown = links.filter((l) => at[l.a] && at[l.b]); const cur = rel && link(rel.a, rel.b); const met = rel && together(rel.a, rel.b);
  return (
    <div className={clsx('relative overflow-x-auto rounded-xl border-2 border-dashed transition-colors', over ? 'border-sky-500 bg-sky-50/60 dark:bg-sky-950/30' : nodes.length ? 'border-transparent' : 'border-slate-300 dark:border-slate-600')}
      onDragOver={(e) => { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; if (!over) setOver(true); }} onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOver(false); }} onDrop={drop}>
      {!nodes.length && <div className={clsx('pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 p-4 text-center', T3)}><MousePointerClick size={26} aria-hidden /><b className={clsx('text-sm', T1)}>Kéo người từ danh sách vào đây</b><span className="text-xs">hoặc bấm vào một lượt để thêm</span></div>}
      {from && <div role="status" className={clsx('absolute left-2 top-2 z-10 flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-semibold', TONE.sky.soft)}>Bấm vào người cần nối với {info(from).name}<Btn sm onClick={() => setFrom('')}>Hủy</Btn></div>}
      <svg ref={svg} viewBox={`0 0 ${W} ${H}`} className={clsx('mx-auto block w-full select-none', nodes.length > 0 && 'min-w-[36rem]')} role="group" aria-label="Khối nối mối quan hệ">
        <clipPath id={clip}><circle r="25" /></clipPath>
        {rel && !cur && at[rel.a] && at[rel.b] && <line x1={at[rel.a].x} y1={at[rel.a].y} x2={at[rel.b].x} y2={at[rel.b].y} strokeWidth="2" strokeDasharray="6 5" className="stroke-sky-500" />}
        {wire && <line x1={at[wire.a].x} y1={at[wire.a].y} x2={wire.x} y2={wire.y} strokeWidth="2.5" strokeDasharray="6 5" className="stroke-sky-500" />}
        {shown.map((l) => { const [p, q] = [at[l.a], at[l.b]]; const text = l.text.length > 22 ? `${l.text.slice(0, 21)}…` : l.text; const w = text.length * 7 + 18; const open = (e) => setRel({ a: l.a, b: l.b, el: e.currentTarget.querySelector('rect') }); return (
          <g key={l.id} role="button" tabIndex={0} aria-haspopup="dialog" aria-label={`${info(l.a).name} và ${info(l.b).name}: ${l.text}`} onClick={open} onKeyDown={(e) => key(() => open(e))(e)} className="group cursor-pointer outline-none">
            <title>{l.text}</title><line x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke="transparent" strokeWidth="18" /><line x1={p.x} y1={p.y} x2={q.x} y2={q.y} strokeWidth="2.5" className="stroke-slate-300 group-hover:stroke-sky-500 group-focus-visible:stroke-sky-500 dark:stroke-slate-600" />
            <g transform={`translate(${(p.x + q.x) / 2} ${(p.y + q.y) / 2})`}><rect x={-w / 2} y="-12" width={w} height="24" rx="12" className="fill-white stroke-slate-300 group-hover:stroke-sky-500 group-focus-visible:stroke-sky-500 dark:fill-ioc-panel dark:stroke-slate-600" /><text y="4" textAnchor="middle" className="fill-slate-700 text-xs font-semibold dark:fill-slate-200">{text}</text></g>
          </g>); })}
        {nodes.map(({ id }) => { const { x, y } = at[id]; const v = info(id); const on = from === id || wire?.a === id; const say = from && !on ? `Nối với ${v.name}` : `${v.name}, ${v.role}. Mở bảng chọn`; return (
          <g key={id} transform={`translate(${x} ${y})`}>
            <g data-node={id} role="button" tabIndex={0} aria-haspopup="dialog" aria-expanded={menu?.id === id} aria-label={say} onPointerDown={down(id)} onPointerMove={move} onPointerUp={up} onPointerCancel={stop} onKeyDown={key(() => act(id))} className={clsx('group touch-none outline-none', from ? 'cursor-pointer' : drag?.id === id ? 'cursor-grabbing' : 'cursor-grab')}>
              <circle r={R} fill={TONE[v.tone].solid} strokeWidth={on ? 5 : 3} className={clsx('group-focus-visible:stroke-sky-500', on ? 'stroke-sky-500' : 'stroke-white dark:stroke-slate-800')} />
              <image href={shot(id)} x="-25" y="-25" width="50" height="50" clipPath={`url(#${clip})`} aria-hidden />
              {v.icon && <g transform="translate(21 20)" aria-hidden><circle r="11" fill={TONE[v.tone].solid} strokeWidth="2" className="stroke-white dark:stroke-ioc-panel" /><v.icon x="-7" y="-7" width="14" height="14" color="#fff" /></g>}
              <text y="47" textAnchor="middle" strokeWidth="4" style={{ paintOrder: 'stroke' }} className="fill-slate-900 stroke-white text-xs font-semibold dark:fill-slate-100 dark:stroke-ioc-panel">{v.name}</text>
              <text y="61" textAnchor="middle" strokeWidth="4" style={{ paintOrder: 'stroke' }} fill="currentColor" className={clsx('stroke-white text-2xs font-semibold dark:stroke-ioc-panel', TONE[v.tone].text)}>{v.role}</text>
            </g>
            {nodes.length > 1 && <g transform="translate(22 -21)" role="button" tabIndex={0} aria-label={`Nối mối quan hệ từ ${v.name}`} onPointerDown={downWire(id)} onPointerMove={move} onPointerUp={up} onPointerCancel={stop} onKeyDown={key(() => setFrom(on ? '' : id))} className="group cursor-crosshair touch-none text-sky-700 outline-none dark:text-sky-300"><title>Kéo sang người khác để nối</title><circle r="15" fill="transparent" /><circle r="11" strokeWidth="1.5" className="fill-white stroke-sky-500 group-hover:fill-sky-100 group-focus-visible:fill-sky-100 dark:fill-ioc-panel dark:group-hover:fill-sky-900" /><Link2 x="-7" y="-7" width="14" height="14" /></g>}
          </g>); })}
      </svg>
      {menu && at[menu.id] && <KindMenu key={menu.id} id={menu.id} shot={shot(menu.id)} anchor={menu.el} onLink={() => { setFrom(menu.id); setMenu(null); }} onTrace={() => { onTrace(menu.id); setMenu(null); }} onRemove={() => { put((s) => ({ nodes: s.nodes.filter((n) => n.id !== menu.id) })); setMenu(null); }} onClose={() => setMenu(null)} />}
      {rel && at[rel.a] && at[rel.b] && <PickMenu key={idOf(rel.a, rel.b)} label="Chọn mối quan hệ" anchor={rel.el} opts={[...RELS, ...(cur && !RELS.includes(cur.text) ? [cur.text] : [])].map((t) => [t, t])} isOn={(o) => o[1] === cur?.text} onPick={(o) => save(rel.a, rel.b, o[1])} custom={(t) => [t, t]} placeholder="Mối quan hệ khác" onClose={() => setRel(null)}
        head={<p className={clsx('px-2.5 pb-2 pt-1 text-xs', T3)}>Mối quan hệ<b className={clsx('block text-sm', T1)}>{info(rel.a).name} và {info(rel.b).name}</b>{met ? `Camera thấy đi cùng ${met.n} lần` : 'Camera chưa thấy đi cùng nhau'}</p>}>
        {met && <MenuRow icon={Route} tone={T2} onClick={() => { onSee(met); setRel(null); }}>Xem các lần đi cùng</MenuRow>}{cur && <MenuRow icon={Unlink} tone={T2} onClick={() => { save(rel.a, rel.b); setRel(null); }}>Bỏ mối quan hệ</MenuRow>}
      </PickMenu>}
    </div>
  );
}
