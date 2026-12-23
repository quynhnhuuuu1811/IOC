import { Fragment, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import clsx from 'clsx';
import { CalendarDays, Camera, ClipboardCheck, TriangleAlert, Users } from 'lucide-react';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageHeader } from '@/components/ui/PageHeader';
import { useAuth } from '@/lib/auth';
import { userName } from '../components/HeaderTools';
import { NowPill, RefreshButton } from '../components/NowPill';
import { CAMERA_TONE, FOCUS, PANEL, Pill, SELECT } from '../components/parts';
import { Select } from '../components/Select';
import { CAMERA_STATUS, REASONS, STAGES, STAGE_ORDER } from '../data/mockData';
import { indexBy, isVerified, pendingCases, runningExams, useExamData } from '../data/examStore';
import { periodAt, periodRange } from '../data/period';
import { examPath } from '../examNavigation';

const MAX_CASES = 4;
const SHOW_ALL = { all: true }; // màn được mở bỏ hết bộ lọc đang giữ
const CARD = clsx(PANEL, 'shadow-sm');

// Màu nhận diện của từng thẻ số liệu: vạch bên trái và ô biểu tượng
const KPI_TONE = {
  blue: { line: 'border-l-[#1677ff]', icon: 'bg-[#1677ff]/10 text-[#1677ff]' },
  indigo: { line: 'border-l-[#6366f1]', icon: 'bg-[#6366f1]/10 text-[#6366f1] dark:text-indigo-300' },
  red: { line: 'border-l-[#ef4444]', icon: 'bg-[#ef4444]/10 text-[#ef4444]' },
  green: { line: 'border-l-[#10b981]', icon: 'bg-[#10b981]/10 text-[#059669] dark:text-emerald-300' },
};
const CAMERA_BAR = { online: 'bg-[#10b981]', offline: 'bg-[#ef4444]', bao_tri: 'bg-[#f59e0b]' };

const AREA_STATUS = {
  dang_thi: { label: 'Đang thi', tone: 'brand' },
  hoan_tat: { label: 'Hoàn tất', tone: 'success' },
  gian_doan: { label: 'Gián đoạn', tone: 'danger' },
  chua_bat_dau: { label: 'Chưa bắt đầu', tone: 'neutral' },
};

const isOnline = (c) => c.status === 'online';

function areaStatus({ done, total, online }) {
  if (done === total) return 'hoan_tat';
  if (online === 0) return 'gian_doan';
  return done === 0 ? 'chua_bat_dau' : 'dang_thi';
}

/** Số liệu các bài thi có lịch hôm nay, của một cơ sở hoặc tất cả nếu centerId rỗng */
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

    // Khu vực của hồ sơ là nơi camera ghi nhận, giống nhau ở thẻ KPI, bảng và danh sách
    const cases = pendingCases(db).filter((c) => today(attemptById[c.attemptId])).map((c) => {
      const attempt = attemptById[c.attemptId];
      const reg = regs[attempt.regId];
      const area = areaById[attempt.actualAreaId ?? attempt.areaId];
      return { ...c, sbd: reg.sbd, name: people[reg.cccd].name, area, center: centers[area?.centerId] };
    }).filter((c) => inScope(c.area?.id)).sort((a, b) => b.openedAt - a.openedAt);

    const exams = runningExams(db).filter((e) => !centerId || e.centerId === centerId);
    const attempts = db.attempts.filter((a) => today(a) && (!centerId || examById[a.examId].centerId === centerId));
    const areas = [...new Set(attempts.map((a) => a.areaId))].filter((id) => areaById[id]).map((id) => {
      const list = attempts.filter((a) => a.areaId === id);
      const cameras = db.cameras.filter((c) => c.areaId === id);
      const row = {
        area: areaById[id], center: centers[areaById[id].centerId], done: list.filter(isVerified).length, total: list.length,
        cases: cases.filter((c) => c.area?.id === id).length, online: cameras.filter(isOnline).length, cameras: cameras.length,
      };
      return { ...row, status: areaStatus(row) };
    }).sort((a, b) => a.center.name.localeCompare(b.center.name, 'vi', { numeric: true }) || STAGE_ORDER.indexOf(a.area.stage) - STAGE_ORDER.indexOf(b.area.stage) || a.area.id.localeCompare(b.area.id));

    const cameras = db.cameras.filter((c) => inScope(c.areaId));
    const broken = cameras.filter((c) => !isOnline(c)).map((c) => ({ ...c, area: areaById[c.areaId], center: centers[areaById[c.areaId]?.centerId] }))
      .sort((a, b) => (b.status === 'offline') - (a.status === 'offline')); // mất kết nối cần xem trước
    return {
      centers: db.centers, centerName: centers[centerId]?.name, areas, cases, broken, examCount: exams.length,
      people: new Set(attempts.map((a) => regs[a.regId].cccd)).size,
      done: attempts.filter(isVerified).length, total: attempts.length,
      cameraTotal: cameras.length, offline: broken.filter((c) => c.status === 'offline').length,
    };
  }, [db, centerId]);
}

/** focus: bộ lọc gắn sẵn ở màn được mở, để danh sách khớp với con số trên thẻ */
function Kpi({ to, focus, icon: Icon, tone, label, value, unit, alert, children }) {
  return (
    <Link to={examPath(to)} state={{ focus }} className={clsx(CARD, FOCUS, 'flex flex-col !border-l-4 p-5 transition-shadow hover:shadow-md', KPI_TONE[tone].line)}>
      <span className="flex items-center justify-between gap-3 text-[14px] font-medium text-ink-soft">
        {label}<span className={clsx('grid h-10 w-10 shrink-0 place-items-center rounded-lg', KPI_TONE[tone].icon)}><Icon size={20} aria-hidden /></span>
      </span>
      <span className="mt-2 flex items-baseline gap-2">
        <span className={clsx('text-[30px] font-semibold leading-none tabular-nums', alert ? 'text-ioc-danger' : 'text-ink')}>{value}</span>
        <span className="text-[14px] text-ink-soft">{unit}</span>
      </span>
      <span className="mt-3 flex min-h-[20px] items-center text-[13px] text-ink-soft">{children}</span>
    </Link>
  );
}

const TH = 'whitespace-nowrap px-2.5 py-3 font-medium first:pl-5 last:pr-5';
const TD = 'px-2.5 py-3.5 first:pl-5 last:pr-5';

/** Từ 80% xanh lá, dưới 50% cam, ở giữa xanh dương */
function Progress({ done, total }) {
  const percent = total ? (done / total) * 100 : 0;
  return (
    <span className="flex items-center gap-2.5">
      <span className="block h-2 w-20 overflow-hidden rounded-full bg-line max-sm:hidden 2xl:w-32" aria-hidden>
        <span className={clsx('block h-full rounded-full', percent >= 80 ? 'bg-[#10b981]' : percent < 50 ? 'bg-[#fb923c]' : 'bg-[#1677ff]')} style={{ width: `${percent}%` }} />
      </span>
      <span className="tabular-nums text-ink">{done}/{total}</span>
    </span>
  );
}
const COUNT = 'inline-flex h-6 min-w-[24px] items-center justify-center rounded-full px-2 text-[13px] font-semibold tabular-nums';
const COUNT_TONE = { ok: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300', warn: 'bg-amber-50 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300', bad: 'bg-red-50 text-red-700 dark:bg-red-900/40 dark:text-red-300' };

/** today: khoảng ngày hôm nay, gắn vào liên kết sang Lịch sử nhận diện */
function AreaTable({ areas, centerName, today }) {
  const navigate = useNavigate();
  const { from, to } = periodRange(today);
  const groups = [...new Set(areas.map((a) => a.center))].map((center) => ({ center, rows: areas.filter((a) => a.center === center) }));
  return (
    <section className={clsx(CARD, 'min-w-0 overflow-hidden')} aria-labelledby="area-title">
      <h2 id="area-title" className="px-5 py-4 text-[15px] font-semibold text-ink">Tình hình các khu vực đang thi</h2>
      {areas.length === 0 ? (
        <EmptyState icon={CalendarDays} title={`${centerName ? `${centerName} không` : 'Không'} có bài thi nào hôm nay`} description={centerName ? 'Chọn cơ sở khác để xem khu vực đang thi.' : 'Lịch thi các ngày khác nằm ở màn Quản lý kỳ thi.'} />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[14px]">
            <thead className="border-y border-line text-[13px] text-ink-soft">
              <tr>
                <th scope="col" className={TH}>Khu vực</th>
                <th scope="col" className={clsx(TH, 'max-sm:hidden')}>Bài thi</th>
                <th scope="col" className={TH}>Tiến độ</th>
                <th scope="col" className={clsx(TH, 'text-center')}>Cần hậu kiểm</th>
                <th scope="col" className={clsx(TH, 'text-center max-sm:hidden')}>Camera</th>
                <th scope="col" className={clsx(TH, 'max-sm:hidden')}>Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {groups.map(({ center, rows }) => (
                <Fragment key={center.id}>
                  <tr className="bg-[#eef3f8] dark:bg-slate-800/60"><th scope="rowgroup" colSpan={6} className="px-5 py-2 text-[13px] font-semibold text-ink">{center.name}</th></tr>
                  {rows.map((a) => {
                    const target = `${examPath('theo-doi-nhan-dien')}?khu-vuc=${a.area.id}&tu=${from}&den=${to}`;
                    return (
                      <tr key={a.area.id} onClick={(e) => { if (!e.target.closest('a')) navigate(target); }} className="cursor-pointer transition-colors hover:bg-brand/5">
                        <th scope="row" className={clsx(TD, 'font-medium text-ink')}>
                          <Link to={target} aria-label={`${a.area.name}, ${a.center.name}, xem lịch sử nhận diện`} className={clsx(FOCUS, 'rounded hover:text-brand-primary dark:hover:text-ioc-accent')}>{a.area.name}</Link>
                        </th>
                        <td className={clsx(TD, 'whitespace-nowrap text-ink-soft max-sm:hidden')}>{STAGES[a.area.stage].name}</td>
                        <td className={TD}>
                          <Progress done={a.done} total={a.total} />
                        </td>
                        <td className={clsx(TD, 'text-center')}>{a.cases > 0 ? <span className={clsx(COUNT, COUNT_TONE.bad)}>{a.cases}</span> : <span className="text-ink-soft">0</span>}</td>
                        <td className={clsx(TD, 'text-center max-sm:hidden')}><span title={`${a.online} trên ${a.cameras} camera trực tuyến`} className={clsx(COUNT, COUNT_TONE[a.online === 0 ? 'bad' : a.online < a.cameras ? 'warn' : 'ok'])}>{a.online}/{a.cameras}</span></td>
                        <td className={clsx(TD, 'max-sm:hidden')}><Pill tone={AREA_STATUS[a.status].tone}>{AREA_STATUS[a.status].label}</Pill></td>
                      </tr>
                    );
                  })}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function SideCard({ title, count, to, linkLabel, children }) {
  return (
    <section className={CARD}>
      <header className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
        <h2 className="flex items-center gap-2 text-[15px] font-semibold text-ink">{title}{count > 0 && <span className="inline-flex h-[22px] min-w-[22px] items-center justify-center rounded-full bg-[#dc2626] px-1.5 text-[12px] font-semibold tabular-nums text-white">{count}</span>}</h2>
        <Link to={examPath(to)} state={SHOW_ALL} className={clsx(FOCUS, 'shrink-0 rounded text-[13px] font-medium text-brand-primary hover:underline dark:text-ioc-accent')}>{linkLabel}</Link>
      </header>
      {children}
    </section>
  );
}

/** Vòng tròn tỷ lệ camera đang hoạt động */
function Donut({ percent }) {
  const radius = 42;
  const round = 2 * Math.PI * radius;
  return (
    <div className="relative h-[116px] w-[116px] shrink-0">
      <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90" aria-hidden>
        <circle cx="50" cy="50" r={radius} fill="none" strokeWidth="10" className="stroke-line" />
        <circle cx="50" cy="50" r={radius} fill="none" strokeWidth="10" strokeLinecap="round" stroke="#10b981" strokeDasharray={`${(round * percent) / 100} ${round}`} className={clsx(!percent && 'hidden')} />
      </svg>
      <p className="absolute inset-0 flex flex-col items-center justify-center"><span className="text-[23px] font-semibold leading-none tabular-nums text-ink">{percent}%</span><span className="mt-1 text-[12px] text-ink-soft">Hoạt động</span></p>
    </div>
  );
}

function CameraHealth({ total, broken, offline, place }) {
  const counts = { online: total - broken.length, offline, bao_tri: broken.length - offline };
  return (
    <SideCard title="Sức khỏe hệ thống (Camera)" to="thiet-bi-camera" linkLabel="Quản lý camera">
      {total === 0 ? <Quiet>Cơ sở này chưa có camera.</Quiet> : (
        <>
          <div className="flex items-center gap-5 px-5 py-4">
            <Donut percent={Math.round((counts.online * 100) / total)} />
            <dl className="min-w-0 flex-1 space-y-3">
              {Object.entries(counts).map(([key, n]) => (
                <div key={key}>
                  <div className="flex justify-between gap-2 text-[13px]"><dt className="text-ink-soft">{CAMERA_STATUS[key]}</dt><dd className="font-semibold tabular-nums text-ink">{n}</dd></div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-line" aria-hidden><div className={clsx('h-full rounded-full', CAMERA_BAR[key])} style={{ width: `${(n * 100) / total}%` }} /></div>
                </div>
              ))}
            </dl>
          </div>
          {offline > 0 && <p className="mx-5 mb-4 flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-[13px] font-medium text-red-700 dark:bg-red-900/40 dark:text-red-200"><TriangleAlert size={16} className="shrink-0" aria-hidden />{offline} camera mất kết nối, cần kiểm tra</p>}
          {broken.length > 0 && (
            <ul className="divide-y divide-line border-t border-line" aria-label="Camera cần kiểm tra">
              {broken.map((c) => (
                <li key={c.id} className="flex items-center justify-between gap-3 px-5 py-2.5">
                  <p className="min-w-0 text-[13px] text-ink-soft"><span className="mr-2 text-[14px] font-semibold text-ink">{c.id}</span>{place(c)}</p>
                  <Pill tone={CAMERA_TONE[c.status]}>{CAMERA_STATUS[c.status]}</Pill>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </SideCard>
  );
}

const Quiet = ({ children }) => <p className="px-5 py-6 text-[14px] text-ink-soft">{children}</p>;

export default function Dashboard() {
  const [centerId, setCenterId] = useState('');
  const db = useExamData();
  const { user } = useAuth();
  const name = userName(user);
  const today = periodAt('day', db.date);
  const d = useDashboard(db, centerId);
  const place = (x) => (x.area ? `${x.center.name}, ${x.area.name.toLowerCase()}` : 'Chưa gán khu vực');
  const maintenance = d.broken.length - d.offline;
  const cameraNote = [d.offline > 0 && `${d.offline} mất kết nối`, maintenance > 0 && `${maintenance} bảo trì`].filter(Boolean).join(', ');

  return (
    <>
      <div className="fixed inset-0 bg-[#f5f7fa] dark:hidden" aria-hidden />
      <div className="relative">
        <PageHeader title={name ? `Xin chào, ${name}` : 'Xin chào'} actions={(
          <>
            <Select aria-label="Cơ sở" value={centerId} onChange={setCenterId} placeholder="Tất cả cơ sở" options={d.centers.map((c) => [c.id, c.name])} className={clsx(SELECT, '!h-10 min-w-[160px]')} />
            <NowPill />
            <RefreshButton />
          </>
        )} />

        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          <Kpi to="thi-sinh" focus={{ centerId, period: today }} icon={Users} tone="blue" label="Thí sinh đang thi hôm nay" value={d.people} unit="thí sinh">{d.done} lượt xác thực hôm nay</Kpi>
          <Kpi to="ky-thi" focus={{ status: 'dang_dien_ra', centerId }} icon={CalendarDays} tone="indigo" label="Kỳ thi đang diễn ra" value={d.examCount} unit="kỳ thi">{d.areas.length} khu vực đang thi</Kpi>
          <Kpi to="hau-kiem" focus={{ status: 'cho_xu_ly', centerId, ...periodRange(today) }} icon={ClipboardCheck} tone="red" label="Cần hậu kiểm" value={d.cases.length} unit="hồ sơ" alert={d.cases.length > 0}>{d.cases.length ? 'Đang chờ xử lý' : 'Không có hồ sơ chờ'}</Kpi>
          <Kpi to="thiet-bi-camera" focus={{ centerId }} icon={Camera} tone="green" label="Thiết bị camera" value={`${d.cameraTotal - d.broken.length}/${d.cameraTotal}`} unit="trực tuyến">{cameraNote || 'Tất cả đang hoạt động'}</Kpi>
        </div>

        <div className="mt-6 grid items-start gap-5 xl:grid-cols-[minmax(0,68fr)_minmax(0,32fr)]">
          <AreaTable areas={d.areas} centerName={d.centerName} today={today} />

          <div className="flex min-w-0 flex-col gap-5">
            <CameraHealth total={d.cameraTotal} broken={d.broken} offline={d.offline} place={place} />
            <SideCard title="Hồ sơ hậu kiểm mới" count={d.cases.length} to="hau-kiem" linkLabel="Xem tất cả">
              {d.cases.length === 0 ? <Quiet>Không có hồ sơ nào đang chờ.</Quiet> : (
                <ul className="divide-y divide-line">
                  {d.cases.slice(0, MAX_CASES).map((c) => (
                    <li key={c.id} className="flex items-center gap-3 px-5 py-3.5">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[14px] font-semibold text-ink">{c.name}, SBD {c.sbd}</p>
                        <p className="mt-0.5 text-[13px] font-medium text-ioc-danger">{REASONS[c.reason]}</p>
                        <p className="mt-0.5 truncate text-[13px] text-ink-soft">{place(c)}</p>
                      </div>
                      <Link to={`${examPath('hau-kiem')}/${c.num}`} aria-label={`Hậu kiểm ${c.name}`} className={clsx(FOCUS, 'inline-flex h-9 shrink-0 items-center rounded-lg border border-line px-3 text-[13px] font-medium text-brand-primary transition-colors hover:border-brand hover:bg-brand/5 dark:text-ioc-accent')}>Hậu kiểm</Link>
                    </li>
                  ))}
                </ul>
              )}
            </SideCard>
          </div>
        </div>
      </div>
    </>
  );
}
