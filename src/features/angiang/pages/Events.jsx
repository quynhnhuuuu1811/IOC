import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import clsx from 'clsx';
import { Search, Bell, Send, CheckCheck, UserCheck, Download, RefreshCw, ArrowDownUp, ShieldBan, ScanFace, Users, Car, Factory, MapPinned, Grid3x3, AlertTriangle, Activity, Calendar, Camera, Clock, MapPin, Navigation, Shield, Eye, UserRound } from 'lucide-react';
import { useDb } from '../store';
import { MODULES, moduleOf, camOf, placeOf, empOf, REASONS } from '../data';
import { Card, Kpi, Btn, Badge, Field, Input, SearchInput, Select, Table, Strong, Tile, Tick, Auto, Empty, MediaDialog, exportCsv, refreshed, match, isoDay, fmtDate, fmtTime, fmtFull, T1, T3 } from '../ui';

const ICON = { FACE: ScanFace, ZONE: ShieldBan, PLATE: Car, CROWD: Users };
export const SEV = { critical: ['Khẩn cấp', 'crit'], high: ['Cao', 'rose'], medium: ['Trung bình', 'amber'], low: ['Thấp', 'slate'] };
export const ST = { new: ['Mới', 'amber', AlertTriangle], doing: ['Đang xử lý', 'sky', UserCheck], sent: ['Đã điều phối', 'sky', Send], done: ['Hoàn tất', 'emerald', CheckCheck] };
const evName = (e) => moduleOf(e.code)?.name ?? e.code;
const SUB = { FACE: 'Phát hiện khuôn mặt', ZONE: 'Phát hiện xâm nhập trái phép', PLATE: 'Ghi nhận biển số xe', CROWD: 'Số người vượt ngưỡng' };
const srcOf = (db, e) => (e.code === 'FACE' ? db.faces : e.code === 'ZONE' ? db.zones : e.code === 'CROWD' ? db.crowds : []).find((x) => x.id === e.src);
const whoOf = (db, e) => { const x = srcOf(db, e); return x && e.code !== 'CROWD' ? empOf(db, x.emp)?.name ?? 'Người lạ' : ''; };
const subOf = (db, e) => { const x = srcOf(db, e); return x?.why === 'noduty' ? 'Người không có nhiệm vụ' : e.code === 'FACE' && empOf(db, x?.emp)?.kind === 'black' ? 'Đối tượng trong danh sách đen' : SUB[e.code]; };
const F0 = () => ({ q: '', code: '', site: '', area: '', zone: '', sev: '', from: isoDay(Date.now()), to: isoDay(Date.now()) });

export default function Events() {
  const db = useDb(); const [sp, setSp] = useSearchParams(); const [f, setF] = useState(F0); const [st, setSt] = useState(''); const [auto, setAuto] = useState(false); const [old, setOld] = useState(false); const [sel, setSel] = useState([]); const [open, setOpen] = useState(null);
  useEffect(() => { const id = sp.get('id'); if (id) { setOpen(db.events.find((e) => e.id === id) ?? null); setSp({}, { replace: true }); } }, [sp]); // eslint-disable-line react-hooks/exhaustive-deps
  const set = (k) => (v) => setF((s) => ({ ...s, [k]: v, ...(k === 'site' ? { area: '', zone: '' } : k === 'area' ? { zone: '' } : {}) }));
  const base = useMemo(() => { const a = f.from ? +new Date(`${f.from}T00:00`) : 0, b = f.to ? +new Date(`${f.to}T23:59:59.999`) : Infinity; const r = db.events.filter((e) => { const c = camOf(db, e.cam), p = placeOf(db, c); return e.t >= a && e.t <= b && (!f.code || e.code === f.code) && (!f.sev || e.sev === f.sev) && (!f.site || p.site?.id === f.site) && (!f.area || p.area?.id === f.area) && (!f.zone || p.zone?.id === f.zone) && match(f.q, evName(e), c?.name, p.text, e.no, srcOf(db, e) && whoOf(db, e)); }); return old ? [...r].reverse() : r; }, [db, f, old]);
  const rows = st ? base.filter((e) => e.st === st) : base; const kids = (t, p) => db.nodes.filter((n) => n.type === t && n.parent === p).map((n) => [n.id, n.name]);
  const out = () => { const x = sel.length ? rows.filter((e) => sel.includes(e.id)) : rows; exportCsv('su_kien', ['Mã', 'Thời gian', 'Loại cảnh báo', 'Camera', 'Khu vực', 'Mức độ', 'Trạng thái', 'Người xử lý'], x.map((e) => { const c = camOf(db, e.cam); return [e.no, fmtFull(e.t), evName(e), c?.name, placeOf(db, c).text, SEV[e.sev][0], ST[e.st][0], e.who]; })); };
  const cam = open && camOf(db, open.cam); const src = open && srcOf(db, open);
  return (
    <div className="space-y-4 pb-16">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5"><Kpi label="Tổng sự kiện" value={base.length} icon={Activity} active={!st} onClick={() => setSt('')} />{Object.entries(ST).map(([k, [l, t, I]]) => <Kpi key={k} label={l} value={base.filter((e) => e.st === k).length} icon={I} tone={t} active={st === k} onClick={() => setSt(st === k ? '' : k)} />)}</div>
      <Card body="space-y-4 p-4">
        <div className="flex flex-wrap items-center gap-2"><SearchInput aria-label="Tìm sự kiện" className="w-full sm:mr-auto sm:w-96" placeholder="Tìm người, camera, khu vực, mã sự kiện..." value={f.q} onChange={set('q')} /><Auto on={auto} onChange={setAuto} /><Btn icon={ArrowDownUp} onClick={() => setOld(!old)}>{old ? 'Cũ nhất' : 'Mới nhất'}</Btn><Btn icon={Download} iconTone="sky" onClick={out}>{sel.length ? `Xuất ${sel.length} dòng` : 'Xuất dữ liệu'}</Btn><Btn icon={RefreshCw} onClick={() => { setF(F0()); setSt(''); setSel([]); refreshed(); }}>Làm mới</Btn></div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
          <Field label="Loại cảnh báo" icon={AlertTriangle}><Select value={f.code} onChange={set('code')} options={[['', 'Tất cả loại'], ...MODULES.map((m) => [m.code, m.name])]} /></Field>
          <Field label="Cơ sở" icon={Factory}><Select value={f.site} onChange={set('site')} options={[['', 'Tất cả cơ sở'], ...kids('site', 'org')]} /></Field>
          <Field label="Khu vực" icon={MapPinned}><Select disabled={!f.site} value={f.area} onChange={set('area')} options={[['', f.site ? 'Tất cả khu vực' : 'Chọn cơ sở trước'], ...kids('area', f.site)]} /></Field>
          <Field label="Phân khu" icon={Grid3x3}><Select disabled={!f.area} value={f.zone} onChange={set('zone')} options={[['', f.area ? 'Tất cả phân khu' : 'Chọn khu vực trước'], ...kids('zone', f.area)]} /></Field>
          <Field label="Mức độ nghiêm trọng" icon={Shield}><Select value={f.sev} onChange={set('sev')} options={[['', 'Tất cả mức độ'], ...Object.entries(SEV).map(([k, v]) => [k, v[0]])]} /></Field>
          <Field label="Trạng thái xử lý" icon={Activity}><Select value={st} onChange={setSt} options={[['', 'Tất cả trạng thái'], ...Object.entries(ST).map(([k, v]) => [k, v[0]])]} /></Field>
          <Field label="Từ ngày" icon={Calendar}><Input type="date" value={f.from} max={f.to} onChange={(e) => set('from')(e.target.value)} /></Field>
          <Field label="Đến ngày" icon={Calendar}><Input type="date" value={f.to} min={f.from} onChange={(e) => set('to')(e.target.value)} /></Field>
        </div>
      </Card>
      <Table rows={rows} noun="sự kiện" minW="min-w-[1320px]" empty={<Empty icon={Bell} title="Không có sự kiện phù hợp" text="Đổi khoảng ngày hoặc bỏ bớt bộ lọc để xem thêm." />} cols={[
        { h: <Tick aria-label="Chọn tất cả" checked={rows.length > 0 && rows.every((e) => sel.includes(e.id))} onChange={(v) => setSel(v ? rows.map((e) => e.id) : [])} />, c: 'w-10', r: (e) => <Tick aria-label={`Chọn sự kiện ${e.no}`} checked={sel.includes(e.id)} onChange={(v) => setSel(v ? [...sel, e.id] : sel.filter((x) => x !== e.id))} /> },
        { h: 'Ngày', r: (e) => <span className="tabular-nums">{fmtDate(e.t)}</span> }, { h: 'Thời gian', r: (e) => <span className="tabular-nums">{fmtTime(e.t)}</span> },
        { h: 'Loại cảnh báo', r: (e) => <span className="flex items-center gap-2.5"><Tile icon={ICON[e.code]} tone={moduleOf(e.code).tone} size={16} className="!h-9 !w-9 !rounded-full" /><span><Strong>{evName(e)}</Strong><span className={clsx('block text-xs', T3)}>{subOf(db, e)}</span></span></span> },
        { h: 'Camera & Thiết bị', r: (e) => <span className={clsx('flex items-center gap-1.5 font-medium', T1)}><Camera size={14} className={clsx('shrink-0', T3)} aria-hidden />{camOf(db, e.cam)?.name ?? '—'}</span> }, { h: 'Khu vực / Phân vùng', r: (e) => { const p = placeOf(db, camOf(db, e.cam)).text; return <span className="flex max-w-[13rem] items-center gap-1.5" title={p}><MapPin size={14} className={clsx('shrink-0', T3)} aria-hidden /><span className="truncate">{p}</span></span>; } },
        { h: 'Mức độ nghiêm trọng', c: '!text-center', r: (e) => <Badge pill dot tone={SEV[e.sev][1]}>{SEV[e.sev][0]}</Badge> }, { h: 'Trạng thái', r: (e) => <Badge pill tone={ST[e.st][1]}>{ST[e.st][0]}</Badge> }, { h: 'Người xử lý', r: (e) => e.who || <span className={T3}>Chưa tiếp nhận</span> },
        { h: 'Thao tác', c: 'sm:sticky sm:right-0 bg-inherit ag-pin', r: (e) => <Btn sm variant="soft" icon={Eye} onClick={() => setOpen(e)}>Xem chi tiết</Btn> },
      ]} />
      {open && <MediaDialog title={evName(open)} badges={<><Badge>#{open.no}</Badge><Badge tone={SEV[open.sev][1]}>{SEV[open.sev][0]}</Badge><Badge tone={ST[open.st][1]}>{ST[open.st][0]}</Badge></>} kind={cam?.scene ?? 'door'} camera={cam?.name} place={placeOf(db, cam).text} time={open.t} clip onClose={() => setOpen(null)} fields={[['Thời gian', fmtFull(open.t), Clock], ['Vị trí camera', cam?.name, Camera], ['Khu vực / Phân vùng', placeOf(db, cam).text, MapPin], ['Hướng di chuyển', '', Navigation], ['Mức độ cảnh báo', SEV[open.sev][0], Shield], ...(src && open.code !== 'CROWD' ? [['Đối tượng', whoOf(db, open), UserRound]] : []), ...(src?.why ? [['Lý do cảnh báo', REASONS[src.why][0], AlertTriangle]] : []), ...(src?.count ? [['Số người', src.count, Users]] : []), ['Người xử lý', open.who || 'Chưa tiếp nhận', Search]]} />}
    </div>
  );
}
