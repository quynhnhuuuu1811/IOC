import { useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { CalendarDays, FileDown, FileUp, Lock, Pencil, Plus, RotateCcw, Sparkles, Trash2 } from 'lucide-react';
import clsx from 'clsx';
import { EmptyState } from '@/components/ui/EmptyState';
import { Face } from '../components/faces';
import { OrgTree } from '../components/OrgTree';
import { PER_PAGE, Pager } from '../components/Pager';
import { Dialog, Note, SelectField, TextAreaField, TextField } from '../components/Dialog';
import { Action, ATTEMPT_TONE, EXAM_TONE, FieldError, PANEL, Pill, SPLIT, SPLIT_SIDE, SPLIT_TOP, STAGE_ICON, STAGE_TONE, TABLE_HEAD } from '../components/parts';
import { notify } from '../components/Toast';
import { useErrors } from '../components/useErrors';
import { PeriodChip } from '../components/PeriodBar';
import { SelectFilter } from '../components/filters';
import { inPeriod } from '../data/period';
import { ATTEMPT_STATUS, EXAM_STATUS, EXAM_TYPES, STAGES, VEHICLES, examType, isOneDay, stagesOf } from '../data/mockData';
import { exportCandidates } from '../data/candidateSheet';
import { deleteExam, examLock, hasStarted, indexBy, isVerified, logExport, planExam, saveExam, setStageDate, stageStarted, useExamData, verifyState } from '../data/examStore';
import { ConfirmDelete } from './AreasScreen';
import CandidateForm from './CandidateForm';
import ImportCandidates from './ImportCandidates';

const fmtDate = (d) => d.split('-').reverse().join('/');
/** Dòng phụ của kỳ thi trên cây và ở khung chi tiết: cơ sở và ngày bắt đầu */
const placeAndDate = (db, exam) => `${db.centers.find((c) => c.id === exam.centerId).name} · ${fmtDate(exam.from)}`;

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
  // Tự sinh tên cần cơ sở và ngày; bấm khi còn thiếu thì nhắc dưới nút, chọn đủ thì lời nhắc tự mất
  const [asked, setAsked] = useState(false);
  const lacking = [!center && 'Cơ sở', !v.from && (oneDay ? 'Ngày thi' : 'Từ ngày')].filter(Boolean).join(' và ');
  const makeName = () => {
    setAsked(Boolean(lacking));
    if (!lacking) edit({ name: `Sát hạch ${VEHICLES[v.type].name.toLowerCase()} - ${center.name} - ${fmtDate(v.from)}` });
  };
  const submit = () => {
    const name = v.name.trim();
    const to = oneDay ? '' : v.to;
    const { schedule } = planExam(exam, { vehicles, from: v.from });
    const early = v.from && Object.keys(schedule).find((s) => schedule[s] && schedule[s] < v.from);
    const late = to && Object.keys(schedule).find((s) => schedule[s] > to);
    const planned = (s) => `Phần thi ${STAGES[s].name.toLowerCase()} đang có lịch ngày ${fmtDate(schedule[s])}`;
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
      <div className={clsx(!exam && 'grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-2')}>
        <TextField label="Tên kỳ thi" required {...field('name')} maxLength={80} placeholder={`Ví dụ: Sát hạch ${v.type === 'moto' ? 'xe máy đợt 25' : 'ô tô đợt 14'}`} />
        {!exam && (
          <>
            {/* Lề trên bằng chiều cao nhãn để nút thẳng hàng với ô nhập */}
            <Action icon={Sparkles} iconClassName="text-[#0284c7] dark:text-ioc-accent" aria-describedby={asked && lacking ? 'auto-name-note' : undefined} className="mt-[1.375rem] !h-10" onClick={makeName}>Tự sinh tên</Action>
            <span role="status" className="col-span-full">{asked && lacking && <FieldError id="auto-name-note" className="justify-end">Chọn {lacking} trước khi sinh tên.</FieldError>}</span>
          </>
        )}
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <SelectField label="Loại kỳ thi" required error={errors.type} value={v.type} disabled={fixed} onChange={(value) => edit({ type: value })} options={EXAM_TYPES} hint={VEHICLES[v.type].classes} />
        <SelectField label="Cơ sở" required error={errors.centerId} value={v.centerId} disabled={fixed} onChange={(value) => edit({ centerId: value })} placeholder={exam ? undefined : 'Chọn cơ sở'} options={db.centers.filter((c) => c.active || c.id === v.centerId).map((c) => [c.id, c.name])} />
        <TextField label={oneDay ? 'Ngày thi' : 'Từ ngày'} required type="date" min={locked ? undefined : db.date} disabled={locked} {...field('from')} />
        {!oneDay && <TextField label="Đến ngày (không bắt buộc)" type="date" min={v.from || db.date} {...field('to')} />}
      </div>
      {fixed && <Note>{locked ? `Kỳ thi đã có lượt thi nên không đổi được loại, cơ sở và ${oneDay ? 'ngày thi' : 'ngày bắt đầu'}.` : 'Kỳ thi đã xếp thí sinh nên không đổi được loại và cơ sở.'}</Note>}
      {!exam && <Note>Hệ thống tạo sẵn {VEHICLES[v.type].stages.length} phần thi: {VEHICLES[v.type].stages.map((s) => STAGES[s].name).join(', ')}.{!oneDay && ' Phần thi lý thuyết tạm lấy theo Từ ngày. Khi có lịch các phần sau, chọn phần thi trên cây để đặt ngày.'}</Note>}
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
  // Không đổi được nữa thì chỉ hiện ngày, khỏi cần ô nhập và dòng giải thích
  if (locked) {
    return (
      <p title="Đã có lượt thi, không đổi được ngày" className="inline-flex h-9 items-center gap-2 whitespace-nowrap rounded-lg border border-slate-200 bg-slate-50 px-3 text-[13px] text-slate-600 dark:border-ioc-border dark:bg-ioc-panel2 dark:text-ioc-muted">
        <Lock size={13} aria-hidden />Ngày thi<b className="font-semibold tabular-nums text-slate-900 dark:text-ioc-text">{saved ? fmtDate(saved) : 'chưa chọn'}</b><span className="sr-only">Đã có lượt thi, không đổi được ngày</span>
      </p>
    );
  }
  return (
    <div>
      <label className="flex items-center gap-2.5 text-[14px] font-medium text-ink">
        <span className="whitespace-nowrap">Ngày thi</span>
        <input type="date" value={draft} min={!oneDay && exam.from > db.date ? exam.from : db.date} max={exam.to || undefined} onChange={(e) => change(e.target.value)} onBlur={() => setDraft(saved)}
          aria-invalid={Boolean(message)} aria-describedby={message ? 'stage-date-note' : undefined}
          className={clsx('input !h-9 !w-[160px] !text-[14px]', message && '!border-rose-300 !bg-rose-50 dark:!border-rose-800 dark:!bg-rose-950/40')} />
      </label>
      <p id="stage-date-note" role="status" className={clsx('text-right text-[12.5px] text-ioc-danger', message && 'mt-1')}>{message}</p>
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
      return [{ reg, person: people[reg.cccd], area: areas[turn.areaId], state: stage ? { tone: ATTEMPT_TONE[turn.status], label: ATTEMPT_STATUS[turn.status] } : verifyState(turns) }];
    });
  }, [db, exam, stage]);
}

/** Từ 1280 đến 1399px cây và bảng nằm cạnh nhau nên bảng hẹp, ẩn Ngày sinh để không phải cuộn ngang */
const NARROW_HIDE = 'min-[1280px]:max-[1399px]:hidden';
const COLUMNS = ['STT', 'SBD', 'Ảnh', 'Họ tên', 'Ngày sinh', 'CCCD', 'Phòng/Khu vực', 'Trạng thái xác thực'];

/** actions: các nút thêm thí sinh, hiện ở giữa khung khi danh sách còn trống */
function Roster({ rows, actions }) {
  const [page, setPage] = useState(1);
  if (!rows.length) {
    return (
      <div className="flex flex-col items-center pb-12 [&>:first-child]:pb-4">
        <EmptyState title="Chưa có thí sinh" description="Thêm từng thí sinh hoặc nhập cả danh sách từ file Excel." />
        <div className="flex flex-wrap justify-center gap-2">{actions}</div>
      </div>
    );
  }
  const now = Math.min(page, Math.ceil(rows.length / PER_PAGE));
  const start = (now - 1) * PER_PAGE;
  return (
    <>
      <div className="overflow-x-auto border-t border-slate-200 dark:border-ioc-border">
        <table className="w-full text-left text-[13px]">
          <thead className={TABLE_HEAD}><tr>{COLUMNS.map((h) => <th key={h} scope="col" className={clsx('whitespace-nowrap px-3 py-2.5 first:pl-4 last:pr-4', h === 'Ngày sinh' && NARROW_HIDE)}>{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-slate-200/80 dark:divide-ioc-border">
            {rows.slice(start, start + PER_PAGE).map(({ reg, person, area, state }, i) => (
              <tr key={reg.id} className="transition-colors hover:bg-slate-50/90 dark:hover:bg-ioc-panel2 [&>*]:px-3 [&>*]:py-2.5 [&>*:first-child]:pl-4 [&>*:last-child]:pr-4">
                <td className="tabular-nums text-slate-500 dark:text-ioc-muted">{start + i + 1}</td>
                <td className="font-mono font-semibold tabular-nums text-slate-700 dark:text-ioc-text">{reg.sbd}</td>
                <td><Face photo={person.photo} alt={`Ảnh ${person.name}`} className="h-9 w-9" /></td>
                <td className="min-w-[120px] font-semibold text-slate-900 dark:text-ioc-text">{person.name}</td>
                <td className={clsx('whitespace-nowrap tabular-nums text-slate-700 dark:text-ioc-text', NARROW_HIDE)}>{person.dob ? fmtDate(person.dob) : '—'}</td>
                <td className="font-mono text-xs tabular-nums text-slate-600 dark:text-ioc-muted">{person.cccd}</td>
                <td className="min-w-[100px] text-slate-700 dark:text-ioc-text">{area?.name ?? 'Chưa phân phòng'}</td>
                <td><Pill tone={state.tone}>{state.label}</Pill></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-auto"><Pager noun="thí sinh" page={now} total={rows.length} onChange={setPage} /></div>
    </>
  );
}

function ExamDetail({ db, exam, stage, open }) {
  const rows = useRoster(db, exam, stage);
  if (!exam) return <section><EmptyState icon={CalendarDays} title="Chưa chọn kỳ thi" description="Chọn một kỳ thi hoặc phần thi trên cây để xem danh sách thí sinh." /></section>;
  const done = db.attempts.filter((a) => a.examId === exam.id && (!stage || a.stage === stage) && isVerified(a)).length;
  const title = `${exam.name}${stage ? `: ${STAGES[stage].name.toLowerCase()}` : ''}`;
  const closed = exam.status === 'hoan_thanh' ? 'Kỳ thi đã hoàn thành nên không nhập thêm thí sinh.' : null;
  const addActions = (
    <>
      <Action icon={Plus} tone="primary" reason={closed} onClick={() => open('add')}>{rows.length ? 'Thêm thí sinh' : 'Thêm thí sinh thủ công'}</Action>
      <Action icon={FileUp} iconClassName="text-slate-500 dark:text-ioc-muted" reason={closed} onClick={() => open('import')}>{rows.length ? 'Nhập Excel' : 'Nhập file Excel'}</Action>
    </>
  );
  const download = () => {
    const count = exportCandidates(db, exam, stage);
    logExport(exam, count);
    notify(`Đã xuất ${count} thí sinh ra Excel.`);
  };
  return (
    <section className="flex min-w-0 flex-col" aria-label="Danh sách thí sinh">
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 border-b border-slate-100 px-4 py-2.5 dark:border-ioc-border">
        <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1 sm:flex-1 sm:flex-nowrap">
          <h2 title={title} className="truncate text-base font-bold text-slate-900 dark:text-ioc-text">{title}</h2>
          <Pill tone={EXAM_TONE[exam.status]}>{EXAM_STATUS[exam.status]}</Pill>
          <span className="shrink-0 whitespace-nowrap text-xs font-medium tabular-nums text-slate-500 dark:text-ioc-muted">{placeAndDate(db, exam)}</span>
        </div>
        {stage ? <StageDate key={`${exam.id}/${stage}`} db={db} exam={exam} stage={stage} /> : (
          <div className="flex gap-2">
            <Action icon={Pencil} tone="softBrand" onClick={() => open('edit')}>Sửa kỳ thi</Action>
            <Action icon={Trash2} tone="softDanger" reason={examLock(db, exam.id)} onClick={() => open('delete')}>Xóa kỳ thi</Action>
          </div>
        )}
      </header>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 px-4 py-2.5 text-[13px] text-slate-600 dark:text-ioc-muted">
        <span><b className="font-mono font-bold tabular-nums text-slate-900 dark:text-ioc-text">{rows.length}</b> thí sinh<span className="mx-1.5" aria-hidden>·</span><b className="font-mono font-bold tabular-nums text-slate-900 dark:text-ioc-text">{done}</b> lượt đã xác thực</span>
        {rows.length > 0 && (
          <div className="flex flex-wrap gap-2 sm:ml-auto">
            {addActions}
            <Action icon={FileDown} iconClassName="text-[#0284c7] dark:text-ioc-accent" onClick={download}>Xuất Excel</Action>
          </div>
        )}
      </div>
      <Roster key={`${exam.id}/${stage ?? ''}`} rows={rows} actions={addActions} />
    </section>
  );
}

export default function ExamsScreen({ page }) {
  const db = useExamData();
  const { focus } = useLocation().state ?? {}; // bộ lọc gắn sẵn khi mở từ Dashboard
  const [status, setStatus] = useState(focus ? focus.status ?? '' : 'dang_dien_ra'); // vào thẳng trang thì xem kỳ đang diễn ra
  const [type, setType] = useState('');
  const [centerId, setCenterId] = useState(focus?.centerId ?? '');
  const [period, setPeriod] = useState(focus?.period ?? null); // chỉ kỳ có bài thi trong khoảng ngày này
  const inFilter = (e) => (!type || e.vehicles.includes(type)) && (!centerId || e.centerId === centerId) && (!status || e.status === status) && (!period || Object.values(e.schedule).some((day) => inPeriod(period, day)));
  const clearFilter = () => { setStatus(''); setType(''); setCenterId(''); setPeriod(null); };
  const [selected, setSelected] = useState(() => db.exams.find(inFilter)?.id ?? '');
  const [dialog, setDialog] = useState(null);

  const nodes = useMemo(() => db.exams.filter(inFilter).map((e) => ({
    id: e.id, label: e.name, type: examType(e), sub: placeAndDate(db, e), icon: CalendarDays, tone: 'sky',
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
  const remove = () => { setSelected(db.exams.find((e) => e.id !== exam.id && inFilter(e))?.id ?? ''); deleteExam(exam); notify(`Đã xóa ${exam.name}.`); close(); };
  const enrolled = exam ? db.registrations.filter((r) => r.examId === exam.id).length : 0;

  return (
    <>
      <div className={clsx(PANEL, 'overflow-hidden')}>
        <section className={clsx(SPLIT_TOP, 'grid grid-cols-1 items-end gap-3 px-4 py-3.5 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_auto]')} aria-label="Bộ lọc kỳ thi">
          <SelectFilter label="Trạng thái" value={status} onChange={setStatus} options={Object.entries(EXAM_STATUS)} />
          <SelectFilter label="Loại kỳ thi" value={type} onChange={setType} options={EXAM_TYPES} />
          <SelectFilter label="Cơ sở" value={centerId} onChange={setCenterId} options={db.centers.map((c) => [c.id, c.name])} />
          <div className="flex flex-wrap items-center gap-2 lg:justify-end">
            {period && <PeriodChip period={period} onClear={() => setPeriod(null)} />}
            {(status || type || centerId || period) && <Action icon={RotateCcw} onClick={clearFilter}>Bỏ lọc</Action>}
            <Action icon={Plus} tone="primary" onClick={() => setDialog('create')}>Tạo kỳ thi</Action>
          </div>
        </section>
        <div className={SPLIT}>
          <OrgTree className={SPLIT_SIDE} title="Cây kỳ thi" nodes={nodes} selected={selected} onSelect={setSelected} searchPlaceholder="Tìm kỳ thi, cơ sở" status={status} initialOpen={[selected]} noun="kỳ thi" />
          <ExamDetail db={db} exam={exam} stage={stage} open={setDialog} />
        </div>
      </div>
      {dialog === 'delete' && <ConfirmDelete title={`Xóa ${exam.name}?`} onClose={close} onConfirm={remove} label="Xóa kỳ thi" text={enrolled ? `${enrolled} thí sinh đã đăng ký sẽ bị gỡ khỏi kỳ thi, hồ sơ cá nhân vẫn được giữ.` : 'Kỳ thi chưa có thí sinh nào.'} />}
      {(dialog === 'create' || dialog === 'edit') && <ExamForm exam={dialog === 'edit' ? exam : null} onClose={close} onSaved={saved} />}
      {dialog === 'add' && <CandidateForm exams={db.exams.filter((e) => e.status !== 'hoan_thanh')} defaultExam={exam.id} onClose={close} onSaved={added} />}
      {dialog === 'import' && <ImportCandidates exam={exam} onClose={close} onDone={(count) => { setSelected(exam.id); notify(`Đã thêm ${count} thí sinh từ Excel.`); close(); }} />}
    </>
  );
}
