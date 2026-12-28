import { useId, useMemo, useState } from 'react';
import clsx from 'clsx';
import { Waypoints, Network, Calendar, Clock, Hash, Download, Eye, Route, X, List } from 'lucide-react';
import { useDb } from './store';
import { camOf } from './data';
import { Card, Btn, IconBtn, Badge, Field, Select, Period, newPeriod, inPeriod, Table, stt, Strong, Empty, Modal, Info2, Dots, exportCsv, fmtFull, isoDay, T1, T2, T3, LINE, BOX, TONE } from './ui';

const SAME = 5 * 60000; // cùng cặp, cùng camera trong 5 phút chỉ tính một lần
/** Các cặp cùng qua một camera, cách nhau không quá gap mili giây */
export function pairsOf(items, keyOf, gap) {
  const cams = {}; items.forEach((x) => { if (keyOf(x)) (cams[x.cam] ??= []).push(x); }); const map = new Map();
  Object.values(cams).forEach((l) => { l.sort((a, b) => a.t - b.t); l.forEach((x, i) => { for (let j = i + 1; j < l.length && l[j].t - x.t <= gap; j++) { const y = l[j]; const [a, b] = [keyOf(x), keyOf(y)].sort(); if (a === b) continue; const id = `${a}|${b}`; const p = map.get(id) ?? { id, a, b, meets: [] }; if (!p.meets.some((m) => m.cam === x.cam && Math.abs(m.t - x.t) < SAME)) p.meets.push({ id: x.id + y.id, t: x.t, cam: x.cam, d: y.t - x.t, first: keyOf(x) }); map.set(id, p); } }); });
  return [...map.values()].map((p) => ({ ...p, meets: p.meets.sort((x, y) => y.t - x.t), n: p.meets.length, days: new Set(p.meets.map((m) => isoDay(m.t))).size, cams: [...new Set(p.meets.map((m) => m.cam))] })).sort((x, y) => y.n - x.n);
}
const W = 640, H = 490;
export function Graph({ pairs, info, sel, onSel, onPair, onOpen, noun }) {
  const clip = `mat${useId().replace(/:/g, '')}`;
  const deg = {}; pairs.forEach((p) => { deg[p.a] = (deg[p.a] ?? 0) + p.n; deg[p.b] = (deg[p.b] ?? 0) + p.n; }); const keys = Object.keys(deg).sort((a, b) => deg[b] - deg[a]).slice(0, 14);
  // xếp người cùng nhóm cạnh nhau để đường nối ít cắt nhau
  const order = []; const go = (k) => { if (order.includes(k) || !keys.includes(k)) return; order.push(k); pairs.filter((p) => p.a === k || p.b === k).forEach((p) => go(p.a === k ? p.b : p.a)); }; keys.forEach(go);
  const at = Object.fromEntries(order.map((k, i) => { const an = (i / order.length) * Math.PI * 2 - Math.PI / 2; return [k, [W / 2 + Math.cos(an) * 225, H / 2 - 8 + Math.sin(an) * 165]]; })); const max = Math.max(...pairs.map((p) => p.n), 1);
  const press = (f) => (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); f(); } };
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="mx-auto w-full min-w-[36rem] max-w-2xl" role="group" aria-label={`Sơ đồ quan hệ giữa những ${noun}`}>
      {pairs.filter((p) => at[p.a] && at[p.b]).map((p) => { const [x1, y1] = at[p.a], [x2, y2] = at[p.b]; const mx = (x1 + x2) / 2, my = (y1 + y2) / 2; return <g key={p.id} role="button" tabIndex={0} aria-label={`${info(p.a).name} và ${info(p.b).name}: ${p.n} lần`} onClick={() => onPair(p)} onKeyDown={press(() => onPair(p))} className="group cursor-pointer outline-none"><line x1={x1} y1={y1} x2={x2} y2={y2} stroke="transparent" strokeWidth="18" /><line x1={x1} y1={y1} x2={x2} y2={y2} strokeWidth={1.5 + (p.n / max) * 6} className="stroke-slate-300 group-hover:stroke-sky-500 group-focus-visible:stroke-sky-500 dark:stroke-slate-600" /><circle cx={mx} cy={my} r="12" className="fill-white stroke-slate-300 dark:fill-ioc-panel dark:stroke-slate-600" /><text x={mx} y={my + 4} textAnchor="middle" className="fill-slate-700 text-xs font-bold dark:fill-slate-200">{p.n}</text></g>; })}
      <clipPath id={clip}><circle r="25" /></clipPath>
      {order.map((k) => {
        const [x, y] = at[k]; const v = info(k); const act = () => (onOpen ? onOpen(k) : onSel(sel === k ? '' : k));
        // tên nằm phía ngoài vòng để đường nối không chạy qua chữ
        const up = y < H / 2 - 8; const side = Math.abs(x - W / 2) < 1 ? 0 : Math.sign(x - W / 2) * 14;
        return (
          <g key={k} transform={`translate(${x} ${y})`} role="button" tabIndex={0} aria-pressed={onOpen ? undefined : sel === k} aria-label={onOpen ? `Lịch sử truy vết của ${v.name}` : `Chỉ xem ${v.name}`} onClick={act} onKeyDown={press(act)} className="group cursor-pointer outline-none">
            {onOpen && <title>Xem lịch sử truy vết</title>}
            <circle r="29" fill={TONE[v.tone].solid} className={clsx('group-focus-visible:stroke-sky-500', sel === k ? 'stroke-sky-500' : 'stroke-white dark:stroke-slate-800')} strokeWidth={sel === k ? 5 : 3} />
            {v.photo ? <image href={v.photo} x="-25" y="-25" width="50" height="50" clipPath={`url(#${clip})`} aria-hidden /> : <text y="5" textAnchor="middle" fill="#fff" className="text-sm font-bold">{v.short}</text>}
            <text x={side} y={(up ? -38 : 47) - (up && v.role ? 14 : 0)} textAnchor="middle" strokeWidth="4" style={{ paintOrder: 'stroke' }} className={clsx('fill-slate-900 stroke-white text-xs font-semibold dark:fill-slate-100 dark:stroke-ioc-panel', onOpen && 'group-hover:fill-sky-700 group-hover:underline dark:group-hover:fill-sky-300')}>{v.name}</text>
            {v.role && <text x={side} y={up ? -38 : 61} textAnchor="middle" strokeWidth="4" style={{ paintOrder: 'stroke' }} className="fill-slate-600 stroke-white text-2xs dark:fill-slate-300 dark:stroke-ioc-panel">{v.role}</text>}
          </g>
        );
      })}
    </svg>
  );
}
/** Phân tích người hoặc xe thường đi cùng nhau, dùng chung cho Khuôn mặt và Biển số */
export default function Together({ title, noun, icon, items, keyOf, info, legend, onTrace, trace: Trace, rank, onChart, file }) {
  const db = useDb(); const [per, setPer] = useState(newPeriod('month')); const [gap, setGap] = useState(30); const [min, setMin] = useState(3); const [sel, setSel] = useState(''); const [see, setSee] = useState(null); const [who, setWho] = useState('');
  const all = useMemo(() => pairsOf(items.filter((x) => inPeriod(per)(x.t)), keyOf, gap * 1000).filter((p) => p.n >= min), [items, per, gap, min]); // eslint-disable-line react-hooks/exhaustive-deps
  const keys = [...new Set(all.flatMap((p) => [p.a, p.b]))].sort((a, b) => info(a).name.localeCompare(info(b).name, 'vi')); const cur = keys.includes(sel) ? sel : ''; const pairs = cur ? all.filter((p) => p.a === cur || p.b === cur) : all; const cam = (id) => camOf(db, id)?.name ?? '—';
  const Who = ({ k }) => { const v = info(k); return <span className="flex items-center gap-2"><span className={clsx('h-2.5 w-2.5 shrink-0 rounded-full', TONE[v.tone].bar)} /><span>{Trace ? <button type="button" title="Xem lịch sử truy vết" onClick={() => setWho(k)} className={clsx('text-left font-semibold hover:text-sky-700 hover:underline dark:hover:text-sky-300', T1)}>{v.name}</button> : <Strong>{v.name}</Strong>}<span className={clsx('block text-xs', T3)}>{v.role ?? v.sub}</span></span></span>; };
  return (
    <div className="space-y-4">
      <Card page title={title} sub={`Tìm những ${noun} nhiều lần qua cùng một camera, gần như cùng lúc. Mỗi camera tính một lần.`} icon={Waypoints} body="flex flex-wrap items-end gap-3 p-4">
        <Field label="Khung thời gian" icon={Calendar} group><Period value={per} onChange={setPer} /></Field>
        <Field label="Cách nhau tối đa" icon={Clock} className="w-40"><Select value={gap} onChange={(v) => setGap(+v)} options={[[10, '10 giây'], [30, '30 giây'], [60, '1 phút'], [120, '2 phút']]} /></Field>
        <Field label="Số lần tối thiểu" icon={Hash} className="w-36"><Select value={min} onChange={(v) => setMin(+v)} options={[2, 3, 5, 10].map((n) => [n, `${n} lần`])} /></Field>
        <Field label={noun === 'xe' ? 'Biển số' : 'Đối tượng'} icon={icon} className="w-52"><Select value={cur} onChange={setSel} options={[['', noun === 'xe' ? 'Tất cả xe' : 'Tất cả mọi người'], ...keys.map((k) => [k, info(k).name])]} /></Field>
        <Btn icon={Download} iconTone="sky" className="sm:ml-auto" disabled={!pairs.length} onClick={() => exportCsv(file, ['Bên thứ nhất', 'Bên thứ hai', 'Số lần', 'Số ngày', 'Camera', 'Gần nhất'], pairs.map((p) => [info(p.a).name, info(p.b).name, p.n, p.days, p.cams.map(cam).join('; '), fmtFull(p.meets[0].t)]))}>Xuất báo cáo</Btn>
      </Card>
      {!pairs.length ? <Card><Empty icon={Waypoints} title={`Không có ${noun} nào đi cùng nhau`} text="Giảm số lần tối thiểu, tăng khoảng cách thời gian hoặc chọn khung thời gian rộng hơn." /></Card>
        : <div className="grid items-start gap-4 xl:grid-cols-2">
          <Card title="Sơ đồ quan hệ" icon={Waypoints} right={cur ? <Btn sm icon={X} onClick={() => setSel('')}>Bỏ chọn {info(cur).name}</Btn> : <Badge>{new Set(pairs.flatMap((p) => [p.a, p.b])).size} {noun} · {pairs.length} liên kết</Badge>}><div className="overflow-x-auto"><Graph pairs={pairs} info={info} sel={cur} onSel={setSel} onPair={setSee} onOpen={Trace && setWho} noun={noun} /></div><div className={clsx('mt-3 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 border-t pt-3 text-xs', LINE, T2)}><Dots items={legend} />
            <span className={clsx('flex items-center gap-2 sm:border-l sm:pl-5', LINE)}><svg width="44" height="18" aria-hidden><line x1="0" y1="9" x2="44" y2="9" strokeWidth="3" className="stroke-slate-300 dark:stroke-slate-600" /><circle cx="22" cy="9" r="8" className="fill-white stroke-slate-300 dark:fill-ioc-panel dark:stroke-slate-600" /><text x="22" y="12.5" textAnchor="middle" style={{ fontSize: 10 }} className="fill-slate-700 font-bold dark:fill-slate-200">n</text></svg>Số lần đi cùng</span></div></Card>
          <Card title="Danh sách cặp đi cùng" icon={List} right={<Badge>{pairs.length} cặp</Badge>}><Table rows={pairs} noun="cặp" minW="min-w-[600px]" cols={[stt, { h: 'Bên thứ nhất', r: (p) => <Who k={p.a} /> }, { h: 'Bên thứ hai', r: (p) => <Who k={p.b} /> }, { h: 'Số lần', c: '!text-center', sort: (p) => p.n, r: (p) => <Badge pill tone="sky">{p.n} lần</Badge> }, { h: 'Số ngày', c: '!text-center', sort: (p) => p.days, r: (p) => p.days }, { h: '', r: (p) => <IconBtn icon={Eye} label={`Xem các lần của ${info(p.a).name} và ${info(p.b).name}`} onClick={() => setSee(p)} /> }]} /></Card>
        </div>}
      <p className={clsx('text-xs', T2)}>Kết quả chỉ cho biết những {noun} này xuất hiện gần nhau, chưa đủ để kết luận họ có quan hệ. Cần người xem lại hình ảnh trước khi xử lý.</p>
      {who && <Trace id={who} per={per} onClose={() => setWho('')} action={<Btn icon={Waypoints} onClick={() => { setSel(cur === who ? '' : who); setWho(''); }}>{cur === who ? 'Xem tất cả quan hệ' : 'Chỉ xem quan hệ của người này'}</Btn>} />}
      {see && <Modal title={`${info(see.a).name} và ${info(see.b).name}`} sub={`Đi cùng ${see.n} lần trong ${see.days} ngày`} icon={Waypoints} size="max-w-3xl" onClose={() => setSee(null)} footer={<>{[see.a, see.b].map((k) => <Btn key={k} icon={Route} onClick={() => onTrace(k)}>Lộ trình {info(k).name}</Btn>)}<Btn onClick={() => setSee(null)}>Đóng</Btn></>}>
        <div className="mb-4 grid grid-cols-3 gap-2.5"><Info2 label="Số lần">{see.n}</Info2><Info2 label="Số camera">{see.cams.length}</Info2><Info2 label="Gần nhất">{fmtFull(see.meets[0].t)}</Info2></div>
        {rank && (() => { const [l, text, inside] = rank(see); return <div className={clsx(BOX, 'mb-4 flex flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2.5 text-sm', T2)}><span className="text-xs font-semibold">Quan hệ cấp bậc</span><Badge>{l}</Badge><span className="min-w-0 flex-1">{text}</span>{inside && <Btn sm icon={Network} onClick={() => onChart(inside)}>Xem sơ đồ cấp bậc</Btn>}</div>; })()}
        <Table rows={see.meets} noun="lần" minW="min-w-[560px]" cols={[stt, { h: 'Thời gian', r: (m) => <span className="tabular-nums">{fmtFull(m.t)}</span> }, { h: 'Camera', r: (m) => <Strong>{cam(m.cam)}</Strong> }, { h: 'Đi trước', r: (m) => info(m.first).name }, { h: 'Cách nhau', r: (m) => `${Math.max(1, Math.round(m.d / 1000))} giây` }]} />
      </Modal>}
    </div>
  );
}
