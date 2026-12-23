import { useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { CalendarDays, FileDown, FileUp, Pencil, Plus, RotateCcw, Trash2 } from 'lucide-react';
import clsx from 'clsx';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import { Face } from '../components/faces';
import { OrgTree } from '../components/OrgTree';
import { Dialog, Note, SelectField, TextAreaField, TextField } from '../components/Dialog';
import { Action, ATTEMPT_TONE, EXAM_TONE, PANEL, Pill, STAGE_ICON, STAGE_TONE } from '../components/parts';
import { notify } from '../components/Toast';
import { useErrors } from '../components/useErrors';
import { PeriodChip } from '../components/PeriodBar';
import { SelectFilter } from '../components/filters';
import { inPeriod } from '../data/period';
import { ATTEMPT_STATUS, EXAM_STATUS, EXAM_TYPES, STAGES, VEHICLES, examType, isOneDay, stagesOf } from '../data/mockData';
import { exportCandidates } from '../data/candidateSheet';
import { deleteExam, examLock, hasStarted, indexBy, isVerified, logExport, planExam, saveExam, setStageDate, stageStarted, useExamData } from '../data/examStore';
import { ConfirmDelete } from './AreasScreen';
import CandidateForm from './CandidateForm';
import ImportCandidates from './ImportCandidates';

const fmtDate = (d) => d.split('-').reverse().join('/');
/** Xe máy: đúng ngày thi. Ô tô: từ ngày bắt đầu, có thể chưa biết ngày kết thúc. */
const examDate = (exam) => (isOneDay(exam.vehicles) ? fmtDate(exam.from) : exam.to ? `${fmtDate(exam.from)} - ${fmtDate(exam.to)}` : `từ ${fmtDate(exam.from)}`);

function ExamForm({ exam, onClose, onSaved }) {
  const db = useExamData();
  const locked = Boolean(exam && hasStarted(db, exam.id));
  const enrolled = exam ? db.registrations.filter((r) => r.examId === exam.id) : [];
  const [v, set] = useState({
    name: exam?.name ?? '', type: exam?.vehicles[0] ?? 'oto', centerId: exam?.centerId ?? '',
    from: exam?.from ?? '', to: exam?.to ?? '', description: exam?.description ?? '',
  });
  const { errors, incomplete, clear, check } = useErrors([v.name, v.centerId, v.from]);
  // Loại kỳ thi, Từ ngày và Đến ngày liên quan nhau nên sửa một ô thì xét lại cả ba
  const edit = (values) => { clear(...Object.keys(values), ...(['type', 'from', 'to'].some((k) => k in values) ? ['type', 'from', 'to'] : [])); set({ ...v, ...values }); };
  const center = db.centers.find((c) => c.id === v.centerId);
  const vehicles = [v.type];
  const oneDay = isOneDay(vehicles);
  const fixed = locked || enrolled.length > 0; // đã xếp thí sinh thì phòng đã gắn với cơ sở
  const missing = center ? stagesOf({ vehicles }).filter((s) => !db.areas.some((a) => a.centerId === center.id && a.active && a.stage === s)) : [];
  const field = (key) => ({ value: v[key], error: errors[key], onChange: (e) => edit({ [key]: e.target.value }) });
  const submit = () => {
    const name = v.name.trim();
    const to = oneDay ? '' : v.to;
    const { schedule } = planExam(exam, { vehicles, from: v.from });
    const early = v.from && Object.keys(schedule).find((s) => schedule[s] && schedule[s] < v.from);
    const late = to && Object.keys(schedule).find((s) => schedule[s] > to);
    const planned = (s) => `Bài ${STAGES[s].name.toLowerCase()} đang có lịch ngày ${fmtDate(schedule[s])}`;
    const ok = check({
      name: !name ? 'Vui lòng nhập tên kỳ thi.' : db.exams.some((x) => x.id !== exam?.id && x.name.toLowerCase() === name.toLowerCase()) && 'Tên kỳ thi này đã có.',
      type: enrolled.some((r) => !vehicles.includes(r.vehicle)) && 'Kỳ thi đã xếp thí sinh nên không đổi được loại.',
      centerId: !center && 'Vui lòng chọn cơ sở.',
      from: !v.from ? (oneDay ? 'Vui lòng chọn ngày thi.' : 'Vui lòng chọn ngày bắt đầu.')
        : !locked && v.from < db.date ? 'Ngày thi không được ở trong quá khứ.' : early && `${planned(early)}, trước ngày bắt đầu này.`,
      to: to && v.from && to < v.from ? 'Đến ngày không được trước Từ ngày.' : late && `${planned(late)}, sau Đến ngày này.`,
    });
    if (ok) onSaved(saveExam(exam?.id, { name, centerId: v.centerId, vehicles, from: v.from, to, description: v.description.trim() }));
  };
  return (
    <Dialog icon={CalendarDays} title={exam ? 'Sửa kỳ thi' : 'Tạo kỳ thi'} description={exam ? exam.name : 'Tạo xong, bạn nhập danh sách thí sinh từ Excel.'} onClose={onClose} onSubmit={submit} submitLabel={exam ? 'Lưu thay đổi' : 'Tạo kỳ thi'} incomplete={incomplete}>
      <TextField label="Tên kỳ thi" required {...field('name')} maxLength={80} placeholder={`Ví dụ: Sát hạch ${v.type === 'moto' ? 'xe máy đợt 25' : 'ô tô đợt 14'}`} />
      <div className="grid gap-5 sm:grid-cols-2">
        <SelectField label="Loại kỳ thi" required error={errors.type} value={v.type} disabled={fixed} onChange={(value) => edit({ type: value })} options={EXAM_TYPES} hint={VEHICLES[v.type].classes} />
        <SelectField label="Cơ sở" required error={errors.centerId} value={v.centerId} disabled={fixed} onChange={(value) => edit({ centerId: value })} placeholder={exam ? undefined : 'Chọn cơ sở'} options={db.centers.filter((c) => c.active || c.id === v.centerId).map((c) => [c.id, c.name])} />
        <TextField label={oneDay ? 'Ngày thi' : 'Từ ngày'} required type="date" min={locked ? undefined : db.date} disabled={locked} {...field('from')} />
        {!oneDay && <TextField label="Đến ngày (không bắt buộc)" type="date" min={v.from || db.date} {...field('to')} />}
      </div>
      {fixed && <Note>{locked ? `Kỳ thi đã có lượt thi nên không đổi được loại, cơ sở và ${oneDay ? 'ngày thi' : 'ngày bắt đầu'}.` : 'Kỳ thi đã xếp thí sinh nên không đổi được loại và cơ sở.'}</Note>}
      {!exam && <Note>Hệ thống tạo sẵn {VEHICLES[v.type].stages.length} bài thi: {VEHICLES[v.type].stages.map((s) => STAGES[s].name).join(', ')}.{!oneDay && ' Bài lý thuyết tạm lấy theo Từ ngày. Khi có lịch các bài sau, chọn bài thi trên cây để đặt ngày.'}</Note>}
      {missing.length > 0 && <Note tone="warning">{center.name} chưa có khu vực thi {missing.map((s) => STAGES[s].name.toLowerCase()).join(', ')}. Bạn vẫn tạo được kỳ thi, nhưng cần thêm loại xe và khu vực ở màn Quản lý khu vực trước khi nhập thí sinh.</Note>}
      <TextAreaField label="Mô tả" maxLength={200} placeholder="Ví dụ: Hạng B, C1 (hoặc Hạng A1, A)" {...field('description')} />
    </Dialog>
  );
}

/** Lý do ngày này không đặt được cho bài thi, hoặc null nếu hợp lệ */
function dateProblem(db, exam, stage, date) {
  if (date < db.date) return 'Không chọn ngày đã qua';
  if (isOneDay(exam.vehicles)) return null;
  if (date < exam.from) return `Kỳ thi bắt đầu từ ${fmtDate(exam.from)}`;
  if (exam.to && date > exam.to) return `Kỳ thi kết thúc ngày ${fmtDate(exam.to)}`;
  const order = stagesOf(exam);
  const at = order.indexOf(stage);
  const before = order.slice(0, at).filter((s) => exam.schedule[s]).at(-1);
  const after = order.slice(at + 1).find((s) => exam.schedule[s]);
  if (before && date < exam.schedule[before]) return `Phải từ ngày thi ${STAGES[before].name.toLowerCase()} ${fmtDate(exam.schedule[before])}`;
  if (after && date > exam.schedule[after]) return `Không sau ngày thi ${STAGES[after].name.toLowerCase()} ${fmtDate(exam.schedule[after])}`;
  return null;
}

/** Ô ngày thi của một bài, lưu ngay khi chọn. Ngày không hợp lệ thì báo lỗi và giữ ngày cũ. */
function StageDate({ db, exam, stage }) {
  const saved = exam.schedule[stage];
  const [draft, setDraft] = useState(saved);
  const [problem, setProblem] = useState('');
  const oneDay = isOneDay(exam.vehicles);
  const locked = oneDay ? hasStarted(db, exam.id) : stageStarted(db, exam.id, stage);
  const change = (date) => {
    setDraft(date);
    setProblem('');
    if (date === saved || (date && date < '2000')) return; // đang gõ dở phần năm
    if (!date && oneDay) return; // kỳ xe máy luôn phải có ngày thi
    const reason = date && dateProblem(db, exam, stage, date);
    if (reason) { setProblem(reason); return; }
    setStageDate(exam, stage, date);
    notify(date ? `Đã đặt ngày thi ${STAGES[stage].name.toLowerCase()} là ${fmtDate(date)}.` : `Đã bỏ ngày thi ${STAGES[stage].name.toLowerCase()}.`);
  };
  const message = problem || (draft ? '' : 'Chưa chọn ngày');
  return (
    <div>
      <label className="flex items-center gap-2.5 text-[14px] font-medium text-ink">
        <span className="whitespace-nowrap">Ngày thi</span>
        <input type="date" value={draft} disabled={locked} min={!oneDay && exam.from > db.date ? exam.from : db.date} max={exam.to || undefined} onChange={(e) => change(e.target.value)} onBlur={() => setDraft(saved)}
          aria-invalid={Boolean(message)} aria-describedby="stage-date-note"
          className={clsx('input !w-[160px] !text-[14px] disabled:cursor-not-allowed', message && '!border-red-300 !bg-red-50 dark:!border-red-800 dark:!bg-red-950/40')} />
      </label>
      <p id="stage-date-note" role="status" className={clsx('mt-1 text-right text-[12.5px]', message ? 'text-ioc-danger' : 'text-ink-soft')}>{message || (locked && 'Đã có lượt thi, không đổi được')}</p>
    </div>
  );
}

/** Danh sách thí sinh của cả kỳ thi (stage rỗng) hoặc của một bài thi */
function useRoster(db, exam, stage) {
  return useMemo(() => {
    if (!exam) return [];
    const people = indexBy(db.candidates, 'cccd');
    const areas = indexBy(db.areas, 'id');
    const own = db.attempts.filter((a) => a.examId === exam.id);
    return db.registrations.filter((r) => r.examId === exam.id).flatMap((reg) => {
      const turns = own.filter((a) => a.regId === reg.id);
      // Xem cả kỳ thi: lấy bài đang dở, nếu xong hết thì lấy bài cuối
      const turn = stage ? turns.find((a) => a.stage === stage) : turns.find((a) => !isVerified(a)) ?? turns.at(-1);
      if (!turn) return [];
      const done = turns.filter(isVerified).length;
      const flagged = turns.some((a) => a.status === 'hau_kiem');
      const overall = flagged ? { tone: 'danger', label: ATTEMPT_STATUS.hau_kiem } : { tone: done === turns.length ? 'success' : 'neutral', label: `Đã xác thực ${done}/${turns.length}` };
      return [{ reg, person: people[reg.cccd], area: areas[turn.areaId], state: stage ? { tone: ATTEMPT_TONE[turn.status], label: ATTEMPT_STATUS[turn.status] } : overall }];
    });
  }, [db, exam, stage]);
}

const COLUMNS = ['SBD', 'Ảnh', 'Họ tên', 'CCCD', 'Phòng/Khu vực', 'Trạng thái xác thực'];

/** actions: các nút thêm thí sinh, hiện ở giữa khung khi danh sách còn trống */
function Roster({ rows, actions }) {
  if (!rows.length) {
    return (
      <div className="flex flex-col items-center pb-12 [&>:first-child]:pb-4">
        <EmptyState title="Chưa có thí sinh" description="Thêm từng thí sinh hoặc nhập cả danh sách từ file Excel." />
        <div className="flex flex-wrap justify-center gap-2">{actions}</div>
      </div>
    );
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-[13px]">
        <thead className="border-y border-line text-[13px] text-ink-soft"><tr>{COLUMNS.map((h) => <th key={h} scope="col" className="px-2 py-3 font-medium first:pl-5 last:pr-5">{h}</th>)}</tr></thead>
        <tbody className="divide-y divide-line">
          {rows.map(({ reg, person, area, state }) => (
            <tr key={reg.id} className="[&>*]:px-2 [&>*]:py-2 [&>*:first-child]:pl-5 [&>*:last-child]:pr-5">
              <td className="tabular-nums text-ink">{reg.sbd}</td>
              <td><Face photo={person.photo} alt={`Ảnh ${person.name}`} className="h-9 w-9" /></td>
              <th scope="row" className="min-w-[100px] font-semibold text-ink">{person.name}</th>
              <td className="tabular-nums text-ink-soft">{person.cccd}</td>
              <td className="min-w-[90px] text-ink">{area?.name ?? 'Chưa phân phòng'}</td>
              <td><Pill tone={state.tone}>{state.label}</Pill></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ExamDetail({ db, exam, stage, open }) {
  const rows = useRoster(db, exam, stage);
  if (!exam) return <section className={PANEL}><EmptyState icon={CalendarDays} title="Chưa chọn kỳ thi" description="Chọn một kỳ thi hoặc bài thi trên cây để xem danh sách thí sinh." /></section>;
  const done = db.attempts.filter((a) => a.examId === exam.id && (!stage || a.stage === stage) && isVerified(a)).length;
  const center = db.centers.find((c) => c.id === exam.centerId);
  const closed = exam.status === 'hoan_thanh' ? 'Kỳ thi đã hoàn thành nên không nhập thêm thí sinh.' : null;
  const addActions = (
    <>
      <Action icon={Plus} tone="primary" reason={closed} onClick={() => open('add')}>{rows.length ? 'Thêm thí sinh' : 'Thêm thí sinh thủ công'}</Action>
      <Action icon={FileUp} reason={closed} onClick={() => open('import')}>{rows.length ? 'Nhập Excel' : 'Nhập file Excel'}</Action>
    </>
  );
  const download = () => {
    const count = exportCandidates(db, exam, stage);
    logExport(exam, count);
    notify(`Đã xuất ${count} thí sinh ra Excel.`);
  };
  return (
    <section className={clsx(PANEL, 'min-w-0')} aria-label="Danh sách thí sinh">
      <header className="flex flex-wrap items-start justify-between gap-4 p-5">
        <div className="min-w-0">
          <h2 className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[17px] font-semibold text-ink">{exam.name}{stage && `: ${STAGES[stage].name.toLowerCase()}`} <Pill tone={EXAM_TONE[exam.status]}>{EXAM_STATUS[exam.status]}</Pill></h2>
          <p className="mt-1.5 text-[14px] text-ink-soft">{examType(exam)}, {center.name}, {examDate(exam)}</p>
          {exam.description && <p className="mt-1 text-[14px] text-ink-soft">{exam.description}</p>}
        </div>
        {stage ? <StageDate key={`${exam.id}/${stage}`} db={db} exam={exam} stage={stage} /> : (
          <div className="flex gap-2">
            <Action icon={Pencil} onClick={() => open('edit')}>Sửa kỳ thi</Action>
            <Action icon={Trash2} tone="danger" reason={examLock(db, exam.id)} onClick={() => open('delete')}>Xóa kỳ thi</Action>
          </div>
        )}
      </header>
      <div className="flex flex-wrap items-center gap-x-8 gap-y-2 px-5 pb-5 text-[14px] text-ink-soft">
        <span><b className="font-semibold tabular-nums text-ink">{rows.length}</b> thí sinh</span>
        <span><b className="font-semibold tabular-nums text-ink">{done}</b> lượt đã xác thực</span>
        {rows.length > 0 && (
          <div className="flex flex-wrap gap-2 sm:ml-auto">
            {addActions}
            <Action icon={FileDown} onClick={download}>Xuất Excel</Action>
          </div>
        )}
      </div>
      <Roster rows={rows} actions={addActions} />
    </section>
  );
}

export default function ExamsScreen({ page }) {
  const db = useExamData();
  const { focus } = useLocation().state ?? {}; // bộ lọc gắn sẵn khi mở từ Dashboard
  const [status, setStatus] = useState(focus?.status ?? '');
  const [type, setType] = useState('');
  const [centerId, setCenterId] = useState(focus?.centerId ?? '');
  const [period, setPeriod] = useState(focus?.period ?? null); // chỉ kỳ có bài thi trong khoảng ngày này
  const inFilter = (e) => (!type || e.vehicles.includes(type)) && (!centerId || e.centerId === centerId) && (!status || e.status === status) && (!period || Object.values(e.schedule).some((day) => inPeriod(period, day)));
  const clearFilter = () => { setStatus(''); setType(''); setCenterId(''); setPeriod(null); };
  const [selected, setSelected] = useState(() => db.exams.find(inFilter)?.id ?? '');
  const [dialog, setDialog] = useState(null);

  const nodes = useMemo(() => db.exams.filter(inFilter).map((e) => ({
    id: e.id, label: e.name, type: examType(e), sub: `${db.centers.find((c) => c.id === e.centerId).name}, ${examDate(e)}`, icon: CalendarDays, tone: 'sky',
    status: e.status, badge: { label: EXAM_STATUS[e.status], tone: EXAM_TONE[e.status] },
    children: stagesOf(e).map((s) => ({
      id: `${e.id}/${s}`, label: STAGES[s].name, sub: e.schedule[s] ? fmtDate(e.schedule[s]) : 'Chưa chọn ngày', icon: STAGE_ICON[s], tone: STAGE_TONE[s],
      count: `${db.attempts.filter((a) => a.examId === e.id && a.stage === s).length} thí sinh`,
    })),
  })), [db.exams, db.centers, db.attempts, type, centerId, status, period]);

  const [examId, stage] = selected.split('/');
  // Bộ lọc giấu kỳ thi đang chọn thì bên phải cũng không hiện nữa
  const exam = db.exams.find((e) => e.id === examId && inFilter(e));
  const close = () => setDialog(null);
  const saved = (id) => {
    notify(dialog === 'create' ? 'Đã tạo kỳ thi mới.' : 'Đã lưu thay đổi của kỳ thi.');
    if (dialog === 'create') { setSelected(id); clearFilter(); }
    close();
  };
  // Trong popup có thể đổi sang kỳ thi khác, khi đó mở luôn kỳ thi vừa thêm
  const added = (target, person) => {
    if (target.id !== exam.id) { setSelected(target.id); clearFilter(); }
    notify(`Đã thêm ${person.name} vào ${target.name}.`);
    close();
  };
  const remove = () => { setSelected(db.exams.find((e) => e.id !== exam.id)?.id ?? ''); deleteExam(exam); notify(`Đã xóa ${exam.name}.`); close(); };
  const enrolled = exam ? db.registrations.filter((r) => r.examId === exam.id).length : 0;

  return (
    <>
      <PageHeader title={page.label} actions={<Action icon={Plus} tone="primary" onClick={() => setDialog('create')}>Tạo kỳ thi</Action>} />
      <section className={clsx(PANEL, 'mb-5 flex flex-wrap items-center gap-x-6 gap-y-3 p-4')} aria-label="Bộ lọc kỳ thi">
        <div className="w-full sm:w-[270px] sm:[&>*]:!grid-cols-[72px_minmax(0,1fr)]"><SelectFilter label="Trạng thái" value={status} onChange={setStatus} options={Object.entries(EXAM_STATUS)} /></div>
        <div className="w-full sm:w-[320px] sm:[&>*]:!grid-cols-[82px_minmax(0,1fr)]"><SelectFilter label="Loại kỳ thi" value={type} onChange={setType} options={EXAM_TYPES} /></div>
        <div className="w-full sm:w-[210px] sm:[&>*]:!grid-cols-[50px_minmax(0,1fr)]"><SelectFilter label="Cơ sở" value={centerId} onChange={setCenterId} options={db.centers.map((c) => [c.id, c.name])} /></div>
        {period && <PeriodChip period={period} onClear={() => setPeriod(null)} />}
        {(status || type || centerId || period) && <Action icon={RotateCcw} onClick={clearFilter}>Bỏ lọc</Action>}
      </section>
      <div className="grid items-start gap-5 xl:grid-cols-[370px_minmax(0,1fr)]">
        <OrgTree title="Cây kỳ thi" nodes={nodes} selected={selected} onSelect={setSelected} searchPlaceholder="Tìm kỳ thi, cơ sở" status={status} initialOpen={[selected]} />
        <ExamDetail db={db} exam={exam} stage={stage} open={setDialog} />
      </div>
      {dialog === 'delete' && <ConfirmDelete title={`Xóa ${exam.name}?`} onClose={close} onConfirm={remove} label="Xóa kỳ thi" text={enrolled ? `${enrolled} thí sinh đã đăng ký sẽ bị gỡ khỏi kỳ thi, hồ sơ cá nhân vẫn được giữ.` : 'Kỳ thi chưa có thí sinh nào.'} />}
      {(dialog === 'create' || dialog === 'edit') && <ExamForm exam={dialog === 'edit' ? exam : null} onClose={close} onSaved={saved} />}
      {dialog === 'add' && <CandidateForm exams={db.exams.filter((e) => e.status !== 'hoan_thanh')} defaultExam={exam.id} onClose={close} onSaved={added} />}
      {dialog === 'import' && <ImportCandidates exam={exam} onClose={close} onDone={(count) => { setSelected(exam.id); notify(`Đã thêm ${count} thí sinh từ Excel.`); close(); }} />}
    </>
  );
}
