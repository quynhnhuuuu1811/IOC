import { useState } from 'react';
import clsx from 'clsx';
import { Eye, Share2, Trash2 } from 'lucide-react';
import { useDb } from './store';
import { chartsOf, linksIn, nameOf, openChart, removeChart } from './boards';
import { shotOf } from './shots';
import { Badge, Card, Confirm, Empty, IconBtn, Strong, Table, fmtFull, stt, T3 } from './ui';

const FACES = 5;
/** Bảng các sơ đồ đã tạo: bấm một dòng để mở lại sơ đồ đó. info: thông tin của một lượt; onOpen: sau khi mở */
export default function ChartList({ info, onOpen }) {
  const db = useDb(); const [del, setDel] = useState(null); const charts = chartsOf(db); const rels = (c) => linksIn(c, db.board.links); const open = (c) => { openChart(c.id); onOpen(); };
  const people = (c) => { const names = c.nodes.map((x) => info(x.id).full).join(', '); return (
    <span className="flex items-center gap-3"><span className="flex shrink-0 -space-x-3">{c.nodes.slice(0, FACES).map((x) => <img key={x.id} src={shotOf(db.faces.find((f) => f.id === x.id))} alt="" className="h-9 w-9 rounded-full border-2 border-white object-cover dark:border-ioc-panel" />)}</span>
      <span className="min-w-0"><span title={names} className="line-clamp-1">{names}</span><span className={clsx('block text-xs', T3)}>{c.nodes.length} lượt</span></span></span>); };
  const act = (f) => (e) => { e.stopPropagation(); f(); };
  return (
    <Card title="Danh sách sơ đồ" icon={Share2}>
      <Table rows={charts} noun="sơ đồ" pager={charts.length > 10} minW="min-w-[760px]" onRow={open} empty={<Empty icon={Share2} title="Chưa có sơ đồ nào" text="Kéo ảnh nhận diện vào khối Mối quan hệ, sơ đồ sẽ tự hiện ở đây." />} cols={[stt,
        { h: 'Sơ đồ', sort: (c) => c.id, r: (c) => <span className="flex items-center gap-2 whitespace-nowrap"><Strong>{nameOf(c)}</Strong>{c.id === db.board.cur && <Badge pill tone="sky">Đang mở</Badge>}</span> },
        { h: 'Các lượt trong sơ đồ', c: 'w-1/2', r: people },
        { h: 'Mối quan hệ', c: '!text-center', sort: (c) => rels(c).length, r: (c) => <span className="tabular-nums" title={rels(c).map((l) => `${info(l.a).full} và ${info(l.b).full}: ${l.text}`).join('\n') || undefined}>{rels(c).length}</span> },
        { h: 'Cập nhật', sort: (c) => c.t, r: (c) => <span className="whitespace-nowrap tabular-nums">{fmtFull(c.t)}</span> },
        { h: 'Hành động', c: '!text-center', r: (c) => <span className="flex justify-center gap-1.5"><IconBtn icon={Eye} label={`Mở ${nameOf(c)}`} onClick={act(() => open(c))} /><IconBtn icon={Trash2} tone="rose" label={`Xóa ${nameOf(c)}`} onClick={act(() => setDel(c))} /></span> }]} />
      {del && <Confirm title={`Xóa ${nameOf(del).toLowerCase()}`} onClose={() => setDel(null)} onOk={() => removeChart(del.id)}>Xóa {nameOf(del).toLowerCase()} khỏi danh sách? Mối quan hệ đã nối giữa các lượt này vẫn được giữ.</Confirm>}
    </Card>
  );
}
