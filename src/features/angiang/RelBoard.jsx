import { useEffect, useId, useRef, useState } from 'react';
import clsx from 'clsx';
import { Link2, MousePointerClick, Route, Unlink, X } from 'lucide-react';
import { useDb, getDb, log } from './store';
import { SAME, SAME_CAR, boardOf, putBoard as put } from './boards';
import { isCar, seenOf, whoOf } from './data';
import { shotOf } from './shots';
import KindMenu, { CarMenu, MenuRow, PickMenu } from './KindMenu';
import { Btn, TONE, T1, T2, T3 } from './ui';

const W = 800, H = 520, R = 29; const RELS = [SAME, 'Đi cùng', 'Đồng nghiệp', 'Người thân', 'Quen biết']; const CAR_RELS = [SAME_CAR, 'Đi cùng', 'Cùng chủ']; const UNSET = 'Chưa rõ';
/** Chỗ xếp sẵn, so le để đường nối giữa hai mục không đi xuyên qua mục thứ ba */
const SPOTS = [[400, 60], [220, 200], [580, 200], [80, 150], [720, 150], [400, 320], [80, 330], [720, 330], [220, 440], [580, 440], [400, 440]];
const near = (a, x, y) => Math.hypot(a.x - x, a.y - y); const clamp = (x, y) => [Math.min(W - 60, Math.max(60, x)), Math.min(H - 80, Math.max(45, y))];
const idOf = (a, b) => [a, b].sort().join('|');

/** Chỗ xa mọi mục nhất, dùng khi các vị trí xếp sẵn đã hết */
const widest = (nodes) => { let best = [W / 2, H / 2], far = -1; for (let x = 60; x <= W - 60; x += 20) for (let y = 45; y <= H - 80; y += 20) { const d = Math.min(...nodes.map((n) => near(n, x, y))); if (d > far) { far = d; best = [x, y]; } } return best; };

/** Đặt một lượt nhận diện lên khối. Đã có thì chuyển chỗ; không chỉ rõ chỗ hoặc chỗ đó đã có lượt khác thì tìm chỗ trống */
export function addToBoard(face, at) {
  const { id } = face;
  put(({ nodes }) => {
    const old = nodes.find((n) => n.id === id); const rest = nodes.filter((n) => n.id !== id); const free = ([x, y]) => rest.every((n) => near(n, x, y) > 95);
    const want = at && clamp(...at); const [x, y] = want && free(want) ? want : old ? [old.x, old.y] : SPOTS.find(free) ?? widest(rest);
    return { nodes: [...rest, { ...old, id, x, y }] };
  });
}

/** Khối nối mối quan hệ giữa các lượt nhận diện: thả ảnh vào, bấm lần lượt hai ảnh (hoặc kéo nút nối từ ảnh này sang ảnh kia) rồi chọn mối quan hệ.
    info(mã lượt): thông tin hiển thị; together(a, b): hai lượt có cùng lúc, cùng camera không và các lần hai đối tượng đi cùng nhau; sel: lượt đang chọn, onPick: bấm chọn một lượt */
export default function RelBoard({ info, together, onSee, sel, onPick }) {
  const db = useDb(); const { nodes, links } = boardOf(db); const svg = useRef(null); const clip = `khoi${useId().replace(/:/g, '')}`; const last = useRef(null);
  const [drag, setDrag] = useState(null); const [wire, setWire] = useState(null); const [from, setFrom] = useState(''); const [menu, setMenu] = useState(null); const [rel, setRel] = useState(null); const [over, setOver] = useState(false);
  useEffect(() => { if (!from) return undefined; const f = (e) => e.key === 'Escape' && setFrom(''); document.addEventListener('keydown', f); return () => document.removeEventListener('keydown', f); }, [from]);
  const at = Object.fromEntries(nodes.map((n) => [n.id, drag?.id === n.id ? { ...n, x: drag.x, y: drag.y } : n])); const el = (id) => svg.current.querySelector(`[data-node="${id}"]`);
  const pos = (e) => { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.current.getScreenCTM().inverse()); return [p.x, p.y]; };
  const faceOf = (id) => seenOf(db, id); const car = (id) => isCar(faceOf(id)); const shot = (id) => shotOf(faceOf(id)); const relsFor = (a) => (car(a) ? CAR_RELS : RELS); const link = (a, b) => links.find((l) => l.id === idOf(a, b));
  const save = (a, b, text) => { put((s) => ({ links: [...s.links.filter((l) => l.id !== idOf(a, b)), ...(text ? [{ id: idOf(a, b), a, b, text }] : [])] })); log('config', 'Mối quan hệ', `${text ? `Đặt mối quan hệ ${text.toLowerCase()} giữa` : 'Bỏ mối quan hệ giữa'} ${info(a).full} và ${info(b).full}`, text ? 'PUT' : 'DELETE', '/api/v1/relations'); };
  /** Nối ngay hai lượt rồi mới hỏi mối quan hệ, để đường nối không mất khi bảng chọn bị đóng */
  const join = (a, b) => { setFrom(''); setMenu(null); if (!link(a, b)) save(a, b, UNSET); setRel({ a, b, el: el(b) }); };
  /** Bấm ảnh thứ nhất: mở bảng và chờ ảnh thứ hai. Bấm tiếp một ảnh khác thì nối */
  const act = (id) => { onPick(id); if (from && from !== id) return join(from, id); setFrom(nodes.length > 1 ? id : ''); return setMenu({ id, el: el(id) }); };
  const start = (id) => (from && from !== id ? join(from, id) : setFrom(id)); const key = (f) => (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); f(); } };
  /** Chỉ gỡ khỏi khối: lượt đó và mối quan hệ đã đặt vẫn giữ, thêm lại thì hiện lại */
  const remove = (id) => { put((s) => ({ nodes: s.nodes.filter((n) => n.id !== id) })); setMenu(null); if (from === id) setFrom(''); };
  // kéo ảnh để đổi chỗ; nhấc tay khi chưa kéo thì là bấm
  const down = (id) => (e) => { if (e.button) return; e.currentTarget.setPointerCapture(e.pointerId); const [x, y] = pos(e); last.current = { id, x, y, dx: at[id].x - x, dy: at[id].y - y, moved: false }; };
  const move = (e) => { const l = last.current; if (!l) return; const [x, y] = pos(e); if (!l.moved && near(l, x, y) < 5) return; l.moved = true; if (l.wire) setWire({ a: l.id, x, y }); else { const [nx, ny] = clamp(x + l.dx, y + l.dy); l.to = [nx, ny]; setDrag({ id: l.id, x: nx, y: ny }); } };
  const up = (e) => {
    const l = last.current; last.current = null; setDrag(null); setWire(null); if (!l) return;
    if (l.wire) { if (!l.moved) return start(l.id); const [x, y] = pos(e); const hit = nodes.find((n) => n.id !== l.id && near(n, x, y) < R + 12); return hit && join(l.id, hit.id); }
    if (!l.moved) return act(l.id); return put((s) => ({ nodes: s.nodes.map((n) => (n.id === l.id ? { ...n, x: l.to[0], y: l.to[1] } : n)) }));
  };
  const stop = () => { last.current = null; setDrag(null); setWire(null); };
  const downWire = (id) => (e) => { if (e.button) return; e.stopPropagation(); e.currentTarget.setPointerCapture(e.pointerId); const [x, y] = pos(e); last.current = { id, x, y, wire: true, moved: false }; };
  const drop = (e) => { e.preventDefault(); setOver(false); const f = seenOf(getDb(), e.dataTransfer.getData('text/plain')); if (f) addToBoard(f, pos(e)); };
  const openRel = (l) => setRel({ a: l.a, b: l.b, el: svg.current.querySelector(`[data-link="${l.id}"] rect`) });
  /** Chỗ đặt nhãn trên đường nối: gần giữa nhất mà không đè lên ảnh và chữ của mục nào */
  const spotOf = (l) => { const [p, q] = [at[l.a], at[l.b]]; const half = Math.min(l.text.length, 22) * 3.5 + 9; const all = [0.5, 0.43, 0.57, 0.36, 0.64, 0.29, 0.71].map((t) => [p.x + (q.x - p.x) * t, p.y + (q.y - p.y) * t]); const hits = ([x, y]) => nodes.some(({ id }) => { const [dx, dy] = [Math.abs(at[id].x - x), y - at[id].y]; return (dy > -45 && dy < 34 && dx < half + 34) || (dy >= 34 && dy < 90 && dx < half + 46); }); return all.find((s) => !hits(s)) ?? all[0]; };
  const shown = links.filter((l) => at[l.a] && at[l.b]); const cur = rel && link(rel.a, rel.b); const met = rel && together(rel.a, rel.b);
  return (
    <div className={clsx('relative overflow-x-auto rounded-xl border-2 border-dashed transition-colors', over ? 'border-sky-500 bg-sky-50/60 dark:bg-sky-950/30' : nodes.length ? 'border-transparent' : 'border-slate-300 dark:border-slate-600')}
      onDragOver={(e) => { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; if (!over) setOver(true); }} onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOver(false); }} onDrop={drop}>
      {!nodes.length && <div className={clsx('pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 p-4 text-center', T3)}><MousePointerClick size={26} aria-hidden /><b className={clsx('text-sm', T1)}>Kéo ảnh nhận diện vào đây</b><span className="text-xs">hoặc bấm vào một lượt để thêm</span></div>}
      {from && <div role="status" className={clsx('absolute left-2 top-2 z-10 flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-semibold', TONE.sky.soft)}>Bấm ảnh thứ hai để nối với {info(from).full}<Btn sm onClick={() => setFrom('')}>Hủy</Btn></div>}
      <svg ref={svg} onPointerDown={(e) => { if (e.target === svg.current && !menu) setFrom(''); }} viewBox={`0 0 ${W} ${H}`} className={clsx('mx-auto block w-full select-none xl:h-[36rem]', nodes.length > 0 && 'min-w-[36rem]')} role="group" aria-label="Khối nối mối quan hệ">
        <clipPath id={clip}><circle r="25" /></clipPath><clipPath id={`${clip}xe`}><rect x="-25" y="-25" width="50" height="50" rx="7" /></clipPath>
        {wire && <line x1={at[wire.a].x} y1={at[wire.a].y} x2={wire.x} y2={wire.y} strokeWidth="2.5" strokeDasharray="6 5" className="stroke-sky-500" />}
        {shown.map((l) => { const [p, q] = [at[l.a], at[l.b]]; return (
          <g key={l.id} onClick={() => openRel(l)} className="group cursor-pointer" aria-hidden>
            <line x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke="transparent" strokeWidth="18" /><line x1={p.x} y1={p.y} x2={q.x} y2={q.y} strokeWidth="2.5" strokeDasharray={l.text === UNSET ? '6 5' : undefined} className="stroke-slate-300 group-hover:stroke-sky-500 dark:stroke-slate-600" />
          </g>); })}
        {nodes.map(({ id }) => { const { x, y } = at[id]; const v = info(id); const xe = car(id); const on = from === id || wire?.a === id; const say = from && !on ? `Nối với ${v.full}` : `${v.full}, ${v.role}. Mở bảng chọn`; return (
          <g key={id} transform={`translate(${x} ${y})`}>
            <g data-node={id} role="button" tabIndex={0} aria-haspopup="dialog" aria-expanded={menu?.id === id} aria-label={say} onPointerDown={down(id)} onPointerMove={move} onPointerUp={up} onPointerCancel={stop} onKeyDown={(e) => (e.key === 'Delete' || e.key === 'Backspace' ? remove(id) : key(() => act(id))(e))} className={clsx('group touch-none outline-none', from ? 'cursor-pointer' : drag?.id === id ? 'cursor-grabbing' : 'cursor-grab')}>
              {sel === id && (xe ? <rect x={-R - 5} y={-R - 5} width={2 * R + 10} height={2 * R + 10} rx="14" className="fill-sky-500/30" /> : <circle r={R + 5} className="fill-sky-500/30" />)}
              {xe ? <rect x={-R} y={-R} width={2 * R} height={2 * R} rx="10" fill={TONE[v.tone].solid} strokeWidth={on ? 5 : 3} className={clsx('group-focus-visible:stroke-sky-500', on ? 'stroke-sky-500' : 'stroke-white dark:stroke-slate-800')} /> : <circle r={R} fill={TONE[v.tone].solid} strokeWidth={on ? 5 : 3} className={clsx('group-focus-visible:stroke-sky-500', on ? 'stroke-sky-500' : 'stroke-white dark:stroke-slate-800')} />}
              <image href={shot(id)} x="-25" y="-25" width="50" height="50" clipPath={`url(#${clip}${xe ? 'xe' : ''})`} aria-hidden />
              {v.icon && <g transform="translate(21 20)" aria-hidden><circle r="11" fill={TONE[v.tone].solid} strokeWidth="2" className="stroke-white dark:stroke-ioc-panel" /><v.icon x="-7" y="-7" width="14" height="14" color="#fff" /></g>}
              <text y="47" textAnchor="middle" strokeWidth="4" style={{ paintOrder: 'stroke' }} className="fill-slate-900 stroke-white text-xs font-semibold dark:fill-slate-100 dark:stroke-ioc-panel">{v.name}</text>
              <text y="61" textAnchor="middle" strokeWidth="4" style={{ paintOrder: 'stroke' }} fill="currentColor" className={clsx('stroke-white text-2xs font-semibold dark:stroke-ioc-panel', TONE[v.tone].text)}>{v.role}</text>
              <text y="74" textAnchor="middle" strokeWidth="4" style={{ paintOrder: 'stroke' }} className="fill-slate-500 stroke-white text-2xs tabular-nums dark:fill-slate-400 dark:stroke-ioc-panel">{v.at}</text>
            </g>
            <g transform="translate(-22 -21)" role="button" tabIndex={0} aria-label={`Bỏ ${v.full} khỏi khối`} onClick={() => remove(id)} onKeyDown={key(() => remove(id))} className="group cursor-pointer text-slate-500 outline-none hover:text-rose-600 focus-visible:text-rose-600 dark:text-slate-300 dark:hover:text-rose-400 dark:focus-visible:text-rose-400"><title>Bỏ khỏi khối</title><circle r="15" fill="transparent" /><circle r="11" strokeWidth="1.5" className="fill-white stroke-slate-300 group-hover:fill-rose-50 group-hover:stroke-rose-500 group-focus-visible:fill-rose-50 group-focus-visible:stroke-rose-500 dark:fill-ioc-panel dark:stroke-slate-600 dark:group-hover:fill-rose-950 dark:group-focus-visible:fill-rose-950" /><X x="-7" y="-7" width="14" height="14" /></g>
            {nodes.length > 1 && <g transform="translate(22 -21)" role="button" tabIndex={0} aria-label={`Nối mối quan hệ từ ${v.full}`} onPointerDown={downWire(id)} onPointerMove={move} onPointerUp={up} onPointerCancel={stop} onKeyDown={key(() => start(id))} className="group cursor-crosshair touch-none text-sky-700 outline-none dark:text-sky-300"><title>Kéo sang ảnh khác để nối</title><circle r="15" fill="transparent" /><circle r="11" strokeWidth="1.5" className="fill-white stroke-sky-500 group-hover:fill-sky-100 group-focus-visible:fill-sky-100 dark:fill-ioc-panel dark:group-hover:fill-sky-900" /><Link2 x="-7" y="-7" width="14" height="14" /></g>}
          </g>); })}
        {shown.map((l) => { const [x, y] = spotOf(l); const text = l.text.length > 22 ? `${l.text.slice(0, 21)}…` : l.text; const w = text.length * 7 + 18; return (
          <g key={l.id} data-link={l.id} transform={`translate(${x} ${y})`} role="button" tabIndex={0} aria-haspopup="dialog" aria-label={`${info(l.a).full} và ${info(l.b).full}: ${l.text}`} onClick={() => openRel(l)} onKeyDown={key(() => openRel(l))} className="group cursor-pointer outline-none">
            <title>{l.text}</title><rect x={-w / 2} y="-12" width={w} height="24" rx="12" className="fill-white stroke-slate-300 group-hover:stroke-sky-500 group-focus-visible:stroke-sky-500 dark:fill-ioc-panel dark:stroke-slate-600" /><text y="4" textAnchor="middle" className="fill-slate-700 text-xs font-semibold dark:fill-slate-200">{text}</text>
          </g>); })}
      </svg>
      {menu && at[menu.id] && car(menu.id) && <CarMenu key={menu.id} {...info(menu.id)} shot={shot(menu.id)} anchor={menu.el} onLink={nodes.length > 1 ? () => { setFrom(menu.id); setMenu(null); } : undefined} onRemove={() => remove(menu.id)} onClose={() => setMenu(null)} />}
      {menu && at[menu.id] && !car(menu.id) && <KindMenu key={menu.id} id={whoOf(faceOf(menu.id))} shot={shot(menu.id)} anchor={menu.el} onDone={() => setFrom('')} onLink={nodes.length > 1 ? () => { setFrom(menu.id); setMenu(null); } : undefined} onRemove={() => remove(menu.id)} onClose={() => setMenu(null)} />}
      {rel && at[rel.a] && at[rel.b] && <PickMenu key={idOf(rel.a, rel.b)} label="Chọn mối quan hệ" anchor={rel.el} opts={[...relsFor(rel.a), ...(cur && !relsFor(rel.a).includes(cur.text) ? [cur.text] : [])].map((t) => [t, t])} isOn={(o) => o[1] === cur?.text} onPick={(o) => save(rel.a, rel.b, o[1])} custom={(t) => [t, t]} placeholder="Mối quan hệ khác" onClose={() => setRel(null)}
        head={<p className={clsx('px-2.5 pb-2 pt-1 text-xs', T3)}>Mối quan hệ<b className={clsx('block text-sm', T1)}>{info(rel.a).full} và {info(rel.b).full}</b>{met.text}</p>}>
        {met.see && <MenuRow icon={Route} tone={T2} onClick={() => { onSee(met.see); setRel(null); }}>Xem các lần đi cùng</MenuRow>}{cur && <MenuRow icon={Unlink} tone={T2} onClick={() => { save(rel.a, rel.b); setRel(null); }}>Bỏ mối quan hệ</MenuRow>}
      </PickMenu>}
    </div>
  );
}
