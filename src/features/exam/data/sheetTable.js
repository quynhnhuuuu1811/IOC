import { downloadWorkbook, readWorkbook } from './xlsx';

/** Phần chung khi nhập, xuất bảng Excel: file mẫu có định dạng cột, tìm dòng tiêu đề, đọc từng cột theo tên. */

export const fold = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replaceAll('đ', 'd').replace(/[^a-z0-9]+/g, ' ').trim();
export const fileName = (...parts) => `${fold(parts.join(' ')).replaceAll(' ', '-')}.xlsx`;
export const tidy = (cell) => cell.text.replace(/\s+/g, ' ').trim().normalize();

/* ---------- File mẫu ---------- */

const LISTS = 'Danh mục';
const formatText = (f) => (f.list ? `Chọn trong danh sách, xem trang ${LISTS}` : { date: 'Ngày/tháng/năm (dd/mm/yyyy)', int: 'Số nguyên' }[f.format] ?? 'Chữ');

/**
 * Tải file mẫu. fields: danh sách cột như ở readTable, thêm format ('date' | 'int', bỏ trống là chữ),
 * list (các giá trị được chọn), length (đúng số ký tự). Cột bắt buộc có dấu * ở tiêu đề.
 */
export function downloadTemplate(file, name, fields) {
  const listed = fields.filter((f) => f.list?.length);
  const letter = (f) => String.fromCharCode(65 + listed.indexOf(f));
  const checkOf = (f) => ({
    title: f.title, prompt: [f.need ? 'Bắt buộc.' : 'Có thể bỏ trống.', f.note && `${f.note}.`, `Ví dụ: ${f.sample}`].filter(Boolean).join(' '),
    ...(listed.includes(f) ? { type: 'list', range: `'${LISTS}'!$${letter(f)}$2:$${letter(f)}$${f.list.length + 1}`, error: `Chọn ${f.title.toLowerCase()} trong danh sách.` }
      : f.format === 'date' ? { type: 'date', error: 'Nhập ngày theo dạng ngày/tháng/năm, không ở tương lai.' }
        : f.format === 'int' ? { type: 'whole', error: 'Nhập số nguyên lớn hơn 0.' }
          : f.length ? { type: 'textLength', length: f.length, error: `Phải đủ ${f.length} ký tự.` } : {}),
  });
  downloadWorkbook(file, [
    { name, columns: fields.map((f) => (f.need ? `${f.title} *` : f.title)), rows: [], formats: fields.map((f) => f.format), checks: fields.map(checkOf), widths: fields.map((f) => Math.min(46, Math.max(f.title.length, f.sample.length, ...(f.list ?? []).map((t) => t.length)) + 6)) },
    { name: 'Hướng dẫn', columns: ['Cột', 'Bắt buộc', 'Định dạng', 'Ví dụ', 'Ghi chú'], rows: fields.map((f) => [f.title, f.need ? 'Có' : 'Không', formatText(f), f.sample, f.note ?? '']) },
    ...(listed.length ? [{ name: LISTS, columns: listed.map((f) => f.title), rows: Array.from({ length: Math.max(...listed.map((f) => f.list.length)) }, (_, i) => listed.map((f) => f.list[i] ?? '')) }] : []),
  ]);
}

/* ---------- Đọc và báo lỗi ---------- */

/** Lỗi chung của cả file, chưa đọc được dòng nào */
const fileError = (text, column = 'File') => ({ rows: [], issues: [{ line: null, id: '', column, text }] });

/**
 * Đọc file theo danh sách cột [{ key, title, names, need }]. Trả về { rows: [{ line, cells: { [key]: { text, number } } }], issues }.
 * File sai mẫu thì rows rỗng, issues nêu từng lỗi { line, id, column, text }.
 */
export async function readTable(file, fields, noun) {
  if (!/\.xlsx$/i.test(file.name)) return fileError('Chỉ nhận file .xlsx. Nếu đang dùng .xls hoặc .csv, mở bằng Excel rồi lưu lại dạng .xlsx.');
  if (file.size > 5_000_000) return fileError('File lớn hơn 5 MB. Tách danh sách thành nhiều file nhỏ hơn.');
  const sheet = await readWorkbook(file).catch(() => null);
  if (!sheet) return fileError('Không đọc được file này. Mở bằng Excel, lưu lại dạng .xlsx rồi thử lại.');

  // Dòng tiêu đề là dòng khớp nhiều tên cột nhất, nên phía trên có tiêu đề khác cũng không sao
  let head = { count: 0, at: -1, columns: {} };
  sheet.forEach(({ cells }, at) => {
    const titles = Array.from(cells, (c) => fold(c?.text ?? ''));
    const columns = Object.fromEntries(fields.map((f) => [f.key, titles.findIndex((t) => f.names.includes(t))]));
    const count = Object.values(columns).filter((i) => i >= 0).length;
    if (count > head.count) head = { count, at, columns };
  });
  const missing = fields.filter((f) => f.need && !(head.columns[f.key] >= 0));
  if (missing.length) return { rows: [], issues: missing.map((f) => ({ line: head.count ? sheet[head.at].line : null, id: 'Dòng tiêu đề', column: f.title, text: `File chưa có cột "${f.title}". Thêm cột này hoặc sửa lại đúng tên cột.` })) };

  const { columns } = head;
  const rows = sheet.slice(head.at + 1).filter(({ cells }) => fields.some((f) => cells[columns[f.key]]?.text))
    .map(({ line, cells }) => ({ line, cells: Object.fromEntries(fields.map((f) => [f.key, cells[columns[f.key]] ?? { text: '', number: false }])) }));
  if (!rows.length) return fileError(`File chưa có ${noun} nào dưới dòng tiêu đề.`);
  if (rows.length > 1000) return fileError(`Mỗi lần nhập tối đa 1.000 ${noun}, file này có ${rows.length}. Tách danh sách thành nhiều file.`);
  return { rows, issues: [] };
}

/** Các lỗi của một dòng theo thứ tự cột. errors: { [cột]: nội dung }; ô bắt buộc bỏ trống thì báo thiếu. */
export const issuesOf = (fields, { line, cells }, id, errors) => fields.flatMap((f) => {
  const text = f.need && !cells[f.key].text ? 'Đang để trống, cột này bắt buộc.' : errors[f.key];
  return text ? [{ line, id, column: f.title, text }] : [];
});

/** Trả về hàm tìm giá trị trùng trong cùng file: repeated(cột, giá trị, dòng) là câu báo lỗi, hoặc null nếu gặp lần đầu */
export function findRepeats() {
  const seen = new Map();
  return (column, value, line) => {
    const key = `${column}|${value}`;
    if (!value) return null;
    if (seen.has(key)) return `Trùng với dòng ${seen.get(key)} trong file.`;
    seen.set(key, line);
    return null;
  };
}
