import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import clsx from 'clsx';
import { BarChart, Bar as RBar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Users, Brain, Camera, ChevronLeft, MapPin, BellRing, Check, CheckCircle2, ChevronRight, ScanFace, Car, ShieldBan } from 'lucide-react';
import { useDb, setDb, log } from '../store';
import { BASE } from '../nav';
import { camOf, empOf, kindOf, startOfDay, moduleOf, dutyOf, placeOf, KINDS, MODULES, REASONS } from '../data';
import { Card, Kpi, Btn, IconBtn, Badge, Switch, Dots, Scene, Tile, Modal, Empty, TONE, T1, T2, T3, LINE, BOX, fmtTime, fmtFull, plain, useNow } from '../ui';

const ICON = { FACE: ScanFace, PLATE: Car, ZONE: ShieldBan, CROWD: Users };
const Now = () => <span className="tabular-nums">{fmtFull(useNow())}</span>;
const More = ({ to, children }) => <Link to={`${BASE}/${to}`} className={clsx('inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-ioc-panel2', LINE, T2)}>{children}<ChevronRight size={15} aria-hidden /></Link>;
const norm = (p) => plain(p).replace(/[^a-z0-9]/g, '');

/** Dữ liệu từ 0 giờ hôm nay của mọi bài toán, mới nhất trước */
function useToday() {
  const db = useDb();
  return useMemo(() => {
    const sod = startOfDay(); const cut = (l) => l.filter((x) => x.t >= sod); const faces = cut(db.faces), plates = cut(db.plates), crowds = cut(db.crowds), zones = cut(db.zones), events = cut(db.events);
    const inZone = new Set(events.filter((e) => e.code === 'ZONE').map((e) => e.src.slice(1)));
    const black = new Set(db.lists.filter((x) => x.kind === 'black' && x.on).map((x) => norm(x.plate)));
    // Lượt nhận diện thường không phải cảnh báo. Người danh sách đen đi vào vùng cấm chỉ báo một lần, theo vùng cấm
    const alerts = [
      ...events.flatMap((e) => {
        const to = `events?id=${e.id}`; const base = { id: e.id, t: e.t, cam: e.cam, code: e.code, to };
        if (e.code === 'CROWD') { const c = crowds.find((x) => x.id === e.src); return c ? [{ ...base, title: `Đám đông ${c.count} người`, tag: [`Mức ${c.level.toLowerCase()}`, c.level === 'Cao' ? 'rose' : 'amber'] }] : []; }
        if (e.code === 'FACE' && inZone.has(e.src)) return [];
        const x = (e.code === 'ZONE' ? db.zones : faces).find((y) => y.id === e.src); if (!x) return []; const p = empOf(db, x.emp);
        if (kindOf(p) === 'black') return [{ ...base, title: p.name, tag: KINDS.black }];
        return e.code === 'ZONE' ? [{ ...base, title: p?.name ?? 'Người chưa đăng ký', tag: REASONS[x.why] }] : [];
      }),
      ...plates.filter((x) => x.plate && black.has(norm(x.plate))).map((x) => ({ id: `PL-${x.id}`, t: x.t, cam: x.cam, code: 'PLATE', to: `ai-modules/plate?tab=journey&p=${encodeURIComponent(x.plate)}`, title: `Xe ${x.plate}`, tag: KINDS.black })),
    ].sort((a, b) => b.t - a.t);
    return { faces, plates, crowds, zones, alerts };
  }, [db]);
}

/** Bật tắt bài toán AI là việc cấu hình, nên nằm trong hộp thoại thay vì chiếm chỗ trên trang tổng quan */
function AiDialog({ onClose }) {
  const db = useDb();
  const flip = (m, on) => { setDb((s) => ({ modOn: { ...s.modOn, [m.code]: on } })); log('config', 'Module AI', `${on ? 'Bật' : 'Tắt'} module ${m.name}`, 'PUT', `/api/v1/ai-services/${m.code}`); };
  return (
    <Modal title="Bài toán AI" icon={Brain} size="max-w-lg" onClose={onClose}>
      <ul className="space-y-3">{MODULES.map((m) => { const on = db.modOn[m.code]; return (
        <li key={m.code} className={clsx(BOX, 'flex items-center gap-3 px-3 py-2.5')}>
          <Tile icon={ICON[m.code]} tone={on ? m.tone : 'slate'} />
          <div className="min-w-0 flex-1"><Link to={`${BASE}/${m.path}`} className={clsx('text-sm font-bold hover:text-sky-700 dark:hover:text-sky-300', T1)}>{m.name}</Link><p className={clsx('text-xs', T2)}>{m.desc}</p></div>
          <Switch on={on} label={m.name} onChange={(v) => flip(m, v)} />
        </li>); })}</ul>
    </Modal>
  );
}

/** Giờ hiện tại và nút bật tắt bài toán AI; nút đổi màu khi có bài toán đang tắt */
function Head() {
  const db = useDb(); const [ai, setAi] = useState(false); const run = MODULES.filter((m) => db.modOn[m.code]).length;
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <p className={clsx('text-sm', T2)}>Hôm nay, <Now /></p>
      <button type="button" onClick={() => setAi(true)} className={clsx('inline-flex h-8 items-center gap-1.5 rounded-lg border bg-white px-2.5 text-xs font-semibold hover:border-sky-500 dark:bg-ioc-panel', run < MODULES.length ? TONE.amber.soft : [LINE, T2])}><Brain size={14} aria-hidden />{run}/{MODULES.length} bài toán AI đang chạy</button>
      {ai && <AiDialog onClose={() => setAi(false)} />}
    </div>
  );
}

const PER = 3;
/** Dải camera thu nhỏ dưới biểu đồ; nhiều hơn một hàng thì lật trang */
function CameraStrip() {
  const db = useDb(); const [page, setPage] = useState(0); const cams = useMemo(() => [...db.cams].sort((a, b) => a.name.localeCompare(b.name, 'vi')), [db.cams]); const pages = Math.max(1, Math.ceil(cams.length / PER)); const cur = Math.min(page, pages - 1);
  return (
    <Card title="Camera trực tiếp" icon={Camera} className="shrink-0" right={<span className="flex items-center gap-2">{pages > 1 && <><IconBtn icon={ChevronLeft} label="Nhóm camera trước" disabled={!cur} onClick={() => setPage(cur - 1)} /><span className={clsx('text-xs font-semibold tabular-nums', T2)}>{cur + 1}/{pages}</span><IconBtn icon={ChevronRight} label="Nhóm camera sau" disabled={cur === pages - 1} onClick={() => setPage(cur + 1)} /></>}<More to="monitoring">Xem tất cả</More></span>}>
      {cams.length ? <div className="grid grid-cols-3 gap-3">{cams.slice(cur * PER, (cur + 1) * PER).map((c) => (
        <Link key={c.id} to={`${BASE}/monitoring?cam=${c.id}`} aria-label={`Xem trực tiếp ${c.name}`} className={clsx('relative block h-28 overflow-hidden xl:h-[clamp(7rem,13vh,11rem)] rounded-lg border hover:border-sky-500', LINE)}>
          <span className="absolute inset-0">{c.status === 'online' ? <Scene kind={c.scene} /> : <span className="flex h-full items-center justify-center bg-ioc-media-bg px-2 text-center text-xs text-white">Không có tín hiệu</span>}</span>
          <span className="absolute left-1.5 top-1.5 max-w-[calc(100%-.75rem)] truncate rounded bg-ioc-media-scrim px-1.5 py-0.5 text-2xs font-semibold text-white">{c.name}</span>
        </Link>))}</div> : <Empty icon={Camera} title="Chưa có camera nào" />}
    </Card>
  );
}

const TOP = 5; const ROW = 3.75; // số mục tối thiểu và chiều cao một mục (rem)
/** Các cảnh báo mới nhất chưa xem, hiện vừa đủ chiều cao của khối; xem đủ ở trang Cảnh báo & Sự kiện */
function Alerts({ alerts, open, read }) {
  const db = useDb(); const nav = useNavigate(); const box = useRef(null); const [fit, setFit] = useState(TOP);
  useLayoutEffect(() => {
    const check = () => setFit(Math.max(TOP, Math.floor(box.current.clientHeight / (ROW * parseFloat(getComputedStyle(document.documentElement).fontSize)))));
    check(); const o = new ResizeObserver(check); o.observe(box.current); return () => o.disconnect();
  }, []);
  return (
    <Card title="Cảnh báo cần xem" icon={BellRing} className="flex min-h-0 flex-col" body="flex min-h-0 flex-1 flex-col" right={open.length > 0 && <Btn sm icon={Check} onClick={() => read(open)}>{open.length > 1 ? `Đã xem cả ${open.length}` : 'Đã xem'}</Btn>}>
      <div ref={box} className="min-h-0 flex-1 overflow-hidden">{open.length ? <ul className="flex h-full flex-col">{open.slice(0, fit).map((a) => (
        <li key={a.id} className={clsx('max-h-[4.5rem] min-h-[3.75rem] flex-1 border-b', LINE)}><button type="button" onClick={() => { read([a]); nav(`${BASE}/${a.to}`); }} className="flex h-full w-full items-center gap-3 px-4 text-left hover:bg-slate-50 dark:hover:bg-ioc-panel2">
          <Tile icon={ICON[a.code]} tone={moduleOf(a.code).tone} size={16} className="!h-8 !w-8" />
          <span className="min-w-0 flex-1"><span className={clsx('block truncate text-sm font-semibold', T1)}>{a.title}</span><span className={clsx('block truncate text-xs', T3)}><span className="tabular-nums">{fmtTime(a.t)}</span> · {camOf(db, a.cam)?.name ?? '—'}</span></span>
          <Badge pill tone={a.tag[1]}>{a.tag[0]}</Badge>
        </button></li>))}</ul>
        : <Empty icon={CheckCircle2} className="h-full" title={alerts.length ? 'Đã xem hết cảnh báo hôm nay' : 'Hôm nay chưa có cảnh báo'} action={alerts.length > 0 && <More to="events">Xem lại sự kiện</More>} />}</div>
      {open.length > 0 && <div className="flex h-14 shrink-0 items-center px-4"><More to="events">Xem tất cả sự kiện</More></div>}
    </Card>
  );
}

const TICK = { fontSize: 12, fill: 'var(--ioc-chart-tick)' };
const DUTY = [['ok', 'Có nhiệm vụ', 'emerald'], ['no', 'Không nhiệm vụ', 'rose']];
/** Nhãn dưới cột: tên khu vực và số lượt không nhiệm vụ trên tổng số, để đọc được mà không cần rê chuột */
const AreaTick = ({ x, y, width, payload, rows }) => { const r = rows[payload.index]; const room = width / rows.length; const max = Math.max(4, Math.floor(room / 7)); const name = r.name.length > max ? `${r.name.slice(0, max - 1)}…` : r.name; return <text x={x} y={y + 14} textAnchor="middle" fontSize={12} fill="var(--ioc-chart-tick)"><title>{r.name}</title><tspan x={x} fontWeight={600} fill="var(--ioc-text)">{name}</tspan><tspan x={x} dy={17}>{r.ok + r.no ? `${r.no}/${r.ok + r.no}${room > 140 ? ' không nhiệm vụ' : ''}` : room > 110 ? 'Chưa có lượt nào' : '0'}</tspan></text>; };
/** Người ra vào từng khu vực trong ngày, chia theo có hay không có nhiệm vụ; khu vực có nhiều lượt không nhiệm vụ nhất đứng đầu */
function AreaChart({ faces }) {
  const db = useDb();
  const rows = useMemo(() => {
    const m = new Map(db.nodes.filter((n) => n.type === 'area').map((n) => [n.id, { name: n.name, ok: 0, no: 0 }]));
    faces.forEach((f) => {
      const id = placeOf(db, camOf(db, f.cam)).area?.id ?? ''; if (!m.has(id)) m.set(id, { name: 'Chưa xếp khu vực', ok: 0, no: 0 });
      const conds = db.conds.filter((c) => c.mod === 'ZONE' && c.cam === f.cam).map((c) => c.id); m.get(id)[dutyOf(db.access.filter((a) => conds.includes(a.cond)), empOf(db, f.emp), new Date(f.t)) ? 'no' : 'ok'] += 1;
    });
    return [...m.values()].sort((a, b) => b.no - a.no || b.ok - a.ok);
  }, [db, faces]);
  return (
    <Card title="Người ra vào theo khu vực" icon={MapPin} className="flex min-h-0 flex-1 flex-col" body="flex min-h-0 flex-1 flex-col p-4" right={<span className={clsx('flex flex-wrap items-center gap-3 text-xs', T2)}><Dots items={DUTY.map(([, l, t]) => [t, l])} /><More to="report?tab=compare">Chi tiết</More></span>}>
      {rows.length ? <div className="min-h-[16rem] flex-1 xl:min-h-0" role="img" aria-label={`Lượt người ra vào hôm nay theo khu vực: ${rows.map((r) => `${r.name} ${r.ok} có nhiệm vụ, ${r.no} không nhiệm vụ`).join('; ')}`}>
        <ResponsiveContainer width="100%" height="100%" minHeight={160}>
          <BarChart data={rows} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
            <CartesianGrid vertical={false} strokeDasharray="4 4" stroke="var(--ioc-chart-grid)" />
            <XAxis dataKey="name" height={42} interval={0} tick={<AreaTick rows={rows} />} tickLine={false} axisLine={{ stroke: 'var(--ioc-chart-grid)' }} />
            <YAxis tick={TICK} tickLine={false} axisLine={false} allowDecimals={false} />
            <Tooltip cursor={{ fill: 'var(--ioc-chart-grid)', opacity: 0.35 }} contentStyle={{ borderRadius: 8, fontSize: 13, background: 'var(--ioc-panel)', borderColor: 'var(--ioc-border)', color: 'var(--ioc-text)' }} itemStyle={{ color: 'var(--ioc-text)' }} formatter={(v, name) => [`${v} lượt`, name]} />
            {DUTY.map(([k, l, t], i) => <RBar key={k} dataKey={k} name={l} stackId="a" fill={TONE[t].hex} stroke="var(--ioc-panel)" strokeWidth={2} maxBarSize={72} radius={i ? [4, 4, 0, 0] : 0} isAnimationActive={false} />)}
          </BarChart>
        </ResponsiveContainer>
      </div> : <Empty icon={MapPin} className="h-full" title="Chưa có khu vực nào" action={<More to="org/hierarchy">Thêm khu vực</More>} />}
    </Card>
  );
}

/** Dòng chữ nhỏ dưới thẻ số liệu, mỗi thẻ một ý; bằng 0 thì để màu trung tính */
const Note = ({ tone, n, children }) => <span className={clsx('font-medium', TONE[n ? tone : 'slate'].text)}>{n} {children}</span>;

/** Tổng quan trong ngày theo bốn bài toán AI: khuôn mặt, phương tiện, vùng cấm, đám đông. Tra cứu và cấu hình nằm ở trang riêng của từng bài toán */
export default function Dashboard() {
  const db = useDb(); const nav = useNavigate(); const day = useToday(); const { faces, plates, crowds, zones, alerts } = day;
  const open = alerts.filter((a) => !db.readIds.includes(a.id)); const read = (l) => setDb((d) => ({ readIds: [...new Set([...d.readIds, ...l.map((a) => a.id)])] }));
  const strangers = faces.filter((f) => kindOf(empOf(db, f.emp)) === 'stranger').length; const high = crowds.filter((c) => c.level === 'Cao').length; const miss = plates.filter((x) => !x.plate).length;
  // vùng cấm: mọi lượt nhận diện ở camera có vùng, trừ các lượt bị cảnh báo, là lượt có nhiệm vụ
  const watched = new Set(db.conds.filter((c) => c.mod === 'ZONE').map((c) => c.cam)); const duty = faces.filter((f) => watched.has(f.cam)).length - zones.length;
  const K = (code, label, value, unit, note) => { const m = moduleOf(code); return <Kpi label={label} value={value} unit={unit} icon={ICON[code]} tone={m.tone} note={db.modOn[code] ? note : 'Bài toán AI đang tắt'} onClick={() => nav(`${BASE}/${m.path}`)} />; };
  return (
    <div className="flex flex-col gap-4 pb-16 xl:h-full xl:min-h-[44rem] xl:pb-0">
      <Head />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <div className="grid sm:max-xl:col-span-2"><Kpi label="Cảnh báo chưa xem" value={open.length} unit="hôm nay" icon={BellRing} tone={open.length ? 'rose' : 'slate'} alert note={<Note tone={KINDS.black[1]} n={open.filter((a) => a.tag === KINDS.black).length}>thuộc danh sách đen</Note>} onClick={() => nav(`${BASE}/events`)} /></div>
        {K('FACE', 'Nhận diện khuôn mặt', faces.length, 'lượt', <Note tone={KINDS.stranger[1]} n={strangers}>người lạ</Note>)}
        {K('PLATE', 'Giám sát phương tiện', plates.length, 'lượt', <Note tone="amber" n={miss}>không rõ biển số</Note>)}
        {K('ZONE', 'Giám sát vùng cấm', zones.length, 'không nhiệm vụ', <Note tone="emerald" n={Math.max(0, duty)}>có nhiệm vụ</Note>)}
        {K('CROWD', 'Đám đông', crowds.length, 'sự kiện', <Note tone="rose" n={high}>mức cao</Note>)}
      </div>
      <div className="grid gap-4 xl:min-h-0 xl:flex-1 xl:grid-cols-[1.35fr_1fr] xl:grid-rows-[minmax(0,1fr)]"><div className="flex min-h-0 min-w-0 flex-col gap-4"><AreaChart faces={faces} /><CameraStrip /></div><Alerts alerts={alerts} open={open} read={read} /></div>
    </div>
  );
}
