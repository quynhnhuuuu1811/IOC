import { useMemo, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, FileDown, FileUp, Images, Pencil, Plus, Trash2, Users } from 'lucide-react';
import clsx from 'clsx';
import { EmptyState } from '@/components/ui/EmptyState';
import { SearchInput } from '@/components/ui/Field';
import { Face } from '../components/faces';
import { PER_PAGE, Pager } from '../components/Pager';
import { ACTION_CELL, ACTION_HEAD, Action, FOCUS, IconButton, PANEL, Pill, SELECT, TABLE_HEAD } from '../components/parts';
import { notify } from '../components/Toast';
import { PeriodChip } from '../components/PeriodBar';
import { Select } from '../components/Select';
import { inPeriod } from '../data/period';
import { candidateLock, deleteCandidate, deleteRegistration, indexBy, isVerified, logExport, registrationLock, useExamData, verifyState } from '../data/examStore';
import { exportPeople, exportRegistrations } from '../data/candidateSheet';
import { EXAM_STATUS } from '../data/mockData';
import { examPath } from '../examNavigation';
import { ConfirmDelete } from './AreasScreen';
import CandidateDetail from './CandidateDetail';
import CandidateForm from './CandidateForm';
import ImportCandidates from './ImportCandidates';
import ImportPhotos from './ImportPhotos';

const RUNNING = 'dang_dien_ra';
const ALL = 'all';
const STATUSES = [...[RUNNING, 'cho_thi', 'hoan_thanh'].map((key) => [key, EXAM_STATUS[key]]), [ALL, 'Tất cả kỳ thi']];
/** Bộ lọc mặc định được tô xanh nhạt để thấy ngay danh sách đang thu hẹp theo trạng thái */
const ON = '!border-sky-300 !bg-sky-50 font-semibold !text-sky-700 dark:!border-sky-800 dark:!bg-sky-950 dark:!text-sky-300';

/** Bộ lọc được giữ lại khi mở hồ sơ rồi quay về. Không đưa lên URL vì ô tìm kiếm có thể chứa tên thí sinh. */
let kept = null;
/** period: chỉ người có bài thi trong khoảng ngày này, gắn sẵn khi mở từ Dashboard. status là ALL thì mỗi người một dòng qua mọi kỳ, còn lại mỗi lần đăng ký một dòng. */
const INITIAL = { status: RUNNING, examId: '', centerId: '', photo: '', query: '', period: null, page: 1 };

const fold = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replaceAll('đ', 'd');

/** Mỗi lần đăng ký kèm đủ thông tin để hiển thị, kỳ thi mới nhất đứng trước */
function useRegistrations(db) {
  return useMemo(() => {
    const people = indexBy(db.candidates, 'cccd');
    const exams = indexBy(db.exams, 'id');
    const centers = indexBy(db.centers, 'id');
    const areas = indexBy(db.areas, 'id');
    const turnsOf = {};
    db.attempts.forEach((a) => { (turnsOf[a.regId] ??= []).push({ ...a, area: areas[a.areaId] }); });
    return db.registrations.map((reg) => {
      const turns = turnsOf[reg.id] ?? [];
      const exam = exams[reg.examId];
      // Phòng / khu vực của bài đang dở, xong hết thì lấy bài cuối: giống màn Quản lý kỳ thi
      const area = (turns.find((t) => !isVerified(t)) ?? turns.at(-1))?.area;
      return { reg, person: people[reg.cccd], exam, center: centers[exam.centerId], turns, area };
    }).sort((a, b) => b.exam.from.localeCompare(a.exam.from));
  }, [db]);
}

const LINK = clsx(FOCUS, 'cursor-pointer rounded text-left font-semibold text-slate-900 hover:text-sky-700 hover:underline dark:text-ioc-text dark:hover:text-ioc-accent');
function PeopleTable({ columns, rows, page, onPage, render, empty }) {
  if (!rows.length) return <EmptyState {...empty} />;
  const now = Math.min(page, Math.ceil(rows.length / PER_PAGE));
  const start = (now - 1) * PER_PAGE;
  return (
    <>
      <div className="overflow-x-auto border-t border-slate-200 dark:border-ioc-border">
        <table className="w-full text-left text-[13px]">
          <thead className={TABLE_HEAD}><tr>{columns.map((h) => <th key={h} scope="col" className={clsx('whitespace-nowrap px-3 py-2.5 first:pl-4 last:pr-4', h === 'Thao tác' && ACTION_HEAD)}>{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-slate-200/80 dark:divide-ioc-border">
            {rows.slice(start, start + PER_PAGE).map((row, i) => <tr key={row.key} className="group transition-colors hover:bg-slate-50/90 dark:hover:bg-ioc-panel2 [&>*]:px-3 [&>*]:py-2.5 [&>*:first-child]:pl-4 [&>*:last-child]:pr-4">{render(row, start + i + 1)}</tr>)}
          </tbody>
        </table>
      </div>
      <Pager noun="thí sinh" page={now} total={rows.length} onChange={onPage} />
    </>
  );
}

const Photo = ({ person }) => (person.photo
  ? <Face photo={person.photo} alt={`Ảnh ${person.name}`} className="h-12 w-10" />
  : <span className="grid h-12 w-10 place-items-center rounded-md border border-dashed border-line-strong text-center text-[11px] leading-tight text-amber-700 dark:text-amber-300">Chưa có</span>);

function Verify({ turns }) {
  const { tone, label } = verifyState(turns);
  return <Pill tone={tone}>{label}</Pill>;
}

function List({ page, regs }) {
  const db = useExamData();
  const navigate = useNavigate();
  const { state, key } = useLocation();
  // Mở từ Dashboard thì xem tất cả, mở từ thông báo thì áp bộ lọc của thông báo một lần; quay lại từ trang chi tiết vẫn giữ bộ lọc đang dùng
  const [view, setView] = useState(() => ((state?.all || state?.focus) && kept?.openedBy !== key ? { ...INITIAL, ...(state.all && { status: ALL }), ...state.focus, openedBy: key } : kept ?? INITIAL));
  const [dialog, setDialog] = useState(null); // { type, row? }
  const update = (values) => { kept = { ...view, page: 1, ...values }; setView(kept); };
  const close = () => setDialog(null);
  const done = (text) => { close(); notify(text); };

  const byExam = view.status !== ALL;
  const exams = db.exams.filter((e) => (!view.centerId || e.centerId === view.centerId) && (!byExam || e.status === view.status));
  const examId = exams.some((e) => e.id === view.examId) ? view.examId : ''; // kỳ thi không còn trong danh sách thì xem tất cả
  const openExams = db.exams.filter((e) => e.status !== 'hoan_thanh');
  const target = openExams.find((e) => e.id === examId) ?? openExams[0];

  const words = fold(view.query.trim());
  // Không tìm theo CCCD vì một người thi nhiều kỳ sẽ có nhiều SBD
  const has = (text) => fold(text).includes(words);
  const hit = (person, sbds) => !words || has(person.name) || sbds.some(has);
  const narrowed = Boolean(examId || view.centerId || view.period);
  const dateOk = (r) => !view.period || r.turns.some((t) => inPeriod(view.period, r.exam.schedule[t.stage]));
  const photoOk = (person) => !view.photo || Boolean(person.photo) === (view.photo === 'co');
  const rows = byExam
    ? regs.filter((r) => r.exam.status === view.status && (!view.centerId || r.exam.centerId === view.centerId) && (!examId || r.exam.id === examId) && dateOk(r) && photoOk(r.person) && hit(r.person, [r.reg.sbd]))
      .map((r) => ({ ...r, key: r.reg.id }))
    : db.candidates.map((person) => ({ key: person.id, person, joined: regs.filter((r) => r.person.id === person.id) }))
      // shown: đăng ký hiện trên dòng, là kỳ có SBD khớp từ khóa, không có thì lấy kỳ gần nhất khớp bộ lọc
      .map((r) => {
        const fits = narrowed ? r.joined.filter((x) => (examId ? x.exam.id === examId : exams.includes(x.exam)) && dateOk(x)) : r.joined;
        return { ...r, fits, shown: (words && fits.find((x) => has(x.reg.sbd))) || fits[0] };
      })
      .filter((r) => (!narrowed || r.shown) && photoOk(r.person) && hit(r.person, r.fits.map((x) => x.reg.sbd)));
  const exam = db.exams.find((e) => e.id === examId);
  const filtered = words || view.photo || narrowed;

  const show = (person, of, edit) => navigate(`${examPath('thi-sinh')}/${person.id}${of ? `?ky=${of.id}` : ''}`, { state: { fromList: true, edit } });
  /** Vừa thêm thí sinh vào kỳ thi nào thì mở đúng danh sách của kỳ đó */
  const goTo = (e) => update({ status: e.status, examId: e.id, centerId: '', photo: '', query: '', period: null });
  const download = () => {
    const name = exam?.name ?? (byExam ? `Thí sinh các kỳ ${EXAM_STATUS[view.status].toLowerCase()}` : 'Thí sinh tất cả các kỳ thi');
    if (byExam || examId) exportRegistrations(byExam ? rows : rows.map((r) => r.shown), name); else exportPeople(rows);
    logExport({ name }, rows.length);
    notify(`Đã xuất ${rows.length} thí sinh ra Excel.`);
  };
  const empty = filtered
    ? { title: 'Không có thí sinh phù hợp', description: 'Thử đổi từ khóa hoặc bộ lọc.' }
    : { title: 'Chưa có thí sinh', description: 'Bấm Import Excel hoặc Thêm thí sinh để bắt đầu.' };

  const { row } = dialog ?? {};
  const noOpen = target ? null : 'Chưa có kỳ thi nào còn nhận thí sinh.';
  return (
    <>
      <section className={clsx(PANEL, 'min-w-0 overflow-hidden')} aria-label="Danh sách thí sinh">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3 dark:border-ioc-border sm:px-5">
          <h2 className="flex items-center gap-2 text-sm font-bold text-slate-800 dark:text-ioc-text">
            <Users size={16} className="text-[#0284c7] dark:text-ioc-accent" aria-hidden />
            <span>Danh sách thí sinh ({rows.length})</span>
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <Action icon={FileUp} iconClassName="text-slate-500 dark:text-ioc-muted" reason={noOpen} onClick={() => setDialog({ type: 'import' })}>Import Excel</Action>
            <Action icon={FileDown} iconClassName="text-[#0284c7] dark:text-ioc-accent" reason={rows.length ? null : 'Chưa có thí sinh để xuất.'} onClick={download}>Xuất Excel</Action>
            <Action icon={Images} iconClassName="text-slate-500 dark:text-ioc-muted" reason={db.exams.length ? null : 'Chưa có kỳ thi nào.'} onClick={() => setDialog({ type: 'photos' })}>Import ảnh hàng loạt</Action>
            <Action icon={Plus} tone="primary" reason={noOpen} onClick={() => setDialog({ type: 'add' })}>Thêm thí sinh</Action>
          </div>
        </header>
        <div className="flex flex-wrap items-center gap-2.5 p-4">
          <Select aria-label="Trạng thái kỳ thi" value={view.status} onChange={(status) => update({ status, examId: '' })} options={STATUSES} dot={view.status === RUNNING && 'bg-emerald-500'} className={clsx(SELECT, view.status === RUNNING && ON)} />
          <Select aria-label="Kỳ thi" value={examId} onChange={(id) => update({ examId: id })} placeholder={byExam ? `Tất cả kỳ ${EXAM_STATUS[view.status].toLowerCase()}` : 'Chọn kỳ thi'} options={exams.map((e) => [e.id, e.name])} className={SELECT} />
          <Select aria-label="Cơ sở" value={view.centerId} onChange={(id) => update({ centerId: id })} placeholder="Tất cả cơ sở" options={db.centers.map((c) => [c.id, c.name])} className={SELECT} />
          <Select aria-label="Ảnh nhận diện" value={view.photo} onChange={(photo) => update({ photo })} placeholder="Tất cả ảnh nhận diện" options={[['co', 'Đã có ảnh'], ['chua', 'Chưa có ảnh']]} className={SELECT} />
          <SearchInput value={view.query} onChange={(query) => update({ query })} placeholder="Tìm theo SBD hoặc họ tên..." className="min-w-[220px] flex-1 sm:max-w-[320px]" />
          {view.period && <PeriodChip period={view.period} onClear={() => update({ period: null })} />}
        </div>
        {byExam ? (
          <PeopleTable columns={['STT', 'SBD', 'Ảnh', 'Họ tên', 'CCCD', 'Kỳ thi', 'Phòng / Khu vực', 'Trạng thái xác thực', 'Thao tác']} rows={rows} page={view.page} onPage={(n) => update({ page: n })} empty={empty}
            render={(r, n) => (
              <>
                <td className="tabular-nums text-slate-500 dark:text-ioc-muted">{n}</td>
                <td className="font-mono font-semibold tabular-nums text-slate-900 dark:text-ioc-text">{r.reg.sbd}</td>
                <td><Photo person={r.person} /></td>
                <td className="min-w-[130px]"><button type="button" className={LINK} onClick={() => show(r.person, r.exam)}>{r.person.name}</button></td>
                <td className="font-mono text-xs tabular-nums text-slate-600 dark:text-ioc-muted">{r.person.cccd}</td>
                <td className="min-w-[130px] text-slate-800 dark:text-ioc-text">{r.exam.name}</td>
                <td className="min-w-[110px] text-slate-700 dark:text-ioc-text">{r.area?.name ?? 'Chưa phân phòng'}</td>
                <td><Verify turns={r.turns} /></td>
                <td className={ACTION_CELL}><RowActions name={r.person.name} lock={registrationLock(db, r.reg.id)} onView={() => show(r.person, r.exam)} onEdit={() => show(r.person, r.exam, true)} onDelete={() => setDialog({ type: 'delete', row: r })} /></td>
              </>
            )} />
        ) : (
          <PeopleTable columns={['STT', 'SBD', 'Ảnh', 'Họ tên', 'CCCD', 'Số kỳ đã tham gia', narrowed || words ? 'Kỳ thi' : 'Kỳ thi gần nhất', 'Trạng thái xác thực', 'Thao tác']} rows={rows} page={view.page} onPage={(n) => update({ page: n })} empty={empty}
            render={(r, n) => (
              <>
                <td className="tabular-nums text-slate-500 dark:text-ioc-muted">{n}</td>
                <td className="font-mono font-semibold tabular-nums text-slate-900 dark:text-ioc-text">{r.shown?.reg.sbd ?? 'Chưa có'}</td>
                <td><Photo person={r.person} /></td>
                <td className="min-w-[130px]"><button type="button" className={LINK} onClick={() => show(r.person, r.shown?.exam)}>{r.person.name}</button></td>
                <td className="font-mono text-xs tabular-nums text-slate-600 dark:text-ioc-muted">{r.person.cccd}</td>
                <td className="font-semibold tabular-nums text-slate-900 dark:text-ioc-text">{r.joined.length} kỳ</td>
                <td className="min-w-[130px] text-slate-800 dark:text-ioc-text">{r.shown?.exam.name ?? 'Chưa đăng ký'}</td>
                <td><Verify turns={r.shown?.turns ?? []} /></td>
                <td className={ACTION_CELL}><RowActions name={r.person.name} lock={examId ? registrationLock(db, r.shown.reg.id) : candidateLock(db, r.person.cccd)} onView={() => show(r.person, r.shown?.exam)} onEdit={() => show(r.person, r.shown?.exam, true)} onDelete={() => setDialog({ type: 'delete', row: examId ? r.shown : r })} /></td>
              </>
            )} />
        )}
      </section>

      {dialog?.type === 'add' && <CandidateForm exams={openExams} defaultExam={target.id} onClose={close} onSaved={(e, v) => { goTo(e); done(`Đã thêm ${v.name} vào ${e.name}.`); }} />}
      {dialog?.type === 'import' && <ImportCandidates exam={target} exams={openExams} onClose={close} onDone={(count, e) => { goTo(e); done(`Đã thêm ${count} thí sinh vào ${e.name}.`); }} />}
      {dialog?.type === 'photos' && <ImportPhotos exam={exam ?? target ?? db.exams[0]} exams={db.exams} onClose={close} onDone={(count) => done(`Đã lưu ${count} ảnh nhận diện.`)} />}
      {dialog?.type === 'delete' && (row.reg
        ? <ConfirmDelete title={`Xóa ${row.person.name}?`} label="Xóa thí sinh" text={`Thí sinh sẽ bị gỡ khỏi ${row.exam.name}. Hồ sơ và ảnh vẫn được giữ, xem lại bằng bộ lọc Tất cả kỳ thi.`} onClose={close} onConfirm={() => { deleteRegistration(row.reg, row.person, row.exam); done(`Đã xóa ${row.person.name} khỏi ${row.exam.name}.`); }} />
        : <ConfirmDelete title={`Xóa hồ sơ ${row.person.name}?`} label="Xóa hồ sơ" text={row.joined.length ? `Hồ sơ, ảnh và ${row.joined.length} lần đăng ký thi của thí sinh sẽ bị xóa.` : 'Hồ sơ và ảnh của thí sinh sẽ bị xóa.'} onClose={close} onConfirm={() => { deleteCandidate(row.person); done(`Đã xóa hồ sơ ${row.person.name}.`); }} />)}
    </>
  );
}

const RowActions = ({ name, lock, onView, onEdit, onDelete }) => (
  <div className="flex items-center gap-1.5">
    <IconButton icon={Eye} label={`Xem ${name}`} onClick={onView} />
    <IconButton icon={Pencil} label={`Sửa ${name}`} onClick={onEdit} />
    <IconButton icon={Trash2} label={`Xóa ${name}`} danger reason={lock} onClick={onDelete} />
  </div>
);

export default function CandidatesScreen({ page }) {
  const db = useExamData();
  const regs = useRegistrations(db);
  const { pathname, state } = useLocation();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const id = pathname.slice(examPath('thi-sinh').length + 1);
  if (!id) return <List page={page} regs={regs} />;
  const person = db.candidates.find((c) => c.id === id);
  return <CandidateDetail key={id} person={person} joined={regs.filter((r) => r.reg.cccd === person?.cccd)} examId={params.get('ky')} startEditing={Boolean(state?.edit)} backLabel={state?.backLabel} onBack={() => (state?.fromList ? navigate(-1) : navigate(examPath('thi-sinh')))} />;
}
