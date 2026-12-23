import { useState } from 'react';
import { SelectField } from '../components/Dialog';
import { SheetImport } from '../components/SheetImport';
import { importCandidates, useExamData } from '../data/examStore';
import { downloadCandidateTemplate, readCandidates } from '../data/candidateSheet';

const COLUMNS = [
  { title: 'SBD', text: (r) => r.person.sbd },
  { title: 'Họ tên', text: (r) => r.person.name, strong: true },
  { title: 'CCCD', text: (r) => r.person.cccd },
];

/**
 * Nhập thí sinh từ Excel vào một kỳ thi.
 * exams: có thì là màn Quản lý thí sinh, người dùng chọn kỳ thi ngay trong hộp thoại.
 */
export default function ImportCandidates({ exam: initial, exams, onClose, onDone }) {
  const db = useExamData();
  const [examId, setExamId] = useState(initial?.id ?? '');
  const exam = exams ? exams.find((e) => e.id === examId) : initial;
  const known = new Set(db.candidates.map((c) => c.cccd));
  const isOld = (r) => known.has(r.person.cccd);

  return (
    <SheetImport noun="thí sinh" idTitle="SBD / Họ tên" required="SBD, Họ tên, CCCD" columns={COLUMNS} onClose={onClose}
      title={exams ? 'Import Excel' : 'Nhập thí sinh từ Excel'} description={exams ? 'Người đã có hồ sơ sẽ dùng lại ảnh cũ, người mới được tạo hồ sơ.' : exam.name}
      read={(file) => readCandidates(file, db, exam)} readKey={exam.id} onTemplate={() => downloadCandidateTemplate(exam)}
      okText={(r) => (isOld(r) ? 'Đã có hồ sơ, dùng lại ảnh cũ' : 'Người mới, tạo hồ sơ')}
      stats={(good) => [['Hồ sơ mới', good.filter((r) => !isOld(r)).length], ['Đã có hồ sơ', good.filter(isOld).length]]}
      onSubmit={(good) => { importCandidates(exam, good.map((r) => r.person)); onDone(good.length, exam); }}>
      {exams && <SelectField label="Kỳ thi" value={examId} onChange={setExamId} options={exams.map((e) => [e.id, e.name])} />}
    </SheetImport>
  );
}
