import { useState } from 'react';
import clsx from 'clsx';
import { Eye, Share2, Trash2 } from 'lucide-react';
import { useDb } from './store';
import { boardIn, countPeople, isSaved, nameOf, removeChart } from './boards';
import { seenOf } from './data';
import { shotOf } from './shots';
import { Badge, Card, Confirm, Empty, IconBtn, Strong, Table, fmtFull, stt, T3 } from './ui';

const FACES = 5;
/** Hỏi lại trước khi xóa một sơ đồ */
export const DeleteChart = ({ chart, onClose }) => { const db = useDb(); const name = nameOf(chart).toLowerCase(); return <Confirm title={`Xóa ${name}`} onClose={onClose} onOk={() => removeChart(chart.id)}>{isSaved(db, chart.id) ? `Xóa ${name} khỏi danh sách?` : `Bỏ ${name} đang làm? Sơ đồ này chưa được lưu.`} Các mối quan hệ trong sơ đồ cũng bị xóa.</Confirm>; };
/** Bảng các sơ đồ đã lưu: bấm một dòng để mở lại sơ đồ đó. word, icon: tên và biểu tượng của bên đang mở (đối tượng hoặc phương tiện); open: khối vẽ có đang mở không; right: nút ở góc bảng; info: thông tin của một lượt; onOpen nhận mã sơ đồ cần mở */
export default function ChartList({ word, icon, open: shown, right, info, onOpen }) {
  const db = useDb(); const [del, setDel] = useState(null); const { charts, cur } = boardIn(db); const open = (c) => onOpen(c.id);
  const people = (c) => { const names = c.nodes.map((x) => info(x.id).full).join(', '); return (
    <span className="flex items-center gap-3"><span className="flex shrink-0 -space-x-3">{c.nodes.slice(0, FACES).map((x) => <img key={x.id} src={shotOf(seenOf(db, x.id))} alt="" className="h-9 w-9 rounded-full border-2 border-white object-cover dark:border-ioc-panel" />)}</span>
      <span className="min-w-0"><span title={names} className="line-clamp-1">{names}</span><span className={clsx('block text-xs', T3)}>{c.nodes.length} lượt</span></span></span>); };
  const act = (f) => (e) => { e.stopPropagation(); f(); };
  return (
    <Card title={`Sơ đồ ${word}`} icon={icon} right={right}>
      <Table rows={charts} noun="sơ đồ" pager={charts.length > 10} minW="min-w-[760px]" onRow={open} empty={<Empty icon={Share2} title={`Chưa có sơ đồ ${word} nào được lưu`} text={shown ? 'Nối các ảnh trong khối phía trên rồi bấm Lưu khối.' : 'Mở khối để nối mối quan hệ rồi bấm Lưu khối.'} />} cols={[stt,
        { h: 'Sơ đồ', sort: (c) => c.id, r: (c) => <span className="flex items-center gap-2 whitespace-nowrap"><Strong>{nameOf(c)}</Strong>{shown && c.id === cur.id && <Badge pill tone="sky">Đang mở</Badge>}</span> },
        { h: 'Các lượt trong sơ đồ', c: 'w-1/2', r: people },
        { h: `Số ${word}`, c: '!text-center', sort: countPeople, r: (c) => <span className="tabular-nums">{countPeople(c)}</span> },
        { h: 'Lưu lúc', sort: (c) => c.t, r: (c) => <span className="whitespace-nowrap tabular-nums">{fmtFull(c.t)}</span> },
        { h: 'Hành động', c: '!text-center', r: (c) => <span className="flex justify-center gap-1.5"><IconBtn icon={Eye} label={`Mở ${nameOf(c)}`} onClick={act(() => open(c))} /><IconBtn icon={Trash2} tone="rose" label={`Xóa ${nameOf(c)}`} onClick={act(() => setDel(c))} /></span> }]} />
      {del && <DeleteChart chart={del} onClose={() => setDel(null)} />}
    </Card>
  );
}
