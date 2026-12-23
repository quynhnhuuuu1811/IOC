import { useRef, useState } from 'react';
import { ArrowLeft, Check, Paperclip, RotateCcw, UserRoundPlus } from 'lucide-react';
import clsx from 'clsx';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import { AssignDialog } from '../components/AssignDialog';
import { Dialog, Note, SelectField, TextAreaField } from '../components/Dialog';
import { Face } from '../components/faces';
import { Action, CASE_TONE, FOCUS, FieldError, Info, PANEL, Pill, SubmitButton, focusInvalid } from '../components/parts';
import { notify } from '../components/Toast';
import { useErrors } from '../components/useErrors';
import { CASE_STATUS, DECISIONS, REASONS, STAGES } from '../data/mockData';
import { CURRENT_USER, assignCases, decideCase, reopenCase } from '../data/examStore';
import { cameraOf, isBlurred, isLowScore, placeOf, scoreText } from '../data/turns';

const MAX_FILE = 800_000;
const FILE_TYPES = ['application/pdf', 'image/png', 'image/jpeg'];
const HEADING = 'text-[16px] font-semibold text-ink';

/** Vào sai khu vực thì phải đối soát khu vực; đã có ảnh nhận diện thì không thể kết luận vắng mặt */
const decisionsFor = ({ file, turn }) => Object.entries(DECISIONS).filter(([key]) => ({
  dung_nguoi: file.reason !== 'sai_khu_vuc',
  dung_khu_vuc: file.reason === 'sai_khu_vuc',
  vang: !turn.capture,
}[key] ?? true)).map(([key, d]) => [key, d.label]);

const Shot = ({ caption, ...face }) => (
  <figure className="min-w-0 flex-1 max-w-[280px]">
    <Face {...face} className="aspect-square w-full !rounded-xl" />
    <figcaption className="mt-3 text-center text-[14px] text-ink-soft">{caption}</figcaption>
  </figure>
);

function DecisionForm({ row, onDone }) {
  const [key, setKey] = useState('');
  const [note, setNote] = useState('');
  const [file, setFile] = useState(null); // { name, url }
  const [fileError, setFileError] = useState('');
  const form = useRef(null);
  const { errors, incomplete, clear, check } = useErrors([key, note]);
  const attach = (e) => {
    const picked = e.target.files[0];
    e.target.value = '';
    if (!picked) return;
    if (picked.size > MAX_FILE || !FILE_TYPES.includes(picked.type)) { setFileError('Chỉ nhận file PDF, PNG hoặc JPG, tối đa 800 KB.'); return; }
    const reader = new FileReader();
    reader.onload = () => { setFile({ name: picked.name, url: reader.result }); setFileError(''); };
    reader.readAsDataURL(picked);
  };
  const submit = (e) => {
    e.preventDefault();
    if (!check({ key: !key && 'Vui lòng chọn kết luận.', note: !note.trim() && 'Vui lòng ghi căn cứ của kết luận.' })) { focusInvalid(form.current); return; }
    decideCase(row.file, key, note.trim(), file);
    onDone(DECISIONS[key].turn ? `Đã kết luận hồ sơ ${row.file.id}.` : 'Đã ghi yêu cầu bổ sung, hồ sơ vẫn đang xử lý.');
  };
  return (
    <form ref={form} noValidate onSubmit={submit} className="flex flex-col gap-5">
      <SelectField label="Kết luận" required error={errors.key} value={key} placeholder="Chọn kết luận" options={decisionsFor(row)} onChange={(value) => { setKey(value); clear('key'); }} />
      <TextAreaField label="Ghi chú và căn cứ" required error={errors.note} value={note} rows={4} maxLength={500} placeholder="Ghi kết quả đối chiếu hoặc nội dung cần bổ sung" onChange={(e) => { setNote(e.target.value); clear('note'); }} />
      <div>
        <label className={clsx('flex cursor-pointer items-center gap-2.5 rounded-lg border border-dashed px-3.5 py-3 text-[14px] text-ink transition-colors focus-within:ring-2 focus-within:ring-brand/50 hover:border-brand hover:bg-bg-muted', fileError ? 'border-ioc-danger' : 'border-line-strong')}>
          <Paperclip size={17} className="shrink-0 text-ink-soft" aria-hidden />
          <span className="min-w-0 truncate">{file?.name ?? 'Đính kèm biên bản (PDF, PNG, JPG)'}</span>
          <input type="file" accept=".pdf,.png,.jpg,.jpeg" onChange={attach} aria-invalid={Boolean(fileError) || undefined} className="sr-only" />
        </label>
        {fileError && <FieldError>{fileError}</FieldError>}
      </div>
      <SubmitButton icon={Check} dim={incomplete}>Lưu kết quả</SubmitButton>
    </form>
  );
}

function ReopenDialog({ item, onClose, onDone }) {
  const [reason, setReason] = useState('');
  const { errors, incomplete, clear, check } = useErrors([reason]);
  return (
    <Dialog icon={RotateCcw} title="Mở lại hồ sơ" description={`Hồ sơ ${item.id}`} submitLabel="Mở lại hồ sơ" incomplete={incomplete} onClose={onClose}
      onSubmit={() => { if (!check({ reason: !reason.trim() && 'Vui lòng ghi lý do mở lại.' })) return; reopenCase(item, reason.trim()); onDone(); }}>
      <TextAreaField label="Lý do mở lại" required error={errors.reason} value={reason} maxLength={500} onChange={(e) => { setReason(e.target.value); clear('reason'); }} />
    </Dialog>
  );
}

/** Màn xử lý một hồ sơ: đối chiếu ảnh và thông tin lượt thi ở bên trái, kết luận và lịch sử xử lý ở bên phải */
export default function ReviewDetail({ row, backLabel, onBack }) {
  const [dialog, setDialog] = useState(null); // 'assign' | 'reopen'
  const back = <button type="button" onClick={onBack} className={clsx(FOCUS, 'mb-3 inline-flex items-center gap-2 rounded text-[14px] font-medium text-brand-primary hover:underline dark:text-ioc-accent')}><ArrowLeft size={17} aria-hidden />{backLabel}</button>;
  if (!row) return <>{back}<section className={PANEL}><EmptyState title="Không tìm thấy hồ sơ" description="Hồ sơ này không còn trên hệ thống." /></section></>;
  const { file, turn, person, reg, exam, planned } = row;
  const closed = file.status === 'da_ket_luan';
  const done = (text) => { setDialog(null); notify(text); };
  return (
    <>
      {back}
      <PageHeader title={`Hồ sơ ${file.id}`} actions={!closed && (
        <>
          <Action icon={UserRoundPlus} onClick={() => setDialog('assign')}>Phân công</Action>
          {file.owner !== CURRENT_USER && <Action icon={Check} tone="primary" onClick={() => { assignCases([file.id], CURRENT_USER); done('Đã tiếp nhận hồ sơ.'); }}>Tiếp nhận</Action>}
        </>
      )} />
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        <section className={clsx(PANEL, 'min-w-0')} aria-label="Đối chiếu khuôn mặt">
          <header className="flex min-h-[60px] flex-wrap items-center justify-between gap-3 border-b border-line px-6 py-3">
            <h2 className={HEADING}>Đối chiếu khuôn mặt</h2>
            <Pill tone={CASE_TONE[file.status]}>{CASE_STATUS[file.status]}</Pill>
          </header>
          <div className="flex flex-col gap-6 p-6">
            <div className="flex justify-center gap-6">
              <Shot caption={turn.capture ? 'Ảnh nhận diện' : 'Chưa có ảnh nhận diện'} photo={turn.capture} blur={isBlurred(row)} alt={turn.capture ? `Ảnh nhận diện của ${person.name}` : 'Chưa có ảnh nhận diện'} variant="camera" />
              <Shot caption={person.photo ? 'Ảnh đăng ký' : 'Chưa có ảnh đăng ký'} photo={person.photo} alt={person.photo ? `Ảnh đăng ký của ${person.name}` : 'Chưa có ảnh đăng ký'} />
            </div>
            {planned && <Note tone="warning">Thí sinh được xếp ở {planned.name}, nhưng camera ghi nhận ở {row.area.name}.</Note>}
            <dl className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
              <Info label="Họ tên">{person.name}</Info>
              <Info label="SBD"><span className="tabular-nums">{reg.sbd}</span></Info>
              <Info label="Số CCCD"><span className="tabular-nums">{person.cccd}</span></Info>
              <Info label={turn.at ? 'Ngày giờ' : 'Ngày thi'}><span className="tabular-nums">{row.when}</span></Info>
              <Info label="Kỳ thi">{exam.name}</Info>
              <Info label="Bài thi">{STAGES[turn.stage].name}</Info>
              <Info label={turn.actualAreaId ? 'Khu vực' : 'Khu vực dự kiến'}>{placeOf(row)}</Info>
              <Info label="Camera">{cameraOf(row)}</Info>
              <Info label="Lý do hậu kiểm" bad={!closed}>{REASONS[file.reason]}</Info>
              <Info label="Ngưỡng điểm" bad={!closed && isLowScore(turn)}><span className="tabular-nums">{scoreText(turn)}</span></Info>
              <Info label="Phụ trách">{file.owner || 'Chưa phân công'}</Info>
            </dl>
          </div>
        </section>
        <div className="flex min-w-0 flex-col gap-5">
          <section className={clsx(PANEL, 'p-6')}>
            <h2 className={clsx(HEADING, 'mb-5')}>Kết quả hậu kiểm</h2>
            {closed ? (
              <div className="flex flex-col items-start gap-4">
                <p className="w-full rounded-lg bg-emerald-50 px-4 py-3 text-[14px] font-medium text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200">{file.result}</p>
                <Action icon={RotateCcw} onClick={() => setDialog('reopen')}>Mở lại hồ sơ</Action>
              </div>
            ) : <DecisionForm key={file.log.length} row={row} onDone={done} />}
          </section>
          <section className={clsx(PANEL, 'p-6')}>
            <h2 className={clsx(HEADING, 'mb-4')}>Lịch sử xử lý</h2>
            <ol className="flex flex-col gap-4 border-l border-line pl-4 text-[14px]">
              {file.log.map((l, i) => (
                <li key={file.log.length - i}>
                  <p className="break-words text-ink">{l.text}</p>
                  {l.file && <a href={l.file.url} download={l.file.name} className="mt-1 inline-flex max-w-full items-center gap-1.5 text-brand-primary hover:underline dark:text-ioc-accent"><Paperclip size={14} className="shrink-0" aria-hidden /><span className="truncate">{l.file.name}</span></a>}
                  <p className="mt-0.5 text-[13px] text-ink-soft">{l.who}, {l.time}</p>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>
      {dialog === 'assign' && <AssignDialog ids={[file.id]} onClose={() => setDialog(null)} onDone={(owner) => done(`Đã phân công hồ sơ cho ${owner}.`)} />}
      {dialog === 'reopen' && <ReopenDialog item={file} onClose={() => setDialog(null)} onDone={() => done('Đã mở lại hồ sơ.')} />}
    </>
  );
}
