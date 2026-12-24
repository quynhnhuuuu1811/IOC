import { useState } from 'react';
import { Images } from 'lucide-react';
import clsx from 'clsx';
import { Dialog, SelectField } from '../components/Dialog';
import { Face } from '../components/faces';
import { ImportResult, ValidRows } from '../components/ImportResult';
import { FieldError } from '../components/parts';
import { setPhotos, useExamData } from '../data/examStore';
import { PHOTO_ACCEPT, matchPhoto, readPhoto } from '../data/photos';

const MAX_FILES = 200;

/** Tải nhiều ảnh nhận diện cùng lúc, ghép với thí sinh theo tên file là SBD hoặc CCCD */
export default function ImportPhotos({ exam: initial, exams, onClose, onDone }) {
  const db = useExamData();
  const [examId, setExamId] = useState(initial.id);
  const [files, setFiles] = useState([]); // [{ name, photo, error }]
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [over, setOver] = useState(false);
  const exam = exams.find((e) => e.id === examId);

  const add = async (list) => {
    const picked = [...list];
    if (!picked.length) return;
    if (files.length + picked.length > MAX_FILES) { setError(`Mỗi lần tải tối đa ${MAX_FILES} ảnh.`); return; }
    setError('');
    setBusy(true);
    const read = [];
    for (const file of picked) {
      read.push(await readPhoto(file).then((photo) => ({ name: file.name, photo }), (e) => ({ name: file.name, error: e.message })));
    }
    setFiles((old) => [...old.filter((f) => !read.some((x) => x.name === f.name)), ...read]);
    setBusy(false);
  };

  const used = new Set();
  const rows = files.map((f) => {
    const person = f.error ? null : matchPhoto(db, exam, f.name);
    const problem = f.error ?? (!person ? 'Không có thí sinh nào khớp tên file. Đặt tên theo SBD hoặc CCCD.' : used.has(person.id) ? 'Thí sinh này đã có ảnh khác trong lần tải này.' : null);
    if (person) used.add(person.id);
    return { ...f, person, problem };
  });
  const good = rows.filter((r) => !r.problem);
  const bad = rows.filter((r) => r.problem);
  const submit = () => { setPhotos(good); onDone(good.length); };

  return (
    <Dialog icon={Images} size={files.length ? 'xl' : 'lg'} title="Import ảnh hàng loạt" description="Đặt tên file theo SBD hoặc CCCD, ví dụ 1304.jpg." onClose={onClose} onSubmit={submit}
      submitLabel={good.length ? `Lưu ${good.length} ảnh` : 'Lưu ảnh'} submitDisabled={busy || !good.length}>
      <SelectField label="Kỳ thi" value={examId} onChange={setExamId} options={exams.map((e) => [e.id, e.name])} hint="SBD được tìm trong kỳ thi này. CCCD được tìm trong tất cả hồ sơ." />
      <label onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); add(e.dataTransfer.files); }}
        className={clsx('relative flex cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed px-6 text-center transition-colors focus-within:ring-2 focus-within:ring-brand/50', files.length ? 'py-5' : 'py-10', over ? 'border-brand bg-brand/10' : error ? 'border-ioc-danger' : 'border-line-strong hover:border-brand hover:bg-brand/5')}>
        <input type="file" multiple accept={PHOTO_ACCEPT} aria-label="Chọn nhiều ảnh" onChange={(e) => { add(e.target.files); e.target.value = ''; }} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" />
        {!files.length && <span className="grid h-14 w-14 place-items-center rounded-xl bg-sky-50 text-sky-600 dark:bg-sky-900/40 dark:text-sky-300"><Images size={28} aria-hidden /></span>}
        <span>
          <span className="block text-[15px] font-semibold text-ink">{busy ? 'Đang đọc ảnh...' : files.length ? 'Kéo thêm ảnh hoặc bấm để chọn' : 'Kéo nhiều ảnh vào đây hoặc bấm để chọn'}</span>
          <span className="mt-0.5 block text-[14px] text-ink-soft">JPG, PNG hoặc WebP, tối đa {MAX_FILES} ảnh</span>
        </span>
      </label>
      {error && <FieldError className="!mt-0">{error}</FieldError>}
      {rows.length > 0 && !busy && (
        <ImportResult tone={!good.length ? 'danger' : bad.length ? 'warning' : 'success'} title={`Đã kiểm tra ${rows.length} ảnh: ${good.length} hợp lệ, ${bad.length} bị lỗi`}
          text={bad.length ? 'Ảnh lỗi sẽ không được lưu. Đổi tên hoặc thay file rồi chọn lại.' : `Bấm Lưu ${good.length} ảnh để hoàn tất.`}
          stats={[['Tổng số ảnh', rows.length], ['Ảnh mới', good.filter((r) => !r.person.photo).length], ['Thay ảnh cũ', good.filter((r) => r.person.photo).length], ['Lỗi', bad.length]]}
          columns={['STT', 'Tên file', 'Chi tiết nguyên nhân']} issues={bad.map((r) => [rows.indexOf(r) + 1, r.name, r.problem])} issueTitle={`Chi tiết các ảnh bị lỗi (${bad.length})`}>
          {good.length > 0 && (
            <ValidRows key={bad.length > 0} title={`Các ảnh hợp lệ (${good.length})`} open={!bad.length}>
              <table className="w-full text-left text-[14px]">
                <thead className="sticky top-0 z-10 bg-bg-muted text-[13px] text-ink [&_th]:!px-4 [&_th]:!py-2.5 [&_th]:text-left"><tr>{['Ảnh', 'Tên file', 'Thí sinh', 'Kết quả'].map((h) => <th key={h} scope="col" className="whitespace-nowrap font-semibold">{h}</th>)}</tr></thead>
                <tbody className="divide-y divide-line">
                  {good.map((r) => (
                    <tr key={r.name} className="[&>*]:px-4 [&>*]:py-2.5">
                      <td><Face photo={r.photo} alt={`Ảnh ${r.name}`} className="h-12 w-10" /></td>
                      <td className="break-all font-semibold text-slate-900 dark:text-ioc-text">{r.name}</td>
                      <td className="text-ink">{r.person.name}</td>
                      <td className="text-ink">{r.person.photo ? 'Thay ảnh cũ' : 'Thêm ảnh mới'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </ValidRows>
          )}
        </ImportResult>
      )}
    </Dialog>
  );
}
