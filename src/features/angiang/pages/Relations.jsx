import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import clsx from 'clsx';
import { Users, Calendar, Route } from 'lucide-react';
import { useDb } from '../store';
import { BASE } from '../nav';
import { empOf, kindOf, KINDS } from '../data';
import { photoOf, initials } from '../photos';
import TraceView from '../TraceView';
import Together from '../Together';
import { rankOf } from '../OrgChart';
import { Btn, Field, Period, inPeriod, Modal, T2, LINE } from '../ui';

const traceOf = (id) => `${BASE}/ai-modules/face?tab=trace&p=${id}`;
const infoOf = (db) => (id) => { const p = empOf(db, id); const k = kindOf(p); return { name: p?.name ?? 'Người lạ', sub: KINDS[k][0], role: (k === 'staff' && p.title) || KINDS[k][0], tone: KINDS[k][1], photo: photoOf(p), short: initials(p?.name ?? '?') }; };
/** Lịch sử qua các camera của một người, mở ngay trên sơ đồ quan hệ */
function TraceDialog({ id, per: init, onClose, action }) {
  const db = useDb(); const nav = useNavigate(); const [per, setPer] = useState(init); const v = infoOf(db)(id);
  const pts = useMemo(() => db.faces.filter((x) => x.emp === id && inPeriod(per)(x.t)).sort((a, b) => a.t - b.t), [db.faces, id, per]);
  return (
    <Modal title={`Lịch sử truy vết: ${v.name}`} sub={v.role} icon={Route} size="max-w-4xl" onClose={onClose} footer={<>{action}<Btn icon={Route} onClick={() => nav(traceOf(id))}>Mở trang Truy vết</Btn><Btn onClick={onClose}>Đóng</Btn></>}>
      <div className="mb-4 flex flex-wrap items-end gap-4">{v.photo && <img src={v.photo} alt={`Ảnh khuôn mặt của ${v.name}`} className={clsx('h-16 w-16 rounded-full border object-cover', LINE)} />}<Field label="Khung thời gian" icon={Calendar} group><Period value={per} onChange={setPer} /></Field></div>
      <TraceView pts={pts} label="Đối tượng" name={v.name} mark="Người" tail={(x) => <span className={clsx('text-xs font-semibold tabular-nums', T2)}>{x.score.toFixed(1)}%</span>} />
    </Modal>
  );
}
/** Sơ đồ quan hệ giữa những người thường đi cùng nhau */
export default function Relations() {
  const db = useDb(); const nav = useNavigate();
  return <div className="pb-16"><Together title="Đối tượng đi cùng nhau" noun="người" icon={Users} items={db.faces} keyOf={(x) => (empOf(db, x.emp) ? x.emp : null)} info={infoOf(db)} trace={TraceDialog} legend={Object.entries(KINDS).filter(([k]) => !['stranger', 'other'].includes(k)).map(([, [l, t]]) => [t, l])} onTrace={(p) => nav(traceOf(p))} rank={(x) => { const staff = [x.a, x.b].filter((k) => db.employees.some((e) => e.id === k)); return [...rankOf(db, x.a, x.b), staff.length ? staff : null]; }} onChart={([p, w]) => nav(`${BASE}/org/staff?${new URLSearchParams({ p, ...(w && { with: w }) })}`)} file="nguoi_di_cung" /></div>;
}
