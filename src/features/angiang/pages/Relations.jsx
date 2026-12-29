import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import clsx from 'clsx';
import { Car, Download, GripVertical, ImageUp, Plus, Route, Save, Search, ShieldAlert, Trash2, User, Users, X } from 'lucide-react';
import { setDb, useDb } from '../store';
import { BASE } from '../nav';
import { camOf, empOf, isCar, kindOf, kindName, normPlate, plainCam, seenOf, subjectOf, KINDS } from '../data';
import { shotOf } from '../shots';
import { findByPhoto } from '../faceSearch';
import ImageSearch from '../ImageSearch';
import TraceDialog from '../TraceDialog';
import RelBoard, { addToBoard } from '../RelBoard';
import ChartList, { DeleteChart } from '../ChartList';
import { boardOf, isSaved, isUnsaved, joinedIn, nameOf, newChart, openChart, saveChart } from '../boards';
import { PairDialog, pairsOf } from '../Together';
import { rankOf } from '../OrgChart';
import { Card, Btn, IconBtn, Badge, Modal, newPeriod, periodRange, isoDay, Empty, Dots, SearchInput, exportCsv, match, fmtDate, fmtTime, fmtFull, toast, useTab, BOX, T1, T2, T3, LINE, TONE } from '../ui';

const MORE = 50; const GAP = 30; // giây, qua cùng camera trong khoảng này thì tính là đi cùng
const MONTH = newPeriod('month');
const EMPTY = { kind: 'person', q: { person: '', car: '' }, photo: null };
/** Tên, loại và màu của một đối tượng: id là mã người hoặc biển số */
const infoOf = (db) => (id) => {
  const car = db.plates.find((x) => x.plate === id); if (car) { const bad = db.lists.some((l) => l.on && l.kind === 'black' && normPlate(l.plate) === normPlate(id)); return { name: id, role: bad ? `${car.type}, danh sách đen` : car.type, tone: bad ? 'rose' : 'mute', icon: bad && ShieldAlert }; }
  const p = empOf(db, id); const k = kindOf(p); const name = p?.name ?? id; return { name, role: (k === 'staff' && p.title) || kindName(p), tone: KINDS[k][1], icon: k === 'black' && ShieldAlert };
};
/** Phân tích và truy vết: tìm người theo tên, mã hoặc ảnh, tìm phương tiện theo biển số, xem các lượt nhận diện khớp, rồi kéo vào khối để tự nối mối quan hệ. Người và phương tiện có khối và danh sách sơ đồ riêng. Đơn vị là từng ảnh nhận diện, không phải từng người */
export default function Relations() {
  const db = useDb(); const nav = useNavigate(); const info = infoOf(db); const look = db.look ?? EMPTY; const { kind, photo } = look; const q = look.q[kind].trim(); const cars = kind === 'car'; const word = cars ? 'phương tiện' : 'đối tượng'; const SideIcon = cars ? Car : User; const cur = boardOf(db); const { nodes, links } = cur;
  const [max, setMax] = useState(MORE); const [pick, setPick] = useState(''); const [trace, setTrace] = useState(''); const [see, setSee] = useState(null); const [dlg, setDlg] = useState(false); const [del, setDel] = useState(null); const [ask, setAsk] = useState(null); const board = useRef(null);
  const camName = (x) => plainCam(camOf(db, x.cam)) ?? '—'; const kindIn = (x) => (isCar(x) ? 'car' : kindOf(empOf(db, x.emp)));
  /** Thông tin của một lượt; full kèm giờ để phân biệt các lượt cùng mã */
  const infoAt = (id) => { const x = seenOf(db, id); const v = info(subjectOf(x)); const at = `${fmtTime(x.t)} ${fmtDate(x.t).slice(0, 5)}`; return { ...v, at, full: `${v.name} (${at})` }; };
  /** Các lượt khớp với từ khóa và ảnh (có cả hai thì phải khớp cả hai); mates là những đối tượng cùng loại qua cùng camera gần như cùng lúc */
  const all = useMemo(() => {
    if (!q && (cars || !photo)) return []; const list = cars ? db.plates : db.faces;
    const hit = cars ? (x) => x.plate && normPlate(x.plate).includes(normPlate(q)) : (x) => { const p = empOf(db, x.emp); return (!photo || photo.found[x.id]) && match(q, p?.name ?? x.sid, p?.code, p?.title, kindName(p)); };
    return list.filter(hit).map((x) => ({ ...x, like: cars ? undefined : photo?.found[x.id], mates: [...new Set(list.filter((y) => y.cam === x.cam && Math.abs(y.t - x.t) <= GAP * 1000 && subjectOf(y) && subjectOf(y) !== subjectOf(x)).map(subjectOf))] })).sort((a, b) => (b.like ?? 0) - (a.like ?? 0) || b.t - a.t);
  }, [db, cars, q, photo]);
  // lượt đã nối thì không còn trong danh sách, nhưng vẫn có trong báo cáo
  const joined = joinedIn(db); const rows = all.filter((x) => !joined.has(x.id));
  const pairs = useMemo(() => pairsOf(cars ? db.plates : db.faces, subjectOf, GAP * 1000), [cars, db.faces, db.plates]); const pairOf = (a, b) => pairs.find((p) => (p.a === a && p.b === b) || (p.a === b && p.b === a));
  const together = (a, b) => { const [x, y] = [seenOf(db, a), seenOf(db, b)]; const s = Math.round(Math.abs(x.t - y.t) / 1000); return { see: pairOf(subjectOf(x), subjectOf(y)), text: x.cam === y.cam && s <= GAP ? `Cùng camera, cách nhau ${s} giây` : 'Không cùng lúc ở một camera' }; };
  const put = (v) => { setDb((s) => ({ look: { ...(s.look ?? EMPTY), ...v } })); setMax(MORE); };
  /** Ảnh mới thay danh sách cũ; khối bên cạnh giữ nguyên */
  const search = async ({ img: url, cam, min, from, to }) => {
    setDlg(false); let found;
    try { found = await findByPhoto(url, db.faces.filter((x) => x.t >= from && x.t < to + 60000 && (!cam || x.cam === cam)).map((x) => [x, empOf(db, x.emp)]), min); } catch { toast('Không đọc được ảnh này'); return; }
    put({ photo: { url, found, from, to, cam, min } });
  };
  // tab cạnh tiêu đề trang quyết định bên đang mở
  const [tab] = useTab('person'); const side = tab === 'car' ? 'car' : 'person'; useLayoutEffect(() => { if (side !== kind) put({ kind: side }); }, [side, kind]);
  const sel = nodes.some((n) => n.id === pick) ? pick : ''; // lượt đang chọn trong khối
  const toBoard = () => board.current.scrollIntoView({ block: 'nearest' }); const keep = () => { saveChart(); toast(`Đã lưu ${nameOf(cur).toLowerCase()}`); };
  /** Chuyển sang sơ đồ khác; còn phần chưa lưu thì hỏi trước */
  const leave = (next) => (isUnsaved(db) ? setAsk({ next }) : next()); const go = (next) => { setAsk(null); next(); };
  const way = (x) => (x.dir === 'in' ? 'Xe vào' : 'Xe ra');
  const relsOf = (id) => links.filter((l) => l.a === id || l.b === id).map((l) => `${infoAt(l.a === id ? l.b : l.a).full}: ${l.text}`).join('; ');
  const legend = Object.entries(KINDS).filter(([k]) => k !== 'black' && (k !== 'other' || nodes.some((n) => kindIn(seenOf(db, n.id)) === k))).map(([, [l, t]]) => [t, l]);
  const from = (x) => (x && x.t < periodRange(MONTH)[0] ? { k: 'range', from: isoDay(x.t), to: isoDay(Date.now()) } : MONTH); // lượt cũ hơn một tháng thì mở rộng khung thời gian truy vết
  const rank = (p) => { const staff = [p.a, p.b].filter((k) => db.employees.some((e) => e.id === k)); return [...rankOf(db, p.a, p.b), staff.length ? staff : null]; };
  const report = () => exportCsv(cars ? 'truy_vet_phuong_tien' : 'truy_vet_doi_tuong', ['Thời gian', 'Camera', cars ? 'Biển số' : 'Mã', cars ? 'Loại xe' : 'Loại', cars ? 'Chiều xe' : 'Độ khớp', cars ? 'Phương tiện đi cùng' : 'Đối tượng đi cùng', 'Mối quan hệ'], all.map((r) => { const v = info(subjectOf(r)); return [fmtFull(r.t), camName(r), v.name, v.role, cars ? way(r) : r.like ? `${r.like}%` : '', r.mates.map((k) => `${info(k).name} (${info(k).role})`).join('; '), relsOf(r.id)]; }));
  return (
    <div className="space-y-4 pb-16">
      <div className="grid gap-4 xl:grid-cols-[25rem_minmax(0,1fr)]">
        <Card title={`Lịch sử nhận diện ${word}`} icon={SideIcon} className="flex flex-col" body="flex min-h-0 flex-1 flex-col gap-3 p-4" right={<Btn sm icon={Download} iconTone="sky" title="Xuất báo cáo" aria-label="Xuất báo cáo" disabled={!all.length} onClick={report}>Xuất</Btn>}>
          <div className="flex gap-2"><div className="min-w-0 flex-1"><SearchInput key={kind} aria-label={`Tìm ${word}`} placeholder={cars ? 'Nhập biển số xe...' : 'Tên, mã, chức vụ...'} value={look.q[kind]} onChange={(v) => put({ q: { ...look.q, [kind]: v } })} /></div>{!cars && <Btn icon={ImageUp} onClick={() => setDlg(true)}>{photo ? 'Ảnh khác' : 'Tìm theo ảnh'}</Btn>}</div>
          {!cars && photo && <div className={clsx(BOX, 'flex items-center gap-3 p-2')}><img src={photo.url} alt="Ảnh đang tìm" className="h-12 w-12 shrink-0 rounded-lg object-cover" /><p className={clsx('min-w-0 flex-1 text-xs', T3)}><b className={clsx('block text-sm', T1)}>{Object.keys(photo.found).length} lượt khớp từ {photo.min}%</b><span className="block tabular-nums">{fmtDate(photo.from)} đến {fmtDate(photo.to)}{photo.cam && `, ${plainCam(camOf(db, photo.cam))}`}</span>Kết quả mẫu, chưa nhận diện thật</p><IconBtn icon={X} label="Bỏ ảnh đang tìm" onClick={() => put({ photo: null })} /></div>}
          {!q && (cars || !photo) ? <Empty icon={cars ? Car : Search} className="min-h-[20rem] flex-1" title={cars ? 'Tìm phương tiện theo biển số' : 'Tìm đối tượng theo tên, mã hoặc ảnh'} text="Các lượt nhận diện khớp sẽ hiện ở đây." />
            : !rows.length ? <Empty icon={cars ? Car : Users} className="min-h-[20rem] flex-1" title={all.length ? 'Mọi lượt khớp đã được nối' : 'Không có lượt nào khớp'} text={all.length ? undefined : cars ? 'Kiểm tra lại biển số.' : photo ? 'Thử ảnh khác, bỏ bớt từ khóa hoặc giảm tỷ lệ tối thiểu.' : 'Kiểm tra lại tên hoặc mã.'} /> : <ul className="relative -mx-1 max-h-[34rem] space-y-1.5 overflow-y-auto p-1 xl:h-0 xl:max-h-none xl:min-h-[20rem] xl:grow">{rows.slice(0, max).map((r) => { const v = info(subjectOf(r)); const on = nodes.some((n) => n.id === r.id); return (
            <li key={r.id}><button type="button" draggable aria-pressed={on} title="Kéo vào khối bên cạnh, hoặc bấm để thêm" onDragStart={(e) => { e.dataTransfer.setData('text/plain', r.id); e.dataTransfer.effectAllowed = 'copy'; }} onClick={() => { addToBoard(r); setPick(r.id); }} className={clsx('flex w-full cursor-grab items-center gap-2.5 active:cursor-grabbing rounded-xl border p-2.5 text-left hover:border-sky-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500/50', on ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/40' : LINE)}>
              <GripVertical size={14} className={clsx('-mx-1 shrink-0', T3)} aria-hidden /><span className="relative shrink-0"><img draggable={false} src={shotOf(r)} alt="" className="h-12 w-12 rounded-lg border-2 object-cover" style={{ borderColor: TONE[v.tone].solid }} />{v.icon && <span className="absolute -bottom-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full border-2 border-white text-white dark:border-ioc-panel" style={{ background: TONE[v.tone].solid }}><v.icon size={11} aria-hidden /></span>}</span>
              <span className="min-w-0 flex-1"><span className="flex items-center justify-between gap-2"><b className={clsx('truncate text-sm', T1)}>{v.name}</b><span className="flex shrink-0 gap-1">{r.mates.length > 0 && <Badge pill tone="sky" icon={cars ? Car : Users} className="shrink-0"><span title={`${r.mates.length} ${word} đi cùng`}>{r.mates.length}<span className="sr-only"> {word} đi cùng</span></span></Badge>}{r.like && <Badge pill tone={r.like >= 90 ? 'emerald' : 'amber'}>Khớp {r.like}%</Badge>}</span></span><span className={clsx('block truncate text-xs', T2)}>{camName(r)}{cars && ` · ${way(r)}`}</span><span className={clsx('block truncate text-xs tabular-nums', T3)}>{fmtFull(r.t)} · <span title={v.role} className={clsx('font-semibold', TONE[v.tone].text)}>{kindIn(r) === 'staff' ? 'CBNV' : v.role}</span></span></span>
            </button></li>); })}{rows.length > max && <li><Btn className="w-full justify-center" onClick={() => setMax(max + MORE)}>Xem thêm {Math.min(MORE, rows.length - max)} lượt</Btn></li>}</ul>}
        </Card>
        <Card title={`Mối quan hệ ${word}`} icon={SideIcon} right={<div className="flex flex-wrap gap-2">{sel && <Btn sm variant="soft" icon={Route} title={`Lịch sử truy vết của ${infoAt(sel).name}`} onClick={() => setTrace(subjectOf(seenOf(db, sel)))}>Truy vết</Btn>}<Btn sm icon={Trash2} iconTone="rose" disabled={!nodes.length && !isSaved(db, cur.id)} onClick={() => setDel(cur)}>Xóa sơ đồ</Btn><Btn sm icon={Plus} disabled={!nodes.length && !isSaved(db, cur.id)} onClick={() => leave(newChart)}>Tạo sơ đồ mới</Btn><Btn sm variant="primary" icon={Save} disabled={!nodes.length || !cur.dirty} onClick={keep}>Lưu khối</Btn></div>}>
          <div ref={board} className="scroll-mt-20"><RelBoard key={`${kind}${cur.n}`} info={infoAt} together={together} onSee={setSee} sel={sel} onPick={setPick} /></div>
          <div className={clsx('mt-3 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 border-t pt-3 text-xs', LINE, T2)}>{!cars && <Dots items={legend} />}<span className="flex items-center gap-1.5"><ShieldAlert size={14} className={TONE.rose.text} aria-hidden />{KINDS.black[0]}</span></div>
        </Card>
      </div>
      <ChartList word={word} icon={SideIcon} info={infoAt} onOpen={(id) => (id === cur.id ? toBoard() : leave(() => { openChart(id); toBoard(); }))} />
      {del && <DeleteChart chart={del} onClose={() => setDel(null)} />}
      {ask && <Modal title={`${nameOf(cur)} chưa được lưu`} size="max-w-md" onClose={() => setAsk(null)} footer={<><Btn onClick={() => setAsk(null)}>Hủy</Btn><Btn onClick={() => go(ask.next)}>Không lưu</Btn>{nodes.length > 0 && <Btn variant="primary" icon={Save} onClick={() => { keep(); go(ask.next); }}>Lưu khối</Btn>}</>}><p className={clsx('text-sm', T2)}>Không lưu thì phần vừa làm trong khối sẽ mất.</p></Modal>}
      {dlg && <ImageSearch noCode init={{ from: periodRange(MONTH)[0] }} note="Kết quả mẫu: chỉ so hai tấm ảnh với nhau, chưa nhận diện khuôn mặt thật." onClose={() => setDlg(false)} onDone={search} />}
      {trace && <TraceDialog noCode id={trace} per={from(sel && seenOf(db, sel))} onClose={() => setTrace('')} />}
      {see && <PairDialog noCode see={see} info={info} rank={cars ? undefined : rank} onChart={([p, w]) => nav(`${BASE}/org/staff?${new URLSearchParams({ p, ...(w && { with: w }) })}`)} onTrace={(k) => { setSee(null); setTrace(k); }} onClose={() => setSee(null)} />}
    </div>
  );
}
