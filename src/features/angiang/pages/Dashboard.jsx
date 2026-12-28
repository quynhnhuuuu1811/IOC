import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import clsx from 'clsx';
import { BarChart, Bar as RBar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { DoorOpen, Users, Camera, Brain, HardDrive, BarChart3, BellRing, Check, CheckCircle2, ChevronLeft, ChevronRight, ScanFace, Car, ShieldBan } from 'lucide-react';
import { useDb, setDb, log } from '../store';
import { BASE } from '../nav';
import { camOf, empOf, kindOf, dutyOf, startOfDay, moduleOf, KINDS, MODULES, REASONS } from '../data';
import { Card, Kpi, Btn, IconBtn, Badge, Switch, Select, Seg, Scene, Tile, Modal, Empty, TONE, T1, T2, T3, LINE, BOX, fmtTime, fmtFull, pct, plain, useNow } from '../ui';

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

const SYS = 'inline-flex h-8 items-center gap-1.5 rounded-lg border bg-white px-2.5 text-xs font-semibold hover:border-sky-500 dark:bg-ioc-panel';
/** Tên trang và tình trạng hệ thống. Chỉ đổi màu khi có việc cần để ý */
function Head() {
  const db = useDb(); const [ai, setAi] = useState(false); const run = MODULES.filter((m) => db.modOn[m.code]).length;
  const cls = (bad) => clsx(SYS, bad ? TONE.amber.soft : [LINE, T2]);
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <div className="mr-auto"><h2 className={clsx('text-lg font-bold', T1)}>Tổng quan hôm nay</h2><p className={clsx('text-xs', T2)}><Now /></p></div>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => setAi(true)} className={cls(run < MODULES.length)}><Brain size={14} aria-hidden />{run}/{MODULES.length} bài toán AI đang chạy</button>
        <Link to={`${BASE}/storage`} className={cls(true)}><HardDrive size={14} aria-hidden />Lưu trữ đã dùng 88%</Link>
      </div>
      {ai && <AiDialog onClose={() => setAi(false)} />}
    </div>
  );
}

const PER = 3;
/** Kết quả AI mới nhất của một camera, theo bài toán chính của camera đó */
function lastOf(db, day, c) {
  const has = (m) => c.mods.includes(m); const at = (l) => l.find((x) => x.cam === c.id);
  if (has('PLATE')) { const x = at(day.plates); return x && { t: x.t, text: x.plate || 'Không đọc được biển', tag: [x.type, 'sky'] }; }
  if (has('CROWD')) { const x = at(day.crowds); return x && { t: x.t, text: `Đám đông ${x.count} người`, tag: [`Mức ${x.level.toLowerCase()}`, x.level === 'Cao' ? 'rose' : 'amber'] }; }
  const x = at(day.faces); const p = x && empOf(db, x.emp); return x && { t: x.t, text: p?.name ?? 'Người lạ', tag: KINDS[kindOf(p)], box: true };
}
/** Một camera lớn, hai camera nhỏ bên cạnh; nhiều hơn thì lật trang */
function Cameras({ day }) {
  const db = useDb(); const [page, setPage] = useState(0); const cams = useMemo(() => [...db.cams].sort((a, b) => a.name.localeCompare(b.name, 'vi')), [db.cams]); const pages = Math.max(1, Math.ceil(cams.length / PER)); const cur = Math.min(page, pages - 1); const view = cams.slice(cur * PER, (cur + 1) * PER); const on = cams.filter((c) => c.status === 'online').length; const off = cams.length - on;
  return (
    <Card title="Camera trực tiếp" icon={Camera} right={<span className="flex flex-wrap items-center gap-2"><Link to={`${BASE}/devices`} aria-label={`${on} camera trực tuyến, ${off} ngoại tuyến. Mở Quản lý thiết bị`} className="flex gap-1.5 rounded-md hover:opacity-80"><Badge dot tone={on ? 'emerald' : 'slate'}>{on} trực tuyến</Badge><Badge dot tone={off ? 'rose' : 'slate'}>{off} ngoại tuyến</Badge></Link>{pages > 1 && <><IconBtn icon={ChevronLeft} label="Nhóm camera trước" disabled={!cur} onClick={() => setPage(cur - 1)} /><span className={clsx('text-xs font-semibold tabular-nums', T2)}>{cur + 1}/{pages}</span><IconBtn icon={ChevronRight} label="Nhóm camera sau" disabled={cur === pages - 1} onClick={() => setPage(cur + 1)} /></>}<More to="monitoring">Xem tất cả</More></span>}>
      {view.length ? <div className="grid gap-3 sm:grid-cols-3 sm:grid-rows-2">
        {view.map((c, i) => { const v = lastOf(db, day, c); return (
          <Link key={c.id} to={`${BASE}/monitoring?cam=${c.id}`} aria-label={`Xem trực tiếp ${c.name}`} className={clsx('group relative block overflow-hidden rounded-lg border hover:border-sky-500', LINE, i === 0 ? ['aspect-video sm:row-span-2', view.length === 1 ? 'sm:col-span-3' : 'sm:col-span-2'] : ['max-sm:aspect-video', view.length === 2 && 'sm:row-span-2'])}>
            <span className="absolute inset-0">{c.status === 'online' ? <Scene kind={c.scene} box={!!v?.box} /> : <span className="flex h-full items-center justify-center bg-ioc-media-bg text-sm text-white">Không có tín hiệu</span>}</span>
            <span className="absolute left-2 top-2 max-w-[calc(100%-1rem)] truncate rounded bg-ioc-media-scrim px-1.5 py-0.5 text-2xs font-semibold text-white">{c.name}</span>
            <span className="absolute inset-x-0 bottom-0 flex items-center gap-2 bg-ioc-media-scrim px-2.5 py-1.5 text-white">{v ? <><b className="min-w-0 truncate text-xs">{v.text}</b><span className="mr-auto shrink-0 text-2xs tabular-nums text-ioc-media-ink2">{fmtTime(v.t)}</span>{i === 0 && <Badge pill tone={v.tag[1]}>{v.tag[0]}</Badge>}</> : <span className="text-xs text-ioc-media-ink2">Hôm nay chưa ghi nhận</span>}</span>
          </Link>); })}
      </div> : <Empty icon={Camera} title="Chưa có camera nào" />}
    </Card>
  );
}

/** Cảnh báo của mọi bài toán trong ngày. Màn hình rộng: cao bằng khối camera, danh sách tự cuộn */
function Alerts({ alerts, open, read }) {
  const db = useDb(); const nav = useNavigate();
  return (
    <Card title="Cảnh báo cần xem" icon={BellRing} className="flex flex-col xl:h-0 xl:min-h-full" body="min-h-0 flex-1 overflow-y-auto max-xl:max-h-96" right={open.length > 0 && <Btn sm icon={Check} onClick={() => read(open)}>Đã xem hết</Btn>}>
      {open.length ? <ul>{open.map((a) => (
        <li key={a.id} className={clsx('border-b last:border-b-0', LINE)}><button type="button" onClick={() => { read([a]); nav(`${BASE}/${a.to}`); }} className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-slate-50 dark:hover:bg-ioc-panel2">
          <Tile icon={ICON[a.code]} tone={moduleOf(a.code).tone} size={16} className="!h-8 !w-8" />
          <span className="min-w-0 flex-1"><span className={clsx('block truncate text-sm font-semibold', T1)}>{a.title}</span><span className={clsx('block truncate text-xs', T3)}><span className="tabular-nums">{fmtTime(a.t)}</span> · {camOf(db, a.cam)?.name ?? '—'}</span></span>
          <Badge pill tone={a.tag[1]}>{a.tag[0]}</Badge>
        </button></li>))}</ul>
        : <Empty icon={CheckCircle2} title={alerts.length ? 'Đã xem hết cảnh báo hôm nay' : 'Hôm nay chưa có cảnh báo'} action={alerts.length > 0 && <More to="events">Xem lại sự kiện</More>} />}
    </Card>
  );
}

const TICK = { fontSize: 12, fill: 'var(--ioc-chart-tick)' };
const METRIC = { faces: ['Khuôn mặt', 'lượt', 'ai-modules/face?tab=statistics'], plates: ['Phương tiện', 'lượt xe', 'ai-modules/plate?tab=statistics'], zones: ['Vùng cấm', 'cảnh báo', 'ai-modules/zone'], crowds: ['Đám đông', 'sự kiện', 'ai-modules/crowd_detection?tab=statistics'] };
/** Mỗi lần xem một loại vì số lượng chênh nhau nhiều, chồng chung một trục thì loại ít sẽ mất hút */
function HourChart({ day }) {
  const [k, setK] = useState('faces'); const [name, unit, to] = METRIC[k];
  const hs = day[k].map((x) => new Date(x.t).getHours()); const from = Math.min(6, ...hs); const data = Array.from({ length: Math.max(19, ...hs) - from + 1 }, (_, i) => ({ h: from + i, n: hs.filter((h) => h === from + i).length }));
  return (
    <Card title="Theo giờ" icon={BarChart3} className="flex flex-col" body="flex flex-1 flex-col p-4" right={<span className="flex flex-wrap items-center gap-2"><Seg sm label="Loại dữ liệu" value={k} onChange={setK} options={Object.entries(METRIC).map(([v, [l]]) => [v, l])} /><More to={to}>Chi tiết</More></span>}>
      <div className="min-h-[14rem] flex-1" role="img" aria-label={`${name} theo giờ: ${data.filter((d) => d.n).map((d) => `${d.h} giờ ${d.n} ${unit}`).join('; ') || 'chưa có dữ liệu'}`}>
        <ResponsiveContainer width="100%" height="100%" minHeight={224}>
          <BarChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
            <CartesianGrid vertical={false} strokeDasharray="4 4" stroke="var(--ioc-chart-grid)" />
            <XAxis dataKey="h" tickFormatter={(h) => `${h}h`} tick={TICK} tickLine={false} axisLine={{ stroke: 'var(--ioc-chart-grid)' }} interval={1} />
            <YAxis tick={TICK} tickLine={false} axisLine={false} allowDecimals={false} />
            <Tooltip cursor={{ fill: 'var(--ioc-chart-grid)', opacity: 0.35 }} contentStyle={{ borderRadius: 8, fontSize: 13, background: 'var(--ioc-panel)', borderColor: 'var(--ioc-border)', color: 'var(--ioc-text)' }} itemStyle={{ color: 'var(--ioc-text)' }} labelFormatter={(h) => `${h}:00 – ${h + 1}:00`} formatter={(v) => [`${v} ${unit}`, name]} />
            <RBar dataKey="n" fill={TONE.sky.hex} maxBarSize={32} radius={[4, 4, 0, 0]} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}

const DUTY = { ok: ['Có nhiệm vụ', 'emerald'], no: ['Không nhiệm vụ', 'rose'] };
/** Ai qua cửa và có nhiệm vụ không. Người lạ, danh sách đen, ngoài giờ đều tính là không nhiệm vụ */
function DoorCard({ day }) {
  const db = useDb(); const zones = db.conds.filter((c) => c.mod === 'ZONE' && camOf(db, c.cam)); const [zid, setZid] = useState(''); const zone = zones.find((c) => c.id === zid) ?? zones[0];
  const seen = useMemo(() => { if (!zone) return []; const rules = db.access.filter((r) => r.cond === zone.id && r.on); return day.faces.filter((f) => f.cam === zone.cam).map((f) => { const p = empOf(db, f.emp); const why = dutyOf(rules, p, new Date(f.t)); return { ...f, name: p?.name ?? 'Người chưa đăng ký', st: why ? 'no' : 'ok', tag: !why ? DUTY.ok : kindOf(p) === 'black' ? KINDS.black : REASONS[why] }; }); }, [db, day.faces, zone]);
  const n = { ok: seen.filter((v) => v.st === 'ok').length, no: seen.filter((v) => v.st === 'no').length };
  return (
    <Card title="Giám sát vùng cấm" sub={zone && `Người ra vào · ${camOf(db, zone.cam).name}`} icon={ShieldBan} right={zone && <More to="ai-modules/zone">Chi tiết</More>}>
      {!zone ? <Empty icon={DoorOpen} title="Chưa có vùng nào để giám sát" action={<More to="ai-modules/zone?tab=config">Thêm vùng</More>} /> : <div className="space-y-4">
        {zones.length > 1 && <Select aria-label="Khu vực giám sát" value={zone.id} onChange={setZid} options={zones.map((c) => [c.id, db.access.find((r) => r.cond === c.id)?.name ?? c.name])} />}
        <div>
          <div className="flex items-end justify-between gap-3">{Object.entries(DUTY).map(([k, [l, tone]]) => <div key={k} className={k === 'no' ? 'text-right' : ''}><p className={clsx('flex items-center gap-1.5 text-xs font-semibold', T2, k === 'no' && 'justify-end')}><span className={clsx('h-2 w-2 rounded-full', TONE[tone].bar)} aria-hidden />{l}</p><p className="mt-0.5"><b className={clsx('text-xl tabular-nums', T1)}>{n[k]}</b> <span className={clsx('text-xs', T3)}>lượt · {pct(n[k], seen.length).toLocaleString('vi')}%</span></p></div>)}</div>
          <div className="mt-2 flex h-2 gap-0.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-700/50" aria-hidden>{seen.length > 0 && Object.entries(DUTY).map(([k, [, tone]]) => <span key={k} className={TONE[tone].bar} style={{ width: `${(n[k] / seen.length) * 100}%` }} />)}</div>
        </div>
        <div><h3 className={clsx('mb-1 text-xs font-semibold', T2)}>Lượt gần nhất</h3>
          {seen.length ? <ul>{seen.slice(0, 4).map((v) => <li key={v.id} className={clsx('flex items-center gap-3 border-b py-2 last:border-b-0 last:pb-0', LINE)}><span className={clsx('shrink-0 text-xs tabular-nums', T3)}>{fmtTime(v.t)}</span><b className={clsx('mr-auto min-w-0 truncate text-sm font-semibold', T1)}>{v.name}</b><Badge pill tone={v.tag[1]}>{v.tag[0]}</Badge></li>)}</ul> : <p className={clsx('py-3 text-sm', T3)}>Hôm nay chưa có ai qua cửa.</p>}
        </div>
      </div>}
    </Card>
  );
}

/** Dòng chữ nhỏ dưới thẻ số liệu: [[tone, số lượng, chữ], ...]. Mỗi phần có màu theo trạng thái, bằng 0 thì để màu trung tính */
const Notes = ({ items }) => items.map(([tone, n, text], i) => <span key={text}>{i > 0 && ' · '}<span className={clsx('font-medium', TONE[n ? tone : 'slate'].text)}>{n} {text}</span></span>);

/** Tổng quan trong ngày theo bốn bài toán AI: khuôn mặt, phương tiện, vùng cấm, đám đông. Tra cứu và cấu hình nằm ở trang riêng của từng bài toán */
export default function Dashboard() {
  const db = useDb(); const nav = useNavigate(); const day = useToday(); const { faces, plates, crowds, zones, alerts } = day;
  const open = alerts.filter((a) => !db.readIds.includes(a.id)); const read = (l) => setDb((d) => ({ readIds: [...new Set([...d.readIds, ...l.map((a) => a.id)])] }));
  const known = faces.filter((f) => kindOf(empOf(db, f.emp)) !== 'stranger').length; const dirs = (d) => plates.filter((x) => x.dir === d).length; const levels = (l) => crowds.filter((c) => c.level === l).length; const miss = plates.filter((x) => !x.plate).length;
  const K = (code, label, value, unit, note) => { const m = moduleOf(code); return <Kpi label={label} value={value} unit={unit} icon={ICON[code]} tone={m.tone} note={db.modOn[code] ? note : 'Bài toán AI đang tắt'} onClick={() => nav(`${BASE}/${m.path}`)} />; };
  return (
    <div className="space-y-4 pb-16">
      <Head />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <div className="grid sm:max-xl:col-span-2"><Kpi label="Cảnh báo chưa xem" value={open.length} unit={`/ ${alerts.length} hôm nay`} icon={BellRing} tone={open.length ? 'rose' : 'slate'} alert note={<Notes items={[[KINDS.black[1], alerts.filter((a) => a.tag === KINDS.black).length, 'cảnh báo danh sách đen']]} />} onClick={() => nav(`${BASE}/events`)} /></div>
        {K('FACE', 'Nhận diện khuôn mặt', faces.length, 'lượt', <Notes items={[['emerald', known, 'đã định danh'], [KINDS.stranger[1], faces.length - known, 'người lạ']]} />)}
        {K('PLATE', 'Giám sát phương tiện', plates.length, 'lượt', <Notes items={[['sky', dirs('in'), 'vào'], ['slate', dirs('out'), 'ra'], ['amber', miss, 'không rõ']]} />)}
        {K('ZONE', 'Giám sát vùng cấm', zones.length, 'cảnh báo', <Notes items={[[REASONS.stranger[1], zones.filter((z) => z.why === 'stranger').length, 'người lạ'], [REASONS.noduty[1], zones.filter((z) => z.why !== 'stranger').length, 'không nhiệm vụ']]} />)}
        {K('CROWD', 'Đám đông', crowds.length, 'sự kiện', <Notes items={[['rose', levels('Cao'), 'mức cao'], ['amber', levels('Trung bình'), 'mức trung bình']]} />)}
      </div>
      <div className="grid gap-4 xl:grid-cols-[1.35fr_1fr]"><Cameras day={day} /><Alerts alerts={alerts} open={open} read={read} /></div>
      <div className="grid gap-4 xl:grid-cols-[1.35fr_1fr]"><HourChart day={day} /><DoorCard day={day} /></div>
    </div>
  );
}
