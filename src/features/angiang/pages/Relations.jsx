import { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import clsx from 'clsx';
import { Waypoints, Calendar, Clock, Camera, Download, GripVertical, ImageUp, List, ShieldAlert, Tags, Trash2, Users, X } from 'lucide-react';
import { useDb } from '../store';
import { BASE } from '../nav';
import { camOf, empOf, kindOf, kindName, peopleOf, whoOf, KINDS } from '../data';
import { shotOf } from '../shots';
import { findByPhoto } from '../faceSearch';
import TraceDialog from '../TraceDialog';
import RelBoard, { addToBoard, clearBoard } from '../RelBoard';
import { PairDialog, pairsOf } from '../Together';
import { rankOf } from '../OrgChart';
import { Card, Btn, IconBtn, Badge, Field, Select, Seg, Period, newPeriod, inPeriod, Empty, Dots, exportCsv, fmtFull, toast, BOX, T1, T2, T3, LINE, TONE } from '../ui';

const MORE = 50;
const infoOf = (db) => (id) => { const p = empOf(db, id); const k = kindOf(p); const name = p?.name ?? id; return { name, role: (k === 'staff' && p.title) || kindName(p), tone: KINDS[k][1], icon: k === 'black' && ShieldAlert }; };
/** Phân loại và quan hệ: danh sách lượt nhận diện chia theo đã biết là ai hay chưa, và khối để tự nối mối quan hệ giữa những người chọn ra */
export default function Relations() {
  const db = useDb(); const nav = useNavigate(); const info = infoOf(db);
  const [per, setPer] = useState(newPeriod('month')); const [gap, setGap] = useState(30); const [cam, setCam] = useState(''); const [kind, setKind] = useState(''); const [st, setSt] = useState('new'); const [max, setMax] = useState(MORE);
  const [trace, setTrace] = useState(''); const [see, setSee] = useState(null); const [img, setImg] = useState(null); const pickImg = useRef(null);
  const faces = useMemo(() => db.faces.filter((x) => inPeriod(per)(x.t)), [db.faces, per]); const camName = (x) => camOf(db, x.cam)?.name ?? '—';
  const kindIn = (x) => kindOf(empOf(db, x.emp)); const { nodes, links } = db.board;
  /** Những người khác qua cùng camera trong khoảng thời gian cho phép */
  const withOf = (x) => [...new Set(faces.filter((y) => y.cam === x.cam && Math.abs(y.t - x.t) <= gap * 1000 && whoOf(y) !== whoOf(x)).map(whoOf))];
  const all = useMemo(() => faces.filter((x) => (!cam || x.cam === cam) && (!img || img.found[whoOf(x)])).map((x) => ({ ...x, mates: withOf(x) })), [faces, cam, gap, img]); // eslint-disable-line react-hooks/exhaustive-deps
  const news = all.filter((x) => kindIn(x) === 'stranger'); const known = all.filter((x) => kindIn(x) !== 'stranger'); const rows = st === 'new' ? news : known.filter((x) => !kind || kindIn(x) === kind);
  const pairs = useMemo(() => pairsOf(faces, whoOf, gap * 1000), [faces, gap]); const together = (a, b) => pairs.find((p) => (p.a === a && p.b === b) || (p.a === b && p.b === a));
  /** Tìm trong mọi lượt đã ghi nhận, rồi mở mục có người giống ảnh nhất */
  const search = async (file) => {
    if (!file) return; if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size > 10485760) { toast('Không nhận tệp này. Chọn ảnh JPG, PNG hoặc WEBP dưới 10 MB'); return; }
    const url = await new Promise((ok) => { const f = new FileReader(); f.onload = () => ok(f.result); f.readAsDataURL(file); }); const one = new Map([...peopleOf(db).map((p) => [p.id]), ...db.faces.map((x) => [whoOf(x), x])]);
    try { const found = await findByPhoto(url, [...one].map(([id, x]) => [id, empOf(db, id), x])); const [top] = Object.keys(found).sort((a, b) => found[b] - found[a]); setImg({ url, found }); setKind(''); setMax(MORE); if (top) setSt(kindOf(empOf(db, top)) === 'stranger' ? 'new' : 'done'); } catch { toast('Không đọc được ảnh này'); }
  };
  const like = img ? Object.keys(img.found).sort((a, b) => img.found[b] - img.found[a]) : [];
  const relsOf = (id) => links.filter((l) => l.a === id || l.b === id).map((l) => `${info(l.a === id ? l.b : l.a).name}: ${l.text}`).join('; ');
  const legend = Object.entries(KINDS).filter(([k]) => k !== 'black' && (k !== 'other' || nodes.some((n) => kindOf(empOf(db, n.id)) === k))).map(([, [l, t]]) => [t, l]);
  const rank = (p) => { const staff = [p.a, p.b].filter((k) => db.employees.some((e) => e.id === k)); return [...rankOf(db, p.a, p.b), staff.length ? staff : null]; };
  return (
    <div className="space-y-4">
      <Card page title="Phân loại và quan hệ" icon={Tags} body="flex flex-wrap items-end gap-3 p-4">
        <Field label="Khung thời gian" icon={Calendar} group><Period value={per} onChange={setPer} /></Field>
        <Field label="Camera" icon={Camera} className="w-60"><Select value={cam} onChange={setCam} options={[['', 'Tất cả camera'], ...db.cams.filter((c) => c.mods.includes('FACE')).map((c) => [c.id, c.name])]} /></Field>
        <Field label="Đi cùng trong vòng" icon={Clock} className="w-40"><Select value={gap} onChange={(v) => setGap(+v)} options={[[10, '10 giây'], [30, '30 giây'], [60, '1 phút'], [120, '2 phút']]} /></Field>
        <Btn icon={Download} iconTone="sky" className="sm:ml-auto" disabled={!rows.length} onClick={() => exportCsv('phan_loai_va_quan_he', ['Thời gian', 'Camera', 'Mã', 'Loại', 'Người đi cùng', 'Mối quan hệ'], rows.map((r) => { const v = info(whoOf(r)); return [fmtFull(r.t), camName(r), v.name, v.role, r.mates.map((k) => `${info(k).name} (${info(k).role})`).join('; '), relsOf(whoOf(r))]; }))}>Xuất báo cáo</Btn>
      </Card>
      <div className="grid items-start gap-4 xl:grid-cols-[25rem_minmax(0,1fr)]">
        <Card title="Lượt phát hiện" icon={List} body="space-y-3 p-4" right={<><Btn sm icon={ImageUp} onClick={() => pickImg.current.click()}>Tìm theo ảnh</Btn><input ref={pickImg} type="file" accept="image/jpeg,image/png,image/webp" aria-label="Tải ảnh lên để tìm người" className="hidden" onChange={(e) => { search(e.target.files[0]); e.target.value = ''; }} /></>}>
          {img && <div className={clsx(BOX, 'flex items-center gap-3 p-2')}><img src={img.url} alt="Ảnh đang tìm" className="h-12 w-12 shrink-0 rounded-lg object-cover" /><p className={clsx('min-w-0 flex-1 text-xs', T3)}><b className={clsx('block text-sm', T1)}>{like.length ? `Giống ${like.map((id) => info(id).name).join(', ')}` : 'Không có ai giống ảnh'}</b>Kết quả mẫu, chưa nhận diện thật</p><IconBtn icon={X} label="Bỏ ảnh, xem lại toàn bộ" onClick={() => setImg(null)} /></div>}
          <Seg sm label="Tình trạng phân loại" value={st} onChange={(v) => { setSt(v); setMax(MORE); }} options={[['new', `Chưa phân loại (${news.length})`], ['done', `Đã phân loại (${known.length})`]]} />
          {st === 'done' && <Select aria-label="Loại người" value={kind} onChange={(v) => { setKind(v); setMax(MORE); }} options={[['', 'Tất cả các loại'], ...Object.entries(KINDS).filter(([k]) => k !== 'stranger').map(([k, v]) => [k, v[0]])]} />}
          {!rows.length ? <Empty icon={Users} title={img ? 'Không có lượt nào của người trong ảnh' : st === 'new' ? 'Không có người lạ nào' : 'Không có lượt nào'} /> : <ul className="-mx-1 max-h-[34rem] space-y-1.5 overflow-y-auto p-1">{rows.slice(0, max).map((r) => { const v = info(whoOf(r)); const on = nodes.some((n) => n.id === whoOf(r)); return (
            <li key={r.id}><button type="button" draggable aria-pressed={on} title="Kéo vào khối bên cạnh, hoặc bấm để thêm" onDragStart={(e) => { e.dataTransfer.setData('text/plain', r.id); e.dataTransfer.effectAllowed = 'copy'; }} onClick={() => addToBoard(r)} className={clsx('flex w-full cursor-grab items-center gap-2.5 active:cursor-grabbing rounded-xl border p-2.5 text-left hover:border-sky-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500/50', on ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/40' : LINE)}>
              <GripVertical size={14} className={clsx('-mx-1 shrink-0', T3)} aria-hidden /><span className="relative shrink-0"><img draggable={false} src={shotOf(r)} alt="" className="h-12 w-12 rounded-lg border-2 object-cover" style={{ borderColor: TONE[v.tone].solid }} />{v.icon && <span className="absolute -bottom-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full border-2 border-white text-white dark:border-ioc-panel" style={{ background: TONE[v.tone].solid }}><v.icon size={11} aria-hidden /></span>}</span>
              <span className="min-w-0 flex-1"><span className="flex items-center justify-between gap-2"><b className={clsx('truncate text-sm', T1)}>{v.name}</b>{r.mates.length > 0 && <Badge pill tone="sky" icon={Users} className="shrink-0"><span title={`${r.mates.length} người đi cùng`}>{r.mates.length}<span className="sr-only"> người đi cùng</span></span></Badge>}</span><span className={clsx('block truncate text-xs', T2)}>{camName(r)}</span><span className={clsx('block truncate text-xs tabular-nums', T3)}>{fmtFull(r.t)} · <span title={v.role} className={clsx('font-semibold', TONE[v.tone].text)}>{kindIn(r) === 'staff' ? 'CBNV' : v.role}</span></span></span>
            </button></li>); })}{rows.length > max && <li><Btn className="w-full justify-center" onClick={() => setMax(max + MORE)}>Xem thêm {Math.min(MORE, rows.length - max)} lượt</Btn></li>}</ul>}
        </Card>
        <Card title="Mối quan hệ" icon={Waypoints} right={nodes.length > 0 && <Btn sm icon={Trash2} onClick={clearBoard}>Dọn khối</Btn>}>
          <RelBoard info={info} together={together} onSee={setSee} onTrace={setTrace} />
          <div className={clsx('mt-3 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 border-t pt-3 text-xs', LINE, T2)}><Dots items={legend} /><span className="flex items-center gap-1.5"><ShieldAlert size={14} className={TONE.rose.text} aria-hidden />{KINDS.black[0]}</span></div>
        </Card>
      </div>
      <p className={clsx('text-xs', T2)}>Số lần đi cùng chỉ cho biết hai người xuất hiện gần nhau, chưa đủ để kết luận họ có quan hệ. Cần người xem lại hình ảnh trước khi xử lý.</p>
      {trace && <TraceDialog id={trace} per={per} onClose={() => setTrace('')} />}
      {see && <PairDialog see={see} info={info} rank={rank} onChart={([p, w]) => nav(`${BASE}/org/staff?${new URLSearchParams({ p, ...(w && { with: w }) })}`)} onTrace={(k) => { setSee(null); setTrace(k); }} onClose={() => setSee(null)} />}
    </div>
  );
}
