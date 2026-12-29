import { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import clsx from 'clsx';
import { Download, GripVertical, History, ImageUp, Link2, Plus, Route, Save, ScanSearch, ShieldAlert, Trash2, Users, X } from 'lucide-react';
import { setDb, useDb } from '../store';
import { BASE } from '../nav';
import { camOf, empOf, kindOf, kindName, plainCam, whoOf, KINDS } from '../data';
import { shotOf } from '../shots';
import { findByPhoto } from '../faceSearch';
import ImageSearch from '../ImageSearch';
import TraceDialog from '../TraceDialog';
import RelBoard, { addToBoard } from '../RelBoard';
import ChartList, { DeleteChart } from '../ChartList';
import { boardOf, isSaved, isUnsaved, joinedIn, nameOf, newChart, openChart, saveChart } from '../boards';
import { PairDialog, pairsOf } from '../Together';
import { rankOf } from '../OrgChart';
import { Card, Btn, IconBtn, Badge, Modal, newPeriod, periodRange, isoDay, Empty, Dots, exportCsv, fmtDate, fmtTime, fmtFull, toast, BOX, T1, T2, T3, LINE, TONE } from '../ui';

const MORE = 50; const GAP = 30; // giây, qua cùng camera trong khoảng này thì tính là đi cùng
const MONTH = newPeriod('month');
const infoOf = (db) => (id) => { const p = empOf(db, id); const k = kindOf(p); const name = p?.name ?? id; return { name, role: (k === 'staff' && p.title) || kindName(p), tone: KINDS[k][1], icon: k === 'black' && ShieldAlert }; };
/** Phân tích và truy vết: tải ảnh của người cần tìm, xem các lượt nhận diện khớp với ảnh, rồi kéo vào khối để tự nối mối quan hệ. Đơn vị là từng ảnh nhận diện, không phải từng người */
export default function Relations() {
  const db = useDb(); const nav = useNavigate(); const info = infoOf(db); const { look } = db; const cur = boardOf(db); const { nodes, links } = cur;
  const [max, setMax] = useState(MORE); const [pick, setPick] = useState(''); const [trace, setTrace] = useState(''); const [see, setSee] = useState(null); const [dlg, setDlg] = useState(false); const [del, setDel] = useState(null); const [ask, setAsk] = useState(null); const board = useRef(null);
  const camName = (x) => plainCam(camOf(db, x.cam)) ?? '—'; const kindIn = (x) => kindOf(empOf(db, x.emp)); const byId = useMemo(() => new Map(db.faces.map((x) => [x.id, x])), [db.faces]);
  /** Thông tin của một lượt; full kèm giờ để phân biệt các lượt cùng mã */
  const infoAt = (id) => { const x = byId.get(id); const v = info(whoOf(x)); const at = `${fmtTime(x.t)} ${fmtDate(x.t).slice(0, 5)}`; return { ...v, at, full: `${v.name} (${at})` }; };
  /** Các lượt khớp với ảnh, khớp nhất ở trên; mates là những người khác qua cùng camera gần như cùng lúc */
  const all = useMemo(() => (look ? db.faces.filter((x) => look.found[x.id]).map((x) => ({ ...x, score: look.found[x.id], mates: [...new Set(db.faces.filter((y) => y.cam === x.cam && Math.abs(y.t - x.t) <= GAP * 1000 && whoOf(y) !== whoOf(x)).map(whoOf))] })).sort((a, b) => b.score - a.score || b.t - a.t) : []), [db.faces, look]);
  // lượt đã nối thì không còn trong danh sách, nhưng vẫn có trong báo cáo
  const joined = joinedIn(db); const rows = all.filter((x) => !joined.has(x.id));
  const pairs = useMemo(() => pairsOf(db.faces, whoOf, GAP * 1000), [db.faces]); const pairOf = (a, b) => pairs.find((p) => (p.a === a && p.b === b) || (p.a === b && p.b === a));
  const together = (a, b) => { const [x, y] = [byId.get(a), byId.get(b)]; const s = Math.round(Math.abs(x.t - y.t) / 1000); return { see: pairOf(whoOf(x), whoOf(y)), text: x.cam === y.cam && s <= GAP ? `Cùng camera, cách nhau ${s} giây` : 'Không cùng lúc ở một camera' }; };
  /** Ảnh mới thay danh sách cũ; khối bên cạnh giữ nguyên */
  const search = async ({ img: url, cam, min, from, to }) => {
    setDlg(false); let found;
    try { found = await findByPhoto(url, db.faces.filter((x) => x.t >= from && x.t < to + 60000 && (!cam || x.cam === cam)).map((x) => [x, empOf(db, x.emp)]), min); } catch { toast('Không đọc được ảnh này'); return; }
    setDb({ look: { url, found, from, to, cam, min } }); setMax(MORE);
  };
  const sel = nodes.some((n) => n.id === pick) ? pick : ''; // lượt đang chọn trong khối
  const toBoard = () => board.current.scrollIntoView({ block: 'nearest' }); const keep = () => { saveChart(); toast(`Đã lưu ${nameOf(cur).toLowerCase()}`); };
  /** Chuyển sang sơ đồ khác; còn phần chưa lưu thì hỏi trước */
  const leave = (next) => (isUnsaved(db) ? setAsk({ next }) : next()); const go = (next) => { setAsk(null); next(); };
  const relsOf = (id) => links.filter((l) => l.a === id || l.b === id).map((l) => `${infoAt(l.a === id ? l.b : l.a).full}: ${l.text}`).join('; ');
  const legend = Object.entries(KINDS).filter(([k]) => k !== 'black' && (k !== 'other' || nodes.some((n) => kindIn(byId.get(n.id)) === k))).map(([, [l, t]]) => [t, l]);
  const rank = (p) => { const staff = [p.a, p.b].filter((k) => db.employees.some((e) => e.id === k)); return [...rankOf(db, p.a, p.b), staff.length ? staff : null]; };
  const report = () => exportCsv('phan_tich_va_truy_vet', ['Thời gian', 'Camera', 'Mã', 'Loại', 'Độ khớp', 'Người đi cùng', 'Mối quan hệ'], all.map((r) => { const v = info(whoOf(r)); return [fmtFull(r.t), camName(r), v.name, v.role, `${r.score}%`, r.mates.map((k) => `${info(k).name} (${info(k).role})`).join('; '), relsOf(r.id)]; }));
  return (
    <div className="space-y-4">
      <Card body="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
        <h2 className={clsx('flex items-center gap-2.5 text-lg font-bold', T1)}><ScanSearch size={20} className={TONE.sky.text} aria-hidden />Phân tích và truy vết</h2>
        <Btn icon={Download} iconTone="sky" disabled={!all.length} onClick={report}>Xuất báo cáo</Btn>
      </Card>
      <div className="grid gap-4 xl:grid-cols-[25rem_minmax(0,1fr)]">
        <Card title="Lịch sử nhận diện" icon={History} className="flex flex-col" body="flex min-h-0 flex-1 flex-col gap-3 p-4" right={look && <Btn sm icon={ImageUp} onClick={() => setDlg(true)}>Tải ảnh khác</Btn>}>
          {look && <div className={clsx(BOX, 'flex items-center gap-3 p-2')}><img src={look.url} alt="Ảnh đang tìm" className="h-12 w-12 shrink-0 rounded-lg object-cover" /><p className={clsx('min-w-0 flex-1 text-xs', T3)}><b className={clsx('block text-sm', T1)}>{all.length} lượt khớp từ {look.min}%</b><span className="block tabular-nums">{fmtDate(look.from)} đến {fmtDate(look.to)}{look.cam && `, ${plainCam(camOf(db, look.cam))}`}</span>Kết quả mẫu, chưa nhận diện thật</p><IconBtn icon={X} label="Bỏ ảnh đang tìm" onClick={() => setDb({ look: null })} /></div>}
          {!look ? <Empty icon={ImageUp} className="min-h-[20rem] flex-1" title="Tải ảnh người cần tìm" text="Các lượt nhận diện khớp với ảnh sẽ hiện ở đây." action={<Btn variant="primary" icon={ImageUp} className="mt-2" onClick={() => setDlg(true)}>Tải ảnh lên</Btn>} />
            : !rows.length ? <Empty icon={Users} className="flex-1" title={all.length ? 'Mọi lượt khớp đã được nối' : 'Không có lượt nào khớp với ảnh'} text={all.length ? undefined : 'Thử ảnh khác, giảm tỷ lệ tối thiểu hoặc chọn thời gian rộng hơn.'} /> : <ul className="relative -mx-1 max-h-[34rem] space-y-1.5 overflow-y-auto p-1 xl:h-0 xl:max-h-none xl:min-h-[20rem] xl:grow">{rows.slice(0, max).map((r) => { const v = info(whoOf(r)); const on = nodes.some((n) => n.id === r.id); return (
            <li key={r.id}><button type="button" draggable aria-pressed={on} title="Kéo vào khối bên cạnh, hoặc bấm để thêm" onDragStart={(e) => { e.dataTransfer.setData('text/plain', r.id); e.dataTransfer.effectAllowed = 'copy'; }} onClick={() => { addToBoard(r); setPick(r.id); }} className={clsx('flex w-full cursor-grab items-center gap-2.5 active:cursor-grabbing rounded-xl border p-2.5 text-left hover:border-sky-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500/50', on ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/40' : LINE)}>
              <GripVertical size={14} className={clsx('-mx-1 shrink-0', T3)} aria-hidden /><span className="relative shrink-0"><img draggable={false} src={shotOf(r)} alt="" className="h-12 w-12 rounded-lg border-2 object-cover" style={{ borderColor: TONE[v.tone].solid }} />{v.icon && <span className="absolute -bottom-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full border-2 border-white text-white dark:border-ioc-panel" style={{ background: TONE[v.tone].solid }}><v.icon size={11} aria-hidden /></span>}</span>
              <span className="min-w-0 flex-1"><span className="flex items-center justify-between gap-2"><b className={clsx('truncate text-sm', T1)}>{v.name}</b><span className="flex shrink-0 gap-1">{r.mates.length > 0 && <Badge pill tone="sky" icon={Users} className="shrink-0"><span title={`${r.mates.length} người đi cùng`}>{r.mates.length}<span className="sr-only"> người đi cùng</span></span></Badge>}<Badge pill tone={r.score >= 90 ? 'emerald' : 'amber'}>Khớp {r.score}%</Badge></span></span><span className={clsx('block truncate text-xs', T2)}>{camName(r)}</span><span className={clsx('block truncate text-xs tabular-nums', T3)}>{fmtFull(r.t)} · <span title={v.role} className={clsx('font-semibold', TONE[v.tone].text)}>{kindIn(r) === 'staff' ? 'CBNV' : v.role}</span></span></span>
            </button></li>); })}{rows.length > max && <li><Btn className="w-full justify-center" onClick={() => setMax(max + MORE)}>Xem thêm {Math.min(MORE, rows.length - max)} lượt</Btn></li>}</ul>}
        </Card>
        <Card title="Mối quan hệ" icon={Link2} right={<div className="flex flex-wrap gap-2">{sel && <Btn sm variant="soft" icon={Route} title={`Lịch sử truy vết của ${infoAt(sel).name}`} onClick={() => setTrace(whoOf(byId.get(sel)))}>Truy vết</Btn>}<Btn sm icon={Trash2} iconTone="rose" disabled={!nodes.length && !isSaved(db, cur.id)} onClick={() => setDel(cur)}>Xóa sơ đồ</Btn><Btn sm icon={Plus} disabled={!nodes.length && !isSaved(db, cur.id)} onClick={() => leave(newChart)}>Tạo sơ đồ mới</Btn><Btn sm variant="primary" icon={Save} disabled={!nodes.length || !cur.dirty} onClick={keep}>Lưu khối</Btn></div>}>
          <div ref={board} className="scroll-mt-20"><RelBoard key={cur.n} info={infoAt} together={together} onSee={setSee} sel={sel} onPick={setPick} /></div>
          <div className={clsx('mt-3 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 border-t pt-3 text-xs', LINE, T2)}><Dots items={legend} /><span className="flex items-center gap-1.5"><ShieldAlert size={14} className={TONE.rose.text} aria-hidden />{KINDS.black[0]}</span></div>
        </Card>
      </div>
      <ChartList info={infoAt} onOpen={(id) => (id === cur.id ? toBoard() : leave(() => { openChart(id); toBoard(); }))} />
      {del && <DeleteChart chart={del} onClose={() => setDel(null)} />}
      {ask && <Modal title={`${nameOf(cur)} chưa được lưu`} size="max-w-md" onClose={() => setAsk(null)} footer={<><Btn onClick={() => setAsk(null)}>Hủy</Btn><Btn onClick={() => go(ask.next)}>Không lưu</Btn>{nodes.length > 0 && <Btn variant="primary" icon={Save} onClick={() => { keep(); go(ask.next); }}>Lưu khối</Btn>}</>}><p className={clsx('text-sm', T2)}>Không lưu thì phần vừa làm trong khối sẽ mất.</p></Modal>}
      {dlg && <ImageSearch noCode init={{ from: periodRange(MONTH)[0] }} note="Kết quả mẫu: chỉ so hai tấm ảnh với nhau, chưa nhận diện khuôn mặt thật." onClose={() => setDlg(false)} onDone={search} />}
      {trace && <TraceDialog noCode id={trace} per={look ? { k: 'range', from: isoDay(look.from), to: isoDay(look.to) } : MONTH} onClose={() => setTrace('')} />}
      {see && <PairDialog noCode see={see} info={info} rank={rank} onChart={([p, w]) => nav(`${BASE}/org/staff?${new URLSearchParams({ p, ...(w && { with: w }) })}`)} onTrace={(k) => { setSee(null); setTrace(k); }} onClose={() => setSee(null)} />}
    </div>
  );
}
