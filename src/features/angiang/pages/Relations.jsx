import { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import clsx from 'clsx';
import { Calendar, Clock, Camera, Download, GripVertical, ImageUp, Link2, List, Plus, ShieldAlert, Tags, Users, X } from 'lucide-react';
import { useDb } from '../store';
import { BASE } from '../nav';
import { camOf, empOf, kindOf, kindName, peopleOf, whoOf, KINDS } from '../data';
import { shotOf } from '../shots';
import { findByPhoto } from '../faceSearch';
import ImageSearch from '../ImageSearch';
import TraceDialog from '../TraceDialog';
import RelBoard, { addToBoard } from '../RelBoard';
import ChartList from '../ChartList';
import { boardOf, joinedIn, newChart } from '../boards';
import { PairDialog, pairsOf } from '../Together';
import { rankOf } from '../OrgChart';
import { Card, Btn, IconBtn, Badge, Field, Select, Seg, Period, newPeriod, inPeriod, periodRange, isoDay, Empty, Dots, exportCsv, fmtDate, fmtTime, fmtFull, toast, BOX, T1, T2, T3, LINE, TONE } from '../ui';

const MORE = 50;
const infoOf = (db) => (id) => { const p = empOf(db, id); const k = kindOf(p); const name = p?.name ?? id; return { name, role: (k === 'staff' && p.title) || kindName(p), tone: KINDS[k][1], icon: k === 'black' && ShieldAlert }; };
/** Phân loại và quan hệ: danh sách lượt nhận diện chia theo đã biết là ai hay chưa, và khối để tự nối mối quan hệ giữa các lượt chọn ra. Đơn vị là từng ảnh nhận diện, không phải từng người */
export default function Relations() {
  const db = useDb(); const nav = useNavigate(); const info = infoOf(db);
  const [per, setPer] = useState(newPeriod('month')); const [gap, setGap] = useState(30); const [cam, setCam] = useState(''); const [kind, setKind] = useState(''); const [st, setSt] = useState('new'); const [max, setMax] = useState(MORE);
  const [trace, setTrace] = useState(''); const [see, setSee] = useState(null); const [img, setImg] = useState(null); const [dlg, setDlg] = useState(false); const board = useRef(null);
  const faces = useMemo(() => db.faces.filter((x) => (img ? x.t >= img.from && x.t <= img.to : inPeriod(per)(x.t))), [db.faces, per, img]); const camName = (x) => camOf(db, x.cam)?.name ?? '—';
  const kindIn = (x) => kindOf(empOf(db, x.emp)); const { nodes, links } = boardOf(db);
  const byId = useMemo(() => new Map(db.faces.map((x) => [x.id, x])), [db.faces]);
  /** Thông tin của một lượt; full kèm giờ để phân biệt các lượt cùng mã */
  const infoAt = (id) => { const x = byId.get(id); const v = info(whoOf(x)); const at = `${fmtTime(x.t)} ${fmtDate(x.t).slice(0, 5)}`; return { ...v, at, full: `${v.name} (${at})` }; };
  /** Những người khác qua cùng camera trong khoảng thời gian cho phép */
  const withOf = (x) => [...new Set(faces.filter((y) => y.cam === x.cam && Math.abs(y.t - x.t) <= gap * 1000 && whoOf(y) !== whoOf(x)).map(whoOf))];
  const all = useMemo(() => faces.filter((x) => (!cam || x.cam === cam) && (!img || img.found[whoOf(x)])).map((x) => ({ ...x, mates: withOf(x) })), [faces, cam, gap, img]); // eslint-disable-line react-hooks/exhaustive-deps
  const isNew = (x) => kindIn(x) === 'stranger'; const inTab = (x) => (st === 'new' ? isNew(x) : !isNew(x) && (!kind || kindIn(x) === kind));
  // lượt đã nối thì không còn trong danh sách, nhưng vẫn có trong báo cáo
  const joined = joinedIn(db); const free = all.filter((x) => !joined.has(x.id)); const news = free.filter(isNew); const known = free.filter((x) => !isNew(x)); const rows = free.filter(inTab); const report = all.filter(inTab);
  const pairs = useMemo(() => pairsOf(faces, whoOf, gap * 1000), [faces, gap]); const pairOf = (a, b) => pairs.find((p) => (p.a === a && p.b === b) || (p.a === b && p.b === a));
  const together = (a, b) => { const [x, y] = [byId.get(a), byId.get(b)]; const s = Math.round(Math.abs(x.t - y.t) / 1000); return { see: pairOf(whoOf(x), whoOf(y)), text: x.cam === y.cam && s <= gap ? `Cùng camera, cách nhau ${s} giây` : 'Không cùng lúc ở một camera' }; };
  /** Mở mục có người giống ảnh nhất; không có ai thì giữ nguyên danh sách */
  const search = async ({ img: url, cam: at, min, from, to }) => {
    setDlg(false); const one = new Map([...peopleOf(db).map((p) => [p.id]), ...db.faces.map((x) => [whoOf(x), x])]); let found;
    try { found = await findByPhoto(url, [...one].map(([id, x]) => [id, empOf(db, id), x]), min); } catch { toast('Không đọc được ảnh này'); return; }
    const [top] = Object.keys(found).sort((a, b) => found[b] - found[a]); if (!top) { toast('Không tìm thấy ai khớp với ảnh'); return; }
    setImg({ url, found, from, to, cam: at, back: img ? img.back : cam }); setCam(at); setKind(''); setMax(MORE); setSt(kindOf(empOf(db, top)) === 'stranger' ? 'new' : 'done');
  };
  const dropImg = () => { if (cam === img.cam) setCam(img.back); setImg(null); setMax(MORE); };
  const like = img ? Object.keys(img.found).sort((a, b) => img.found[b] - img.found[a]) : [];
  const relsOf = (id) => links.filter((l) => l.a === id || l.b === id).map((l) => `${infoAt(l.a === id ? l.b : l.a).full}: ${l.text}`).join('; ');
  const legend = Object.entries(KINDS).filter(([k]) => k !== 'black' && (k !== 'other' || nodes.some((n) => kindIn(byId.get(n.id)) === k))).map(([, [l, t]]) => [t, l]);
  const rank = (p) => { const staff = [p.a, p.b].filter((k) => db.employees.some((e) => e.id === k)); return [...rankOf(db, p.a, p.b), staff.length ? staff : null]; };
  return (
    <div className="space-y-4">
      <Card page title="Phân loại và quan hệ" icon={Tags} body="flex flex-wrap items-end gap-3 p-4">
        {img ? <Badge tone="sky" icon={Calendar} className="!py-1.5">Từ {fmtFull(img.from)} đến {fmtFull(img.to)}</Badge> : <Field label="Khung thời gian" icon={Calendar} group><Period value={per} onChange={setPer} /></Field>}
        <Field label="Camera" icon={Camera} className="w-60"><Select value={cam} onChange={setCam} options={[['', 'Tất cả camera'], ...db.cams.filter((c) => c.mods.includes('FACE')).map((c) => [c.id, c.name])]} /></Field>
        <Field label="Đi cùng trong vòng" icon={Clock} className="w-40"><Select value={gap} onChange={(v) => setGap(+v)} options={[[10, '10 giây'], [30, '30 giây'], [60, '1 phút'], [120, '2 phút']]} /></Field>
        <Btn icon={Download} iconTone="sky" className="sm:ml-auto" disabled={!report.length} onClick={() => exportCsv('phan_loai_va_quan_he', ['Thời gian', 'Camera', 'Mã', 'Loại', 'Người đi cùng', 'Mối quan hệ'], report.map((r) => { const v = info(whoOf(r)); return [fmtFull(r.t), camName(r), v.name, v.role, r.mates.map((k) => `${info(k).name} (${info(k).role})`).join('; '), relsOf(r.id)]; }))}>Xuất báo cáo</Btn>
      </Card>
      <div className="grid gap-4 xl:grid-cols-[25rem_minmax(0,1fr)]">
        <Card title="Lượt phát hiện" icon={List} className="flex flex-col" body="flex min-h-0 flex-1 flex-col gap-3 p-4" right={<Btn sm icon={ImageUp} onClick={() => setDlg(true)}>Tìm theo ảnh</Btn>}>
          {img && <div className={clsx(BOX, 'flex items-center gap-3 p-2')}><img src={img.url} alt="Ảnh đang tìm" className="h-12 w-12 shrink-0 rounded-lg object-cover" /><p className={clsx('min-w-0 flex-1 text-xs', T3)}><b className={clsx('block text-sm', T1)}>Giống {like.map((id) => `${info(id).name} (${img.found[id]}%)`).join(', ')}</b>Kết quả mẫu, chưa nhận diện thật</p><IconBtn icon={X} label="Bỏ ảnh, xem lại toàn bộ" onClick={dropImg} /></div>}
          <div><Seg sm label="Tình trạng phân loại" value={st} onChange={(v) => { setSt(v); setMax(MORE); }} options={[['new', `Chưa phân loại (${news.length})`], ['done', `Đã phân loại (${known.length})`]]} /></div>
          {st === 'done' && <Select aria-label="Loại người" value={kind} onChange={(v) => { setKind(v); setMax(MORE); }} options={[['', 'Tất cả các loại'], ...Object.entries(KINDS).filter(([k]) => k !== 'stranger').map(([k, v]) => [k, v[0]])]} />}
          {!rows.length ? <Empty icon={Users} title={report.length ? 'Mọi lượt ở mục này đã được nối' : img ? 'Không có lượt nào của người trong ảnh' : st === 'new' ? 'Không có người lạ nào' : 'Không có lượt nào'} /> : <ul className="relative -mx-1 max-h-[34rem] space-y-1.5 overflow-y-auto p-1 xl:h-0 xl:max-h-none xl:min-h-[20rem] xl:grow">{rows.slice(0, max).map((r) => { const v = info(whoOf(r)); const on = nodes.some((n) => n.id === r.id); return (
            <li key={r.id}><button type="button" draggable aria-pressed={on} title="Kéo vào khối bên cạnh, hoặc bấm để thêm" onDragStart={(e) => { e.dataTransfer.setData('text/plain', r.id); e.dataTransfer.effectAllowed = 'copy'; }} onClick={() => addToBoard(r)} className={clsx('flex w-full cursor-grab items-center gap-2.5 active:cursor-grabbing rounded-xl border p-2.5 text-left hover:border-sky-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500/50', on ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/40' : LINE)}>
              <GripVertical size={14} className={clsx('-mx-1 shrink-0', T3)} aria-hidden /><span className="relative shrink-0"><img draggable={false} src={shotOf(r)} alt="" className="h-12 w-12 rounded-lg border-2 object-cover" style={{ borderColor: TONE[v.tone].solid }} />{v.icon && <span className="absolute -bottom-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full border-2 border-white text-white dark:border-ioc-panel" style={{ background: TONE[v.tone].solid }}><v.icon size={11} aria-hidden /></span>}</span>
              <span className="min-w-0 flex-1"><span className="flex items-center justify-between gap-2"><b className={clsx('truncate text-sm', T1)}>{v.name}</b>{r.mates.length > 0 && <Badge pill tone="sky" icon={Users} className="shrink-0"><span title={`${r.mates.length} người đi cùng`}>{r.mates.length}<span className="sr-only"> người đi cùng</span></span></Badge>}</span><span className={clsx('block truncate text-xs', T2)}>{camName(r)}</span><span className={clsx('block truncate text-xs tabular-nums', T3)}>{fmtFull(r.t)} · <span title={v.role} className={clsx('font-semibold', TONE[v.tone].text)}>{kindIn(r) === 'staff' ? 'CBNV' : v.role}</span></span></span>
            </button></li>); })}{rows.length > max && <li><Btn className="w-full justify-center" onClick={() => setMax(max + MORE)}>Xem thêm {Math.min(MORE, rows.length - max)} lượt</Btn></li>}</ul>}
        </Card>
        <Card title="Mối quan hệ" icon={Link2} right={<Btn sm icon={Plus} disabled={!nodes.length} onClick={newChart}>Tạo sơ đồ mới</Btn>}>
          <div ref={board} className="scroll-mt-20"><RelBoard key={db.board.cur} info={infoAt} together={together} onSee={setSee} onTrace={setTrace} /></div>
          <div className={clsx('mt-3 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 border-t pt-3 text-xs', LINE, T2)}><Dots items={legend} /><span className="flex items-center gap-1.5"><ShieldAlert size={14} className={TONE.rose.text} aria-hidden />{KINDS.black[0]}</span></div>
        </Card>
      </div>
      <ChartList info={infoAt} onOpen={() => board.current.scrollIntoView({ block: 'nearest' })} />
      {dlg && <ImageSearch init={{ cam, from: periodRange(per)[0], to: Math.min(periodRange(per)[1], Date.now() + 59999) }} note="Kết quả mẫu: chỉ so hai tấm ảnh với nhau, chưa nhận diện khuôn mặt thật." onClose={() => setDlg(false)} onDone={search} />}
      {trace && <TraceDialog id={trace} per={img ? { k: 'range', from: isoDay(img.from), to: isoDay(img.to) } : per} onClose={() => setTrace('')} />}
      {see && <PairDialog see={see} info={info} rank={rank} onChart={([p, w]) => nav(`${BASE}/org/staff?${new URLSearchParams({ p, ...(w && { with: w }) })}`)} onTrace={(k) => { setSee(null); setTrace(k); }} onClose={() => setSee(null)} />}
    </div>
  );
}
