import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import clsx from 'clsx';
import { ArrowRight, Bell, Cctv, ClipboardList, Cpu, Fingerprint, IdCard, LayoutGrid, Thermometer, Volume2 } from 'lucide-react';
import { INTEGRATIONS, SECTORS, alertsByDay, alertsByHour, findSector, placeName } from './sectors';
import { prefixSectorPath, sectorUrl } from './sectorChoice';
import { sortTasks, useDemoState } from './demoState';
import { CameraSummary, countCams, useCameras } from './CameraStatus';
import { COMPARE_LEGEND, CompareArea, DAY_LEGEND, DayBars, Legend } from './charts';
import { BTN, BTN_PLAIN, FOCUS, IconDot, KpiCard, Panel, PillSelect, StatusText, agoText, useNow } from './parts';

const INT_ICONS = [Cctv, Fingerprint, IdCard, Volume2, Thermometer];
const total = (rows, k) => rows.reduce((n, x) => n + x[k], 0);

function SolutionPicker({ className }) {
  const [id, setId] = useState('nha-may');
  const cur = findSector(id);
  return (
    <Panel title="Giải pháp theo lĩnh vực" className={className} aside={<Link to={sectorUrl(id)} className={`${BTN} ${BTN_PLAIN} !h-9`}>Điều hành {cur.name}<ArrowRight size={15} aria-hidden /></Link>}>
      <div role="group" aria-label="Chọn lĩnh vực" className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 2xl:grid-cols-7">
        {SECTORS.map((x) => {
          const on = x.id === id; const Icon = x.icon;
          return (
            <button key={x.id} type="button" aria-pressed={on} onClick={() => setId(x.id)}
              className={clsx('flex min-h-[84px] cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border px-1.5 text-center text-sm font-semibold leading-tight transition-colors', FOCUS,
                on ? 'border-ioc-accent bg-ioc-accent-bg text-ioc-accent' : 'border-ioc-border text-ioc-text hover:border-ioc-border2 hover:bg-ioc-panel2')}>
              <Icon size={20} aria-hidden />{x.name}
            </button>
          );
        })}
      </div>
      <ul className="m-0 mt-4 grid list-none grid-cols-1 gap-2.5 p-0 sm:grid-cols-2">
        {cur.solutions.map((x) => {
          const body = <><span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{x.name}</span><span className="block truncate text-sm text-ioc-muted">{x.desc}</span></span><StatusText status={x.status} /></>;
          const cls = 'flex min-h-[58px] items-center gap-3 rounded-2xl border border-ioc-border px-3.5 py-2 text-ioc-text';
          return <li key={x.name}>{x.to ? <Link to={prefixSectorPath(cur.id, x.to)} className={`${cls} hover:border-ioc-accent hover:text-ioc-accent ${FOCUS}`}>{body}</Link> : <div className={`${cls} bg-ioc-panel2`}>{body}</div>}</li>;
        })}
      </ul>
    </Panel>
  );
}

export default function OverviewView() {
  const state = useDemoState();
  const now = useNow();
  const [scope, setScope] = useState('all');
  const picked = useMemo(() => (scope === 'all' ? SECTORS : [findSector(scope)]), [scope]);
  const hours = useMemo(() => alertsByHour(picked), [picked]);
  const allHours = useMemo(() => alertsByHour(SECTORS), []);
  const days = useMemo(() => alertsByDay(SECTORS), []);
  const cams = countCams(useCameras(state, SECTORS));
  const camTotal = cams.online + cams.offline + cams.off;
  const sol = SECTORS.flatMap((x) => x.solutions);
  const viewable = sol.filter((x) => x.to).length;
  const tasks = sortTasks(SECTORS.flatMap((x) => state[x.id].tasks.map((t) => ({ ...t, sector: x }))));
  const fresh = tasks.filter((t) => t.state === 'new').length;
  const critical = tasks.some((t) => t.level === 'critical');

  return (
    <div className="flex flex-col gap-4 pb-16">
      <h1 className="sr-only">Tổng quan giải pháp theo lĩnh vực</h1>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Giải pháp có màn hình demo" value={viewable} of={sol.length} icon={LayoutGrid} bar={(viewable / sol.length) * 100} note={`${SECTORS.length} lĩnh vực, ${sol.length - viewable} giải pháp đang phát triển`} />
        <KpiCard label="Camera trực tuyến" value={cams.online} of={camTotal} icon={Cctv} bar={(cams.online / camTotal) * 100} note={`${cams.offline} mất kết nối, ${cams.off} đang tắt`} />
        <KpiCard label="Cảnh báo hôm nay" value={total(allHours, 'today')} icon={Bell} cur={total(allHours, 'today')} prev={total(allHours, 'prev')} better="down" note={`Hôm qua ${total(allHours, 'prev')} cảnh báo`} />
        <KpiCard label="Việc cần xử lý" value={tasks.length} icon={ClipboardList} tone={critical ? 'danger' : 'accent'} note={`${fresh} việc chưa có người nhận`} />
      </div>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <Panel title="Cảnh báo theo giờ" note="Số liệu của một ngày mẫu" className="xl:col-span-8"
          aside={<div className="flex flex-wrap items-center gap-x-4 gap-y-2"><Legend items={COMPARE_LEGEND} /><PillSelect label="Lĩnh vực trong biểu đồ" value={scope} onChange={setScope} options={[['all', 'Tất cả lĩnh vực'], ...SECTORS.map((x) => [x.id, x.name])]} /></div>}>
          <CompareArea rows={hours} height={368} />
        </Panel>
        <CameraSummary state={state} className="xl:col-span-4" />
        <SolutionPicker className="xl:col-span-8" />
        <Panel title="Việc cần xử lý" className="xl:col-span-4" aside={<span className="text-sm tabular-nums text-ioc-muted">{tasks.length} việc</span>}>
          <ul className="m-0 list-none divide-y divide-ioc-border p-0">
            {tasks.slice(0, 6).map((t) => (
              <li key={t.id}>
                <Link to={sectorUrl(t.sector.id)} className={`flex items-center gap-3 rounded-lg py-2.5 text-sm text-ioc-text hover:text-ioc-accent ${FOCUS}`}>
                  <IconDot icon={t.sector.icon} tone={t.level === 'critical' ? 'danger' : t.level === 'high' ? 'warn' : 'accent'} />
                  <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{t.level === 'critical' && <span className="text-ioc-danger">Khẩn cấp: </span>}{t.title}</span>
                    <span className="block truncate text-ioc-muted">{placeName(t.sector, t.place)}, {agoText(t.at, now).toLowerCase()}</span></span>
                </Link>
              </li>
            ))}
            {!tasks.length && <li className="py-3 text-sm text-ioc-muted">Không có việc nào đang chờ.</li>}
          </ul>
        </Panel>
        <Panel title="Cảnh báo 7 ngày" className="xl:col-span-8" aside={<Legend items={DAY_LEGEND} />}><DayBars rows={days} /></Panel>
        <Panel title="Thiết bị tích hợp" className="xl:col-span-4" aside={<span className="inline-flex items-center gap-1.5 rounded-full bg-ioc-warn-bg px-2.5 py-1 text-sm font-semibold text-ioc-warn"><Cpu size={14} aria-hidden />Đang mô phỏng</span>}>
          <dl className="m-0 flex flex-col gap-1">
            {INTEGRATIONS.map(([name, note], i) => {
              const Icon = INT_ICONS[i];
              return <div key={name} className="flex min-h-[44px] items-center gap-3 text-sm"><Icon size={18} className="shrink-0 text-ioc-accent" aria-hidden /><dt className="flex-1 font-semibold text-ioc-text">{name}</dt><dd className="m-0 text-right text-ioc-muted">{note}</dd></div>;
            })}
          </dl>
        </Panel>
      </div>
    </div>
  );
}
