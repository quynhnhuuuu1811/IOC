import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import clsx from 'clsx';
import { Activity, Building2, CalendarDays, CalendarX2, Camera, CameraOff, CircleCheck, ClipboardCheck, ClipboardX, EyeOff, ImageOff, LayoutDashboard, MapPin, MapPinX, ShieldCheck, UserSearch, UserX, Users } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { userName } from '../components/HeaderTools';
import { CameraDonut, Sparkline } from '../components/DashboardCharts';
import { NowPill, RefreshButton } from '../components/NowPill';
import { Action, Blank, CAMERA_TONE, FILL, FOCUS, ICON_TONE, KIND_ICON, KIND_TONE, PANEL, Pill, Segments, TABLE_HEAD } from '../components/parts';
import { SelectFilter } from '../components/filters';
import { CAMERA_STATUS, REASONS, STAGES, STAGE_ORDER, stagesOf } from '../data/mockData';
import { indexBy, isVerified, pendingCases, useExamData } from '../data/examStore';
import { hourlyTurns } from '../data/hourly';
import { periodAt, periodRange } from '../data/period';
import { examPath } from '../examNavigation';

const CARD = PANEL;
const columnHeight = (areas) => `${((130 + 50 * Math.min(8, areas)) / 14).toFixed(2)}rem`;
const SCROLL = 'min-h-0 flex-1 overflow-y-auto [scrollbar-gutter:stable] [scrollbar-width:thin]';
const TITLE = 'flex items-center gap-2 truncate text-base font-bold text-slate-900 dark:text-ioc-text';
const MICRO = 'text-xs font-medium';

const KPI_TONE = {
  blue: { border: 'border-l-[#0284c7] dark:border-l-[#0284c7]', icon: 'bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300' },
  teal: { border: 'border-l-emerald-500 dark:border-l-emerald-500', icon: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300' },
  red: { border: 'border-l-rose-500 dark:border-l-rose-500', icon: 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300' },
  orange: { border: 'border-l-amber-500 dark:border-l-amber-500', icon: 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300' },
  green: { border: 'border-l-emerald-500 dark:border-l-emerald-500', icon: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300' },
};

const CAMERA_DOT = { online: 'bg-emerald-500', offline: 'bg-rose-500' };

const REASON_ICON = { chua_ro: UserSearch, khong_khop: UserX, thieu_ghi_nhan: ClipboardX, sai_khu_vuc: MapPinX, thieu_anh: ImageOff, khong_ro: EyeOff, thay_nguoi: Users, su_co: CameraOff };

const isOnline = (c) => c.status === 'online';

function useDashboard(db, centerId) {
  return useMemo(() => {
    const centers = indexBy(db.centers, 'id');
    const areaById = indexBy(db.areas, 'id');
    const attemptById = indexBy(db.attempts, 'id');
    const regs = indexBy(db.registrations, 'id');
    const people = indexBy(db.candidates, 'cccd');
    const examById = indexBy(db.exams, 'id');
    const dayOf = (a) => examById[a.examId].schedule[a.stage];
    const today = (a) => dayOf(a) === db.date;
    const inScope = (areaId) => !centerId || areaById[areaId]?.centerId === centerId;

    const cases = pendingCases(db).map((c) => {
      const attempt = attemptById[c.attemptId];
      const reg = regs[attempt.regId];
      const area = areaById[attempt.actualAreaId ?? attempt.areaId];
      return { ...c, sbd: reg.sbd, name: people[reg.cccd].name, area, center: centers[area?.centerId] };
    }).filter((c) => inScope(c.area?.id)).sort((a, b) => b.openedAt - a.openedAt);

    const attempts = db.attempts.filter((a) => today(a) && (!centerId || examById[a.examId].centerId === centerId));
    const areas = [...new Set(attempts.map((a) => a.areaId))].filter((id) => areaById[id]).map((id) => {
      const list = attempts.filter((a) => a.areaId === id);
      const cameras = db.cameras.filter((c) => c.areaId === id);
      return {
        area: areaById[id], center: centers[areaById[id].centerId], total: list.length,
        done: list.filter(isVerified).length, waiting: list.filter((a) => a.status === 'cho').length, review: cases.filter((c) => c.area?.id === id).length,
        online: cameras.filter(isOnline).length, cameras: cameras.length,
      };
    }).sort((a, b) => a.center.name.localeCompare(b.center.name, 'vi', { numeric: true }) || STAGE_ORDER.indexOf(a.area.stage) - STAGE_ORDER.indexOf(b.area.stage) || a.area.id.localeCompare(b.area.id));

    const open = db.exams.filter((e) => e.status !== 'hoan_thanh' && (!centerId || e.centerId === centerId));
    const undated = open.flatMap((exam) => stagesOf(exam).filter((stage) => !exam.schedule[stage]).map((stage) => ({ exam, stage, center: centers[exam.centerId] })));
    const openIds = new Set(open.map((e) => e.id));
    const noPhoto = [...new Map(db.registrations.filter((reg) => openIds.has(reg.examId) && !people[reg.cccd].photo).map((reg) => [reg.cccd, { reg, person: people[reg.cccd], exam: examById[reg.examId] }])).values()];

    const cameras = db.cameras.filter((c) => inScope(c.areaId));
    const broken = cameras.filter((c) => !isOnline(c)).map((c) => ({ ...c, area: areaById[c.areaId], center: centers[areaById[c.areaId]?.centerId] }))
      .sort((a, b) => (b.status === 'offline') - (a.status === 'offline'));
    return {
      centers: db.centers, centerName: centers[centerId]?.name, areas, cases, broken, undated, noPhoto,
      people: new Set(attempts.map((a) => regs[a.regId].cccd)).size,
      ...hourlyTurns(attempts, regs),
      cameraTotal: cameras.length, offline: broken.filter((c) => c.status === 'offline').length,
    };
  }, [db, centerId]);
}

function Kpi({ to, state, icon: Icon, tone, label, value, unit, alert, chart }) {
  const t = KPI_TONE[tone];
  return (
    <Link to={to} state={state} className={clsx(CARD, FOCUS, 'flex min-w-0 items-center gap-3 border-l-4 p-3 no-underline transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md sm:p-3.5', t.border)}>
      <span className={clsx('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', t.icon)}>
        <Icon size={18} aria-hidden />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="flex items-baseline gap-1.5">
          <span className={clsx('font-mono text-xl font-bold leading-none tracking-tight tabular-nums', alert ? 'text-rose-700 dark:text-rose-300' : 'text-slate-900 dark:text-ioc-text')}>{value}</span>
          {unit && <span className={clsx(MICRO, 'text-slate-500 dark:text-ioc-muted')}>{unit}</span>}
        </span>
        <span className={clsx(MICRO, 'mt-1 truncate text-slate-600 dark:text-slate-300')}>{label}</span>
      </span>
      {chart && <span className="pointer-events-none hidden h-8 w-16 shrink-0 2xl:block" aria-hidden>{chart}</span>}
    </Link>
  );
}

const ROW_HEIGHT = 'h-[3.57rem] xl:h-[var(--row)]';
const TD = 'h-[inherit] [tr:last-child>&]:border-b-0 border-b border-slate-100 px-2 py-0 first:pl-4 last:pr-4 text-sm tabular-nums text-slate-900 dark:border-ioc-border dark:text-ioc-text';
const TF = 'h-[2.86rem] whitespace-nowrap border-t border-slate-200 bg-slate-50/95 px-2 py-0 first:pl-4 last:pr-4 text-xs font-bold tabular-nums text-slate-900 dark:border-ioc-border dark:bg-ioc-panel2 dark:text-ioc-text';

const ZERO = '!text-slate-500 dark:!text-ioc-muted';

function CameraCount({ online, total }) {
  const allOk = total > 0 && online === total;
  const broken = total > 0 && online < total;
  return (
    <span className={clsx('inline-flex items-center gap-1.5 font-mono font-semibold', broken ? 'text-rose-700 dark:text-rose-300' : allOk ? 'text-emerald-700 dark:text-emerald-300' : 'text-slate-500 dark:text-ioc-muted')}>
      <span className={clsx('h-1.5 w-1.5 shrink-0 rounded-full', broken ? 'bg-rose-500' : allOk ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-600')} aria-hidden />
      <span>{online}/{total}</span>
    </span>
  );
}

function AreaRow({ row: { area, center, done, waiting, review, total, online, cameras }, to }) {
  const percent = Math.round((done / total) * 100);
  const Icon = KIND_ICON[area.kind] ?? MapPin;
  return (
    <tr className={clsx(ROW_HEIGHT, 'group relative transition-colors hover:bg-slate-50/90 dark:hover:bg-ioc-panel2')}>
      <td className={TD}>
        <div className="flex min-w-0 items-center gap-2.5">
          <span className={clsx('grid h-8 w-8 shrink-0 place-items-center rounded-lg max-sm:hidden', ICON_TONE[KIND_TONE[area.kind]] ?? ICON_TONE.sky)}>
            <Icon size={15} aria-hidden />
          </span>
          <div className="min-w-0">
            <Link to={to} title={area.name} className={clsx(FOCUS, "block truncate rounded-md font-semibold leading-5 text-slate-900 no-underline group-hover:text-sky-700 dark:text-ioc-text dark:group-hover:text-ioc-accent after:absolute after:inset-0 after:content-['']")}>{area.name}</Link>
            <p className={clsx(MICRO, 'truncate text-slate-500 dark:text-ioc-muted')}>{center.name} · {STAGES[area.stage]?.name}</p>
          </div>
        </div>
      </td>
      <td className={clsx(TD, 'font-semibold max-sm:hidden')}>{total}</td>
      <td className={clsx(TD, 'font-semibold')}>{done}</td>
      <td className={clsx(TD, 'max-md:hidden [@container(max-width:49.4rem)]:hidden', waiting > 0 ? 'font-semibold !text-amber-700 dark:!text-amber-300' : ZERO)}>{waiting}</td>
      <td className={clsx(TD, review > 0 ? 'font-bold !text-rose-700 dark:!text-rose-300' : ZERO)}>{review}</td>
      <td className={clsx(TD, 'whitespace-nowrap max-md:hidden')}><CameraCount online={online} total={cameras} /></td>
      <td className={clsx(TD, 'whitespace-nowrap')}>
        <div className="flex items-center gap-2.5">
          <span className="h-2 min-w-12 flex-1 overflow-hidden rounded-full border border-slate-200/70 bg-slate-100 p-px dark:border-slate-700 dark:bg-slate-800 max-sm:hidden" aria-hidden>
            <span className={clsx('block h-full rounded-full transition-[width] duration-500 motion-reduce:transition-none', percent >= 100 ? 'bg-emerald-500' : 'bg-[#0284c7]')} style={{ width: `${percent}%` }} />
          </span>
          <span className="w-9 shrink-0 text-right font-mono font-bold">{percent}%</span>
        </div>
      </td>
    </tr>
  );
}

function AreaProgress({ areas, centerId, centerName, today }) {
  const { from, to } = periodRange(today);
  const history = `${examPath('theo-doi-nhan-dien')}?tu=${from}&den=${to}`;
  const [picked, setPicked] = useState('');
  const centers = [...new Set(areas.map((a) => a.center))];
  const current = centers.length > 1 && centers.some((c) => c.id === picked) ? picked : '';
  const shown = areas.filter((a) => !current || a.center.id === current);
  const options = centers.map((c) => [c.id, c.name, `${areas.filter((a) => a.center === c).length} khu vực đang thi`]);
  const totals = shown.reduce((acc, r) => ({
    total: acc.total + r.total, done: acc.done + r.done, waiting: acc.waiting + r.waiting,
    review: acc.review + r.review, online: acc.online + r.online, cameras: acc.cameras + r.cameras,
  }), { total: 0, done: 0, waiting: 0, review: 0, online: 0, cameras: 0 });
  const totalPct = totals.total ? Math.round((totals.done / totals.total) * 100) : 0;
  return (
    <section className={clsx(CARD, 'flex h-full min-w-0 flex-col overflow-hidden xl:absolute xl:inset-0')} aria-labelledby="area-title">
      <header className="flex min-h-[3.71rem] shrink-0 flex-wrap items-center gap-x-3 gap-y-2 border-b border-slate-100 px-4 py-2.5 dark:border-ioc-border">
        <h2 id="area-title" className={clsx(TITLE, 'min-w-0 flex-[1_1_12rem]')}>
          <MapPin size={15} className="shrink-0 text-[#0284c7] dark:text-ioc-accent" aria-hidden />
          <span className="truncate">Tiến độ các khu vực đang thi</span>
        </h2>
        {centers.length > 1 && <SelectFilter hideLabel label="Lọc bảng theo cơ sở" value={current} onChange={setPicked} all="Tất cả cơ sở" options={options} className="w-full max-sm:order-last sm:w-[12.5rem]" />}
        {areas.length > 0 && <Action to={`${history}&co-so=${current || centerId}`} tone="softBrand">Xem tất cả</Action>}
      </header>
      <div className="flex min-h-0 flex-1 flex-col overflow-auto [scrollbar-width:thin] xl:[container-type:size]">
        {areas.length === 0 ? <Blank icon={CalendarDays} title={`${centerName ? `${centerName} không` : 'Không'} có phần thi nào hôm nay`} description={centerName ? 'Chọn cơ sở khác để xem khu vực đang thi.' : 'Lịch thi các ngày khác nằm ở màn Quản lý kỳ thi.'} /> : (
          <table className="w-full flex-1 border-separate border-spacing-0" style={{ '--row': `clamp(3.57rem, (100cqh - 5.5rem) / ${shown.length}, 8.5rem)` }} aria-labelledby="area-title">
            <thead className={clsx(TABLE_HEAD, 'max-sm:[&_tr_th]:!whitespace-normal [&_tr_th]:!px-2 [&_th]:!tracking-normal [&_tr_th:first-child]:!pl-4 [&_tr_th:last-child]:!pr-4 [&_th]:sticky [&_th]:top-0 [&_th]:z-10 [&_th]:!bg-[#f4f7fc] dark:[&_th]:!bg-ioc-panel2')}>
              <tr>
                <th scope="col" className="w-[26%]">Khu vực</th>
                <th scope="col" className="max-sm:hidden">Lượt thi</th>
                <th scope="col">Đã xác thực</th>
                <th scope="col" className="max-md:hidden [@container(max-width:49.4rem)]:hidden">Đang chờ</th>
                <th scope="col" className="whitespace-nowrap">Hậu kiểm</th>
                <th scope="col" className="whitespace-nowrap max-md:hidden">Camera</th>
                <th scope="col" className="sm:w-[26%]">Tiến độ</th>
              </tr>
            </thead>
            <tbody>{shown.map((row) => <AreaRow key={row.area.id} row={row} to={`${history}&khu-vuc=${row.area.id}`} />)}</tbody>
            <tbody aria-hidden><tr><td colSpan={7} className="p-0" /></tr></tbody>
            <tfoot className="sticky bottom-0 z-10">
              <tr>
                <td className={TF}>Tổng cộng <span className="ml-1 font-medium text-slate-500 dark:text-ioc-muted">({shown.length} khu vực)</span></td>
                <td className={clsx(TF, 'max-sm:hidden')}>{totals.total}</td>
                <td className={TF}>{totals.done}</td>
                <td className={clsx(TF, 'max-md:hidden [@container(max-width:49.4rem)]:hidden', totals.waiting > 0 && '!text-amber-700 dark:!text-amber-300')}>{totals.waiting}</td>
                <td className={clsx(TF, totals.review > 0 ? '!text-rose-700 dark:!text-rose-300' : 'text-slate-500 dark:text-ioc-muted')}>{totals.review}</td>
                <td className={clsx(TF, 'max-md:hidden')}><CameraCount online={totals.online} total={totals.cameras} /></td>
                <td className={TF}>
                  <div className="flex items-center gap-2.5">
                    <span className="h-2 min-w-12 flex-1 overflow-hidden rounded-full border border-slate-200/70 bg-slate-200/70 p-px dark:border-slate-700 dark:bg-slate-800 max-sm:hidden" aria-hidden>
                      <span className={clsx('block h-full rounded-full transition-[width] duration-500 motion-reduce:transition-none', totalPct >= 100 ? 'bg-emerald-500' : 'bg-[#0284c7]')} style={{ width: `${totalPct}%` }} />
                    </span>
                    <span className="w-9 shrink-0 text-right font-mono font-bold">{totalPct}%</span>
                  </div>
                </td>
              </tr>
            </tfoot>
          </table>
        )}
      </div>
    </section>
  );
}

function Task({ icon: Icon, tone, title, note, place, to, state, action, label }) {
  return (
    <li className="flex max-h-[8.5rem] min-h-[3.14rem] flex-1 items-center gap-2.5 rounded-xl px-2.5 py-1.5 transition-colors hover:bg-slate-50 dark:hover:bg-ioc-panel2">
      <span className={clsx('grid h-7 w-7 shrink-0 place-items-center rounded-lg', KPI_TONE[tone].icon)}><Icon size={14} aria-hidden /></span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-slate-900 dark:text-ioc-text" title={title}>{title}</p>
        <p className={clsx(MICRO, 'truncate text-slate-500 dark:text-ioc-muted')} title={`${note}, ${place}`}><span className={tone === 'red' ? 'text-rose-700 dark:text-rose-300' : 'text-amber-700 dark:text-amber-300'}>{note}</span>, {place}</p>
      </div>
      <Action to={to} state={state} aria-label={label} className="w-[5.7rem] !px-0">{action}</Action>
    </li>
  );
}

const Quiet = ({ icon: Icon = CircleCheck, children }) => <p className="flex h-full flex-col items-center justify-center gap-2 px-5 text-center text-xs font-medium text-slate-500 dark:text-ioc-muted"><Icon size={20} className="text-emerald-600 dark:text-emerald-300" aria-hidden />{children}</p>;

function TaskCard({ cases, undated, noPhoto, place, centerId }) {
  const [tab, setTab] = useState('review');
  const tabs = [['review', `Hậu kiểm (${cases.length})`], ['todo', `Thiếu lịch / ảnh (${undated.length + noPhoto.length})`]];
  const onKeyDown = (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    const next = tab === 'review' ? 'todo' : 'review';
    setTab(next);
    document.getElementById(`task-tab-${next}`).focus();
  };
  const empty = tab === 'review' ? !cases.length && 'Không có hồ sơ nào đang chờ.' : !undated.length && !noPhoto.length && 'Đã đủ lịch thi và ảnh nhận diện.';
  return (
    <section className={clsx(CARD, 'flex min-w-0 flex-[1_0_20.5rem] flex-col overflow-hidden')} aria-label="Việc cần làm ngay">
      <header className="flex min-h-[3.71rem] shrink-0 items-center justify-between gap-2 border-b border-slate-100 px-4 py-2.5 dark:border-ioc-border">
        <h2 className={TITLE}>
          <ClipboardCheck size={15} className="shrink-0 text-[#0284c7] dark:text-ioc-accent" aria-hidden />
          <span>Việc cần làm ngay</span>
        </h2>
        {tab === 'review' && <Action to={examPath('hau-kiem')} state={{ focus: { status: 'cho_xu_ly', centerId } }} tone="softBrand">Xem tất cả</Action>}
      </header>
      <Segments tabs="task" label="Nhóm việc" value={tab} options={tabs} onChange={setTab} onKeyDown={onKeyDown} className="mx-3.5 mb-1.5 mt-2.5 !flex shrink-0" />
      <div key={tab} id="task-panel" role="tabpanel" aria-labelledby={`task-tab-${tab}`} className={clsx(SCROLL, 'px-2 pb-2')}>
        {empty ? <Quiet>{empty}</Quiet> : (
          <ul className="m-0 flex min-h-full list-none flex-col p-0">
            {tab === 'review' ? cases.map((c) => (
              <Task key={c.id} icon={REASON_ICON[c.reason] ?? ClipboardCheck} tone="red" title={`${c.name}, SBD ${c.sbd}`} note={REASONS[c.reason]} place={place(c)} to={`${examPath('hau-kiem')}/${c.num}`} action="Hậu kiểm" label={`Hậu kiểm ${c.name}`} />
            )) : (
              <>
                {undated.map(({ exam, stage, center }) => (
                  <Task key={exam.id + stage} icon={CalendarX2} tone="orange" title={`${STAGES[stage].name}, ${exam.name.replace(/^Sát hạch /, '')}`} note="Chưa chọn ngày thi" place={center.name}
                    to={examPath('ky-thi')} state={{ focus: { status: exam.status, centerId: exam.centerId } }} action="Đặt ngày" label={`Đặt ngày thi ${STAGES[stage].name.toLowerCase()} của ${exam.name}`} />
                ))}
                {noPhoto.map(({ reg, person, exam }) => (
                  <Task key={person.id} icon={ImageOff} tone="orange" title={`${person.name}, SBD ${reg.sbd}`} note="Thiếu ảnh nhận diện" place={exam.name}
                    to={`${examPath('thi-sinh')}/${person.id}?ky=${exam.id}`} state={{ fromList: true, edit: true, backLabel: 'Dashboard' }} action="Thêm ảnh" label={`Thêm ảnh nhận diện cho ${person.name}`} />
                ))}
              </>
            )}
          </ul>
        )}
      </div>
    </section>
  );
}

function CameraHealth({ total, broken, offline, percent, place, centerId }) {
  const [hover, setHover] = useState(null);
  const counts = { online: total - broken.length, offline };
  const pill = total === 0
    ? { dot: 'bg-slate-400', cls: 'border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300', label: 'Chưa có dữ liệu' }
    : offline === 0
      ? { dot: 'bg-emerald-500', cls: 'border-emerald-200/80 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300', label: 'Hoạt động ổn định' }
      : { dot: 'bg-amber-500 animate-pulse', cls: 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-300', label: 'Cần kiểm tra' };

  return (
    <section className={clsx(CARD, 'flex min-w-0 flex-[0.5_0_auto] flex-col overflow-hidden')} aria-labelledby="camera-title">
      <header className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-100 px-4 py-2.5 dark:border-ioc-border">
        <h2 id="camera-title" className={TITLE}>
          <Activity size={15} className="shrink-0 text-[#0284c7] dark:text-ioc-accent" aria-hidden />
          <span className="truncate">Sức khỏe hệ thống (Camera)</span>
        </h2>
        <div className="flex shrink-0 items-center gap-2">
          <span className={clsx('hidden items-center gap-1.5 rounded-md border px-2 py-0.5 text-[0.625rem] font-bold uppercase tracking-wide 2xl:inline-flex', pill.cls)}>
            <span className={clsx('h-1.5 w-1.5 rounded-full', pill.dot)} aria-hidden />
            {pill.label}
          </span>
          <Action to={examPath('thiet-bi-camera')} state={{ focus: { centerId } }} tone="softBrand">Quản lý</Action>
        </div>
      </header>
      <div className="flex flex-1 flex-col sm:flex-row">
        <div className="flex shrink-0 flex-col items-center justify-center px-3 py-3 sm:w-[11.25rem]">
          <CameraDonut counts={counts} percent={percent} hover={hover} onHover={setHover} />
          <ul className="mt-1 flex flex-col gap-1 text-2xs font-medium tabular-nums text-slate-600 dark:text-ioc-muted">
            {Object.entries(counts).map(([key, n]) => (
              <li key={key}>
                <button type="button" onMouseEnter={() => n > 0 && setHover(key)} onMouseLeave={() => setHover(null)}
                  className={clsx('flex cursor-pointer items-center gap-1.5 rounded-md px-1.5 py-0.5 transition-colors', hover === key ? 'bg-slate-100 dark:bg-slate-800' : 'hover:bg-slate-100/70 dark:hover:bg-slate-800/70')}>
                  <span className={clsx('h-1.5 w-1.5 shrink-0 rounded-full', CAMERA_DOT[key])} aria-hidden />
                  <span>{CAMERA_STATUS[key]}:</span>
                  <strong className="font-mono font-bold text-slate-900 dark:text-ioc-text">{n}</strong>
                </button>
              </li>
            ))}
          </ul>
        </div>
        <div className="relative min-w-0 flex-1 border-t border-slate-100 dark:border-ioc-border sm:border-l sm:border-t-0">
          <div className="flex max-h-[18.57rem] min-h-[6.86rem] flex-col overflow-y-auto px-3.5 py-2 [scrollbar-width:thin] sm:absolute sm:inset-0 sm:max-h-none">
            {!broken.length ? <Quiet icon={total ? CircleCheck : Camera}>{total ? 'Tất cả camera đang hoạt động.' : 'Cơ sở này chưa có camera.'}</Quiet> : (
              <ul className="my-auto list-none divide-y divide-slate-100 p-0 dark:divide-ioc-border" aria-label="Camera cần kiểm tra">
                {broken.map((c) => (
                  <li key={c.id} className="flex min-w-0 items-center justify-between gap-2 py-2.5">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-slate-900 dark:text-ioc-text" title={`${c.id}, ${c.name}`}><span className="mr-1.5 font-mono font-bold">{c.id}</span>{c.name}</p>
                      <p className="mt-0.5 truncate text-2xs font-medium text-slate-500 dark:text-ioc-muted" title={place(c)}>{place(c)}</p>
                    </div>
                    <Pill tone={CAMERA_TONE[c.status]} className="shrink-0 !px-2 !py-0.5 !text-2xs !leading-4">{CAMERA_STATUS[c.status]}</Pill>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export default function Dashboard() {
  const [centerId, setCenterId] = useState('');
  const db = useExamData();
  const { user } = useAuth();
  const name = userName(user);
  const today = periodAt('day', db.date);
  const { from } = periodRange(today);
  const now = new Date().toTimeString().slice(0, 5);
  const d = useDashboard(db, centerId);
  const place = (x) => (x.area ? `${x.center.name}, ${x.area.name.toLowerCase()}` : 'Chưa gán khu vực');
  const online = d.cameraTotal - d.broken.length;
  const percent = d.cameraTotal ? Math.round((online * 100) / d.cameraTotal) : 0;

  return (
    <div className={clsx(FILL, 'w-full gap-3')}>
      <header className="flex flex-col items-start justify-between gap-2.5 rounded-2xl border border-slate-200/80 bg-white px-4 py-2.5 shadow-xs dark:border-ioc-border dark:bg-ioc-panel sm:px-5 sm:py-3 xl:flex-row xl:items-center">
        <div className="flex min-w-0 max-w-full items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-ioc-accent">
            <LayoutDashboard size={16} aria-hidden />
          </span>
          <div className="min-w-0">
            <h1 className="m-0 truncate text-lg font-bold tracking-tight text-slate-900 dark:text-ioc-text">{name ? `Xin chào, ${name}` : 'Tổng quan sát hạch'}</h1>
            <p className={clsx(MICRO, 'm-0 truncate text-slate-500 dark:text-ioc-muted')}>Giám sát kỳ thi sát hạch &amp; xác thực thí sinh theo thời gian thực</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-stretch xl:self-auto xl:justify-end">
          <div className="inline-flex items-center gap-1.5">
            <Building2 size={15} className="hidden text-[#0284c7] sm:block dark:text-ioc-accent" aria-hidden />
            <SelectFilter hideLabel label="Cơ sở" value={centerId} onChange={setCenterId} all="Tất cả cơ sở" options={d.centers.map((c) => [c.id, c.name])} className="w-[12.5rem]" />
          </div>
          <div className="contents"><NowPill /></div>
          <RefreshButton />
        </div>
      </header>

      <div className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2 lg:grid-cols-4">
        <Kpi to={examPath('thi-sinh')} state={{ focus: { centerId, period: today } }} icon={Users} tone="blue" label="Đang thi hôm nay" value={d.people} unit="thí sinh" chart={<Sparkline values={d.arrived} />} />
        <Kpi to={`${examPath('theo-doi-nhan-dien')}?co-so=${centerId}&tu=${from}&den=${db.date}T${now}`} icon={ShieldCheck} tone="teal" label="Tỷ lệ xác thực đạt" value={d.checked ? `${Math.round((d.valid * 100) / d.checked)}%` : 'Chưa có'} />
        <Kpi to={examPath('hau-kiem')} state={{ focus: { status: 'cho_xu_ly', centerId } }} icon={ClipboardCheck} tone="red" label="Cần hậu kiểm" value={d.cases.length} unit="hồ sơ" alert={d.cases.length > 0} />
        <Kpi to={examPath('thiet-bi-camera')} state={{ focus: { centerId } }} icon={Camera} tone="green" label="Camera trực tuyến" value={`${online}/${d.cameraTotal}`} unit={`${percent}%`} />
      </div>

      <div className="grid flex-[1_0_auto] gap-3 max-xl:grid-rows-[auto_1fr] xl:grid-cols-[minmax(0,8fr)_minmax(0,5fr)]">
        <div className="relative min-w-0" style={{ minHeight: columnHeight(d.areas.length) }}>
          <AreaProgress areas={d.areas} centerId={centerId} centerName={d.centerName} today={today} />
        </div>
        <div className="flex min-w-0 flex-col gap-3">
          <TaskCard cases={d.cases} undated={d.undated} noPhoto={d.noPhoto} place={place} centerId={centerId} />
          <CameraHealth total={d.cameraTotal} broken={d.broken} offline={d.offline} percent={percent} place={place} centerId={centerId} />
        </div>
      </div>
    </div>
  );
}
