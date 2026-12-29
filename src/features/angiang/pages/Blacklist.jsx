import { useState } from 'react';
import clsx from 'clsx';
import { Download, ImageUp, Pencil, Plus, Route, Search, ShieldAlert, Trash2 } from 'lucide-react';
import { useDb, save, remove, uid } from '../store';
import { empOf, kindOf, peopleOf, whoOf } from '../data';
import { photoOf } from '../photos';
import { shotOf } from '../shots';
import { classify } from '../KindMenu';
import TraceDialog from '../TraceDialog';
import { FileBox } from '@/features/exam/components/inputs';
import { Area, Btn, Card, Confirm, Empty, Field, FormModal, IconBtn, Input, SearchInput, Strong, Table, exportCsv, fmtFull, match, stt, toast, LINE } from '../ui';

const isStaff = (db, id) => db.employees.some((e) => e.id === id);
/** Lượt nhận diện gần nhất của một người; db.faces xếp mới nhất trước */
const lastOf = (db, id) => db.faces.find((f) => whoOf(f) === id);
const faceOf = (db, p) => photoOf(p) ?? shotOf(lastOf(db, p.id));
const nextCode = (db) => `DT-${String(Math.max(0, ...db.subjects.map((s) => +(/^DT-(\d+)$/.exec(s.code)?.[1] ?? 0))) + 1).padStart(3, '0')}`;

function PersonDialog({ p, onClose }) {
  const db = useDb(); const [v, setV] = useState(() => ({ reason: '', addr: '', ...(p ?? { id: uid('s'), kind: 'black', code: nextCode(db), name: '', thr: 80, face: false }) })); const [file, setFile] = useState(); const [err, setErr] = useState('');
  const set = (k) => (e) => setV({ ...v, [k]: e.target.value }); const src = faceOf(db, v); const dup = peopleOf(db).some((x) => x.id !== v.id && x.code === v.code.trim());
  const read = ([f]) => { if (!f) return; if (!/^image\/(jpeg|png|webp)$/.test(f.type) || f.size > 10485760) { setErr('Chỉ nhận ảnh JPG, PNG, WEBP không quá 10 MB.'); return; } setErr(''); const r = new FileReader(); r.onload = () => { setFile(f.name); setV((o) => ({ ...o, img: r.result, face: true })); }; r.readAsDataURL(f); };
  const submit = () => {
    const next = { ...v, name: v.name.trim(), code: v.code.trim(), reason: v.reason.trim() };
    save(isStaff(db, v.id) ? 'employees' : 'subjects', next, { text: `${p ? 'Cập nhật' : 'Thêm'} ${next.name} ${p ? 'trong' : 'vào'} danh sách đen`, res: 'Danh sách đen', method: p ? 'PUT' : 'POST' }); toast(p ? `Đã lưu ${next.name}` : `Đã thêm ${next.name} vào danh sách đen`); onClose();
  };
  return (
    <FormModal title={p ? 'Sửa người trong danh sách đen' : 'Thêm người vào danh sách đen'} icon={ShieldAlert} size="max-w-xl" onClose={onClose} disabled={!src || !v.name.trim() || !v.code.trim() || !v.reason.trim() || dup} onSubmit={submit}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Ảnh khuôn mặt" required group error={err} className="sm:col-span-2" hint="Dùng một ảnh chính diện, rõ mặt, không đeo khẩu trang."><div className="flex items-center gap-3">{src && <img src={src} alt="Ảnh khuôn mặt" className={clsx('h-16 w-16 shrink-0 rounded-lg border object-cover', LINE)} />}<div className="min-w-0 flex-1"><FileBox icon={ImageUp} name={file} placeholder={src ? 'Bấm để đổi ảnh' : 'Bấm để chọn ảnh'} accept="image/jpeg,image/png,image/webp" aria-label="Chọn ảnh khuôn mặt" onFiles={read} /></div></div></Field>
        <Field label="Họ và tên" required><Input value={v.name} maxLength={80} onChange={set('name')} /></Field><Field label="Mã" required error={dup && 'Mã này đã được dùng.'}><Input value={v.code} maxLength={20} onChange={set('code')} /></Field>
        <Field label="Địa chỉ" className="sm:col-span-2"><Input value={v.addr} onChange={set('addr')} /></Field>
        <Field label="Lý do" required className="sm:col-span-2"><Area value={v.reason} onChange={set('reason')} /></Field>
      </div>
    </FormModal>
  );
}

/** Danh sách đen: những người có loại "black", cùng dữ liệu với loại chọn ở tab Phân tích và truy vết */
export default function Blacklist() {
  const db = useDb(); const [q, setQ] = useState(''); const [dlg, setDlg] = useState(null); const [del, setDel] = useState(null); const [trace, setTrace] = useState('');
  const list = peopleOf(db).filter((p) => kindOf(p) === 'black'); const rows = list.filter((p) => match(q, p.name, p.code, p.addr, p.reason)).map((p) => ({ ...p, last: lastOf(db, p.id)?.t ?? 0 }));
  /** Người đã có lượt nhận diện thì chỉ đổi loại để giữ lịch sử; chưa có lượt nào thì xóa hẳn hồ sơ */
  const drop = ({ id, name }) => {
    const say = `Đã xóa ${name} khỏi danh sách đen`;
    if (isStaff(db, id) || lastOf(db, id)) classify(id, isStaff(db, id) ? 'staff' : 'stranger', '', say);
    else { remove('subjects', id, { text: `Xóa ${name} khỏi danh sách đen`, res: 'Danh sách đen' }); toast(say); }
  };
  const Add = () => <Btn variant="primary" icon={Plus} onClick={() => setDlg({})}>Thêm người</Btn>;
  return (
    <Card page title="Danh sách đen" icon={ShieldAlert} body="space-y-4 p-4">
      <div className="flex flex-wrap items-end justify-between gap-3"><Field label="Tìm kiếm" icon={Search} className="w-full sm:w-80"><SearchInput placeholder="Tên, mã, lý do..." value={q} onChange={setQ} /></Field>
        <div className="flex flex-wrap gap-2"><Btn icon={Download} iconTone="sky" disabled={!rows.length} onClick={() => exportCsv('danh_sach_den', ['Mã', 'Họ và tên', 'Địa chỉ', 'Lý do', 'Thấy gần nhất'], rows.map((p) => [p.code, p.name, p.addr, p.reason, p.last ? fmtFull(p.last) : '']))}>Xuất Excel</Btn><Add /></div></div>
      <Table rows={rows} noun="người" minW="min-w-[960px]" empty={list.length ? <Empty icon={Search} title="Không tìm thấy người phù hợp" /> : <Empty icon={ShieldAlert} title="Danh sách đen đang trống" />} cols={[stt,
        { h: 'Họ và tên', sort: (p) => p.name, r: (p) => <span className="flex items-center gap-2.5"><img src={faceOf(db, p)} alt="" className="h-10 w-10 shrink-0 rounded-lg border-2 border-rose-600 object-cover" /><Strong>{p.name}</Strong></span> },
        { h: 'Mã', sort: (p) => p.code, r: (p) => <span className="whitespace-nowrap">{p.code}</span> }, { h: 'Địa chỉ', r: (p) => p.addr || '—' }, { h: 'Lý do', r: (p) => p.reason || '—' },
        { h: 'Thấy gần nhất', sort: (p) => p.last, r: (p) => <span className="whitespace-nowrap tabular-nums">{p.last ? fmtFull(p.last) : 'Chưa có lượt nào'}</span> },
        { h: 'Hành động', c: '!text-center', r: (p) => <span className="flex justify-center gap-1.5"><IconBtn icon={Route} label={`Truy vết ${p.name}`} disabled={!p.last} onClick={() => setTrace(p.id)} /><IconBtn icon={Pencil} label={`Sửa ${p.name}`} onClick={() => setDlg(empOf(db, p.id))} /><IconBtn icon={Trash2} tone="rose" label={`Xóa ${p.name}`} onClick={() => setDel(p)} /></span> }]} />
      {dlg && <PersonDialog p={dlg.id ? dlg : null} onClose={() => setDlg(null)} />}
      {del && <Confirm title="Xóa khỏi danh sách đen" onClose={() => setDel(null)} onOk={() => drop(del)}>Xóa <Strong>{del.name}</Strong> khỏi danh sách đen?{isStaff(db, del.id) ? ' Người này trở lại là cán bộ nhân viên.' : del.last ? ' Lịch sử nhận diện được giữ, loại đổi thành Người lạ.' : ''}</Confirm>}
      {trace && <TraceDialog id={trace} onClose={() => setTrace('')} />}
    </Card>
  );
}
