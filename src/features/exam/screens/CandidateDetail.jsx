import { useId, useRef, useState } from 'react';
import { ArrowLeft, CalendarDays, MapPin, Pencil } from 'lucide-react';
import clsx from 'clsx';
import { EmptyState } from '@/components/ui/EmptyState';
import { Tabs } from '@/components/ui/Tabs';
import { PhotoField } from '../components/PhotoField';
import { Action, ATTEMPT_TONE, EXAM_TONE, FOCUS, FieldError, ICON_TONE, INVALID, PANEL, Pill, REQUIRED, SubmitButton, STAGE_ICON, STAGE_TONE, VEHICLE_ICON, VEHICLE_TONE, focusInvalid } from '../components/parts';
import { Select } from '../components/Select';
import { notify } from '../components/Toast';
import { useErrors } from '../components/useErrors';
import { ATTEMPT_STATUS, EXAM_STATUS, STAGES } from '../data/mockData';
import { candidateLock, profileErrors, registrationLock, sbdProblem, updateCandidate, useExamData } from '../data/examStore';
import { tidyName } from './CandidateForm';

const fmtDate = (d) => d.split('-').reverse().join('/');
const TABS = [{ key: 'info', label: 'Thông tin cá nhân' }, { key: 'history', label: 'Lịch sử đăng ký thi' }];

const CONTROL = 'input !h-11 !px-3.5 !text-[14px] read-only:bg-bg-muted disabled:cursor-default disabled:bg-bg-muted disabled:!text-ink disabled:opacity-100';

/** Nhãn bên trái, ô bên phải; màn hẹp thì nhãn nằm trên. children(id, các thuộc tính báo lỗi) là ô nhập. */
function Row({ label, required, note, error, wide, children }) {
  const id = useId();
  return (
    <div className={clsx('grid items-start gap-x-4 gap-y-1.5 2xl:grid-cols-[112px_minmax(0,1fr)]', wide && 'sm:col-span-2')}>
      <label htmlFor={id} className={clsx('text-[14px] text-ink-soft 2xl:pt-3', required && REQUIRED)}>{label}</label>
      <div className="min-w-0">{children(id, error ? { 'aria-invalid': true, 'aria-describedby': `${id}-error`, className: clsx(CONTROL, INVALID) } : undefined)}{error ? <FieldError id={`${id}-error`}>{error}</FieldError> : note && <p className="mt-1 text-[13px] text-ink-soft">{note}</p>}</div>
    </div>
  );
}

const draftOf = (person, reg) => ({ sbd: reg?.sbd ?? '', name: person.name, cccd: person.cccd, dob: person.dob, gender: person.gender, phone: person.phone, address: person.address, photo: person.photo });

/** Hồ sơ dạng form. Bình thường chỉ xem, bấm Chỉnh sửa thì các ô mở ra để sửa tại chỗ, bấm Lưu mới ghi. */
function Profile({ person, current, startEditing, hidden }) {
  const db = useExamData();
  const { reg, exam, center, turns } = current ?? {};
  const [draft, setDraft] = useState(startEditing ? draftOf(person, reg) : null); // null = đang xem
  const form = useRef(null);
  const editing = Boolean(draft);
  const v = draft ?? draftOf(person, reg);
  const { errors, incomplete, clear, check } = useErrors([v.name, v.cccd, reg ? v.sbd : true]);
  const begin = (values) => { clear(...Object.keys(values)); setDraft((old) => ({ ...(old ?? draftOf(person, reg)), ...values })); };
  const sbdLocked = Boolean(reg && registrationLock(db, reg.id));
  const cccdLocked = Boolean(candidateLock(db, person.cccd));
  const field = (key, locked, clean = (t) => t) => ({ value: v[key], readOnly: !editing || locked, onChange: (e) => begin({ [key]: clean(e.target.value) }), autoComplete: 'off', className: CONTROL, placeholder: editing ? undefined : 'Chưa có' });
  const lockNote = editing && 'Đã có lượt thi, không đổi được';

  const save = (e) => {
    e.preventDefault();
    const values = { ...v, sbd: v.sbd.trim(), name: tidyName(v.name), phone: v.phone.trim(), address: v.address.trim() };
    const taken = db.candidates.some((c) => c.id !== person.id && c.cccd === values.cccd);
    if (!check({ sbd: reg && sbdProblem(db, exam, values.sbd, reg.id), ...(taken && { cccd: 'CCCD này là của một thí sinh khác.' }), ...profileErrors(db, values) })) { focusInvalid(form.current); return; }
    updateCandidate(person, reg, values);
    setDraft(null);
    notify(`Đã lưu thông tin của ${values.name}.`);
  };

  return (
    <section hidden={hidden} className={PANEL} aria-label="Thông tin cá nhân">
      <header className="flex min-h-[64px] flex-wrap items-center justify-between gap-3 border-b border-line px-6 py-3">
        <h2 className="text-[16px] font-semibold text-ink">{editing ? 'Chỉnh sửa thông tin thí sinh' : 'Thông tin thí sinh'}</h2>
        {!editing && <Action icon={Pencil} tone="primary" onClick={() => begin({})}>Chỉnh sửa</Action>}
      </header>
      <form ref={form} noValidate onSubmit={save} className="grid items-start gap-8 p-6 md:grid-cols-[240px_minmax(0,1fr)] xl:grid-cols-[270px_minmax(0,1fr)]">
        <div className="w-full max-w-[270px]">
          <PhotoField key={editing} photo={v.photo} name={person.name} onChange={(photo) => begin({ photo })} />
          {!editing && <p className="mt-4 flex justify-center"><Pill tone={person.photo ? 'success' : 'warning'}>{person.photo ? 'Đã có ảnh nhận diện' : 'Chưa có ảnh nhận diện'}</Pill></p>}
        </div>
        <div className="min-w-0">
          <div className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
            <Row label="SBD" required={editing} note={sbdLocked && lockNote} error={errors.sbd}>{(id, bad) => <input id={id} maxLength={12} {...field('sbd', sbdLocked || !reg)} {...bad} />}</Row>
            <Row label="Số CCCD" required={editing} note={cccdLocked && lockNote} error={errors.cccd}>{(id, bad) => <input id={id} inputMode="numeric" {...field('cccd', cccdLocked, (t) => t.replace(/\D/g, '').slice(0, 12))} {...bad} />}</Row>
            <Row label="Họ tên" required={editing} error={errors.name}>{(id, bad) => <input id={id} maxLength={70} {...field('name')} {...bad} />}</Row>
            <Row label="Ngày sinh" error={errors.dob}>{(id, bad) => (editing ? <input id={id} type="date" max={db.date} {...field('dob')} {...bad} /> : <input id={id} readOnly value={person.dob && fmtDate(person.dob)} placeholder="Chưa có" className={CONTROL} />)}</Row>
            <Row label="Giới tính">{(id) => (editing
              ? <Select id={id} value={v.gender} onChange={(gender) => begin({ gender })} placeholder="Chọn giới tính" options={[['Nam', 'Nam'], ['Nữ', 'Nữ']]} className={clsx(CONTROL, '!bg-bg-card')} />
              : <input id={id} readOnly value={v.gender} placeholder="Chưa có" className={CONTROL} />)}</Row>
            <Row label="Điện thoại" error={errors.phone}>{(id, bad) => <input id={id} type="tel" maxLength={20} {...field('phone')} {...bad} />}</Row>
            <Row label="Kỳ thi">{(id) => <input id={id} readOnly value={exam?.name ?? ''} placeholder="Chưa đăng ký" className={CONTROL} />}</Row>
            <Row label="Cơ sở">{(id) => <input id={id} readOnly value={center?.name ?? ''} placeholder="Chưa có" className={CONTROL} />}</Row>
            <Row label="Địa chỉ" wide>{(id) => <input id={id} maxLength={150} {...field('address')} />}</Row>
            {turns?.map((t) => <Row key={t.id} label={`Khu vực ${STAGES[t.stage].name.toLowerCase()}`}>{(id) => <input id={id} readOnly value={t.area?.name ?? 'Chưa phân phòng'} className={CONTROL} />}</Row>)}
          </div>
          {editing && (
            <div className="mt-6 flex flex-wrap items-center justify-end gap-3 border-t border-line pt-5">
              <button type="button" onClick={() => { setDraft(null); clear(...Object.keys(errors)); }} className={clsx(FOCUS, 'h-11 rounded-lg border border-line-strong bg-bg-card px-5 text-[14px] font-medium text-ink transition-colors hover:bg-bg-muted')}>Hủy</button>
              <SubmitButton dim={incomplete}>Lưu thay đổi</SubmitButton>
            </div>
          )}
        </div>
      </form>
    </section>
  );
}

/** Dòng thời gian các kỳ thi, mới nhất ở trên. Mỗi kỳ là một khối, bên trong mỗi bài thi một cột. */
function History({ joined }) {
  if (!joined.length) return <section className={PANEL}><EmptyState icon={CalendarDays} title="Chưa đăng ký kỳ thi nào" description="Hồ sơ vẫn được giữ để dùng lại khi thí sinh đăng ký kỳ thi mới." /></section>;
  return (
    <ol className="flex flex-col">
      {joined.map(({ reg, exam, center, turns }, i) => {
        const Vehicle = VEHICLE_ICON[reg.vehicle];
        const last = i === joined.length - 1;
        return (
          <li key={reg.id} className={clsx('relative flex gap-4 sm:gap-5', !last && 'pb-6')}>
            {!last && <span className="absolute bottom-0 left-[21px] top-12 w-px bg-line-strong" aria-hidden />}
            <span className={clsx('mt-3 grid h-11 w-11 shrink-0 place-items-center rounded-full', ICON_TONE[VEHICLE_TONE[reg.vehicle]])}><Vehicle size={21} aria-hidden /></span>
            <section className={clsx(PANEL, 'min-w-0 flex-1 overflow-hidden')} aria-label={exam.name}>
              <header className="flex flex-wrap items-start justify-between gap-3 px-6 py-5">
                <div>
                  <h2 className="text-[17px] font-semibold text-ink">{exam.name}</h2>
                  <p className="mt-1 text-[14px] text-ink-soft">{center.name}, số báo danh <b className="font-semibold tabular-nums text-ink">{reg.sbd}</b></p>
                </div>
                <Pill tone={EXAM_TONE[exam.status]}>{EXAM_STATUS[exam.status]}</Pill>
              </header>
              <ul className={clsx('grid border-t border-line max-md:divide-y md:divide-x md:divide-line max-md:divide-line', turns.length === 3 ? 'md:grid-cols-3' : 'md:grid-cols-2')}>
                {turns.map((t) => {
                  const Stage = STAGE_ICON[t.stage];
                  const date = exam.schedule[t.stage];
                  return (
                    <li key={t.id} className="flex flex-col gap-4 px-6 py-5">
                      <div className="flex items-center gap-3">
                        <span className={clsx('grid h-9 w-9 shrink-0 place-items-center rounded-lg', ICON_TONE[STAGE_TONE[t.stage]])}><Stage size={18} aria-hidden /></span>
                        <h3 className="text-[15px] font-semibold text-ink">{STAGES[t.stage].name}</h3>
                      </div>
                      <div className="flex flex-col gap-2 text-[14px]">
                        <p className={clsx('flex items-center gap-2.5', date ? 'text-ink' : 'text-ink-soft')}><CalendarDays size={16} className="shrink-0 text-ink-soft" aria-hidden />{date ? fmtDate(date) : 'Chưa chọn ngày'}</p>
                        <p className={clsx('flex items-center gap-2.5', t.area ? 'text-ink' : 'text-ink-soft')}><MapPin size={16} className="shrink-0 text-ink-soft" aria-hidden />{t.area?.name ?? 'Chưa phân phòng'}</p>
                      </div>
                      <div><Pill tone={ATTEMPT_TONE[t.status]}>{ATTEMPT_STATUS[t.status]}</Pill></div>
                    </li>
                  );
                })}
              </ul>
            </section>
          </li>
        );
      })}
    </ol>
  );
}

/** Hồ sơ của một thí sinh. joined: các lần đăng ký, mới nhất trước. examId: kỳ thi đang xem ở danh sách. */
export default function CandidateDetail({ person, joined, examId, startEditing, backLabel = 'Quản lý thí sinh', onBack }) {
  const [tab, setTab] = useState('info');
  const backBtn = (
    <button type="button" onClick={onBack} className={clsx(FOCUS, 'inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 shadow-2xs transition-colors hover:border-sky-300 hover:bg-sky-50 hover:text-sky-700 dark:border-ioc-border dark:bg-ioc-panel dark:text-ioc-text dark:hover:text-ioc-accent')}>
      <ArrowLeft size={14} aria-hidden />{backLabel}
    </button>
  );
  if (!person) return <><div className="mb-3">{backBtn}</div><section className={PANEL}><EmptyState title="Không tìm thấy thí sinh" description="Hồ sơ này đã bị xóa hoặc không còn trên hệ thống." /></section></>;
  const current = joined.find((x) => x.exam.id === examId) ?? joined[0];
  return (
    <>
      <div className="mb-3 flex flex-wrap items-center gap-3">
        {backBtn}
        <h2 className="m-0 text-base font-bold text-slate-900 dark:text-ioc-text">{person.name}</h2>
      </div>
      <Tabs className="overflow-y-hidden" tabs={TABS} value={tab} onChange={setTab} />
      <Profile key={current?.reg.id ?? person.id} person={person} current={current} startEditing={startEditing} hidden={tab !== 'info'} />
      {tab === 'history' && <History joined={joined} />}
    </>
  );
}
