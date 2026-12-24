import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Check, ImageUp, LoaderCircle, Maximize2, Paperclip, RotateCcw } from 'lucide-react';
import clsx from 'clsx';
import { EmptyState } from '@/components/ui/EmptyState';
import { Dialog, Note, SelectField, TextAreaField } from '../components/Dialog';
import { Face } from '../components/faces';
import { Action, CASE_TONE, FOCUS, FieldError, Info, PANEL, Pill, SubmitButton, focusInvalid } from '../components/parts';
import { notify, notifyError } from '../components/Toast';
import { useErrors } from '../components/useErrors';
import { CASE_STATUS, DECISIONS, STAGES } from '../data/mockData';
import { decideCase, recognizeAgain, reopenCase } from '../data/examStore';
import { MAX_REVIEW_FILE, matchScore, readPhoto } from '../data/photos';
import { PASS_SCORE, cameraOf, isBlurred, isLowScore, placeOf, scoreText } from '../data/turns';

const FILE_TYPES = ['application/pdf', 'image/png', 'image/jpeg'];
// Cỡ chữ của màn này theo các màn danh sách: tiêu đề khung text-sm, nội dung text-[13px], dòng phụ text-xs
const HEADING = 'text-sm font-bold text-slate-900 dark:text-ioc-text';

/** Màu khối kết luận theo trạng thái của lượt thi sau kết luận */
const RESULT_BOX = {
  thu_cong: 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-300',
  sai_nguoi: 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800/70 dark:bg-rose-950/60 dark:text-rose-300',
};

/* ---------- Hai ảnh đối chiếu ---------- */

const SHOT = 'aspect-square w-full !rounded-xl border border-slate-200 dark:border-ioc-border';
const ON_PHOTO = clsx(FOCUS, 'inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-white px-3.5 text-[13px] font-semibold text-slate-800 shadow-xs transition-colors hover:bg-sky-50 hover:text-sky-700');
// Máy cảm ứng không rê chuột được nên nút luôn hiện, nằm sát đáy ảnh
const OVERLAY = 'absolute inset-0 flex flex-col items-center justify-center gap-2 rounded-xl bg-slate-900/50 p-3 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 motion-reduce:transition-none [@media(hover:none)]:justify-end [@media(hover:none)]:bg-transparent [@media(hover:none)]:opacity-100';

/** Khung ảnh có nút phóng to ở góc trên bên phải. children: lớp phủ trên ảnh; hint: dòng mô tả nhỏ dưới nhãn */
function Shot({ caption, hint, onZoom, children, ...face }) {
  return (
    <figure className="min-w-0 max-w-[20rem] flex-1">
      <div className="group relative">
        <Face {...face} className={SHOT} />
        {children}
        {onZoom && (
          <button type="button" onClick={onZoom} aria-label={`Phóng to ${caption.toLowerCase()}`} title="Phóng to ảnh"
            className={clsx(FOCUS, 'absolute right-2 top-2 z-10 grid h-8 w-8 cursor-pointer place-items-center rounded-lg bg-black/60 text-white transition-colors hover:bg-black/80')}>
            <Maximize2 size={15} aria-hidden />
          </button>
        )}
      </div>
      <figcaption className="mt-2.5 text-center text-[13px] font-medium text-slate-700 dark:text-ioc-text">{caption}</figcaption>
      {hint}
    </figure>
  );
}

/** Ảnh nhận diện: rê chuột để thay bằng ảnh trong máy, hệ thống nhận diện lại ngay. locked: hồ sơ đã kết luận thì chỉ xem. */
function CaptureShot({ row, locked, onZoom }) {
  const { turn, person, file } = row;
  const [next, setNext] = useState(null); // { photo, name } ảnh đang chờ nhận diện
  const [error, setError] = useState('');
  const input = useRef(null);
  useEffect(() => {
    if (!next || locked) return undefined; // kết luận xong giữa chừng thì không ghi đè nữa
    let live = true;
    matchScore(next.photo, person.photo).then((score) => {
      if (!live) return;
      recognizeAgain(file, { ...next, score });
      setNext(null);
      if (score >= PASS_SCORE) notify(`Nhận diện lại thành công, ngưỡng điểm ${scoreText({ score })}.`);
      else notifyError(`Nhận diện lại không thành công, ngưỡng điểm ${scoreText({ score })}.`);
    });
    return () => { live = false; };
  }, [next, locked]);
  const start = (values) => (person.photo ? setNext(values) : setError('Thí sinh chưa có ảnh đăng ký để đối chiếu.'));
  const pick = async (e) => {
    const picked = e.target.files[0];
    e.target.value = '';
    if (!picked) return;
    setError('');
    if (!['image/jpeg', 'image/png'].includes(picked.type)) { setError('Chỉ nhận ảnh JPG hoặc PNG.'); return; }
    if (picked.size > MAX_REVIEW_FILE) { setError('Ảnh vượt quá 5 MB.'); return; }
    try { start({ photo: await readPhoto(picked), name: picked.name }); } catch (x) { setError(x.message); }
  };
  const caption = turn.capture ? 'Ảnh nhận diện' : 'Chưa có ảnh nhận diện';
  return (
    <Shot caption={caption} onZoom={turn.capture && !next ? onZoom : undefined}
      photo={next?.photo ?? turn.capture} blur={!next && isBlurred(row)} alt={turn.capture ? `Ảnh nhận diện của ${person.name}` : caption} variant={next || typeof turn.capture === 'string' ? 'sample' : 'camera'}
      hint={!locked && (
        <>
          <p className="mt-0.5 text-center text-xs text-slate-500 dark:text-ioc-muted">Rê chuột vào ảnh để thay ảnh mới (JPG, PNG ≤ 5MB)</p>
          <div role="alert">{error && <FieldError className="justify-center">{error}</FieldError>}</div>
        </>
      )}>
      {next && <span role="status" className="absolute inset-0 flex flex-col items-center justify-center gap-2 rounded-xl bg-slate-900/60 text-[13px] font-semibold text-white"><LoaderCircle size={28} className="animate-spin motion-reduce:animate-none" aria-hidden />Đang nhận diện lại</span>}
      {!locked && !next && (
        <span className={OVERLAY}>
          <button type="button" onClick={() => input.current.click()} className={ON_PHOTO}><ImageUp size={15} aria-hidden />Thay ảnh</button>
        </span>
      )}
      <input ref={input} type="file" accept=".jpg,.jpeg,.png" onChange={pick} tabIndex={-1} aria-label="Chọn ảnh nhận diện mới" className="sr-only" />
    </Shot>
  );
}

/** Xem một ảnh phóng to, giữ nguyên tỉ lệ ảnh gốc */
const ZoomDialog = ({ title, description, onClose, ...face }) => (
  <Dialog size="xl" icon={Maximize2} title={title} description={description} onClose={onClose}>
    <Face {...face} className="h-[68vh] w-full grid-rows-1 !rounded-xl [&_img]:!object-contain" />
  </Dialog>
);

/* ---------- Kết luận ---------- */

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
    if (!FILE_TYPES.includes(picked.type)) { setFileError('Chỉ nhận file PDF, PNG hoặc JPG.'); return; }
    if (picked.size > MAX_REVIEW_FILE) { setFileError('File vượt quá 5 MB.'); return; }
    const reader = new FileReader();
    reader.onload = () => { setFile({ name: picked.name, url: reader.result }); setFileError(''); };
    reader.readAsDataURL(picked);
  };
  const submit = (e) => {
    e.preventDefault();
    if (!check({ key: !key && 'Vui lòng chọn kết luận.', note: !note.trim() && 'Vui lòng nhập lý do.' })) { focusInvalid(form.current); return; }
    decideCase(row.file, key, note.trim(), file);
    onDone(`Đã kết luận hồ sơ ${row.file.id}.`);
  };
  return (
    <form ref={form} noValidate onSubmit={submit} className="flex flex-col gap-4 [&_.input]:!text-[0.8125rem] [&_button.input]:!h-9">
      <SelectField label="Kết luận" required error={errors.key} value={key} placeholder="Chọn kết luận" options={Object.entries(DECISIONS).map(([id, d]) => [id, d.label])} onChange={(value) => { setKey(value); clear('key'); }} />
      <TextAreaField label="Lý do" required error={errors.note} value={note} rows={4} maxLength={500} placeholder="Nhập lý do của kết luận" onChange={(e) => { setNote(e.target.value); clear('note'); }} />
      <div>
        <label className={clsx('flex cursor-pointer items-center gap-2.5 rounded-lg border border-dashed px-3 py-2.5 text-[13px] text-ink transition-colors focus-within:ring-2 focus-within:ring-brand/50 hover:border-brand hover:bg-bg-muted', fileError ? 'border-ioc-danger' : 'border-line-strong')}>
          <Paperclip size={15} className="shrink-0 text-ink-soft" aria-hidden />
          <span className="min-w-0 truncate">{file?.name ?? 'Đính kèm biên bản (PDF, PNG, JPG ≤ 5MB)'}</span>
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
  const [dialog, setDialog] = useState(null); // 'reopen' | 'capture' | 'sample' (hai loại sau là phóng to ảnh)
  const backBtn = (
    <button type="button" onClick={onBack} className={clsx(FOCUS, 'inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 shadow-2xs transition-colors hover:border-sky-300 hover:bg-sky-50 hover:text-sky-700 dark:border-ioc-border dark:bg-ioc-panel dark:text-ioc-text dark:hover:text-ioc-accent')}>
      <ArrowLeft size={14} aria-hidden />{backLabel}
    </button>
  );
  if (!row) return <><div className="mb-3">{backBtn}</div><section className={PANEL}><EmptyState title="Không tìm thấy hồ sơ" description="Hồ sơ này không còn trên hệ thống." /></section></>;
  const { file, turn, person, reg, exam, planned } = row;
  const closed = file.status === 'da_ket_luan';
  const sample = { caption: person.photo ? 'Ảnh đăng ký' : 'Chưa có ảnh đăng ký', photo: person.photo, alt: person.photo ? `Ảnh đăng ký của ${person.name}` : 'Chưa có ảnh đăng ký' };
  const who = `${person.name}, SBD ${reg.sbd}`;
  const done = (text) => { setDialog(null); notify(text); };
  return (
    <>
      <div className="mb-3.5 flex flex-wrap items-center gap-3">
        {backBtn}
        <h2 className="m-0 min-w-0 text-base font-bold text-slate-900 dark:text-ioc-text">{person.name}</h2>
        <span className="text-xs font-medium text-slate-500 dark:text-ioc-muted">Hồ sơ {file.id}</span>
      </div>
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        <section className={clsx(PANEL, 'min-w-0')} aria-label="Đối chiếu khuôn mặt">
          <header className="flex min-h-[3.25rem] flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-2">
            <h2 className={HEADING}>Đối chiếu khuôn mặt</h2>
            <Pill tone={CASE_TONE[file.status]}>{CASE_STATUS[file.status]}</Pill>
          </header>
          <div className="flex flex-col gap-5 p-5">
            <div className="flex justify-center gap-5">
              <CaptureShot row={row} locked={closed} onZoom={() => setDialog('capture')} />
              <Shot {...sample} onZoom={person.photo ? () => setDialog('sample') : undefined} />
            </div>
            {planned && <Note tone="warning">Thí sinh được xếp ở {planned.name}, nhưng thiết bị ghi nhận ở {row.area.name}.</Note>}
            <dl className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
              <Info compact label="SBD">{reg.sbd}</Info>
              <Info compact label="Số CCCD">{person.cccd}</Info>
              <Info compact label="Kỳ thi">{exam.name}</Info>
              <Info compact label="Phần thi">{STAGES[turn.stage].name}</Info>
              <Info compact label={turn.actualAreaId ? 'Khu vực' : 'Khu vực dự kiến'}>{placeOf(row)}</Info>
              <Info compact label="Thiết bị">{cameraOf(row)}</Info>
              <Info compact label={turn.at ? 'Ngày giờ' : 'Ngày thi'}>{row.when}</Info>
              <Info compact label="Ngưỡng điểm" bad={!closed && isLowScore(turn)}>{scoreText(turn)}</Info>
            </dl>
          </div>
        </section>
        <div className="flex min-w-0 flex-col gap-5">
          <section className={clsx(PANEL, 'p-5')}>
            <h2 className={clsx(HEADING, 'mb-4')}>Kết quả hậu kiểm</h2>
            {closed ? (
              <div className="flex flex-col items-start gap-4">
                <div className={clsx('w-full rounded-lg border px-3.5 py-2.5 text-[13px]', RESULT_BOX[turn.status])}>
                  <p className="font-semibold">{file.result}</p>
                  {file.note && <p className="mt-1 break-words text-slate-700 dark:text-ioc-text">{file.note}</p>}
                </div>
                <Action icon={RotateCcw} onClick={() => setDialog('reopen')}>Mở lại hồ sơ</Action>
              </div>
            ) : <DecisionForm row={row} onDone={done} />}
          </section>
          <section className={clsx(PANEL, 'p-5')}>
            <h2 className={clsx(HEADING, 'mb-3')}>Lịch sử xử lý</h2>
            <ol className="flex flex-col gap-4 border-l border-line pl-4 text-[13px]">
              {file.log.map((l, i) => (
                <li key={file.log.length - i}>
                  <p className="break-words text-ink">{l.text}</p>
                  {l.file && <a href={l.file.url} download={l.file.name} className="mt-1 inline-flex max-w-full items-center gap-1.5 text-brand-primary hover:underline dark:text-ioc-accent"><Paperclip size={14} className="shrink-0" aria-hidden /><span className="truncate">{l.file.name}</span></a>}
                  <p className="mt-0.5 text-xs text-ink-soft">{l.who}, {l.time}</p>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>
      {dialog === 'capture' && <ZoomDialog title="Ảnh nhận diện" description={who} photo={turn.capture} blur={isBlurred(row)} alt={`Ảnh nhận diện của ${person.name}`} onClose={() => setDialog(null)} />}
      {dialog === 'sample' && <ZoomDialog title="Ảnh đăng ký" description={who} photo={sample.photo} alt={sample.alt} onClose={() => setDialog(null)} />}
      {dialog === 'reopen' && <ReopenDialog item={file} onClose={() => setDialog(null)} onDone={() => done('Đã mở lại hồ sơ.')} />}
    </>
  );
}
