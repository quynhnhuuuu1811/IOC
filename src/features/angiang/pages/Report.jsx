import { useState } from 'react';
import clsx from 'clsx';
import { Camera, Activity, MapPin, RefreshCw, Printer, FileSpreadsheet, BarChart3, Calendar, CheckCircle2, AlertTriangle, Cpu, ScanFace, ShieldBan, Car, Users } from 'lucide-react';
import { useDb } from '../store';
import { MODULES, camOf, placeOf } from '../data';
import { ALL_ITEMS } from '../nav';
import { Card, Kpi, Btn, Badge, Field, Select, Period, newPeriod, inPeriod, Table, Strong, Bar, Tile, Empty, exportCsv, pct, refreshed, useTab, T1, T3, BOX } from '../ui';

const ICON = { FACE: ScanFace, ZONE: ShieldBan, PLATE: Car, CROWD: Users };
/** Camera chưa gắn vào khu vực nào */
const NONE = 'none';
export default function Report() {
  const db = useDb(); const [tab, setTab] = useTab('events'); const [per, setPer] = useState(newPeriod('week')); const [area, setArea] = useState('');
  const areaOf = (c) => placeOf(db, c).area?.id ?? NONE; const inArea = (c, id) => !id || areaOf(c) === id; const all = db.events.filter((e) => inPeriod(per)(e.t));
  const areas = [...db.nodes.filter((n) => n.type === 'area').map((n) => [n.id, n.name]), ...(db.cams.some((c) => areaOf(c) === NONE) ? [[NONE, 'Chưa xếp khu vực']] : [])];
  const cams = db.cams.filter((c) => inArea(c, area)); const ev = all.filter((e) => inArea(camOf(db, e.cam), area)); const on = cams.filter((c) => c.status === 'online').length; const crit = ev.filter((e) => e.sev === 'critical').length;
  const by = MODULES.map((m) => [m, ev.filter((e) => e.code === m.code).length]).filter((x) => x[1]).sort((a, b) => b[1] - a[1]);
  const rows = areas.filter(([id]) => !area || id === area).map(([id, name]) => { const c = db.cams.filter((x) => areaOf(x) === id); const o = c.filter((x) => x.status === 'online').length; const n = ev.filter((e) => areaOf(camOf(db, e.cam)) === id).length; return { id, name, cam: c.length, on: o, up: pct(o, c.length), ev: n, share: pct(n, ev.length) }; });
  const types = ALL_ITEMS.find((i) => i.path === 'report').tabs.map(([k, l]) => [k, l]); const label = { day: 'hôm nay', week: '7 ngày qua', month: '30 ngày qua', range: 'trong khoảng đã chọn' }[per.k];
  const doExport = () => (tab === 'ai' ? exportCsv('bao_cao_ai', ['Module', 'Sự kiện', 'Tỷ lệ (%)'], by.map(([m, n]) => [m.name, n, pct(n, ev.length)])) : exportCsv('bao_cao_khu_vuc', ['Khu vực', 'Camera', 'Trực tuyến', 'Hoạt động (%)', `Sự kiện ${label}`, 'Tỷ lệ sự kiện (%)'], rows.map((r) => [r.name, r.cam, r.on, r.up, r.ev, r.share])));
  return (
    <div className="space-y-4 pb-16">
      <Card body="">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3 dark:border-ioc-border"><div className="flex flex-wrap gap-2"><Badge icon={Camera}>{cams.length} camera</Badge><Badge icon={Activity}>{ev.length} sự kiện</Badge><Badge icon={MapPin}>{rows.length} khu vực</Badge></div><div className="flex flex-wrap gap-2"><Btn icon={RefreshCw} onClick={refreshed}>Làm mới</Btn><Btn icon={Printer} onClick={() => window.print()}>In báo cáo</Btn><Btn variant="primary" icon={FileSpreadsheet} onClick={doExport}>Xuất báo cáo</Btn></div></div>
        <div className="flex flex-wrap items-end gap-4 p-4"><Field label="Loại báo cáo" icon={BarChart3} className="w-72"><Select value={tab} onChange={setTab} options={types} /></Field><Field label="Khung thời gian" icon={Calendar} group><Period value={per} onChange={setPer} /></Field><Field label="Khu vực" icon={MapPin} className="w-56 sm:ml-auto"><Select value={area} onChange={setArea} options={[['', 'Tất cả khu vực'], ...areas]} /></Field></div>
      </Card>
      <div className="grid grid-cols-2 gap-4 max-sm:grid-cols-1 xl:grid-cols-4">
        <Kpi label="Tổng số camera" value={cams.length} icon={Camera} bar={cams.length ? 100 : 0} /><Kpi tone="emerald" label="Trực tuyến" value={on} unit={`(${pct(on, cams.length)}%)`} icon={CheckCircle2} bar={pct(on, cams.length)} />
        <Kpi label={`Sự kiện ${label}`} value={ev.length} icon={Activity} bar={ev.length ? 100 : 0} /><Kpi tone="rose" alert label="Cảnh báo quan trọng" value={crit} unit={`(${pct(crit, ev.length)}%)`} icon={AlertTriangle} bar={pct(crit, ev.length)} />
      </div>
      {tab !== 'compare' && <div className={clsx('grid gap-4', tab === 'events' && 'xl:grid-cols-2')}>
        {tab !== 'ai' && <Card title="Sự kiện theo loại AI" tile icon={Activity} right={<Badge>{ev.length}</Badge>}>{by.length ? <ul className="space-y-2.5">{by.map(([m, n]) => <li key={m.code} className={clsx(BOX, 'flex items-center gap-3 p-3')}><Tile icon={ICON[m.code]} tone={m.tone} /><div className="flex-1"><div className="flex justify-between text-sm"><b className={T1}>{m.name}</b><span className={T3}><b className={T1}>{n}</b> ({pct(n, ev.length)}%)</span></div><Bar value={pct(n, ev.length)} tone={m.tone} className="mt-1.5" /></div></li>)}</ul> : <Empty icon={Activity} title="Không có sự kiện trong khoảng này" />}</Card>}
        {tab !== 'cameras' && <Card title="Hiệu suất mô-đun AI" tile icon={Cpu} right={<Badge>{MODULES.length}</Badge>}><div className="grid gap-2.5 sm:grid-cols-2">{MODULES.map((m) => <div key={m.code} className={clsx(BOX, 'flex items-center gap-3 p-3')}><Tile icon={ICON[m.code]} tone={m.tone} /><div className="min-w-0 flex-1"><b className={clsx('block text-sm', T1)}>{m.name}</b><span className={clsx('text-xs', T3)}>{db.modOn[m.code] && cams.some((c) => c.mods.includes(m.code)) ? 100 : 0}% độ phủ · chưa có độ tin cậy</span></div><Badge>{ev.filter((e) => e.code === m.code).length}</Badge></div>)}</div></Card>}
      </div>}
      {tab !== 'ai' && <Card title="So sánh khu vực" icon={BarChart3} tile body="" className="overflow-hidden" right={<Badge>{rows.length} khu vực</Badge>}><Table flat rows={rows} noun="khu vực" minW="min-w-[720px]" cols={[{ h: 'Khu vực', sort: (r) => r.name, r: (r) => <Strong>{r.name}</Strong> }, { h: 'Camera', c: '!text-right', sort: (r) => r.cam, r: (r) => r.cam }, { h: 'Trực tuyến', c: '!text-right', sort: (r) => r.on, r: (r) => r.on }, { h: 'Thời gian hoạt động', sort: (r) => r.up, r: (r) => <span className="flex items-center gap-2.5"><Bar value={r.up} tone="emerald" className="!w-32" /><Badge tone={!r.cam ? 'slate' : r.up ? 'emerald' : 'rose'}>{r.up}%</Badge></span> }, { h: `Sự kiện ${label}`, sort: (r) => r.ev, r: (r) => <span className="flex items-center gap-2.5"><Bar value={r.share} className="!w-32" /><span className="tabular-nums"><Strong>{r.ev}</Strong> ({r.share}%)</span></span> }]} /></Card>}
    </div>
  );
}
