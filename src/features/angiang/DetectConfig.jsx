import { useState } from 'react';
import clsx from 'clsx';
import { SlidersHorizontal, Plus, Pencil, Trash2, Undo2, Eraser, Maximize, Save, MousePointer2 } from 'lucide-react';
import { useDb, save, remove, uid } from './store';
import { camOf } from './data';
import { Card, Btn, IconBtn, Badge, Field, Input, Select, Switch, Table, stt, Strong, Scene, Empty, Modal, Confirm, toast, T1, T2, T3, BOX } from './ui';

export const SEVS = [['high', 'Cao', 'rose'], ['medium', 'Trung bình', 'amber'], ['low', 'Thấp', 'slate']];
const FULL = [[4, 4], [316, 4], [316, 176], [4, 176]]; const WORD = { CROWD: 'Phát hiện đám đông', ZONE: 'Giám sát vùng cấm' };
/** Khung hình camera có vẽ vùng phân tích */
function Region({ kind, pts, onAdd, className }) {
  const click = (e) => { const r = e.currentTarget.getBoundingClientRect(); onAdd([Math.round(((e.clientX - r.left) / r.width) * 320), Math.round(((e.clientY - r.top) / r.height) * 180)]); };
  return <div className={clsx('relative aspect-video overflow-hidden rounded-lg', className)}><Scene kind={kind} /><svg viewBox="0 0 320 180" className={clsx('absolute inset-0 h-full w-full', onAdd && 'cursor-crosshair')} onClick={onAdd && click} role="img" aria-label={`Vùng phân tích có ${pts.length} góc`}>{pts.length > 0 && <polygon points={pts.map((p) => p.join()).join(' ')} fill="#f59e0b" fillOpacity=".3" stroke="#f59e0b" strokeWidth={onAdd ? 1.5 : 4} />}{onAdd && pts.map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r="3" fill="#fff" stroke="#0284c7" strokeWidth="1.5" />)}</svg></div>;
}
function CondDialog({ mod, v: init, onClose }) {
  const db = useDb(); const cams = db.cams.filter((c) => c.mods.includes(mod)); const crowd = mod === 'CROWD';
  const [v, setV] = useState(init ?? { id: uid('dk'), mod, cam: cams[0]?.id ?? '', name: '', pts: [], people: crowd ? 10 : 1, hold: crowd ? 30 : 3, gap: 300, from: '00:00', to: '23:59', sev: 'medium', on: true });
  const set = (k) => (x) => setV({ ...v, [k]: x }); const num = (k, min, p = {}) => <Input type="number" min={min} value={v[k]} onChange={(e) => set(k)(e.target.value === '' ? '' : +e.target.value)} {...p} />; const low = crowd ? 2 : 1;
  const dup = db.conds.some((c) => c.id !== v.id && c.name.toLowerCase() === v.name.trim().toLowerCase()); const badN = v.people === '' || v.people < low, badH = v.hold === '' || v.hold < 0, badG = v.gap === '' || v.gap < 0, badT = v.from === v.to;
  const need = !v.name.trim() ? 'Nhập tên vùng.' : v.pts.length < 3 ? 'Vẽ vùng có ít nhất 3 góc.' : '';
  return <Modal title={init ? 'Sửa điều kiện nhận diện' : 'Thêm điều kiện nhận diện'} sub={WORD[mod]} icon={SlidersHorizontal} size="max-w-5xl" onClose={onClose} footer={<>{need && <span className={clsx('mr-auto self-center text-xs', T3)}>{need}</span>}<Btn onClick={onClose}>Hủy</Btn><Btn variant="primary" icon={Save} disabled={!!need || dup || badN || badH || badG || badT || !v.cam} onClick={() => { save('conds', { ...v, name: v.name.trim() }, { text: `${init ? 'Sửa' : 'Thêm'} vùng ${v.name}`, res: WORD[mod], method: init ? 'PUT' : 'POST' }); toast('Đã lưu điều kiện nhận diện'); onClose(); }}>Lưu</Btn></>}>
    <div className="grid gap-5 lg:grid-cols-[1.35fr_1fr]">
      <div><div className="mb-2 flex flex-wrap items-center gap-2"><h3 className={clsx('mr-auto text-base font-bold', T1)}>Vùng phân tích</h3><Btn sm icon={Undo2} disabled={!v.pts.length} onClick={() => set('pts')(v.pts.slice(0, -1))}>Bỏ góc cuối</Btn><Btn sm icon={Eraser} disabled={!v.pts.length} onClick={() => set('pts')([])}>Vẽ lại</Btn><Btn sm icon={Maximize} onClick={() => set('pts')(FULL)}>Cả khung hình</Btn></div>
        <Region kind={camOf(db, v.cam)?.scene} pts={v.pts} onAdd={(p) => set('pts')([...v.pts, p])} /><p className={clsx('mt-2 flex items-center gap-1.5 text-xs', T3)}><MousePointer2 size={13} aria-hidden />Bấm lên hình để đặt từng góc của vùng. Đang có {v.pts.length} góc.</p></div>
      <div className="grid content-start gap-4 sm:grid-cols-2">
        <Field label="Camera" className="sm:col-span-2"><Select value={v.cam} onChange={(cam) => setV({ ...v, cam, pts: [] })} options={cams.map((c) => [c.id, c.name])} /></Field>
        <Field label="Tên vùng" required className="sm:col-span-2" error={dup && 'Tên này đã được dùng.'}><Input value={v.name} onChange={(e) => set('name')(e.target.value)} placeholder={crowd ? 'Ví dụ: Sân trước nhà A' : 'Ví dụ: Cửa phòng máy chủ'} /></Field>
        <Field label="Số người tối thiểu" error={badN && `Từ ${low} người trở lên.`}>{num('people', low)}</Field><Field label="Công nhận sau (giây)" error={badH && 'Từ 0 giây trở lên.'}>{num('hold', 0)}</Field>
        <Field label="Báo lại sau (giây)" error={badG && 'Từ 0 giây trở lên.'}>{num('gap', 0)}</Field><Field label="Mức cảnh báo"><Select value={v.sev} onChange={set('sev')} options={SEVS.map((s) => [s[0], s[1]])} /></Field>
        <Field label="Nhận diện từ"><Input type="time" value={v.from} onChange={(e) => set('from')(e.target.value)} /></Field><Field label="Đến" error={badT && 'Phải khác giờ bắt đầu.'} hint={v.to < v.from ? 'Qua đêm' : undefined}><Input type="time" value={v.to} onChange={(e) => set('to')(e.target.value)} /></Field>
        <p className={clsx(BOX, 'p-3 text-sm sm:col-span-2', T2)}>Cảnh báo khi có từ <b>{v.people || 0} người</b> trong vùng liên tục <b>{v.hold || 0} giây</b>, trong khung giờ <b>{v.from} – {v.to}</b>. Nếu tình trạng còn tiếp diễn thì báo lại sau <b>{v.gap || 0} giây</b>.</p>
      </div>
    </div></Modal>;
}
/** Danh sách điều kiện nhận diện của một module: vùng, số người, thời gian công nhận, khung giờ */
export default function DetectConfig({ mod }) {
  const db = useDb(); const [dlg, setDlg] = useState(null); const [del, setDel] = useState(null); const rows = db.conds.filter((c) => c.mod === mod); const none = !db.cams.some((c) => c.mods.includes(mod));
  const ask = (c) => { const use = db.access.filter((a) => a.cond === c.id); if (use.length) toast(`Không xóa được: vùng đang dùng cho quy tắc ${use[0].name}`); else setDel(c); };
  return (
    <Card page title={mod === 'CROWD' ? 'Điều kiện nhận diện đám đông' : 'Vùng cấm và điều kiện nhận diện'} sub="Khi nào thì hệ thống coi là một sự việc và gửi cảnh báo" icon={SlidersHorizontal} right={<Btn variant="primary" icon={Plus} disabled={none} onClick={() => setDlg({})}>Thêm điều kiện</Btn>}>
      <Table rows={rows} noun="vùng" minW="min-w-[1080px]" empty={<Empty icon={SlidersHorizontal} title="Chưa có điều kiện nào" text={none ? `Chưa camera nào bật ${WORD[mod]}. Bật ở Quản lý thiết bị trước.` : 'Thêm một vùng phân tích để bắt đầu nhận diện.'} />} cols={[stt, { h: 'Vùng', r: (c) => <Region kind={camOf(db, c.cam)?.scene} pts={c.pts} className="w-28" /> }, { h: 'Tên vùng', r: (c) => <Strong>{c.name}</Strong> }, { h: 'Camera', r: (c) => camOf(db, c.cam)?.name ?? '—' }, { h: 'Số người', c: '!text-center', r: (c) => `Từ ${c.people}` }, { h: 'Công nhận sau', r: (c) => `${c.hold} giây` }, { h: 'Báo lại sau', r: (c) => `${c.gap} giây` }, { h: 'Khung giờ', r: (c) => <span className="whitespace-nowrap tabular-nums">{c.from} – {c.to}</span> }, { h: 'Mức', r: (c) => { const s = SEVS.find((x) => x[0] === c.sev); return <Badge pill tone={s[2]}>{s[1]}</Badge>; } }, { h: 'Đang dùng', r: (c) => <Switch on={c.on} label={`Dùng vùng ${c.name}`} onChange={(on) => save('conds', { id: c.id, on }, { text: `${on ? 'Bật' : 'Tắt'} vùng ${c.name}`, res: WORD[mod] })} /> }, { h: 'Thao tác', c: '!text-center', r: (c) => <span className="flex justify-center gap-1.5"><IconBtn icon={Pencil} label={`Sửa ${c.name}`} onClick={() => setDlg(c)} /><IconBtn icon={Trash2} tone="rose" label={`Xóa ${c.name}`} onClick={() => ask(c)} /></span> }]} />
      {dlg && <CondDialog mod={mod} v={dlg.id ? dlg : null} onClose={() => setDlg(null)} />}
      {del && <Confirm title="Xóa điều kiện nhận diện" onClose={() => setDel(null)} onOk={() => { remove('conds', del.id, { text: `Xóa vùng ${del.name}`, res: WORD[mod] }); toast('Đã xóa điều kiện nhận diện'); }}>Xóa vùng <Strong>{del.name}</Strong>? Camera sẽ không cảnh báo theo vùng này nữa.</Confirm>}
    </Card>
  );
}
