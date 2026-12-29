import { useMemo, useState } from 'react';
import clsx from 'clsx';
import { Calendar, Route } from 'lucide-react';
import { useDb } from './store';
import { empOf, kindOf, kindName, whoOf } from './data';
import { shotOf } from './shots';
import TraceView from './TraceView';
import { Btn, Field, Period, newPeriod, inPeriod, Modal, T2, LINE } from './ui';

/** Lịch sử qua các camera của một người, mở ngay trên trang đang xem */
export default function TraceDialog({ id, per: init, onClose, action, noCode }) {
  const db = useDb(); const [per, setPer] = useState(init ?? newPeriod('month')); const p = empOf(db, id); const name = p?.name ?? id; 
  const pts = useMemo(() => db.faces.filter((x) => whoOf(x) === id && inPeriod(per)(x.t)).sort((a, b) => a.t - b.t), [db.faces, id, per]);
  const last = pts.at(-1);
  return (
    <Modal title={`Lịch sử truy vết: ${name}`} sub={(kindOf(p) === 'staff' && p.title) || kindName(p)} icon={Route} size="max-w-4xl" onClose={onClose} footer={<>{action}<Btn onClick={onClose}>Đóng</Btn></>}>
      <div className="mb-4 flex flex-wrap items-end gap-4">{last && <img src={shotOf(last)} alt={`Ảnh camera chụp ${name} gần nhất`} className={clsx('h-16 w-16 rounded-full border object-cover', LINE)} />}<Field label="Khung thời gian" icon={Calendar} group><Period value={per} onChange={setPer} /></Field></div>
      <TraceView noCode={noCode} pts={pts} label="Đối tượng" name={name} mark="Người" lead={(x) => <img src={shotOf(x)} alt="" className={clsx('h-10 w-10 shrink-0 rounded-lg border object-cover', LINE)} />} tail={(x) => x.score && <span className={clsx('text-xs font-semibold tabular-nums', T2)}>{x.score.toFixed(1)}%</span>} />
    </Modal>
  );
}
