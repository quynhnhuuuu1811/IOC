import { ATTEMPT_STATUS, STAGES, pad, stagesOf } from './mockData';
import { candidateErrors, indexBy, onlyErrors } from './examStore';
import { downloadTemplate, fileName, findRepeats, fold, issuesOf, readTable, tidy } from './sheetTable';
import { downloadWorkbook } from './xlsx';

/** Danh sách thí sinh của kỳ thi dưới dạng Excel. File xuất ra nhập lại được vào kỳ thi khác. */

/** Cột trong file nhập, dùng chung cho Quản lý kỳ thi và Quản lý thí sinh */
const FIELDS = [
  { key: 'sbd', title: 'SBD', names: ['sbd', 'so bao danh'], need: true, sample: '1216', note: 'Không trùng trong cùng kỳ thi' },
  { key: 'name', title: 'Họ tên', names: ['ho ten', 'ho va ten', 'ho ten thi sinh'], need: true, sample: 'Nguyễn Văn A' },
  { key: 'cccd', title: 'CCCD', names: ['cccd', 'so cccd', 'can cuoc cong dan'], need: true, sample: '046200000001', note: 'Đủ 12 chữ số', length: 12 },
  { key: 'dob', title: 'Ngày sinh', names: ['ngay sinh'], sample: '15/08/2000', note: 'Ngày/tháng/năm', format: 'date' },
  { key: 'gender', title: 'Giới tính', names: ['gioi tinh'], sample: 'Nam', note: 'Nam hoặc Nữ', list: ['Nam', 'Nữ'] },
  { key: 'phone', title: 'Điện thoại', names: ['dien thoai', 'so dien thoai', 'sdt'], sample: '0900000001', note: 'Bắt đầu bằng 0 hoặc +84' },
  { key: 'address', title: 'Địa chỉ', names: ['dia chi'], sample: 'Phường Thuận Hóa, TP Huế' },
];

/* ---------- Xuất ---------- */

/** Có stage thì chỉ xuất thí sinh và cột của bài thi đó. Trả về số thí sinh đã xuất. */
export function exportCandidates(db, exam, stage) {
  const people = indexBy(db.candidates, 'cccd');
  const areas = indexBy(db.areas, 'id');
  const turns = indexBy(db.attempts.filter((a) => a.examId === exam.id), 'id');
  const stages = stage ? [stage] : stagesOf(exam);
  const regs = db.registrations.filter((r) => r.examId === exam.id && stages.some((s) => turns[`${r.id}-${s}`]));
  const columns = ['STT', ...FIELDS.map((f) => f.title), 'Ảnh nhận diện', ...stages.flatMap((s) => [`${STAGES[s].name}: ngày thi`, `${STAGES[s].name}: khu vực`, `${STAGES[s].name}: xác thực`, `${STAGES[s].name}: thời gian`])];
  const rows = regs.map((r, i) => {
    const p = people[r.cccd];
    return [i + 1, r.sbd, p.name, p.cccd, p.dob, p.gender, p.phone, p.address, p.photo ? 'Đã có' : 'Chưa có', ...stages.flatMap((s) => {
      const a = turns[`${r.id}-${s}`];
      return [exam.schedule[s] || 'Chưa chọn ngày', areas[a.areaId]?.name ?? 'Chưa phân phòng', ATTEMPT_STATUS[a.status], a.at ? new Date(a.at).toLocaleString('vi-VN') : ''];
    })];
  });
  downloadWorkbook(fileName(exam.name, stage ? STAGES[stage].name : ''), [{ name: 'Thí sinh', columns, rows, formats: columns.map((h) => (h === 'Ngày sinh' || h.endsWith(': ngày thi') ? 'date' : undefined)) }]);
  return rows.length;
}

/** Xuất đúng những dòng đang hiện ở màn Quản lý thí sinh */
export function exportRegistrations(rows, name) {
  downloadWorkbook(fileName(name), [{
    name: 'Thí sinh',
    columns: ['STT', 'SBD', 'Họ tên', 'CCCD', 'Kỳ thi', 'Phòng / Khu vực', 'Ảnh nhận diện'],
    rows: rows.map(({ reg, person, exam, area }, i) => [i + 1, reg.sbd, person.name, person.cccd, exam.name, area?.name ?? 'Chưa phân phòng', person.photo ? 'Đã có' : 'Chưa có']),
  }]);
}
export function exportPeople(rows) {
  downloadWorkbook(fileName('Tat ca thi sinh'), [{
    name: 'Thí sinh',
    columns: ['STT', 'Họ tên', 'CCCD', 'Số kỳ đã tham gia', 'Các kỳ thi', 'Ảnh nhận diện'],
    rows: rows.map(({ person, joined }, i) => [i + 1, person.name, person.cccd, joined.length, joined.map((x) => x.exam.name).join(', '), person.photo ? 'Đã có' : 'Chưa có']),
  }]);
}

export const downloadCandidateTemplate = (exam) => downloadTemplate(fileName('Mau nhap thi sinh', exam.name), 'Thí sinh', FIELDS);

/* ---------- Nhập ---------- */

function parseCccd(cell) {
  const digits = cell.text.replace(/[\s.'-]/g, '');
  // Excel lưu CCCD dạng số thì mất số 0 ở đầu, điền lại cho đủ 12 số
  return cell.number && /^\d{10,11}$/.test(digits) ? digits.padStart(12, '0') : digits;
}
/** Trả về yyyy-mm-dd, '' nếu bỏ trống, null nếu sai */
function parseDate(cell) {
  if (!cell.text) return '';
  if (cell.number) {
    const serial = Number(cell.text);
    return serial > 0 && serial < 80_000 ? new Date(Date.UTC(1899, 11, 30) + Math.floor(serial) * 86_400_000).toISOString().slice(0, 10) : null;
  }
  const m = cell.text.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
  if (!m) return null;
  const [d, mo, y] = m.slice(1).map(Number);
  const date = new Date(Date.UTC(y, mo - 1, d));
  return date.getUTCDate() === d && date.getUTCMonth() === mo - 1 ? `${y}-${pad(mo, 2)}-${pad(d, 2)}` : null;
}
const parsePhone = (cell) => (cell.number && /^\d{9}$/.test(cell.text) ? `0${cell.text}` : tidy(cell)); // dạng số thì mất số 0 ở đầu
const parseGender = (cell) => ({ nam: 'Nam', nu: 'Nữ' }[fold(cell.text)] ?? tidy(cell));
const PARSE = { cccd: parseCccd, dob: parseDate, sbd: (c) => c.text.replace(/\s/g, ''), gender: parseGender, phone: parsePhone };

/** Đọc file và kiểm tra từng ô. Trả về { rows: [{ line, person, issues }], issues }, xem readTable. */
export async function readCandidates(file, db, exam) {
  const table = await readTable(file, FIELDS, 'thí sinh');
  const repeated = findRepeats();
  return {
    ...table,
    rows: table.rows.map((row) => {
      const { line, cells } = row;
      const person = Object.fromEntries(FIELDS.map((f) => [f.key, (PARSE[f.key] ?? tidy)(cells[f.key])]));
      // Excel lưu SBD dạng số thì mất số 0 ở đầu (0812 thành 812), điền lại theo số đợt của kỳ thi
      if (cells.sbd.number && !person.sbd.startsWith(exam.no) && `0${person.sbd}`.startsWith(exam.no)) person.sbd = `0${person.sbd}`;
      const twice = { sbd: repeated('sbd', person.sbd.toUpperCase(), line), cccd: repeated('cccd', person.cccd, line) };
      return { line, person, issues: issuesOf(FIELDS, row, person.sbd || person.name || person.cccd, { ...onlyErrors(twice), ...candidateErrors(db, exam, person) }) };
    }),
  };
}
