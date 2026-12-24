import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import clsx from 'clsx';
import { CalendarDays, CalendarX2, Camera, CameraOff, CircleCheck, ClipboardCheck, ClipboardX, EyeOff, ImageOff, MapPin, MapPinX, ShieldCheck, UserSearch, UserX, Users } from 'lucide-react';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageHeader } from '@/components/ui/PageHeader';
import { useAuth } from '@/lib/auth';
import { userName } from '../components/HeaderTools';
import { CameraDonut, Sparkline } from '../components/DashboardCharts';
import { NowPill, RefreshButton } from '../components/NowPill';
import { CAMERA_TONE, FOCUS, Pill, SELECT } from '../components/parts';
import { Select } from '../components/Select';
import { CAMERA_STATUS, REASONS, STAGES, STAGE_ORDER, stagesOf } from '../data/mockData';
import { indexBy, isVerified, pendingCases, useExamData } from '../data/examStore';
import { hourlyTurns } from '../data/hourly';
import { periodAt, periodRange } from '../data/period';
import { examPath } from '../examNavigation';

// Thẻ trắng nổi nhẹ trên nền xám xanh, không kẻ viền. Chiều cao cố định, nội dung dài thì cuộn bên trong, nên lọc hay đổi tab trang không xê dịch.
const CARD = 'rounded-2xl bg-bg-card shadow-[0_1px_2px_rgba(15,42,80,0.04),0_6px_20px_-8px_rgba(15,42,80,0.10)] dark:border dark:border-line dark:shadow-none';
const SCROLL = 'min-h-0 flex-1 overflow-y-auto [scrollbar-gutter:stable] [scrollbar-width:thin]';
const TITLE = 'truncate text-[15px] font-semibold text-ink';

// Màu nhận diện của từng thẻ số liệu: vạch bên trái và ô biểu tượng
const KPI_TONE = {
  blue: { line: 'bg-[#2563eb]', icon: 'bg-[#2563eb]/10 text-[#2563eb] dark:text-blue-300' },
  teal: { line: 'bg-[#14b8a6]', icon: 'bg-[#14b8a6]/10 text-[#0f766e] dark:text-teal-300' },
  red: { line: 'bg-[#ef4444]', icon: 'bg-[#ef4444]/10 text-[#dc2626] dark:text-red-300' },
  orange: { line: 'bg-[#f59e0b]', icon: 'bg-[#f59e0b]/10 text-[#d97706] dark:text-amber-300' },
  green: { line: 'bg-[#22c55e]', icon: 'bg-[#22c55e]/10 text-[#15803d] dark:text-green-300' },
};

const CAMERA_DOT = { online: 'bg-[#22c55e]', offline: 'bg-[#ef4444]', bao_tri: 'bg-[#f59e0b]' };

// Mỗi lý do hậu kiểm một biểu tượng, khóa trùng với REASONS
const REASON_ICON = { chua_ro: UserSearch, khong_khop: UserX, thieu_ghi_nhan: ClipboardX, sai_khu_vuc: MapPinX, thieu_anh: ImageOff, khong_ro: EyeOff, thay_nguoi: Users, su_co: CameraOff };

const isOnline = (c) => c.status === 'online';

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

    // Việc cần hoàn thiện: bài thi chưa đặt ngày và thí sinh thiếu ảnh, chỉ xét các kỳ chưa kết thúc
    const open = db.exams.filter((e) => e.status !== 'hoan_thanh' && (!centerId || e.centerId === centerId));
    const undated = open.flatMap((exam) => stagesOf(exam).filter((stage) => !exam.schedule[stage]).map((stage) => ({ exam, stage, center: centers[exam.centerId] })));
    const openIds = new Set(open.map((e) => e.id));
    const noPhoto = [...new Map(db.registrations.filter((reg) => openIds.has(reg.examId) && !people[reg.cccd].photo).map((reg) => [reg.cccd, { reg, person: people[reg.cccd], exam: examById[reg.examId] }])).values()];

    const cameras = db.cameras.filter((c) => inScope(c.areaId));
    const broken = cameras.filter((c) => !isOnline(c)).map((c) => ({ ...c, area: areaById[c.areaId], center: centers[areaById[c.areaId]?.centerId] }))
      .sort((a, b) => (b.status === 'offline') - (a.status === 'offline')); // mất kết nối cần xem trước
    return {
      centers: db.centers, centerName: centers[centerId]?.name, areas, cases, broken, undated, noPhoto,
      people: new Set(attempts.map((a) => regs[a.regId].cccd)).size,
      ...hourlyTurns(attempts, regs),
      cameraTotal: cameras.length, offline: broken.filter((c) => c.status === 'offline').length,
    };
  }, [db, centerId]);
}

/** Mở màn khác kèm bộ lọc gắn sẵn (to, state) để danh sách khớp với thẻ. chart: đường cong nhỏ ở góc dưới. */
function Kpi({ to, state, icon: Icon, tone, label, value, unit, alert, chart, children }) {
  return (
    <Link to={to} state={state} className={clsx(CARD, FOCUS, 'relative flex h-[132px] min-w-0 flex-col px-6 py-4 transition-shadow hover:shadow-md')}>
      <span className={clsx('absolute bottom-6 left-0 top-6 w-[3px] rounded-r-full', KPI_TONE[tone].line)} aria-hidden />
      <span className="flex items-center justify-between gap-3 text-[14px] font-medium text-ink-soft">
        <span className="truncate">{label}</span><span className={clsx('grid h-10 w-10 shrink-0 place-items-center rounded-xl', KPI_TONE[tone].icon)}><Icon size={20} aria-hidden /></span>
      </span>
      <span className="flex items-baseline gap-2">
        <span className={clsx('text-[32px] font-semibold leading-none tracking-tight', alert ? 'text-ioc-danger' : 'text-ink')}>{value}</span>
        <span className="text-[14px] text-ink-soft">{unit}</span>
      </span>
      <span className="mt-auto truncate text-[13px] text-ink-soft">{children}</span>
      {chart && <span className="pointer-events-none absolute bottom-4 right-5 h-9 w-[88px] xl:max-[1439px]:hidden" aria-hidden>{chart}</span>}
    </Link>
  );
}

// Dấu ! để thắng kiểu thead th chung của ứng dụng (chữ hoa, có lề trái)
const TH = 'sticky top-0 z-10 h-9 whitespace-nowrap !border-0 !bg-bg-card !py-0 !pl-0 !pr-3 text-left !text-[12.5px] !font-medium !normal-case !tracking-normal !text-ink-soft';
const TD = 'h-[68px] border-t border-line/70 !py-0 !pl-0 pr-3 text-[14px] tabular-nums text-ink';

/** Một khu vực đang thi. Bấm chỗ nào trên dòng cũng mở chi tiết. */
function AreaRow({ row: { area, center, done, waiting, review, total }, to }) {
  const percent = Math.round((done / total) * 100);
  return (
    <tr title={`${waiting} lượt đang chờ`} className="group relative transition-colors hover:bg-[#f4f7fb] dark:hover:bg-bg-muted">
      <td className={TD}>
        <div className="flex items-center gap-2.5">
          <MapPin size={20} className="shrink-0 max-sm:hidden fill-[#2563eb] text-[#2563eb] [&_circle]:fill-white [&_circle]:stroke-white" aria-hidden />
          <div className="min-w-0">
            <Link to={to} title={area.name} className={clsx(FOCUS, "block rounded font-medium leading-5 sm:truncate after:absolute after:inset-0 after:content-['']")}>{area.name}</Link>
            <p className="truncate text-[12.5px] leading-[18px] text-ink-soft">{center.name}</p>
          </div>
        </div>
      </td>
      <td className={clsx(TD, 'max-sm:hidden')}>{total}</td>
      <td className={TD}>{done}</td>
      <td className={clsx(TD, review > 0 && 'font-semibold !text-ioc-danger')}>{review}</td>
      <td className={clsx(TD, '!pr-0')}>
        <div className="flex items-center gap-3">
          <span className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-[#e3eaf3] dark:bg-line max-sm:hidden" aria-hidden>
            <span className={clsx('block h-full rounded-full transition-[width] duration-500 motion-reduce:transition-none', percent >= 80 ? 'bg-[#22b573]' : 'bg-[#3b82f6]')} style={{ width: `${percent}%` }} />
          </span>
          <span className="w-10 shrink-0 text-right">{percent}%</span>
        </div>
      </td>
    </tr>
  );
}

/** Bảng tiến độ từng khu vực, xếp theo cơ sở, có ô lọc theo cơ sở khi trang đang xem tất cả. today: khoảng ngày hôm nay, gắn vào liên kết sang Lịch sử nhận diện */
function AreaProgress({ areas, centerId, centerName, today }) {
  const { from, to } = periodRange(today);
  const history = `${examPath('theo-doi-nhan-dien')}?tu=${from}&den=${to}`;
  const [picked, setPicked] = useState('');
  const centers = [...new Set(areas.map((a) => a.center))];
  const current = centers.length > 1 && centers.some((c) => c.id === picked) ? picked : ''; // cơ sở đang chọn không còn khu vực nào thì về Tất cả
  const shown = areas.filter((a) => !current || a.center.id === current);
  const options = centers.map((c) => [c.id, c.name, `${areas.filter((a) => a.center === c).length} khu vực đang thi`]);
  return (
    <section className={clsx(CARD, 'flex h-[664px] min-w-0 flex-col overflow-hidden xl:h-full')} aria-labelledby="area-title">
      {/* Điện thoại: ô lọc xuống hàng riêng bên dưới tiêu đề */}
      <header className="flex min-h-[56px] shrink-0 flex-wrap items-center gap-x-4 gap-y-2 px-6 pb-1 pt-3">
        <h2 id="area-title" className={clsx(TITLE, 'min-w-0 flex-1')}>Tiến độ các khu vực đang thi</h2>
        {centers.length > 1 && <Select aria-label="Lọc bảng theo cơ sở" value={current} onChange={setPicked} placeholder="Tất cả cơ sở" options={options} className={clsx(SELECT, '!h-9 max-sm:order-last max-sm:!w-full sm:min-w-[140px] sm:max-w-[220px]')} />}
        {areas.length > 0 && <Link to={`${history}&co-so=${current || centerId}`} className={TEXT_LINK}>Xem tất cả</Link>}
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-3 [scrollbar-width:thin]">
        {areas.length === 0 ? <EmptyState icon={CalendarDays} title={`${centerName ? `${centerName} không` : 'Không'} có bài thi nào hôm nay`} description={centerName ? 'Chọn cơ sở khác để xem khu vực đang thi.' : 'Lịch thi các ngày khác nằm ở màn Quản lý kỳ thi.'} /> : (
          <table className="w-full table-fixed border-separate border-spacing-0" aria-labelledby="area-title">
            <thead>
              <tr>
                <th scope="col" className={TH}>Khu vực</th>
                <th scope="col" className={clsx(TH, 'w-[68px] max-sm:hidden min-[1440px]:w-[80px]')}>Lượt thi</th>
                <th scope="col" className={clsx(TH, 'w-[84px] sm:w-[92px] min-[1440px]:w-[104px]')}>Đã xác thực</th>
                <th scope="col" className={clsx(TH, 'w-[70px] sm:w-[76px] min-[1440px]:w-[90px]')}>Hậu kiểm</th>
                <th scope="col" className={clsx(TH, 'w-[52px] max-sm:!pr-0 max-sm:text-right sm:w-[24%]')}>Tiến độ</th>
              </tr>
            </thead>
            <tbody>{shown.map((row) => <AreaRow key={row.area.id} row={row} to={`${history}&khu-vuc=${row.area.id}`} />)}</tbody>
          </table>
        )}
      </div>
    </section>
  );
}

const TEXT_LINK = clsx(FOCUS, 'shrink-0 rounded text-[13px] font-medium text-brand-primary hover:underline dark:text-ioc-accent');
const ROW_BUTTON = clsx(FOCUS, 'inline-flex h-8 w-[84px] shrink-0 items-center justify-center rounded-full border border-line text-[13px] font-medium text-brand-primary transition-colors hover:border-brand hover:bg-brand/5 dark:text-ioc-accent');

/** Một việc trong danh sách: tên việc, lý do, nút mở đúng màn xử lý */
function Task({ icon: Icon, tone, title, note, place, to, state, action, label }) {
  return (
    <li className="flex h-[50px] items-center gap-3 rounded-xl px-3 transition-colors hover:bg-[#f4f7fb] dark:hover:bg-bg-muted">
      <span className={clsx('grid h-9 w-9 shrink-0 place-items-center rounded-xl', KPI_TONE[tone].icon)}><Icon size={16} aria-hidden /></span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[14px] font-semibold text-ink" title={title}>{title}</p>
        <p className="truncate text-[13px] text-ink-soft" title={`${note}, ${place}`}><span className={tone === 'red' ? 'text-ioc-danger' : 'text-amber-700 dark:text-amber-300'}>{note}</span>, {place}</p>
      </div>
      <Link to={to} state={state} aria-label={label} className={ROW_BUTTON}>{action}</Link>
    </li>
  );
}

const Quiet = ({ icon: Icon = CircleCheck, children }) => <p className="flex h-full flex-col items-center justify-center gap-2 px-5 text-center text-[14px] text-ink-soft"><Icon size={24} className="text-emerald-500" aria-hidden />{children}</p>;

/** Việc cần làm ngay, chia 2 tab. */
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
    <section className={clsx(CARD, 'flex h-[280px] min-w-0 flex-col overflow-hidden xl:h-auto xl:min-h-0 xl:flex-1')} aria-label="Việc cần làm ngay">
      <header className="flex shrink-0 items-center justify-between gap-3 px-6 pb-2 pt-4">
        <h2 className={TITLE}>Việc cần làm ngay</h2>
        {tab === 'review' && <Link to={examPath('hau-kiem')} state={{ focus: { status: 'cho_xu_ly', centerId } }} className={TEXT_LINK}>Xem tất cả</Link>}
      </header>
      <div role="tablist" aria-label="Nhóm việc" onKeyDown={onKeyDown} className="mx-6 mb-1 grid shrink-0 grid-cols-2 rounded-xl bg-[#f1f5fa] p-1 dark:bg-bg-muted">
        {tabs.map(([key, label]) => (
          <button key={key} id={`task-tab-${key}`} type="button" role="tab" aria-selected={tab === key} aria-controls="task-panel" tabIndex={tab === key ? 0 : -1} onClick={() => setTab(key)}
            className={clsx(FOCUS, 'h-8 truncate rounded-lg px-2 text-[13.5px] font-medium transition-colors', tab === key ? 'bg-bg-card text-brand-primary shadow-sm dark:text-ioc-accent' : 'text-ink-soft hover:text-ink')}>{label}</button>
        ))}
      </div>
      <div key={tab} id="task-panel" role="tabpanel" aria-labelledby={`task-tab-${tab}`} className={clsx(SCROLL, 'pb-1 pl-3 pr-1')}>
        {empty ? <Quiet>{empty}</Quiet> : (
          <ul>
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
  const counts = { online: total - broken.length, offline, bao_tri: broken.length - offline };
  return (
    <section className={clsx(CARD, 'flex h-[366px] min-w-0 shrink-0 flex-col overflow-hidden')} aria-labelledby="camera-title">
      <header className="flex shrink-0 items-center justify-between gap-3 px-6 pt-5">
        <h2 id="camera-title" className={TITLE}>Sức khỏe hệ thống (Camera)</h2>
        <Link to={examPath('thiet-bi-camera')} state={{ focus: { centerId } }} className={TEXT_LINK}>Quản lý camera</Link>
      </header>
      <CameraDonut counts={counts} percent={percent} />
      <ul className="flex h-7 shrink-0 items-center justify-center gap-x-3.5 whitespace-nowrap px-3 text-[12.5px] text-ink-soft">
        {Object.entries(counts).map(([key, n]) => <li key={key} className="flex items-center"><span className={clsx('mr-1.5 h-2 w-2 rounded-full', CAMERA_DOT[key])} aria-hidden />{CAMERA_STATUS[key]} ({n})</li>)}
      </ul>
      <div className={clsx(SCROLL, 'mb-3 mt-1 pl-3 pr-1')}>
        {!broken.length ? <Quiet icon={total ? CircleCheck : Camera}>{total ? 'Tất cả camera đang hoạt động.' : 'Cơ sở này chưa có camera.'}</Quiet> : (
          <ul aria-label="Camera cần kiểm tra">
            {broken.map((c) => (
              <li key={c.id} className="flex h-9 items-center justify-between gap-3 px-3">
                <p className="min-w-0 truncate text-[13px] text-ink-soft" title={place(c)}><span className="mr-2 font-semibold text-ink">{c.id}</span>{place(c)}</p>
                <Pill tone={CAMERA_TONE[c.status]}>{CAMERA_STATUS[c.status]}</Pill>
              </li>
            ))}
          </ul>
        )}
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
  const now = new Date().toTimeString().slice(0, 5); // xem tới giờ hiện tại thì danh sách chỉ có lượt đã nhận diện, khớp với thẻ tỷ lệ
  const d = useDashboard(db, centerId);
  const place = (x) => (x.area ? `${x.center.name}, ${x.area.name.toLowerCase()}` : 'Chưa gán khu vực');
  const maintenance = d.broken.length - d.offline;
  const online = d.cameraTotal - d.broken.length;
  const percent = d.cameraTotal ? Math.round((online * 100) / d.cameraTotal) : 0;
  const cameraNote = [d.offline > 0 && `${d.offline} mất kết nối`, maintenance > 0 && `${maintenance} bảo trì`].filter(Boolean).join(', ');

  return (
    <>
      <div className="fixed inset-0 bg-[#f4f7fb] dark:hidden" aria-hidden />
      <div className="relative">
        <PageHeader title={name ? `Xin chào, ${name}` : 'Xin chào'} actions={(
          <>
            <Select aria-label="Cơ sở" value={centerId} onChange={setCenterId} placeholder="Tất cả cơ sở" options={d.centers.map((c) => [c.id, c.name])} className={clsx(SELECT, '!h-10 min-w-[160px]')} />
            {/* giữ chỗ cho giờ, chữ số rộng hẹp khác nhau không làm ô đồng hồ và dropdown nhích theo từng giây */}
            <div className="contents [&_time]:inline-block [&_time]:w-[60px] sm:[&_time]:w-[64px]"><NowPill /></div>
            <RefreshButton />
          </>
        )} />

        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          <Kpi to={examPath('thi-sinh')} state={{ focus: { centerId, period: today } }} icon={Users} tone="blue" label="Đang thi hôm nay" value={d.people} unit="thí sinh" chart={<Sparkline values={d.arrived} />}>{d.arrived.at(-1) ?? 0} người đã nhận diện</Kpi>
          <Kpi to={`${examPath('theo-doi-nhan-dien')}?co-so=${centerId}&tu=${from}&den=${db.date}T${now}`} icon={ShieldCheck} tone="teal" label="Tỷ lệ xác thực đạt" value={d.checked ? `${Math.round((d.valid * 100) / d.checked)}%` : 'Chưa có'}>{d.checked ? `${d.valid}/${d.checked} lượt nhận diện` : 'Chưa có lượt nhận diện'}</Kpi>
          <Kpi to={examPath('hau-kiem')} state={{ focus: { status: 'cho_xu_ly', centerId } }} icon={ClipboardCheck} tone="red" label="Cần hậu kiểm" value={d.cases.length} unit="hồ sơ" alert={d.cases.length > 0}>{d.cases.length ? 'Đang chờ xử lý' : 'Không có hồ sơ chờ'}</Kpi>
          <Kpi to={examPath('thiet-bi-camera')} state={{ focus: { centerId } }} icon={Camera} tone="green" label="Camera trực tuyến" value={`${online}/${d.cameraTotal}`} unit={`${percent}%`}>{cameraNote || 'Tất cả đang hoạt động'}</Kpi>
        </div>

        {/* Chiều cao bám theo màn hình (286px là phần phía trên và lề dưới), không theo nội dung, nên lọc cơ sở hay đổi tab không xê dịch */}
        <div className="mt-5 grid gap-5 xl:h-[clamp(664px,calc(100dvh-286px),760px)] xl:grid-cols-[minmax(0,60fr)_minmax(0,40fr)]">
          <AreaProgress areas={d.areas} centerId={centerId} centerName={d.centerName} today={today} />
          <div className="flex min-w-0 flex-col gap-5 xl:min-h-0">
            <TaskCard cases={d.cases} undated={d.undated} noPhoto={d.noPhoto} place={place} centerId={centerId} />
            <CameraHealth total={d.cameraTotal} broken={d.broken} offline={d.offline} percent={percent} place={place} centerId={centerId} />
          </div>
        </div>
      </div>
    </>
  );
}
