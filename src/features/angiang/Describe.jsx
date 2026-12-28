import { useMemo, useState } from 'react';
import clsx from 'clsx';
import { TextSearch, Search, X, Camera, MapPin, Calendar, Download, Eye, AlertTriangle } from 'lucide-react';
import { useDb } from './store';
import { camOf, placeOpts, inPlace } from './data';
import { parseWords, score } from './words';
import { Card, Btn, IconBtn, Badge, Field, Area, Select, Tick, Period, newPeriod, inPeriod, Table, stt, Strong, Thumb, Empty, exportCsv, fmtFull, pct, T2, T3, LINE, TONE } from './ui';

/** Tìm người hoặc xe bằng câu mô tả. Bản mẫu đọc từ khóa, chưa dùng AI hiểu ngôn ngữ. */
export default function Describe({ title, words, plate, items, attrs, cols, noun, icon, file, placeholder, samples, onOpen }) {
  const db = useDb(); const [text, setText] = useState(''); const [res, setRes] = useState(null); const [loc, setLoc] = useState(''); const [cam, setCam] = useState(''); const [per, setPer] = useState(newPeriod('week')); const [full, setFull] = useState(true);
  const run = (t) => { setText(t); setRes(parseWords(t, words, plate)); }; const conds = res?.conds ?? [];
  const rows = useMemo(() => { if (!conds.length) return []; const inP = inPeriod(per); return items.filter((x) => inP(x.t) && (!cam || x.cam === cam) && inPlace(db, x.cam, loc)).map((x) => ({ ...x, m: score(attrs(x), conds) })).filter((x) => (full ? x.m.hit.length === x.m.n : x.m.hit.length)).sort((a, b) => b.m.hit.length - a.m.hit.length || b.t - a.t); }, [items, conds, per, cam, loc, full, db]); // eslint-disable-line react-hooks/exhaustive-deps
  const name = (x) => camOf(db, x.cam)?.name ?? '—';
  return (
    <Card page title={title} icon={TextSearch} body="space-y-4 p-4">
      <form className="space-y-2" onSubmit={(e) => { e.preventDefault(); if (text.trim()) run(text); }}>
        <Field label="Mô tả" icon={TextSearch}><Area rows={2} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); if (text.trim()) run(text); } }} placeholder={placeholder} /></Field>
        <div className="flex flex-wrap items-center gap-2"><span className={clsx('text-xs', T3)}>Thử:</span>{samples.map((s) => <Btn key={s} sm onClick={() => run(s)}>{s}</Btn>)}<Btn type="submit" variant="primary" icon={Search} disabled={!text.trim()} className="sm:ml-auto">Tìm kiếm</Btn></div>
      </form>
      <div className={clsx('flex flex-wrap items-end gap-3 border-y py-3', LINE)}>
        <Field label="Vị trí" icon={MapPin} className="w-52"><Select value={loc} onChange={setLoc} options={placeOpts(db)} /></Field>
        <Field label="Thiết bị" icon={Camera} className="w-56"><Select value={cam} onChange={setCam} options={[['', 'Tất cả thiết bị'], ...db.cams.map((c) => [c.id, c.name])]} /></Field>
        <Field label="Khung thời gian" icon={Calendar} group><Period value={per} onChange={setPer} /></Field>
        <Btn icon={Download} iconTone="sky" className="sm:ml-auto" disabled={!rows.length} onClick={() => exportCsv(file, ['Thời gian', 'Camera', ...cols.map((c) => c.h), 'Khớp (%)'], rows.map((x) => [fmtFull(x.t), name(x), ...cols.map((c) => c.x(x)), pct(x.m.hit.length, x.m.n)]))}>Xuất kết quả</Btn>
      </div>
      {res && <div className="flex flex-wrap items-center gap-2">
        <span className={clsx('text-xs font-semibold', T2)}>Điều kiện hiểu được:</span>
        {conds.map((c) => <Badge key={c.k + c.v} tone="sky" className="!py-1">{c.l}<button type="button" aria-label={`Bỏ điều kiện ${c.l}`} onClick={() => setRes({ ...res, conds: conds.filter((x) => x !== c) })}><X size={12} aria-hidden /></button></Badge>)}{!conds.length && <span className={clsx('text-xs', T3)}>chưa có</span>}
        {res.left.length > 0 && <span className={clsx('flex items-center gap-1 text-xs', TONE.amber.text)}><AlertTriangle size={13} aria-hidden />Chưa hiểu: {res.left.join(', ')}</span>}
        {conds.length > 1 && <Tick checked={full} onChange={setFull} className="sm:ml-auto">Chỉ hiện {noun} khớp đủ điều kiện</Tick>}
      </div>}
      {!conds.length ? <Empty icon={TextSearch} title={res ? 'Chưa nhận ra đặc điểm nào trong mô tả' : 'Nhập mô tả để bắt đầu tìm'} text={plate ? 'Mô tả được loại xe, màu xe, màu biển, một phần biển số và chiều đi.' : 'Mô tả được giới tính, độ tuổi, màu áo, mũ, kính và khẩu trang.'} />
        : <Table key={conds.map((c) => c.v).join()} size={20} rows={rows} noun={noun} minW="min-w-[1080px]" empty={<Empty icon={icon} title={`Không có ${noun} nào khớp`} text={full ? 'Bỏ bớt điều kiện, mở rộng thời gian hoặc xem cả kết quả khớp một phần.' : 'Mở rộng thời gian hoặc đổi mô tả.'} />} cols={[stt, { h: 'Thời gian', r: (x) => <span className="tabular-nums">{fmtFull(x.t)}</span> }, { h: 'Camera', r: (x) => <Strong>{name(x)}</Strong> }, ...cols, { h: 'Khớp', c: '!text-center', r: (x) => <Badge pill tone={x.m.hit.length === x.m.n ? 'emerald' : 'amber'}>{x.m.hit.length}/{x.m.n} điều kiện</Badge> }, { h: 'Ảnh', r: (x) => <Thumb kind={camOf(db, x.cam)?.scene} onClick={() => onOpen(x)} /> }, { h: 'Thao tác', c: '!text-center', r: (x) => <IconBtn icon={Eye} label="Xem chi tiết" onClick={() => onOpen(x)} /> }]} />}
      <p className={clsx('text-xs', T3)}>Bản mẫu đọc theo từ khóa trên dữ liệu giả. Bản thật cần mô hình AI trích đặc điểm từ ảnh.</p>
    </Card>
  );
}
