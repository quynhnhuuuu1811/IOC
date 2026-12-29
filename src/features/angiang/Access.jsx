import { useState } from 'react';
import clsx from 'clsx';
import { UserCheck, Plus, Pencil, Trash2, Save, ShieldCheck, ShieldAlert, FlaskConical, Search } from 'lucide-react';
import { useDb, save, remove, uid } from './store';
import { camOf, empOf, kindOf, judge, peopleOf, KINDS, REASONS, WD } from './data';
import { Card, Btn, IconBtn, Badge, Field, Input, Select, Switch, Tick, Chips, Table, stt, Strong, Empty, Modal, Confirm, SearchInput, toast, match, isoMin, T1, T2, T3, BOX, TONE } from './ui';

const KS = Object.entries(KINDS).filter(([k]) => !['stranger', 'black'].includes(k)).map(([k, v]) => [k, v[0]]);
function RuleDialog({ v: init, onClose }) {
  const db = useDb(); const zones = db.conds.filter((c) => c.mod === 'ZONE'); const [q, setQ] = useState(''); const [v, setV] = useState(init ?? { id: uid('q'), name: '', cond: zones[0]?.id ?? '', depts: [], kinds: [], people: [], from: '07:00', to: '18:00', days: [1, 2, 3, 4, 5], on: true }); const set = (k) => (x) => setV({ ...v, [k]: x });
  const list = peopleOf(db).filter((p) => kindOf(p) !== 'black' && match(q, p.name, p.code)); const none = !v.depts.length && !v.kinds.length && !v.people.length; const same = v.from === v.to;
  const need = !v.name.trim() ? 'Nhập tên quy tắc.' : none ? 'Chọn ít nhất một nhóm hoặc một người.' : !v.days.length ? 'Chọn ít nhất một ngày.' : same ? 'Giờ kết thúc phải khác giờ bắt đầu.' : '';
  return <Modal title={init ? 'Sửa quy tắc' : 'Thêm quy tắc'} sub="Ai được vào vùng này và vào lúc nào" icon={UserCheck} size="max-w-3xl" onClose={onClose} footer={<>{need && <span className={clsx('mr-auto self-center text-xs', T3)}>{need}</span>}<Btn onClick={onClose}>Hủy</Btn><Btn variant="primary" icon={Save} disabled={!!need || !v.cond} onClick={() => { save('access', { ...v, name: v.name.trim() }, { text: `${init ? 'Sửa' : 'Thêm'} quy tắc ${v.name}`, res: 'Người được phép', method: init ? 'PUT' : 'POST' }); toast('Đã lưu quy tắc'); onClose(); }}>Lưu</Btn></>}>
    <div className="grid gap-4 sm:grid-cols-2"><Field label="Tên quy tắc" required><Input value={v.name} onChange={(e) => set('name')(e.target.value)} placeholder="Ví dụ: Cửa phòng máy chủ" /></Field><Field label="Vùng"><Select value={v.cond} onChange={set('cond')} options={zones.map((c) => [c.id, `${c.name} (${camOf(db, c.cam)?.name.slice(0, 5)})`])} /></Field>
      <Field label="Phòng ban được phép" group><Chips options={db.depts.map((d) => [d.id, d.name])} value={v.depts} onChange={set('depts')} /></Field><Field label="Loại đối tượng được phép" group><Chips options={KS} value={v.kinds} onChange={set('kinds')} /></Field>
      <Field label="Được vào từ"><Input type="time" value={v.from} onChange={(e) => set('from')(e.target.value)} /></Field><Field label="Đến" hint={v.to < v.from ? 'Qua đêm' : undefined}><Input type="time" value={v.to} onChange={(e) => set('to')(e.target.value)} /></Field>
      <Field label="Ngày áp dụng" group className="sm:col-span-2"><Chips options={WD} value={v.days} onChange={set('days')} /></Field>
      <Field label={`Thêm từng người (đã chọn ${v.people.length})`} group className="sm:col-span-2"><SearchInput aria-label="Tìm người" placeholder="Tên hoặc mã..." value={q} onChange={setQ} /><ul className="mt-2 grid max-h-52 gap-1.5 overflow-y-auto sm:grid-cols-2">{list.map((p) => <li key={p.id}><Tick className={clsx(BOX, 'w-full !rounded-lg px-2.5 py-1.5')} checked={v.people.includes(p.id)} onChange={(on) => set('people')(on ? [...v.people, p.id] : v.people.filter((x) => x !== p.id))}><span className="min-w-0"><b className={clsx('block truncate', T1)}>{p.name}</b><span className={clsx('text-xs', T3)}>{KINDS[kindOf(p)][0]}</span></span></Tick></li>)}</ul></Field></div></Modal>;
}
function TryRule() {
  const db = useDb(); const [id, setId] = useState(''); const [rid, setRid] = useState(''); const [at, setAt] = useState(isoMin(Date.now())); const rule = db.access.find((r) => r.id === rid) ?? db.access[0]; const bad = rule && at && judge(rule, empOf(db, id), new Date(at));
  return <Card title="Thử quy tắc" sub="Xem hệ thống có cảnh báo hay không" icon={FlaskConical} body="space-y-3 p-4">{!rule ? <Empty icon={FlaskConical} title="Chưa có quy tắc để thử" /> : <>
    <Field label="Quy tắc"><Select value={rule.id} onChange={setRid} options={db.access.map((r) => [r.id, r.name])} /></Field><Field label="Người xuất hiện" icon={Search}><Select value={id} onChange={setId} options={[['', 'Người lạ'], ...peopleOf(db).map((p) => [p.id, `${p.name} (${KINDS[kindOf(p)][0]})`])]} /></Field><Field label="Lúc"><Input type="datetime-local" value={at} onChange={(e) => setAt(e.target.value)} /></Field>
    <div role="status" className={clsx('flex items-start gap-2.5 rounded-xl border p-3 text-sm', TONE[!rule.on ? 'slate' : bad ? 'rose' : 'emerald'].soft)}>{bad ? <ShieldAlert size={18} className="shrink-0" aria-hidden /> : <ShieldCheck size={18} className="shrink-0" aria-hidden />}<span>{!rule.on ? 'Quy tắc đang tắt nên không cảnh báo.' : bad ? <><b>Cảnh báo:</b> {REASONS[bad][0].toLowerCase()}.</> : <><b>Được phép vào,</b> không cảnh báo.</>}</span></div></>}</Card>;
}
/** Quy tắc người được phép vào vùng: nền tảng của cảnh báo Người không có nhiệm vụ */
export default function Access() {
  const db = useDb(); const [dlg, setDlg] = useState(null); const [del, setDel] = useState(null); const none = !db.conds.some((c) => c.mod === 'ZONE');
  const Allowed = ({ r }) => <span className="flex max-w-md flex-wrap gap-1.5">{r.depts.map((d) => <Badge key={d} tone="sky">{db.depts.find((x) => x.id === d)?.name ?? 'Phòng đã xóa'}</Badge>)}{r.kinds.map((k) => <Badge key={k} tone={KINDS[k][1]}>{KINDS[k][0]}</Badge>)}{r.people.map((p) => empOf(db, p) && <Badge key={p}>{empOf(db, p).name}</Badge>)}</span>;
  return (
    <div className="grid items-start gap-4 xl:grid-cols-[1fr_20rem]">
      <Card page title="Người được phép vào vùng" sub="Người ngoài danh sách sẽ bị cảnh báo là không có nhiệm vụ" icon={UserCheck} right={<Btn variant="primary" icon={Plus} disabled={none} onClick={() => setDlg({})}>Thêm quy tắc</Btn>}>
        <Table rows={db.access} noun="quy tắc" minW="min-w-[900px]" empty={<Empty icon={UserCheck} title="Chưa có quy tắc nào" text={none ? 'Vẽ một vùng ở mục Vùng và điều kiện trước.' : 'Khi chưa có quy tắc, hệ thống chỉ cảnh báo người lạ.'} />} cols={[stt, { h: 'Quy tắc', r: (r) => <><Strong>{r.name}</Strong><span className={clsx('block text-xs', T3)}>{db.conds.find((c) => c.id === r.cond)?.name}</span></> }, { h: 'Người được phép', r: (r) => <Allowed r={r} /> }, { h: 'Thời gian', r: (r) => <span className={T2}><span className="whitespace-nowrap tabular-nums">{r.from} – {r.to}</span><span className={clsx('block text-xs', T3)}>{r.days.length === 7 ? 'Cả tuần' : WD.filter(([d]) => r.days.includes(d)).map((x) => x[1]).join(', ')}</span></span> }, { h: 'Đang dùng', r: (r) => <Switch on={r.on} label={`Dùng quy tắc ${r.name}`} onChange={(on) => save('access', { id: r.id, on }, { text: `${on ? 'Bật' : 'Tắt'} quy tắc ${r.name}`, res: 'Người được phép' })} /> }, { h: 'Thao tác', c: '!text-center', r: (r) => <span className="flex justify-center gap-1.5"><IconBtn icon={Pencil} label={`Sửa ${r.name}`} onClick={() => setDlg(r)} /><IconBtn icon={Trash2} tone="rose" label={`Xóa ${r.name}`} onClick={() => setDel(r)} /></span> }]} />
      </Card>
      <TryRule />
      {dlg && <RuleDialog v={dlg.id ? dlg : null} onClose={() => setDlg(null)} />}{del && <Confirm title="Xóa quy tắc" onClose={() => setDel(null)} onOk={() => { remove('access', del.id, { text: `Xóa quy tắc ${del.name}`, res: 'Người được phép' }); toast('Đã xóa quy tắc'); }}>Xóa quy tắc <Strong>{del.name}</Strong>? Vùng này sẽ chỉ còn cảnh báo người lạ.</Confirm>}
    </div>
  );
}
