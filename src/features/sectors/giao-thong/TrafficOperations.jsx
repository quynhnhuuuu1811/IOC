import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import clsx from 'clsx';
import { Car, CircleParking, Pause, Play, TriangleAlert, Truck } from 'lucide-react';
import { PointMap } from '@/features/dashboard/PlaceMap';
import { CameraBoard, countCams } from '@/features/dashboard/CameraStatus';
import { FLOW_LEGEND, FlowBars, Legend, Meters, Ring, RingLegend, SERIES } from '@/features/dashboard/charts';
import { TaskList, statusByPlace, tasksByPlace } from '@/features/dashboard/TaskList';
import { RANGES, plateRead, pointStats, trafficSummary } from './trafficData';
import { placeName } from '@/features/dashboard/sectors';
import { BTN, BTN_PLAIN, FOCUS, KpiCard, Panel, PillSelect, Segments, clock } from '@/features/dashboard/parts';

const fmt = (v) => v.toLocaleString('vi-VN');
const PERIOD = { day: 'hôm nay', week: '7 ngày qua', month: '30 ngày qua' };
const PREV = { day: 'Hôm qua cùng giờ', week: '7 ngày trước đó', month: '30 ngày trước đó' };
const DENSITY = { clear: ['Thông thoáng', 'bg-ioc-ok-bg text-ioc-ok dark:text-emerald-400'], high: ['Mật độ cao', 'bg-ioc-warn-bg text-ioc-warn'], jam: ['Ùn ứ do ngập', 'bg-ioc-danger-bg text-ioc-danger'] };

function PointCards({ sector, range, cams, selected, onSelect }) {
  const { total, scans } = useMemo(() => pointStats(sector, range), [sector, range]);
  return (
    <Panel title="Trạng thái điểm giám sát" note={`Lượt xe ${PERIOD[range]}`}>
      <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
        {scans.map((p) => {
          const own = cams.filter((c) => c.place === p.id); const n = countCams(own);
          const [text, tone] = n.online ? DENSITY[p.density] : ['Chưa có tín hiệu', 'bg-ioc-panel2 text-ioc-muted'];
          return (
            <li key={p.id}>
              <button type="button" aria-pressed={selected === p.id} onClick={() => onSelect(p.id)}
                className={clsx('flex h-full w-full cursor-pointer flex-col items-start rounded-2xl border p-3.5 text-left', FOCUS, selected === p.id ? 'border-ioc-accent bg-ioc-accent-bg' : 'border-ioc-border hover:border-ioc-accent')}>
                <span className="block w-full truncate text-sm font-semibold text-ioc-text">{p.name}</span>
                <span className="mt-1 text-xl font-semibold tabular-nums text-ioc-text">{fmt(p.value)}</span>
                <span className="text-sm text-ioc-muted">{Math.round((p.value / total) * 100)}% lượt xe, {n.online}/{own.length} camera có hình</span>
                <span className={clsx('mt-2 rounded-full px-2.5 py-0.5 text-sm font-semibold', tone)}>{text}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}

/** Nhật ký biển số: thêm một lượt mẫu mỗi 5 giây, tạm dừng được. */
function PlateLog({ sector, point, watch }) {
  const [run, setRun] = useState(true);
  const [log, setLog] = useState(() => Array.from({ length: 40 }, (_, i) => plateRead(sector, 40 - i, Date.now() - i * 11e3)));
  useEffect(() => {
    if (!run) return undefined;
    const t = setInterval(() => setLog((cur) => [plateRead(sector, cur[0].id + 1, Date.now()), ...cur].slice(0, 60)), 5000);
    return () => clearInterval(t);
  }, [run, sector]);
  const hit = watch && { id: 'watch', at: watch, place: sector.scenario.place, type: 'Ô tô con', dir: 'Vào', plate: '51K-***.88', status: 'Trong danh sách theo dõi', kind: 'watch' };
  const rows = (hit ? [hit, ...log] : log).filter((x) => !point || x.place === point).slice(0, 8);
  const cell = 'whitespace-nowrap border-t border-ioc-border px-3 py-2.5 text-left text-sm';
  return (
    <Panel title="Nhật ký nhận diện biển số" note="Dữ liệu mẫu, biển số đã che"
      aside={<div className="flex gap-2"><button type="button" onClick={() => setRun(!run)} className={`${BTN} ${BTN_PLAIN}`}>{run ? <Pause size={15} aria-hidden /> : <Play size={15} aria-hidden />}{run ? 'Tạm dừng' : 'Tiếp tục'}</button>
        <Link to="/giao-thong/ai-modules/plate?tab=history" className={`${BTN} ${BTN_PLAIN}`}>Xem tất cả</Link></div>}>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse">
          <thead><tr>{['Thời điểm', 'Biển số', 'Loại xe', 'Điểm giám sát', 'Hướng', 'Kết quả'].map((h) => <th key={h} scope="col" className="px-3 py-2 text-left text-sm font-semibold text-ioc-muted">{h}</th>)}</tr></thead>
          <tbody>
            {rows.map((x) => (
              <tr key={x.id} className={clsx(x.kind === 'watch' && 'bg-ioc-danger-bg')}>
                <td className={`${cell} tabular-nums text-ioc-muted`}>{clock(x.at)}</td>
                <td className={`${cell} font-semibold tabular-nums text-ioc-text`}>{x.plate}</td>
                <td className={`${cell} text-ioc-text`}>{x.type}</td>
                <td className={`${cell} text-ioc-text`}>{placeName(sector, x.place)}</td>
                <td className={`${cell} text-ioc-text`}>{x.dir}</td>
                <td className={clsx(cell, x.kind === 'ok' ? 'text-ioc-muted' : x.kind === 'watch' ? 'font-semibold text-ioc-danger' : 'font-semibold text-ioc-warn')}>{x.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

/** Dashboard Giao thông thông minh: lọc toàn trang theo kỳ và điểm giám sát. */
export function TrafficOperations({ sector, demo, tasks, cams, onSpeak }) {
  const [range, setRange] = useState('day');
  const [point, setPoint] = useState(null);
  const pick = (id) => setPoint((cur) => (id === cur ? null : id));
  const d = useMemo(() => trafficSummary(sector, range, point), [sector, range, point]);
  const info = useMemo(() => tasksByPlace(tasks), [tasks]);
  const status = useMemo(() => statusByPlace(cams), [cams]);
  const critical = tasks.find((t) => t.level === 'critical')?.place ?? null;
  const types = d.types.map((x, i) => ({ ...x, color: SERIES[i] }));
  const cols = 'grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]';

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <PillSelect label="Chọn điểm giám sát" value={point ?? ''} onChange={(v) => setPoint(v || null)} options={[['', `Tất cả điểm giám sát (${sector.places.length})`], ...sector.places.map((p) => [p.id, p.name])]} />
        <Segments label="Khoảng thời gian" value={range} onChange={setRange} items={RANGES} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Tổng lượt xe" value={fmt(d.total)} icon={Car} cur={d.total} prev={d.prev} note={`${PREV[range]} ${fmt(d.prev)}`} />
        <KpiCard label="Xe đang trong khu vực" value={fmt(d.inside)} icon={CircleParking} note={range === 'day' ? `Vào ${fmt(d.vao)}, ra ${fmt(d.ra)}` : 'Tính tại thời điểm hiện tại'} />
        <KpiCard label="Xe tải và container" value={fmt(d.heavy)} icon={Truck} bar={(d.heavy / d.total) * 100} note={`${Math.round((d.heavy / d.total) * 100)}% tổng lượt xe`} />
        <KpiCard label="Vi phạm" value={fmt(d.violations)} icon={TriangleAlert} tone="warn" note={`${d.watch} lần gặp xe trong danh sách theo dõi`} />
      </div>
      <div className={`${cols} xl:h-[470px]`}>
        <Panel title="Bản đồ điểm giám sát" note="Bấm vào một điểm để lọc toàn trang"><PointMap places={sector.places} info={info} camStatus={status} selected={point} onSelect={pick} /></Panel>
        <TaskList sector={sector} tasks={tasks} filter={point} onClear={() => setPoint(null)} onSpeak={onSpeak} />
      </div>
      <PointCards sector={sector} range={range} cams={cams} selected={point} onSelect={pick} />
      <div className={cols}>
        <Panel title={range === 'day' ? 'Lưu lượng vào ra theo giờ' : 'Lưu lượng vào ra theo ngày'} note={`${range === 'day' ? 'Ngày mẫu. ' : ''}Cao nhất ${range === 'day' ? 'lúc' : 'ngày'} ${d.peak}`} aside={<Legend items={FLOW_LEGEND} />}><FlowBars rows={d.rows} height={320} /></Panel>
        <Panel title="Cơ cấu phương tiện" note={`Lượt xe ${PERIOD[range]}`}>
          <Ring rows={types} center={fmt(d.total)} caption="lượt xe" size={200} />
          <RingLegend rows={types.map((x) => ({ ...x, value: `${fmt(x.value)} (${Math.round((x.value / d.total) * 100)}%)` }))} />
        </Panel>
      </div>
      <div className={cols}>
        <CameraBoard cams={point ? cams.filter((c) => c.place === point) : cams} critical={critical} focus={point} />
        <Panel title="Vi phạm theo loại" note={`${fmt(d.violations)} vi phạm ${PERIOD[range]}`} aside={<Link to="/giao-thong/ai-modules/plate?tab=violations" className={`${BTN} ${BTN_PLAIN} !h-9`}>Hồ sơ</Link>}><Meters rows={d.byType} /></Panel>
      </div>
      <PlateLog sector={sector} point={point} watch={demo.step >= 2 ? demo.stepAt[1] : null} />
    </>
  );
}
