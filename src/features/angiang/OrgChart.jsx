import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import clsx from 'clsx';
import { Building2, User, Download, Pencil, Route, ChevronDown, ChevronUp, ChevronsDown, ChevronsUp, Users, UserX, X } from 'lucide-react';
import { useDb } from './store';
import { BASE } from './nav';
import { camOf, empOf, kindOf, KINDS } from './data';
import { pairsOf } from './Together';
import { Card, Btn, IconBtn, Badge, Field, Select, Empty, Info2, exportCsv, newPeriod, inPeriod, fmtFull, T1, T2, T3, LINE, BOX, TONE } from './ui';

/* ---------- Tuyến quản lý ---------- */
const emp = (db, id) => db.employees.find((e) => e.id === id);
/** Các cấp trên của một người, từ trực tiếp lên cao nhất */
export function bossesOf(db, id) { const out = []; for (let b = emp(db, emp(db, id)?.boss); b && b.id !== id && !out.includes(b); b = emp(db, b.boss)) out.push(b); return out; }
/** Người có thể làm cấp trên: bỏ chính người đó và mọi cấp dưới, để tuyến quản lý không bị vòng lại */
export const bossOpts = (db, id) => db.employees.filter((e) => e.id !== id && !bossesOf(db, e.id).some((b) => b.id === id));
/** Quan hệ cấp bậc giữa hai người: [nhãn ngắn, câu giải thích] */
export function rankOf(db, a, b) {
  const out = [a, b].map((k) => empOf(db, k)).filter((p) => !p || kindOf(p) !== 'staff');
  if (out.length) return ['Ngoài công ty', `${out.map((p) => `${p?.name ?? 'Người lạ'} (${KINDS[kindOf(p)][0].toLowerCase()})`).join(' và ')} không thuộc sơ đồ cấp bậc.`];
  const [x, y] = [emp(db, a), emp(db, b)]; const [up, vp] = [bossesOf(db, a), bossesOf(db, b)];
  const over = (hi, lo, list) => { const n = list.findIndex((p) => p.id === hi.id) + 1; return n === 1 ? ['Cấp trên, cấp dưới', `${hi.name} là cấp trên trực tiếp của ${lo.name}.`] : ['Cùng tuyến quản lý', `${hi.name} ở trên ${lo.name} ${n} cấp.`]; };
  if (vp.includes(x)) return over(x, y, vp); if (up.includes(y)) return over(y, x, up);
  if (up[0] && up[0] === vp[0]) return ['Cùng cấp trên', `Cả hai cùng báo cáo cho ${up[0].name}.`];
  const top = up.find((p) => vp.includes(p)); const same = x.dept && x.dept === y.dept;
  return [same ? 'Cùng phòng ban' : 'Khác phòng ban', top ? `Cấp trên chung gần nhất là ${top.name}.` : 'Hai người chưa có cấp trên chung.'];
}

/* ---------- Vẽ sơ đồ ---------- */
const CW = 198, CH = 84, GX = 14, GY = 56;
function place(list, shut) {
  const ids = new Set(list.map((e) => e.id)); const kids = {}; const tops = []; const alone = [];
  list.forEach((e) => (ids.has(e.boss) ? (kids[e.boss] ??= []).push(e) : tops.push(e)));
  const at = {}, links = []; let x = 0, deep = 0;
  const put = (e, d) => { deep = Math.max(deep, d); const sub = shut.includes(e.id) ? [] : kids[e.id] ?? []; let cx; if (!sub.length) { cx = x; x += CW + GX; } else { const xs = sub.map((k) => put(k, d + 1)); cx = (xs[0] + xs.at(-1)) / 2; } at[e.id] = { e, x: cx, y: d * (CH + GY) }; sub.forEach((k) => links.push([e.id, k.id])); return cx; };
  tops.forEach((e) => (kids[e.id] ? put(e, 0) : alone.push(e)));
  return { at, links, kids, alone, W: Math.max(x - GX, 0), H: (deep + 1) * (CH + GY) - GY + 14 };
}
const initials = (n) => n.trim().split(/\s+/).slice(-2).map((w) => w[0]).join('').toUpperCase();
const Face = ({ e }) => <span className={clsx('flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-2xs font-bold', TONE.sky.soft)} aria-hidden>{initials(e.name)}</span>;
function Person({ e, dept, on, mate, onPick, className, style }) {
  return (
    <button type="button" data-emp={e.id} aria-pressed={on} onClick={onPick} style={style} className={clsx('flex flex-col justify-center gap-1.5 rounded-xl border bg-white px-3 text-left hover:border-sky-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500/50 dark:bg-ioc-panel', on ? 'border-sky-500 ring-2 ring-sky-500/30' : mate ? 'border-dashed border-sky-500' : LINE, className)}>
      <span className="flex w-full min-w-0 items-center gap-2"><Face e={e} /><span className="min-w-0"><b className={clsx('block truncate text-sm font-bold', T1)}>{e.name}</b><span className={clsx('block truncate text-xs', T2)}>{e.title || 'Chưa có chức vụ'}</span></span></span>
      <span className={clsx('block w-full truncate text-xs', T3)}>{dept(e.dept)}</span>
    </button>
  );
}

/** Sơ đồ cấp bậc nhân sự: ai là cấp trên của ai, và người đang xem thường đi cùng ai */
export default function OrgChart({ dialog: EditDialog }) {
  const db = useDb(); const [sp, go] = useSearchParams(); const nav = useNavigate(); const [dept, setDept] = useState(''); const [shut, setShut] = useState([]); const [edit, setEdit] = useState(null); const box = useRef(null);
  const nameOf = (id) => db.depts.find((d) => d.id === id)?.name ?? 'Chưa xếp phòng'; const cur = emp(db, sp.get('p')); const mate = emp(db, sp.get('with'));
  const list = useMemo(() => db.employees.filter((e) => !dept || e.dept === dept), [db.employees, dept]); const map = useMemo(() => place(list, shut), [list, shut]);
  const pick = (p) => { if (p) { setShut((s) => s.filter((k) => !bossesOf(db, p).some((b) => b.id === k))); if (dept && emp(db, p)?.dept !== dept) setDept(''); } go(p ? { p } : {}); };
  useEffect(() => { const el = cur && box.current?.querySelector(`[data-emp="${cur.id}"]`); const b = box.current; if (el && b) b.scrollTo({ left: el.offsetLeft - b.clientWidth / 2 + CW / 2 }); }, [cur?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const out = () => exportCsv('so_do_cap_bac', ['Mã NV', 'Họ và tên', 'Chức vụ', 'Phòng ban', 'Cấp', 'Cấp trên trực tiếp'], list.map((e) => { const b = bossesOf(db, e.id); return [e.code, e.name, e.title, nameOf(e.dept), b.length + 1, b[0]?.name ?? '']; }));
  return (
    <div className="space-y-4">
      <Card>
        <div className="flex flex-wrap items-end gap-3">
          <Field label="Tìm người" icon={User} className="w-full sm:w-72"><Select value={cur?.id ?? ''} onChange={pick} options={[['', 'Chọn nhân viên'], ...[...db.employees].sort((a, b) => a.name.localeCompare(b.name, 'vi')).map((e) => [e.id, `${e.name} (${e.code})`])]} /></Field>
          <Field label="Phòng ban" icon={Building2} className="w-full sm:w-56"><Select value={dept} onChange={(d) => { setDept(d); if (d && cur && cur.dept !== d) go({}); }} options={[['', 'Tất cả phòng ban'], ...db.depts.map((d) => [d.id, d.name])]} /></Field>
          <span className="flex flex-wrap gap-2 sm:ml-auto"><Btn icon={shut.length ? ChevronsDown : ChevronsUp} onClick={() => setShut(shut.length ? [] : Object.keys(map.kids).filter((k) => bossesOf(db, k).length > 1))}>{shut.length ? 'Mở tất cả' : 'Thu gọn'}</Btn><Btn icon={Download} iconTone="sky" disabled={!list.length} onClick={out}>Xuất báo cáo</Btn></span>
        </div>
      </Card>
      <div className={clsx('grid items-start gap-4', cur && 'xl:grid-cols-[minmax(0,1fr)_20rem]')}>
        <Card title={dept ? nameOf(dept) : 'Toàn công ty'} icon={Users} right={<Badge>{list.length} người</Badge>} className="min-w-0">
          {!list.length ? <Empty icon={Users} title="Chưa có nhân viên" text="Thêm nhân viên hoặc gán người vào phòng ban này." /> : <>
            {map.W > 0 && <div ref={box} className="relative overflow-x-auto pb-2"><div className="relative mx-auto" style={{ width: map.W, height: map.H }}>
              <svg width={map.W} height={map.H} className="absolute inset-0" aria-hidden>{map.links.map(([a, b]) => { const [p, q] = [map.at[a], map.at[b]]; const x1 = p.x + CW / 2, x2 = q.x + CW / 2, y1 = p.y + CH, my = y1 + GY / 2; const line = cur && [cur.id, ...bossesOf(db, cur.id).map((e) => e.id)].includes(b); return <path key={b} d={`M${x1} ${y1} V${my} H${x2} V${q.y}`} fill="none" strokeWidth={line ? 2.5 : 1.5} className={line ? 'stroke-sky-500' : 'stroke-slate-300 dark:stroke-slate-600'} />; })}</svg>
              {Object.values(map.at).sort((a, b) => a.y - b.y || a.x - b.x).map(({ e, x, y }) => { const n = map.kids[e.id]?.length; const off = shut.includes(e.id); return <div key={e.id}><Person e={e} dept={nameOf} on={cur?.id === e.id} mate={mate?.id === e.id} onPick={() => pick(e.id)} className="absolute" style={{ left: x, top: y, width: CW, height: CH }} />{n > 0 && <button type="button" aria-expanded={!off} aria-label={`${off ? 'Mở' : 'Thu gọn'} ${n} cấp dưới của ${e.name}`} onClick={() => setShut(off ? shut.filter((k) => k !== e.id) : [...shut, e.id])} title={`${off ? 'Mở' : 'Thu gọn'} ${n} cấp dưới`} style={{ left: x + CW / 2, top: y + CH - 12 }} className={clsx('absolute flex h-6 -translate-x-1/2 items-center justify-center gap-1 whitespace-nowrap rounded-full', off ? 'px-2.5' : 'w-6', ' border bg-white text-xs font-bold hover:border-sky-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500/50 dark:bg-ioc-panel', LINE, T2)}>{off ? <>{n} cấp dưới<ChevronDown size={14} aria-hidden /></> : <ChevronUp size={14} aria-hidden />}</button>}</div>; })}
            </div></div>}
            {map.alone.length > 0 && <div className={clsx(map.W > 0 && ['mt-4 border-t pt-4', LINE])}><p className={clsx('mb-2 flex items-center gap-1.5 text-xs font-semibold', T2)}><UserX size={14} aria-hidden />{dept ? 'Không có cấp trên hoặc cấp dưới trong phòng này' : 'Chưa xếp cấp trên'}</p><div className="flex flex-wrap gap-3">{map.alone.map((e) => <Person key={e.id} e={e} dept={nameOf} on={cur?.id === e.id} mate={mate?.id === e.id} onPick={() => pick(e.id)} style={{ width: CW, height: CH }} />)}</div></div>}
          </>}
        </Card>
        {cur && <Detail key={cur.id} e={cur} mate={mate} dept={nameOf(cur.dept)} onPick={pick} onEdit={() => setEdit(cur)} onTrace={() => nav(`${BASE}/ai-modules/face?tab=trace&p=${cur.id}`)} />}
      </div>
      {edit && <EditDialog v={edit} onClose={() => setEdit(null)} />}
    </div>
  );
}

function Detail({ e, mate, dept, onPick, onEdit, onTrace }) {
  const db = useDb(); const up = bossesOf(db, e.id); const down = db.employees.filter((x) => x.boss === e.id); const seen = db.faces.find((f) => f.emp === e.id);
  const pals = useMemo(() => pairsOf(db.faces.filter((x) => inPeriod(newPeriod('month'))(x.t)), (x) => (empOf(db, x.emp) ? x.emp : null), 30000).filter((p) => p.n >= 3 && (p.a === e.id || p.b === e.id)).map((p) => ({ ...p, who: empOf(db, p.a === e.id ? p.b : p.a) })), [db.faces, db.employees, db.subjects, e.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const Go = ({ p }) => <button type="button" onClick={() => onPick(p.id)} className={clsx('font-semibold hover:underline', TONE.sky.text)}>{p.name}</button>;
  return (
    <Card title={e.name} sub={e.title || 'Chưa có chức vụ'} icon={User} right={<IconBtn icon={X} label="Đóng" onClick={() => onPick('')} />} body="space-y-4 p-4">
      <div className="grid grid-cols-2 gap-2"><Info2 label="Mã nhân viên">{e.code}</Info2><Info2 label="Cấp bậc">Cấp {up.length + 1}</Info2></div>
      <dl className={clsx('space-y-2 text-sm', T2)}><div><dt className="text-xs font-semibold">Phòng ban</dt><dd>{dept}</dd></div><div><dt className="text-xs font-semibold">Cấp trên trực tiếp</dt><dd>{up[0] ? <Go p={up[0]} /> : 'Không có'}</dd></div><div><dt className="text-xs font-semibold">Cấp dưới trực tiếp ({down.length})</dt><dd className="flex flex-wrap gap-x-3">{down.length ? down.map((d) => <Go key={d.id} p={d} />) : 'Không có'}</dd></div><div><dt className="text-xs font-semibold">Nhận diện gần nhất</dt><dd>{seen ? `${fmtFull(seen.t)} · ${camOf(db, seen.cam)?.name ?? '—'}` : 'Chưa ghi nhận'}</dd></div></dl>
      <div><h3 className={clsx('mb-2 text-xs font-semibold', T2)}>Thường đi cùng trong tháng</h3>{pals.length ? <ul className="space-y-2">{pals.map((p) => { const [l, text] = rankOf(db, e.id, p.who.id); return <li key={p.id} className={clsx(BOX, 'p-2.5', mate?.id === p.who.id && '!border-sky-500')}><div className="flex items-center justify-between gap-2"><b className={clsx('truncate text-sm', T1)}>{p.who.name}</b><span className={clsx('shrink-0 text-xs font-semibold tabular-nums', T2)}>{p.n} lần</span></div><Badge className="my-1">{l}</Badge><p className={clsx('text-xs', T2)}>{text}</p></li>; })}</ul> : <p className={clsx('text-sm', T2)}>Chưa thấy đi cùng ai từ 3 lần trở lên.</p>}</div>
      <div className="flex flex-wrap gap-2"><Btn sm icon={Pencil} onClick={onEdit}>Sửa cấp trên</Btn><Btn sm icon={Route} onClick={onTrace}>Lộ trình</Btn></div>
    </Card>
  );
}
