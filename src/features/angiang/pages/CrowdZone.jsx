import { useMemo, useState } from 'react';
import clsx from 'clsx';
import { BarChart, Bar as RBar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Search, Camera, Calendar, Download, RefreshCw, Users, ShieldBan, Eye, Clock, MapPin, User, History as HistoryIcon, AlertTriangle, BarChart3, Timer, Activity } from 'lucide-react';
import { useDb } from '../store';
import { camOf, empOf, kindOf, placeOf, placeOpts, inPlace, startOfDay, DAY, KINDS, REASONS } from '../data';
import { Card, Kpi, Btn, IconBtn, Badge, Field, SearchInput, Select, Seg, Period, newPeriod, inPeriod, Table, stt, Strong, Auto, Thumb, Empty, MediaDialog, exportCsv, refreshed, match, fmtDate, fmtTime, fmtFull, pct, useTab, T2, T3 } from '../ui';
import DetectConfig from '../DetectConfig';
import Access from '../Access';

const lasts = (s) => (s < 60 ? `${s} giây` : `${Math.floor(s / 60)} phút${s % 60 ? ` ${s % 60} giây` : ''}`);
const LV = { Cao: 'rose', 'Trung bình': 'amber' };

function History({ zone }) {
  const db = useDb(); const [q, setQ] = useState(''); const [cam, setCam] = useState(''); const [loc, setLoc] = useState(''); const [why, setWhy] = useState(''); const [per, setPer] = useState(newPeriod()); const [auto, setAuto] = useState(false); const [open, setOpen] = useState(null);
  const src = zone ? db.zones : db.crowds; const who = (x) => empOf(db, x.emp)?.name ?? 'Người lạ'; const name = (x) => camOf(db, x.cam)?.name ?? '—'; const place = (x) => placeOf(db, camOf(db, x.cam)).text;
  const rows = useMemo(() => src.filter((x) => inPeriod(per)(x.t) && (!cam || x.cam === cam) && inPlace(db, x.cam, loc) && (!why || (zone ? x.why : x.level) === why) && match(q, camOf(db, x.cam)?.name, zone ? x.zone : x.cond, zone ? empOf(db, x.emp)?.name ?? 'Người lạ' : '', x.obj)), [src, per, cam, loc, why, q, db, zone]);
  const see = { h: 'Ảnh', r: (x) => <Thumb kind={camOf(db, x.cam)?.scene ?? 'door'} onClick={() => setOpen(x)} /> }; const act = { h: 'Thao tác', c: '!text-center', r: (x) => <IconBtn icon={Eye} label="Xem chi tiết" onClick={() => setOpen(x)} /> };
  const day = { h: 'Ngày', r: (x) => <span className="tabular-nums">{fmtDate(x.t)}</span> }, time = { h: 'Thời gian', r: (x) => <span className="tabular-nums">{fmtTime(x.t)}</span> };
  const Why = ({ x }) => <Badge pill tone={REASONS[x.why][1]}>{REASONS[x.why][0]}</Badge>;
  return (
    <>
      <Card title={zone ? 'Lịch sử giám sát vùng cấm' : 'Lịch sử phát hiện đám đông'} icon={HistoryIcon} page body="space-y-4 p-4">
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          <Field label="Tìm kiếm" icon={Search}><SearchInput placeholder={zone ? 'Camera, vùng, tên người...' : 'Camera, vùng...'} value={q} onChange={setQ} /></Field>
          <Field label="Vị trí" icon={MapPin}><Select value={loc} onChange={setLoc} options={placeOpts(db)} /></Field>
          <Field label="Thiết bị" icon={Camera}><Select value={cam} onChange={setCam} options={[['', 'Tất cả thiết bị'], ...db.cams.filter((c) => c.mods.includes(zone ? 'ZONE' : 'CROWD')).map((c) => [c.id, c.name])]} /></Field>
          <Field label={zone ? 'Lý do cảnh báo' : 'Mức cảnh báo'} icon={AlertTriangle}><Select value={why} onChange={setWhy} options={[['', 'Tất cả'], ...(zone ? Object.entries(REASONS).map(([k, v]) => [k, v[0]]) : Object.keys(LV))]} /></Field>
        </div>
        <div className="flex flex-wrap items-end gap-3 border-y border-slate-200 py-3 dark:border-ioc-border">
          <Field label="Khung thời gian" icon={Calendar} group><Period value={per} onChange={setPer} /></Field>
          <div className="flex flex-wrap items-center gap-2 sm:ml-auto"><Auto on={auto} onChange={setAuto} /><Btn variant="primary" icon={Download} onClick={() => (zone ? exportCsv('vung_cam', ['Thời gian', 'Camera', 'Vùng cấm', 'Đối tượng', 'Lý do'], rows.map((x) => [fmtFull(x.t), name(x), x.zone, who(x), REASONS[x.why][0]])) : exportCsv('dam_dong', ['Thời gian', 'Camera', 'Vùng', 'Số người', 'Kéo dài (giây)', 'Mức cảnh báo'], rows.map((x) => [fmtFull(x.t), name(x), x.cond, x.count, x.secs, x.level])))}>Xuất báo cáo</Btn><Btn icon={RefreshCw} onClick={refreshed}>Làm mới</Btn></div>
        </div>
        {zone ? <Table size={20} rows={rows} minW="min-w-[1080px]" empty={<Empty icon={AlertTriangle} title="Không có lượt xâm nhập nào" text="Đổi khung thời gian để xem thêm." />} cols={[stt, day, time, { h: 'Vị trí camera', r: (x) => <Strong>{name(x)}</Strong> }, { h: 'Vùng cấm', r: (x) => <Badge>{x.zone}</Badge> }, { h: 'Loại đối tượng', r: (x) => x.obj }, { h: 'Định danh / Biển số', r: (x) => who(x) }, { h: 'Lý do cảnh báo', r: (x) => <Why x={x} /> }, see, act]} />
          : <Table size={20} rows={rows} minW="min-w-[1080px]" empty={<Empty icon={AlertTriangle} title="Chưa có cảnh báo bất thường nào" text="Hệ thống sẽ ghi lại khi số người trong vùng vượt ngưỡng." />} cols={[stt, day, time, { h: 'Khu vực', r: place }, { h: 'Vị trí', r: (x) => <Strong>{name(x)}</Strong> }, { h: 'Vùng', r: (x) => <Badge>{x.cond}</Badge> }, { h: 'Số người', c: '!text-center', sort: (x) => x.count, r: (x) => x.count }, { h: 'Kéo dài', sort: (x) => x.secs, r: (x) => lasts(x.secs) }, { h: 'Mức cảnh báo', r: (x) => <Badge pill tone={LV[x.level]}>{x.level}</Badge> }, see, act]} />}
      </Card>
      {open && <MediaDialog title={zone ? 'Chi tiết giám sát vùng cấm' : 'Chi tiết đám đông'} badges={zone ? <Why x={open} /> : <Badge pill tone={LV[open.level]}>{open.level}</Badge>} kind={camOf(db, open.cam)?.scene ?? 'door'} camera={name(open)} place={place(open)} time={open.t} clip onClose={() => setOpen(null)} fields={[['Thời gian', fmtFull(open.t), Clock], ['Vị trí camera', name(open), Camera], ['Khu vực', place(open), MapPin], ...(zone ? [['Vùng cấm', open.zone, ShieldBan], ['Định danh', who(open), User], ['Đối tượng', KINDS[kindOf(empOf(db, open.emp))][0], Users]] : [['Vùng', open.cond, ShieldBan], ['Số người', open.count, Users], ['Kéo dài', lasts(open.secs), Timer]])]} />}
    </>
  );
}

/* ---------- Thống kê đám đông ---------- */
const p2 = (n) => String(n).padStart(2, '0'); const TICK = { fontSize: 12, fill: 'var(--ioc-chart-tick)' };
/** Các mốc của biểu đồ: 30 ngày, 12 tháng hoặc mọi năm có dữ liệu */
function slots(by, list) {
  const now = new Date(); const y = now.getFullYear(), m = now.getMonth();
  if (by === 'day') return Array.from({ length: 30 }, (_, i) => { const a = startOfDay(startOfDay() - (29 - i) * DAY + DAY / 12); const d = new Date(a); return { l: `${p2(d.getDate())}/${p2(d.getMonth() + 1)}`, full: fmtDate(a), a, b: a + DAY }; });
  if (by === 'month') return Array.from({ length: 12 }, (_, i) => { const d = new Date(y, m - 11 + i, 1); return { l: `${p2(d.getMonth() + 1)}/${d.getFullYear()}`, full: `Tháng ${d.getMonth() + 1}/${d.getFullYear()}`, a: +d, b: +new Date(d.getFullYear(), d.getMonth() + 1, 1) }; });
  const y0 = list.length ? new Date(Math.min(...list.map((x) => x.t))).getFullYear() : y; return Array.from({ length: y - y0 + 1 }, (_, i) => ({ l: String(y0 + i), full: `Năm ${y0 + i}`, a: +new Date(y0 + i, 0, 1), b: +new Date(y0 + i + 1, 0, 1) }));
}
function CrowdStats() {
  const db = useDb(); const [by, setBy] = useState('month'); const [cam, setCam] = useState(''); const [loc, setLoc] = useState('');
  const list = useMemo(() => db.crowds.filter((x) => (!cam || x.cam === cam) && inPlace(db, x.cam, loc)), [db, cam, loc]); const sl = useMemo(() => slots(by, list), [by, list]);
  const rows = sl.map((s) => { const r = list.filter((x) => x.t >= s.a && x.t < s.b); return { id: s.a, ...s, n: r.length, high: r.filter((x) => x.level === 'Cao').length, max: Math.max(0, ...r.map((x) => x.count)), avg: r.length ? Math.round(r.reduce((t, x) => t + x.count, 0) / r.length) : 0, secs: r.length ? Math.round(r.reduce((t, x) => t + x.secs, 0) / r.length) : 0 }; });
  const cur = list.filter((x) => x.t >= sl[0].a); const n = cur.length; const top = cur.reduce((a, x) => (x.count > (a?.count ?? 0) ? x : a), null); const hours = Array(24).fill(0); cur.forEach((x) => { hours[new Date(x.t).getHours()]++; }); const peak = hours.indexOf(Math.max(...hours)); const unit = { day: 'Ngày', month: 'Tháng', year: 'Năm' }[by]; const range = { day: '30 ngày qua', month: '12 tháng qua', year: 'tất cả các năm' }[by];
  const Chart = ({ data, x, size }) => <div className="h-64"><ResponsiveContainer><BarChart data={data} margin={{ top: 8, right: 8, left: -20 }}><CartesianGrid vertical={false} strokeDasharray="4 4" stroke="var(--ioc-chart-grid)" /><XAxis dataKey={x} tick={TICK} tickLine={false} minTickGap={12} /><YAxis tick={TICK} tickLine={false} axisLine={false} allowDecimals={false} /><Tooltip cursor={{ fill: 'var(--ioc-chart-grid)', opacity: 0.35 }} contentStyle={{ borderRadius: 8, fontSize: 13, background: 'var(--ioc-panel)', borderColor: 'var(--ioc-border)', color: 'var(--ioc-text)' }} itemStyle={{ color: 'var(--ioc-text)' }} formatter={(v) => [`${v} sự kiện`, 'Số sự kiện']} /><RBar dataKey="n" fill="#0ea5e9" maxBarSize={size} radius={[4, 4, 0, 0]} isAnimationActive={false} /></BarChart></ResponsiveContainer></div>;
  return (
    <div className="space-y-4">
      <Card page title="Thống kê đám đông" icon={BarChart3} body="flex flex-wrap items-end gap-3 p-4">
        <Field label="Thống kê theo" icon={Calendar} group><Seg label="Thống kê theo" value={by} onChange={setBy} options={[['day', 'Ngày'], ['month', 'Tháng'], ['year', 'Năm']]} /></Field>
        <Field label="Vị trí" icon={MapPin} className="w-52"><Select value={loc} onChange={setLoc} options={placeOpts(db)} /></Field><Field label="Thiết bị" icon={Camera} className="w-60"><Select value={cam} onChange={setCam} options={[['', 'Tất cả thiết bị'], ...db.cams.filter((c) => c.mods.includes('CROWD')).map((c) => [c.id, c.name])]} /></Field>
        <Btn variant="primary" icon={Download} className="sm:ml-auto" onClick={() => exportCsv(`thong_ke_dam_dong_theo_${{ day: 'ngay', month: 'thang', year: 'nam' }[by]}`, [unit, 'Số sự kiện', 'Mức cao', 'Đông nhất', 'Trung bình (người)', 'Kéo dài trung bình (giây)'], rows.map((r) => [r.full, r.n, r.high, r.max, r.avg, r.secs]))}>Xuất báo cáo</Btn>
      </Card>
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4"><Kpi label="Số sự kiện" value={n} icon={Activity} note={`Trong ${range}`} /><Kpi label="Mức cao" value={cur.filter((x) => x.level === 'Cao').length} icon={AlertTriangle} tone="rose" note={`${pct(cur.filter((x) => x.level === 'Cao').length, n)}% tổng số sự kiện`} /><Kpi label="Đông nhất" value={top?.count ?? 0} unit="người" icon={Users} note={top ? fmtFull(top.t) : 'Chưa có sự kiện nào'} /><Kpi label="Giờ cao điểm" value={n ? `${p2(peak)}:00 – ${p2((peak + 1) % 24)}:00` : '—'} icon={Clock} tone="slate" note={n ? `${hours[peak]} sự kiện trong khung giờ này` : 'Chưa có sự kiện nào'} /></div>
      <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr]"><Card title={`Số sự kiện theo ${unit.toLowerCase()}`} icon={BarChart3}><Chart data={rows} x="l" size={40} /></Card><Card title="Số sự kiện theo giờ trong ngày" icon={Clock}><Chart data={hours.map((v, i) => ({ l: `${i}h`, n: v }))} x="l" size={16} /></Card></div>
      <Card title="Số liệu chi tiết" icon={Activity}><Table key={by} size={12} sizes={[12, 30, 50]} rows={[...rows].reverse()} noun="dòng" minW="min-w-[760px]" cols={[{ h: unit, r: (r) => <Strong>{r.full}</Strong> }, { h: 'Số sự kiện', c: '!text-right', sort: (r) => r.n, r: (r) => r.n }, { h: 'Mức cao', c: '!text-right', sort: (r) => r.high, r: (r) => r.high }, { h: 'Đông nhất', c: '!text-right', sort: (r) => r.max, r: (r) => (r.n ? `${r.max} người` : '—') }, { h: 'Trung bình', c: '!text-right', sort: (r) => r.avg, r: (r) => (r.n ? `${r.avg} người` : '—') }, { h: 'Kéo dài trung bình', c: '!text-right', sort: (r) => r.secs, r: (r) => (r.n ? lasts(r.secs) : <span className={clsx(T3)}>—</span>) }]} /></Card>
      <p className={clsx('text-xs', T2)}>Một sự kiện được tính khi số người trong vùng vượt ngưỡng đủ lâu, theo mục Điều kiện nhận diện.</p>
    </div>
  );
}

export function Crowd() { const [tab] = useTab('history'); return <div className="pb-16">{tab === 'config' ? <DetectConfig mod="CROWD" /> : tab === 'statistics' ? <CrowdStats /> : <History key="crowd" />}</div>; }
export function Zone() { const [tab] = useTab('history'); return <div className="pb-16">{tab === 'config' ? <DetectConfig key="ZONE" mod="ZONE" /> : tab === 'access' ? <Access /> : <History key="zone" zone />}</div>; }
