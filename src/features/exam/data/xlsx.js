/**
 * Đọc và ghi file .xlsx ngay trên trình duyệt, không cần thêm thư viện vào package.json.
 * Ghi: ô là chữ (giữ số 0 đầu của CCCD, SBD), trừ cột được khai báo là ngày hoặc số. Đọc: lấy trang tính đầu tiên.
 */
const encoder = new TextEncoder();
const decoder = new TextDecoder();
const MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
export const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';

/* ---------- Ghi ---------- */

const CRC = Uint32Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
const crc32 = (bytes) => { let c = 0xffffffff; for (const b of bytes) c = CRC[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };

/** Đóng gói ZIP không nén. files: [[đường dẫn, chữ hoặc bytes]] */
export function zip(files) {
  const parts = [];
  const directory = [];
  let offset = 0;
  const header = (size, fields) => { const v = new DataView(new ArrayBuffer(size)); fields.forEach(([pos, bytes, value]) => (bytes === 2 ? v.setUint16(pos, value, true) : v.setUint32(pos, value, true))); return new Uint8Array(v.buffer); };
  const DATE = 0x21; // 01/01/1980, mốc nhỏ nhất của định dạng ZIP
  files.forEach(([path, text]) => {
    const name = encoder.encode(path);
    const data = typeof text === 'string' ? encoder.encode(text) : text;
    const crc = crc32(data);
    parts.push(header(30, [[0, 4, 0x04034b50], [4, 2, 20], [6, 2, 0x800], [12, 2, DATE], [14, 4, crc], [18, 4, data.length], [22, 4, data.length], [26, 2, name.length]]), name, data);
    directory.push(header(46, [[0, 4, 0x02014b50], [4, 2, 20], [6, 2, 20], [8, 2, 0x800], [14, 2, DATE], [16, 4, crc], [20, 4, data.length], [24, 4, data.length], [28, 2, name.length], [42, 4, offset]]), name);
    offset += 30 + name.length + data.length;
  });
  const size = directory.reduce((n, p) => n + p.length, 0);
  return [...parts, ...directory, header(22, [[0, 4, 0x06054b50], [8, 2, files.length], [10, 2, files.length], [12, 4, size], [16, 4, offset]])];
}

export const esc = (t) => String(t ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const letters = (i) => (i >= 26 ? letters(Math.floor(i / 26) - 1) : '') + String.fromCharCode(65 + (i % 26));
export const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';

const STYLE = { text: 1, date: 3, int: 4 };
/** Số ngày theo cách Excel lưu, tính từ 30/12/1899 */
const serialOf = (iso) => Math.round((Date.parse(`${iso}T00:00Z`) - Date.UTC(1899, 11, 30)) / 86_400_000);
/** Quy tắc nhập cho một cột: danh sách chọn, ngày, số nguyên, độ dài; kèm lời nhắc khi bấm vào ô */
const RULES = {
  list: (c) => ['', `<formula1>${esc(c.range)}</formula1>`],
  date: () => [' operator="between"', '<formula1>1</formula1><formula2>TODAY()</formula2>'],
  whole: () => [' operator="greaterThan"', '<formula1>0</formula1>'],
  textLength: (c) => [' operator="equal"', `<formula1>${c.length}</formula1>`],
};
const ruleXml = (c, i) => {
  const [operator, formula] = c.type ? RULES[c.type](c) : ['', ''];
  return `<dataValidation${c.type ? ` type="${c.type}"` : ''}${operator} allowBlank="1" showInputMessage="1" showErrorMessage="1" errorTitle="Chưa đúng định dạng" error="${esc(c.error ?? '')}" promptTitle="${esc(c.title).slice(0, 32)}" prompt="${esc(c.prompt).slice(0, 250)}" sqref="${letters(i)}2:${letters(i)}1001">${formula}</dataValidation>`;
};

function sheetXml({ columns, rows, formats = [], checks, widths }) {
  const cell = (value, ref, c) => {
    const format = formats[c];
    if (format === 'date' && /^\d{4}-\d{2}-\d{2}$/.test(value)) return `<c r="${ref}" s="${STYLE.date}"><v>${serialOf(value)}</v></c>`;
    if (format === 'int' && Number.isFinite(value)) return `<c r="${ref}" s="${STYLE.int}"><v>${value}</v></c>`;
    return `<c r="${ref}" s="${STYLE.text}" t="inlineStr"><is><t xml:space="preserve">${esc(value)}</t></is></c>`;
  };
  const head = `<row r="1" ht="24" customHeight="1">${columns.map((t, c) => `<c r="${letters(c)}1" s="2" t="inlineStr"><is><t xml:space="preserve">${esc(t)}</t></is></c>`).join('')}</row>`;
  const body = rows.map((r, i) => `<row r="${i + 2}">${r.map((t, c) => cell(t, `${letters(c)}${i + 2}`, c)).join('')}</row>`).join('');
  // Bề rộng cột theo nội dung dài nhất
  const cols = widths ?? columns.map((h, i) => Math.min(46, Math.max(10, ...[h, ...rows.map((r) => r[i])].map((t) => String(t ?? '').length + 3))));
  const rules = checks ? `<dataValidations count="${checks.length}">${checks.map(ruleXml).join('')}</dataValidations>` : '';
  return `${XML}<worksheet xmlns="${NS}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${cols.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" style="${STYLE[formats[i]] ?? STYLE.text}" customWidth="1"/>`).join('')}</cols><sheetData>${head}${body}</sheetData>${rules}</worksheet>`;
}

const STYLES = `${XML}<styleSheet xmlns="${NS}"><numFmts count="1"><numFmt numFmtId="164" formatCode="dd/mm/yyyy"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF0369A1"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="5"><xf xfId="0"/><xf numFmtId="49" xfId="0" applyNumberFormat="1"/><xf numFmtId="49" fontId="1" fillId="2" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center"/></xf><xf numFmtId="164" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="left"/></xf><xf numFmtId="1" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="left"/></xf></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;

/**
 * sheets: [{ name, columns: [tiêu đề], rows: [[ô]], formats?, checks?, widths? }].
 * formats: định dạng từng cột, 'date' (ô ghi yyyy-mm-dd) hoặc 'int', bỏ trống là chữ. checks: quy tắc nhập từng cột, xem RULES.
 */
export function makeWorkbook(sheets) {
  const type = 'application/vnd.openxmlformats-officedocument.spreadsheetml';
  const pkg = 'http://schemas.openxmlformats.org/package/2006';
  return new Blob(zip([
    ['[Content_Types].xml', `${XML}<Types xmlns="${pkg}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${type}.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${type}.styles+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="${type}.worksheet+xml"/>`).join('')}</Types>`],
    ['_rels/.rels', `${XML}<Relationships xmlns="${pkg}/relationships"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml', `${XML}<workbook xmlns="${NS}" xmlns:r="${REL}"><sheets>${sheets.map((s, i) => `<sheet name="${esc(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels', `${XML}<Relationships xmlns="${pkg}/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${REL}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="${REL}/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml', STYLES],
    ...sheets.map((s, i) => [`xl/worksheets/sheet${i + 1}.xml`, sheetXml(s)]),
  ]), { type: MIME });
}

export const downloadWorkbook = (fileName, sheets) => download(fileName, makeWorkbook(sheets));

export function download(fileName, blob) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/* ---------- Đọc ---------- */

async function unzip(buffer) {
  const view = new DataView(buffer);
  let end = buffer.byteLength - 22;
  while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end -= 1;
  if (end < 0) throw new Error('not a zip');
  const entries = {};
  let at = view.getUint32(end + 16, true);
  for (let i = view.getUint16(end + 10, true); i > 0; i -= 1) {
    const nameLength = view.getUint16(at + 28, true);
    const name = decoder.decode(new Uint8Array(buffer, at + 46, nameLength));
    entries[name] = { method: view.getUint16(at + 10, true), size: view.getUint32(at + 20, true), start: view.getUint32(at + 42, true) };
    at += 46 + nameLength + view.getUint16(at + 30, true) + view.getUint16(at + 32, true);
  }
  return async (name) => {
    const e = entries[name];
    if (!e) return null;
    const from = e.start + 30 + view.getUint16(e.start + 26, true) + view.getUint16(e.start + 28, true);
    const bytes = new Uint8Array(buffer, from, e.size);
    const text = e.method === 0 ? decoder.decode(bytes) : await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
    return new DOMParser().parseFromString(text, 'application/xml');
  };
}

const all = (node, tag) => [...node.getElementsByTagNameNS('*', tag)];
/** Chữ của một ô, bỏ phần phiên âm (rPh) mà Excel có thể kèm theo */
const textOf = (node) => all(node, 't').filter((t) => t.parentNode.localName !== 'rPh').map((t) => t.textContent).join('');

/** Trả về các dòng của trang tính đầu: [{ line, cells: [{ text, number }] }]. number = true khi Excel lưu ô dạng số. */
export async function readWorkbook(file) {
  const open = await unzip(await file.arrayBuffer());
  const sheet = all(await open('xl/workbook.xml'), 'sheet')[0];
  const id = sheet.getAttributeNS(REL, 'id') ?? sheet.getAttribute('r:id');
  const target = all(await open('xl/_rels/workbook.xml.rels'), 'Relationship').find((r) => r.getAttribute('Id') === id).getAttribute('Target');
  const strings = await open('xl/sharedStrings.xml');
  const shared = strings ? all(strings, 'si').map(textOf) : [];
  const doc = await open(target.startsWith('/') ? target.slice(1) : `xl/${target}`);
  return all(doc, 'row').map((row, index) => {
    const cells = [];
    all(row, 'c').forEach((c) => {
      const ref = c.getAttribute('r')?.match(/^[A-Z]+/)?.[0];
      const column = ref ? [...ref].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0) - 1 : cells.length;
      const type = c.getAttribute('t');
      const value = all(c, 'v')[0]?.textContent ?? '';
      const text = type === 's' ? shared[Number(value)] ?? '' : type === 'inlineStr' ? textOf(c) : value;
      cells[column] = { text: text.trim(), number: (!type || type === 'n') && value !== '' };
    });
    return { line: Number(row.getAttribute('r')) || index + 1, cells };
  });
}
