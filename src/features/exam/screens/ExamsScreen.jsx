import { useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { CalendarDays, FileUp, IdCard, Lock, Pencil, Plus, Sparkles, Trash2 } from 'lucide-react';
import clsx from 'clsx';
import { Face } from '../components/faces';
import { OrgTree } from '../components/OrgTree';
import { PER_PAGE, Pager } from '../components/Pager';
import { Dialog, Note, SelectField, TextAreaField, TextField } from '../components/Dialog';
import { Action, Blank, DetailHeader, EXAM_TONE, ExportButton, FieldButton, IconButton, LIST_PANEL, ListHeader, NameLink, Pill, SPLIT, SPLIT_SIDE, SPLIT_TOP, STAGE_ICON, STAGE_TONE, TABLE, TABLE_BODY, TABLE_HEAD, TABLE_ROW, focusInvalid } from '../components/parts';
import { TextInput } from '../components/inputs';
import { notify } from '../components/Toast';
import { useErrors } from '../components/useErrors';
import { PeriodChip } from '../components/PeriodBar';
import { FilterGrid, SelectFilter } from '../components/filters';
import { inPeriod } from '../data/period';
import { EXAM_STATUS, EXAM_TYPES, STAGES, VEHICLES, examType, isOneDay, stagesOf, turnState } from '../data/mockData';
import { exportCandidates } from '../data/candidateSheet';
import { deleteExam, examLock, examAgeProblem, hasStarted, indexBy, isVerified, logExport, planExam, saveExam, setStageDate, stageStarted, useExamData, verifyState } from '../data/examStore';
import { examPath } from '../examNavigation';
import { LIMIT, badDates, lengthProblem, maxDate, needText, sameText, tidyText } from '../data/rules';
import { ConfirmDelete } from './AreasScreen';
import CandidateForm from './CandidateForm';
import ImportCandidates from './ImportCandidates';

let kept = null;

const fmtDate = (d) => d.split('-').reverse().join('/');
const placeAndDate = (db, exam) => `${db.centers.find((c) => c.id === exam.centerId).name} · ${fmtDate(exam.from)}`;

function ExamForm({ exam, onClose, onSaved }) {
  const db = useExamData();
  const locked = Boolean(exam && hasStarted(db, exam.id));
  const enrolled = exam ? db.registrations.filter((r) => r.examId === exam.id) : [];
  const [v, set] = useState({
    name: exam?.name ?? '', type: exam?.vehicles[0] ?? 'oto', centerId: exam?.centerId ?? '',
    from: exam?.from ?? '', to: exam?.to ?? '', description: exam?.description ?? '',
  });
  const { errors, incomplete, clear, mark, check } = useErrors([v.name, v.centerId, v.from]);
  const edit = (values) => { clear(...Object.keys(values), ...(['type', 'from', 'to'].some((k) => k in values) ? ['type', 'from', 'to'] : [])); set({ ...v, ...values }); };
  const center = db.centers.find((c) => c.id === v.centerId);
  const vehicles = [v.type];
  const oneDay = isOneDay(vehicles);
  const limit = maxDate(db.date);
  const fixed = locked || enrolled.length > 0;
  const missing = center ? stagesOf({ vehicles }).filter((s) => !db.areas.some((a) => a.centerId === center.id && a.active && a.stage === s)) : [];
  const field = (key) => ({ name: key, value: v[key], error: errors[key], onChange: (e) => edit({ [key]: e.target.value }) });
  const makeName = (e) => {
    if (center && v.from) { edit({ name: `Sát hạch ${VEHICLES[v.type].name.toLowerCase()} - ${center.name} - ${fmtDate(v.from)}` }); return; }
    clear('name');
    mark({ centerId: !center && 'Chọn cơ sở để sinh tên.', from: !v.from && `Chọn ${oneDay ? 'ngày thi' : 'ngày bắt đầu'} để sinh tên.` });
    focusInvalid(e.currentTarget.closest('dialog'));
  };
  const submit = (root) => {
    const name = tidyText(v.name);
    const to = oneDay ? '' : v.to;
    const { schedule } = planExam(exam, { vehicles, from: v.from });
    const early = v.from && Object.keys(schedule).find((s) => schedule[s] && schedule[s] < v.from);
    const late = to && Object.keys(schedule).find((s) => schedule[s] > to);
    const planned = (s) => `Phần thi ${STAGES[s].name.toLowerCase()} đang có lịch ngày ${fmtDate(schedule[s])}`;
    const ok = check({
      name: needText(name, LIMIT.name, 'Tên kỳ thi', 'Vui lòng nhập tên kỳ thi.') || (db.exams.some((x) => x.id !== exam?.id && sameText(x.name, name)) && 'Tên kỳ thi này đã có.'),
      type: enrolled.some((r) => !vehicles.includes(r.vehicle)) && 'Kỳ thi đã xếp thí sinh nên không đổi được loại.',
      centerId: !center && 'Vui lòng chọn cơ sở.',
      from: !v.from ? (oneDay ? 'Vui lòng chọn ngày thi.' : 'Vui lòng chọn ngày bắt đầu.')
        : !locked && v.from < db.date ? 'Ngày thi không được ở trong quá khứ.' : v.from > limit ? `Ngày thi không được sau ${fmtDate(limit)}.` : early ? `${planned(early)}, trước ngày bắt đầu này.` : exam && v.from !== exam.from && examAgeProblem(db, exam.id, v.from),
      to: to && v.from && to < v.from ? 'Đến ngày không được trước Từ ngày.' : to > limit ? `Đến ngày không được sau ${fmtDate(limit)}.` : late && `${planned(late)}, sau Đến ngày này.`,
      description: lengthProblem(v.description.trim(), LIMIT.description, 'Mô tả'),
      ...badDates(root),
    });
    if (ok) onSaved(saveExam(exam?.id, { name, centerId: v.centerId, vehicles, from: v.from, to, description: v.description.trim() }));
  };
  return (
    <Dialog icon={CalendarDays} title={exam ? 'Sửa kỳ thi' : 'Thêm kỳ thi'} onClose={onClose} onSubmit={submit} submitLabel={exam ? 'Lưu thay đổi' : 'Thêm kỳ thi'} incomplete={incomplete}>
      <TextField label="Tên kỳ thi" required {...field('name')} maxLength={LIMIT.name[1]} placeholder={`Ví dụ: Sát hạch ${v.type === 'moto' ? 'xe máy đợt 25' : 'ô tô đợt 14'}`}
        action={!exam && <FieldButton icon={Sparkles} label="Tự sinh tên" brand onClick={makeName} />} />
      <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
        <SelectField label="Loại kỳ thi" required error={errors.type} value={v.type} disabled={fixed} onChange={(value) => edit({ type: value })} options={EXAM_TYPES} />
        <SelectField label="Cơ sở" required error={errors.centerId} value={v.centerId} disabled={fixed} onChange={(value) => edit({ centerId: value })} placeholder={exam ? undefined : 'Chọn cơ sở'} options={db.centers.filter((c) => c.active || c.id === v.centerId).map((c) => [c.id, c.name])} />
        <TextField label={oneDay ? 'Ngày thi' : 'Từ ngày'} required type="date" min={locked ? undefined : db.date} max={limit} disabled={locked} {...field('from')} />
        {!oneDay && <TextField label="Đến ngày (không bắt buộc)" type="date" min={v.from || db.date} max={limit} {...field('to')} />}
      </div>
      {fixed && <Note>{locked ? `Kỳ thi đã có lượt thi nên không đổi được loại, cơ sở và ${oneDay ? 'ngày thi' : 'ngày bắt đầu'}.` : 'Kỳ thi đã xếp thí sinh nên không đổi được loại và cơ sở.'}</Note>}
      {missing.length > 0 && <Note tone="warning">{center.name} chưa có khu vực thi {missing.map((s) => STAGES[s].name.toLowerCase()).join(', ')}. Bạn vẫn tạo được kỳ thi, nhưng cần thêm loại xe và khu vực ở màn Quản lý khu vực trước khi nhập thí sinh.</Note>}
      <TextAreaField label="Mô tả" maxLength={LIMIT.description[1]} placeholder="Ví dụ: Hạng B, C1 (hoặc Hạng A1, A)" {...field('description')} />
    </Dialog>
  );
}

function dateProblem(db, exam, stage, date) {
  if (date < db.date) return 'Không chọn ngày đã qua';
  if (date > maxDate(db.date)) return `Không chọn ngày sau ${fmtDate(maxDate(db.date))}`;
  if (isOneDay(exam.vehicles)) return examAgeProblem(db, exam.id, date);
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

function StageDate({ db, exam, stage }) {
  const saved = exam.schedule[stage];
  const [draft, setDraft] = useState(saved);
  const [problem, setProblem] = useState('');
  const oneDay = isOneDay(exam.vehicles);
  const locked = oneDay ? hasStarted(db, exam.id) : stageStarted(db, exam.id, stage);
  const change = (date) => {
    setDraft(date);
    setProblem('');
    if (date === saved || (date && date < '2000')) return;
    if (!date && oneDay) return;
    const reason = date && dateProblem(db, exam, stage, date);
    if (reason) { setProblem(reason); return; }
    setStageDate(exam, stage, date);
    notify(date ? `Đã đặt ngày thi ${STAGES[stage].name.toLowerCase()} là ${fmtDate(date)}.` : `Đã bỏ ngày thi ${STAGES[stage].name.toLowerCase()}.`);
  };
  const message = problem || (draft ? '' : 'Chưa chọn ngày');
  if (locked) {
    return (
      <p title="Đã có lượt thi, không đổi được ngày" className="inline-flex h-9 items-center gap-2 whitespace-nowrap rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-600 dark:border-ioc-border dark:bg-ioc-panel2 dark:text-ioc-muted">
        <Lock size={13} aria-hidden />Ngày thi<b className="font-semibold tabular-nums text-slate-900 dark:text-ioc-text">{saved ? fmtDate(saved) : 'chưa chọn'}</b><span className="sr-only">Đã có lượt thi, không đổi được ngày</span>
      </p>
    );
  }
  return (
    <div>
      <label className="flex items-center gap-2.5 text-sm font-medium text-ink">
        <span className="whitespace-nowrap">Ngày thi</span>
        <TextInput compact type="date" value={draft} min={!oneDay && exam.from > db.date ? exam.from : db.date} max={exam.to || maxDate(db.date)} onChange={(e) => change(e.target.value)} onBlur={() => setDraft(saved)}
          aria-invalid={Boolean(message)} aria-describedby={message ? 'stage-date-note' : undefined}
          className="!w-[11.5rem]" />
      </label>
      <p id="stage-date-note" role="status" className={clsx('text-right text-sm font-medium text-ioc-danger', message && 'mt-1')}>{message}</p>
    </div>
  );
}

function useRoster(db, exam, stage) {
  return useMemo(() => {
    if (!exam) return [];
    const people = indexBy(db.candidates, 'cccd');
    const areas = indexBy(db.areas, 'id');
    const own = db.attempts.filter((a) => a.examId === exam.id);
    return db.registrations.filter((r) => r.examId === exam.id).flatMap((reg) => {
      const turns = own.filter((a) => a.regId === reg.id);
      const turn = stage ? turns.find((a) => a.stage === stage) : turns.find((a) => !isVerified(a)) ?? turns.at(-1);
      if (!turn) return [];
      return [{ reg, person: people[reg.cccd], area: areas[turn.areaId], state: stage ? turnState(turn) : verifyState(turns) }];
    });
  }, [db, exam, stage]);
}

const NARROW_HIDE = 'min-[1280px]:max-[1399px]:hidden';
const COLUMNS = ['STT', 'SBD', 'Ảnh', 'Họ tên', 'Ngày sinh', 'CCCD', 'Phòng/Khu vực', 'Trạng thái xác thực'];

function Roster({ rows, actions, startPage = 1, onOpen }) {
  const [page, setPage] = useState(startPage);
  if (!rows.length) {
    return (
      <div className="my-auto flex flex-col items-center pb-12 [&>:first-child]:pb-4">
        <Blank title="Chưa có thí sinh" description="Thêm từng thí sinh hoặc nhập cả danh sách từ file Excel." />
        <div className="flex flex-wrap justify-center gap-2">{actions}</div>
      </div>
    );
  }
  const now = Math.min(page, Math.ceil(rows.length / PER_PAGE));
  const start = (now - 1) * PER_PAGE;
  return (
    <>
      <div className="overflow-x-auto">
        <table className={TABLE}>
          <thead className={TABLE_HEAD}><tr>{COLUMNS.map((h) => <th key={h} scope="col" className={clsx('whitespace-nowrap', h === 'Ngày sinh' && NARROW_HIDE)}>{h}</th>)}</tr></thead>
          <tbody className={TABLE_BODY}>
            {rows.slice(start, start + PER_PAGE).map(({ reg, person, area, state }, i) => (
              <tr key={reg.id} className={TABLE_ROW}>
                <td className="tabular-nums text-slate-500 dark:text-ioc-muted">{start + i + 1}</td>
                <td className="font-mono font-semibold tabular-nums text-slate-600 dark:text-ioc-text">{reg.sbd}</td>
                <td><Face photo={person.photo} alt={`Ảnh ${person.name}`} className="h-9 w-9" /></td>
                <td className="min-w-[8.57rem]"><NameLink title={`Xem lịch sử đăng ký thi của ${person.name}`} onClick={() => onOpen(person, now)}>{person.name}</NameLink></td>
                <td className={clsx('whitespace-nowrap tabular-nums text-slate-600 dark:text-ioc-text', NARROW_HIDE)}>{person.dob ? fmtDate(person.dob) : '—'}</td>
                <td className="font-mono tabular-nums text-slate-600 dark:text-ioc-muted">{person.cccd}</td>
                <td className="min-w-[7.14rem] text-slate-600 dark:text-ioc-text">{area?.name ?? 'Chưa phân phòng'}</td>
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

function ExamDetail({ db, exam, stage, rows, closed, open, startPage, onOpen }) {
  if (!exam) return <section className="flex flex-col"><Blank icon={CalendarDays} title="Chưa chọn kỳ thi" description="Chọn một kỳ thi hoặc phần thi trên cây để xem danh sách thí sinh." /></section>;
  const addActions = (
    <>
      <Action icon={IdCard} tone="primary" reason={closed} onClick={() => open('scan')}>Quét CCCD</Action>
      <Action icon={FileUp} iconClassName="text-slate-500 dark:text-ioc-muted" reason={closed} onClick={() => open('import')}>Import Excel</Action>
    </>
  );
  return (
    <section className="flex min-w-0 flex-col" aria-label="Danh sách thí sinh">
      <DetailHeader title={`${exam.name}${stage ? `: ${STAGES[stage].name.toLowerCase()}` : ''}`} tone={EXAM_TONE[exam.status]} status={EXAM_STATUS[exam.status]} sub={placeAndDate(db, exam)}>
        {stage ? <StageDate key={`${exam.id}/${stage}`} db={db} exam={exam} stage={stage} /> : (
          <>
            <IconButton icon={Pencil} label={`Sửa ${exam.name}`} onClick={() => open('edit')} />
            <IconButton icon={Trash2} label={`Xóa ${exam.name}`} danger reason={examLock(db, exam.id)} onClick={() => open('delete')} />
          </>
        )}
      </DetailHeader>
      <Roster key={`${exam.id}/${stage ?? ''}`} rows={rows} actions={addActions} startPage={startPage} onOpen={onOpen} />
    </section>
  );
}

export default function ExamsScreen({ page }) {
  const db = useExamData();
  const navigate = useNavigate();
  const { state, key } = useLocation();
  const { focus } = state ?? {};
  const [last] = useState(() => (kept?.key === key ? kept : null));
  const [status, setStatus] = useState(last ? last.status : focus ? focus.status ?? '' : 'dang_dien_ra');
  const [type, setType] = useState(last?.type ?? '');
  const [centerId, setCenterId] = useState(last ? last.centerId : focus?.centerId ?? '');
  const [period, setPeriod] = useState(last ? last.period : focus?.period ?? null);
  const inFilter = (e) => (!type || e.vehicles.includes(type)) && (!centerId || e.centerId === centerId) && (!status || e.status === status) && (!period || Object.values(e.schedule).some((day) => inPeriod(period, day)));
  const clearFilter = () => { setStatus(''); setType(''); setCenterId(''); setPeriod(null); };
  const [selected, setSelected] = useState(() => last?.selected ?? db.exams.find(inFilter)?.id ?? '');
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
  const exam = db.exams.find((e) => e.id === examId && inFilter(e));
  const rows = useRoster(db, exam, stage);
  const closed = !exam ? 'Chọn một kỳ thi trước.' : exam.status === 'hoan_thanh' ? 'Kỳ thi đã hoàn thành nên không nhập thêm thí sinh.' : null;
  const download = () => {
    const count = exportCandidates(db, exam, stage);
    logExport(exam, count);
    notify(`Đã xuất ${count} thí sinh ra Excel.`);
  };
  const openPerson = (person, page) => {
    kept = { key, status, type, centerId, period, selected, page };
    navigate(`${examPath('thi-sinh')}/${person.id}?ky=${exam.id}`, { state: { fromList: true, tab: 'history', backLabel: 'Quản lý kỳ thi' } });
  };
  const close = () => setDialog(null);
  const saved = (id) => {
    notify(dialog === 'create' ? 'Đã thêm kỳ thi mới.' : 'Đã lưu thay đổi của kỳ thi.');
    if (dialog === 'create') { setSelected(id); clearFilter(); }
    close();
  };
  const added = (target, person, updated) => {
    if (target.id !== exam.id) { setSelected(target.id); clearFilter(); }
    notify(updated ? `Đã cập nhật hồ sơ của ${person.name}.` : `Đã thêm ${person.name} vào ${target.name}.`);
    close();
  };
  const remove = () => { setSelected(db.exams.find((e) => e.id !== exam.id && inFilter(e))?.id ?? ''); deleteExam(exam); notify(`Đã xóa ${exam.name}.`); close(); };
  const enrolled = exam ? db.registrations.filter((r) => r.examId === exam.id).length : 0;

  return (
    <>
      <div className={LIST_PANEL}>
        <ListHeader icon={CalendarDays} title={`Danh sách kỳ thi (${nodes.length})`}>
          <Action icon={FileUp} iconClassName="text-slate-500 dark:text-ioc-muted" title={exam && `Nhập thí sinh vào ${exam.name}`} reason={closed} onClick={() => setDialog('import')}>Import Excel</Action>
          <ExportButton empty={!exam ? 'Chọn một kỳ thi trước.' : rows.length ? null : 'Chưa có thí sinh để xuất.'} onClick={download} />
          <Action icon={Plus} iconClassName="text-slate-500 dark:text-ioc-muted" onClick={() => setDialog('create')}>Thêm kỳ thi</Action>
          <Action icon={IdCard} tone="primary" title={exam && `Quét CCCD để thêm thí sinh vào ${exam.name}`} reason={closed} onClick={() => setDialog('scan')}>Quét CCCD</Action>
        </ListHeader>
        <section className={clsx(SPLIT_TOP, 'px-4 py-3.5')} aria-label="Bộ lọc kỳ thi">
          <FilterGrid wideFirst={false}>
            <SelectFilter label="Trạng thái" value={status} onChange={setStatus} options={Object.entries(EXAM_STATUS)} />
            <SelectFilter label="Loại kỳ thi" value={type} onChange={setType} options={EXAM_TYPES} />
            <SelectFilter label="Cơ sở" value={centerId} onChange={setCenterId} options={db.centers.map((c) => [c.id, c.name])} />
          </FilterGrid>
          {period && <div className="mt-3"><PeriodChip period={period} onClear={() => setPeriod(null)} /></div>}
        </section>
        <div className={SPLIT}>
          <OrgTree className={SPLIT_SIDE} title="Cây kỳ thi" nodes={nodes} selected={selected} onSelect={setSelected} searchPlaceholder="Tìm kỳ thi, cơ sở" status={status} initialOpen={[selected]} noun="kỳ thi" />
          <ExamDetail {...{ db, exam, stage, rows, closed }} open={setDialog} onOpen={openPerson} startPage={last?.selected === selected ? last.page : 1} />
        </div>
      </div>
      {dialog === 'delete' && <ConfirmDelete title={`Xóa ${exam.name}?`} onClose={close} onConfirm={remove} label="Xóa kỳ thi" text={enrolled ? `${enrolled} thí sinh đã đăng ký sẽ bị gỡ khỏi kỳ thi, hồ sơ cá nhân vẫn được giữ.` : 'Kỳ thi chưa có thí sinh nào.'} />}
      {(dialog === 'create' || dialog === 'edit') && <ExamForm exam={dialog === 'edit' ? exam : null} onClose={close} onSaved={saved} />}
      {dialog === 'scan' && <CandidateForm exams={db.exams.filter((e) => e.status !== 'hoan_thanh')} defaultExam={exam.id} onClose={close} onSaved={added} />}
      {dialog === 'import' && <ImportCandidates exam={exam} onClose={close} onDone={(count) => { setSelected(exam.id); notify(`Đã thêm ${count} thí sinh từ Excel.`); close(); }} />}
    </>
  );
}
