// Dashboard độc lập của lĩnh vực Giáo dục (giao-duc) — có thể tùy biến layout, KPI, biểu đồ, giải pháp riêng biệt.
import { useCallback, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import clsx from 'clsx';
import { Check, ClipboardList, Play, RotateCcw, SkipForward, Volume2 } from 'lucide-react';
import { PageHeaderTabs } from '@/components/layout/PageHeaderTabs';
import { FloorPlan } from '@/features/dashboard/PlaceMap';
import { CameraBoard, useCameras } from '@/features/dashboard/CameraStatus';
import { COMPARE_LEGEND, CompareArea, DAY_LEGEND, DayBars, Legend, Ring, RingLegend, SERIES } from '@/features/dashboard/charts';
import { alertsByDay, findSector, hourlyCompare } from '@/features/dashboard/sectors';
import { TaskList, statusByPlace, tasksByPlace } from '@/features/dashboard/TaskList';
import { announce, stopVoice } from '@/features/dashboard/speech';
import { nextStep, resetSector, sortTasks, useDemoState } from '@/features/dashboard/demoState';
import { prefixSectorPath } from '@/features/dashboard/sectorChoice';
import { BTN, BTN_PLAIN, BTN_PRIMARY, CARD, KpiCard, Panel, StatusText, clock } from '@/features/dashboard/parts';
import '@/features/dashboard/dashboard.css';

const SECTOR_ID = 'giao-duc';
const TABS = [
  { id: 'dieuhanh', label: 'Điều hành' },
  { id: 'solieu', label: 'Số liệu' },
  { id: 'giaiphap', label: 'Giải pháp' },
];

function EducationScenarioBar({ sector, demo, spoken, onNext, onReset }) {
  const { title, steps } = sector.scenario;
  const { step, stepAt } = demo;
  if (!step) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h1 className="m-0 text-lg font-semibold text-ioc-text">{sector.place}</h1>
        <button type="button" onClick={onNext} className={`${BTN} ${BTN_PRIMARY}`}>
          <Play size={15} aria-hidden />Chạy kịch bản: {title}
        </button>
      </div>
    );
  }
  return (
    <section aria-label="Kịch bản demo Giáo dục" className={`shrink-0 overflow-hidden ${CARD}`}>
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
        <h1 className="m-0 text-base font-semibold text-ioc-text">Kịch bản: {title}</h1>
        <div className="flex gap-2">
          <button type="button" onClick={onReset} className={`${BTN} ${BTN_PLAIN}`}><RotateCcw size={15} aria-hidden />Đặt lại</button>
          {step < 5 && <button type="button" onClick={onNext} className={`${BTN} ${BTN_PRIMARY}`}><SkipForward size={15} aria-hidden />Bước tiếp theo</button>}
        </div>
      </div>
      <ol className="m-0 grid list-none grid-cols-1 border-t border-ioc-border p-0 sm:grid-cols-5">
        {steps.map(([name, detail], i) => {
          const n = i + 1; const past = n < step || step === 5; const cur = n === step && step < 5;
          return (
            <li key={name} aria-current={cur ? 'step' : undefined}
              className={clsx('border-t-[3px] px-5 py-3', cur ? 'border-ioc-accent bg-ioc-accent-bg' : past ? 'border-ioc-ok' : 'border-ioc-border')}>
              <span className={clsx('flex items-center gap-1.5 text-sm font-semibold', past || cur ? 'text-ioc-text' : 'text-ioc-muted')}>
                {past ? <Check size={15} className="shrink-0 text-ioc-ok dark:text-emerald-400" aria-label="Đã xong" /> : <span className="tabular-nums">{n}.</span>}{name}
              </span>
              <span className="block text-sm text-ioc-muted">{detail}</span>
              {stepAt[i] && <span className="block text-sm tabular-nums text-ioc-muted">{clock(stepAt[i])}</span>}
            </li>
          );
        })}
      </ol>
      {spoken && <p role="status" className="m-0 flex items-center gap-2 border-t border-ioc-border px-4 py-2 text-sm text-ioc-text"><Volume2 size={15} className="shrink-0 text-ioc-accent" aria-hidden />{spoken}</p>}
      <p aria-live="polite" className="sr-only">{`Bước ${step}: ${steps[step - 1][0]}. ${steps[step - 1][1]}`}</p>
    </section>
  );
}

function EducationAlertShare({ sector, className }) {
  const rows = sector.solutions
    .map((x, i) => ({ name: x.name, value: sector.week[i] }))
    .filter((x) => x.value != null)
    .sort((a, b) => b.value - a.value)
    .map((x, i) => ({ ...x, color: SERIES[i % SERIES.length] }));
  return (
    <Panel title="Cảnh báo theo giải pháp trường học" note="7 ngày gần nhất" className={className}>
      <Ring rows={rows} center={rows.reduce((n, x) => n + x.value, 0)} caption="cảnh báo" />
      <RingLegend rows={rows} />
    </Panel>
  );
}

function EducationOperations({ sector, demo, tasks, cams, onSpeak }) {
  const [filter, setFilter] = useState(null);
  const critical = tasks.find((t) => t.level === 'critical')?.place ?? null;
  const info = useMemo(() => tasksByPlace(tasks), [tasks]);
  const camStatus = useMemo(() => statusByPlace(cams), [cams]);
  const urgent = tasks.filter((t) => t.level !== 'medium').length;
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {sector.kpis.map((k) => <KpiCard key={k.label} {...k} />)}
        <KpiCard label="Việc cần xử lý" value={tasks.length} icon={ClipboardList} tone={critical ? 'danger' : 'accent'} note={`${urgent} mức cao hoặc khẩn cấp, ${demo.done} vừa xong`} />
      </div>
      <div className="grid grid-cols-1 gap-4 lg:h-[470px] lg:grid-cols-[minmax(0,1fr)_340px] 2xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Panel title="Mặt bằng trường học" note="Bấm vào khu vực để lọc việc">
          <FloorPlan places={sector.places} camStatus={camStatus} info={info} selected={filter} onSelect={(id) => setFilter((cur) => (id === cur ? null : id))} />
        </Panel>
        <TaskList sector={sector} tasks={tasks} filter={filter} onClear={() => setFilter(null)} onSpeak={onSpeak} />
      </div>
      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_340px] 2xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <CameraBoard cams={cams} critical={critical} focus={filter} />
        <EducationAlertShare sector={sector} />
      </div>
    </>
  );
}

function EducationStats({ sector }) {
  const rows = useMemo(() => hourlyCompare(sector), [sector]);
  const days = useMemo(() => alertsByDay([sector]), [sector]);
  const peak = rows.reduce((a, b) => (b.today > a.today ? b : a));
  const sum = rows.reduce((n, x) => n + x.today, 0);
  return (
    <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-12">
      <Panel title={`${sector.hourlyLabel} theo giờ`} note={`Ngày mẫu. Tổng ${sum.toLocaleString('vi-VN')}, cao nhất lúc ${peak.h}`} className="xl:col-span-12" aside={<Legend items={COMPARE_LEGEND} />}>
        <CompareArea rows={rows} height={300} />
      </Panel>
      <Panel title="Cảnh báo 7 ngày" className="xl:col-span-8" aside={<Legend items={DAY_LEGEND} />}><DayBars rows={days} height={300} /></Panel>
      <EducationAlertShare sector={sector} className="xl:col-span-4" />
    </div>
  );
}

function EducationSolutions({ sector }) {
  return (
    <ul className="m-0 grid list-none gap-4 p-0 md:grid-cols-2 2xl:grid-cols-3">
      {sector.solutions.map((x) => (
        <li key={x.name} className={`flex flex-col p-5 ${CARD}`}>
          <div className="flex items-start justify-between gap-3"><h2 className="m-0 text-base font-semibold text-ioc-text">{x.name}</h2><StatusText status={x.status} /></div>
          <p className="m-0 mt-1 text-sm text-ioc-muted">{x.desc}</p>
          <div className="mt-auto pt-4">
            {x.to ? <Link to={prefixSectorPath(SECTOR_ID, x.to)} aria-label={`Mở ${x.name}`} className={`${BTN} ${BTN_PLAIN}`}>Mở giải pháp</Link>
              : <span className="flex h-10 items-center text-sm text-ioc-muted">Chưa có màn hình</span>}
          </div>
        </li>
      ))}
    </ul>
  );
}

export default function EducationDashboard() {
  const sector = useMemo(() => findSector(SECTOR_ID), []);
  const [sp, setSp] = useSearchParams();
  const state = useDemoState();
  const demo = state[SECTOR_ID];
  const only = useMemo(() => [sector], [sector]);
  const cams = useCameras(state, only);
  const tasks = useMemo(() => sortTasks(demo.tasks), [demo.tasks]);
  const [spoken, setSpoken] = useState('');
  const tabParam = sp.get('tab') ?? 'dieuhanh';
  const active = TABS.some((t) => t.id === tabParam) ? tabParam : 'dieuhanh';

  const onTab = useCallback((tab) => setSp((prev) => {
    const n = new URLSearchParams(prev);
    if (tab === 'dieuhanh') n.delete('tab'); else n.set('tab', tab);
    return n;
  }, { replace: true }), [setSp]);

  const speak = () => {
    const ok = announce(sector.scenario.announce);
    setSpoken(ok ? `Loa máy tính đang đọc: “${sector.scenario.announce}”` : `Trình duyệt này không đọc được thông báo. Nội dung: “${sector.scenario.announce}”`);
  };
  const next = () => { const step = nextStep(sector); if (step === 3) speak(); if (step > 3) { stopVoice(); setSpoken(''); } if (active !== 'dieuhanh') onTab('dieuhanh'); };
  const reset = () => { stopVoice(); setSpoken(''); resetSector(sector); };

  return (
    <div data-testid="education-dashboard" className="flex flex-col gap-4 pb-16">
      <PageHeaderTabs tabs={TABS} value={active} onChange={onTab} label="Nội dung lĩnh vực Giáo dục" />
      <EducationScenarioBar sector={sector} demo={demo} spoken={spoken} onNext={next} onReset={reset} />
      {active === 'dieuhanh' && <EducationOperations sector={sector} demo={demo} tasks={tasks} cams={cams} onSpeak={speak} />}
      {active === 'solieu' && <EducationStats sector={sector} />}
      {active === 'giaiphap' && <EducationSolutions sector={sector} />}
    </div>
  );
}
