import { useState } from 'react';
import { UserRoundPlus } from 'lucide-react';
import { Dialog, SelectField, TextField } from '../components/Dialog';
import { PhotoField } from '../components/PhotoField';
import { useErrors } from '../components/useErrors';
import { addCandidate, candidateErrors, profileErrors, useExamData } from '../data/examStore';

export const tidyName = (name) => name.trim().replace(/\s+/g, ' ').normalize();

/** Thêm thí sinh thủ công. exams: các kỳ thi còn nhận thí sinh. Sửa thí sinh thì làm ngay trên màn chi tiết. */
export default function CandidateForm({ exams, defaultExam, onClose, onSaved }) {
  const db = useExamData();
  const [v, set] = useState({ sbd: '', name: '', cccd: '', examId: defaultExam ?? '', photo: null });
  const { errors, incomplete, clear, check } = useErrors([v.sbd, v.name, v.cccd, v.examId]);
  // Đổi kỳ thi thì SBD và CCCD phải xét lại theo kỳ mới
  const edit = (values) => { clear(...Object.keys(values), ...(values.examId ? ['sbd', 'cccd'] : [])); set((old) => ({ ...old, ...values })); };
  const known = db.candidates.find((c) => c.cccd === v.cccd);
  const exam = exams.find((e) => e.id === v.examId);

  const typeCccd = (text) => {
    const cccd = text.replace(/\D/g, '').slice(0, 12);
    const match = db.candidates.find((c) => c.cccd === cccd);
    if (match) return edit({ cccd, name: match.name, photo: match.photo ?? v.photo });
    return edit(known ? { cccd, name: '', photo: null } : { cccd }); // rời khỏi hồ sơ cũ thì bỏ phần đã tự điền
  };
  const submit = () => {
    const values = { sbd: v.sbd.trim(), name: tidyName(v.name), cccd: v.cccd, photo: v.photo };
    const found = exam ? candidateErrors(db, exam, values) : { ...profileErrors(db, values), sbd: !values.sbd && 'Vui lòng nhập số báo danh.', examId: 'Vui lòng chọn kỳ thi.' };
    if (!check(found)) return;
    addCandidate(exam, values);
    onSaved(exam, values);
  };

  const joined = known && exam && db.registrations.some((r) => r.examId === exam.id && r.cccd === known.cccd);
  const cccdHint = known && !joined && <span className="font-medium text-emerald-700 dark:text-emerald-300">Đã có hồ sơ của {known.name}. Đã điền sẵn họ tên{known.photo ? ' và ảnh' : ', chưa có ảnh'}.</span>;
  return (
    <Dialog icon={UserRoundPlus} title="Thêm thí sinh" description="Nhập đủ 12 số CCCD, hệ thống tự tìm hồ sơ cũ nếu có." onClose={onClose} onSubmit={submit} submitLabel="Thêm thí sinh" incomplete={incomplete || Boolean(joined)}>
      <div className="grid gap-6 sm:grid-cols-[minmax(0,1fr)_210px]">
        <div className="flex flex-col gap-5">
          <TextField label="SBD" required error={errors.sbd} value={v.sbd} maxLength={12} autoComplete="off" placeholder={`Ví dụ: ${exam?.no ?? '12'}16`} onChange={(e) => edit({ sbd: e.target.value })} />
          <TextField label="Họ tên thí sinh" required error={errors.name} value={v.name} readOnly={Boolean(known)} maxLength={70} autoComplete="off" placeholder="Ví dụ: Nguyễn Văn A" onChange={(e) => edit({ name: e.target.value })} />
          <TextField label="Số CCCD" required error={joined ? `${known.name} đã có trong kỳ thi này.` : errors.cccd} value={v.cccd} hint={cccdHint} inputMode="numeric" autoComplete="off" placeholder="Đủ 12 chữ số" onChange={(e) => typeCccd(e.target.value)} />
          <SelectField label="Kỳ thi" required error={errors.examId} value={v.examId} placeholder="Chọn kỳ thi" options={exams.map((e) => [e.id, e.name])} onChange={(value) => edit({ examId: value })} />
        </div>
        <PhotoField label="Ảnh nhận diện" photo={v.photo} name={v.name} onChange={(photo) => edit({ photo })} className="max-w-[210px]" />
      </div>
    </Dialog>
  );
}
