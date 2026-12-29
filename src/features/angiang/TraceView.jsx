import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import clsx from 'clsx';
import { Route, Play, RotateCcw, List, Map as MapIcon } from 'lucide-react';
import { useDb } from './store';
import { camOf, plainCam } from './data';
import { Btn, Seg, Empty, Info2, fmtFull, T1, T3, BOX } from './ui';

const RouteMap = lazy(() => import('./RouteMap'));

/** Lộ trình của một biển số hoặc một người. pts: các lượt ghi nhận, cũ trước mới sau. lead, tail: phần thêm ở đầu và cuối mỗi lượt */
export default function TraceView({ noCode, pts, label, name, mark, lead, tail }) {
  const db = useDb(); const [view, setView] = useState('time'); const [pos, setPos] = useState(null); const [run, setRun] = useState(false);
  const n = pts.length; const cam = (x) => { const c = camOf(db, x.cam); return noCode ? plainCam(c) : c?.name; }; const short = (x) => (noCode ? cam(x) : cam(x)?.slice(0, 5)); const stops = useMemo(() => pts.map((x) => camOf(db, x.cam)?.lngLat).filter(Boolean), [pts, db]);
  useEffect(() => { setPos(null); setRun(false); }, [pts]);
  useEffect(() => { if (!run) return undefined; const i = setInterval(() => setPos((p) => { const v = (p ?? 0) + 0.02; if (v >= stops.length - 1) { setRun(false); return stops.length - 1; } return v; }), 50); return () => clearInterval(i); }, [run, stops.length]);
  if (!n) return <Empty icon={Route} title={`Không có lượt nhận diện nào của ${name}`} text={`Kiểm tra lại ${label.toLowerCase()} hoặc chọn khoảng thời gian rộng hơn.`} />;
  const uniq = [...new Set(pts.map((x) => cam(x)))]; const mins = Math.floor((pts[n - 1].t - pts[0].t) / 60000); const cur = pos == null ? -1 : Math.round(pos);
  const listEl = <ol className="space-y-2">{pts.map((x, i) => <li key={x.id} className={clsx(BOX, 'flex items-center gap-3 p-2.5', i === cur && 'ring-2 ring-sky-500')}><span className="flex h-6 min-w-6 shrink-0 items-center justify-center rounded-full bg-sky-600 px-1 text-xs font-bold text-white">{i + 1}</span>{lead?.(x)}<div className="min-w-0 flex-1"><b className={clsx('block truncate text-sm', T1)}>{cam(x)}</b><span className={clsx('text-xs', T3)}>{fmtFull(x.t)}</span></div>{tail?.(x)}</li>)}</ol>;
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-5"><Info2 label={label}>{name}</Info2><Info2 label="Số lượt">{n}</Info2><Info2 label="Điểm kiểm soát">{uniq.length}</Info2><Info2 label="Điểm đầu → điểm cuối">{short(pts[0])} → {short(pts[n - 1])}</Info2><Info2 label="Từ lượt đầu đến lượt cuối">{mins >= 1440 ? `${Math.floor(mins / 1440)} ngày ` : ''}{Math.floor((mins % 1440) / 60)} giờ {mins % 60} phút</Info2></div>
      <div className="flex flex-wrap items-center justify-between gap-2"><Seg sm label="Cách xem" value={view} onChange={setView} options={[['time', 'Dòng thời gian', List], ['map', 'Bản đồ lộ trình', MapIcon]]} />{view === 'map' && <span className="flex gap-2"><Btn sm variant="primary" icon={Play} disabled={run || stops.length < 2} onClick={() => { setPos(0); setRun(true); }}>Mô phỏng hành trình</Btn><Btn sm icon={RotateCcw} disabled={pos == null} onClick={() => { setRun(false); setPos(null); }}>Đặt lại</Btn></span>}</div>
      {view === 'time' ? listEl : <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]"><div className="h-[26rem]"><Suspense fallback={null}><RouteMap stops={stops} pos={pos} mark={mark} /></Suspense></div><div className="max-h-[26rem] overflow-y-auto p-0.5">{listEl}</div></div>}
    </div>
  );
}
