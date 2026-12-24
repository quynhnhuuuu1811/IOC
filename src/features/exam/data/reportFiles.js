import { tableOf } from './report';
import { fileName } from './sheetTable';
import { SHARPNESS, paintPage, toJpeg } from './paperImage';
import { REL, XML, download, esc, makeWorkbook, zip } from './xlsx';

/**
 * Xuất báo cáo ra file ngay trên trình duyệt. Excel, Word, CSV, RTF là bảng chữ sửa được;
 * PDF, PowerPoint, TIFF là hình của từng trang giấy, giống hệt bản xem trước.
 */
export const FORMATS = { pdf: 'PDF', xlsx: 'Excel', docx: 'Word', pptx: 'PowerPoint', csv: 'CSV', rtf: 'Rich Text', tiff: 'Ảnh TIFF' };

const encoder = new TextEncoder();
const PKG = 'http://schemas.openxmlformats.org/package/2006';
const DOC = 'application/vnd.openxmlformats-officedocument';
const rels = (list) => `${XML}<Relationships xmlns="${PKG}/relationships">${list.map(([type, target], i) => `<Relationship Id="rId${i + 1}" Type="${REL}/${type}" Target="${target}"/>`).join('')}</Relationships>`;
const contentTypes = (parts, extra = '') => `${XML}<Types xmlns="${PKG}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${extra}${parts.map(([name, type]) => `<Override PartName="${name}" ContentType="${DOC}.${type}+xml"/>`).join('')}</Types>`;

function toExcel(report) {
  const { columns, rows } = tableOf(report);
  return makeWorkbook([{ name: 'Báo cáo', columns, rows }, { name: 'Điều kiện lọc', columns: ['Điều kiện', 'Giá trị'], rows: report.conditions }]);
}

function toCsv(report) {
  const { columns, rows } = tableOf(report);
  // Ô bắt đầu bằng = + - @ thì thêm dấu nháy để Excel không hiểu là công thức
  const cell = (value) => `"${String(value).replace(/^[=+\-@]/, "'$&").replaceAll('"', '""')}"`;
  return new Blob(['\ufeff', [columns, ...rows].map((r) => r.map(cell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
}

/* ---------- Word và RTF: A4 ngang, đơn vị 1/1440 inch ---------- */

const SHEET = { width: 16838, height: 11906, margin: 720 };
const INNER = SHEET.width - SHEET.margin * 2;
const shares = (widths) => widths.map((w) => Math.round((INNER * w) / 100));
const pairs = (list) => list.reduce((out, x, i) => (i % 2 ? out : [...out, list.slice(i, i + 2)]), []);

function toWord(report) {
  const { columns, rows, widths, left, strong } = tableOf(report);
  const text = (t, { bold, size = 18, align = 'left', after = 0 } = {}) => `<w:p><w:pPr><w:spacing w:before="0" w:after="${after}"/><w:jc w:val="${align}"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/>${bold ? '<w:b/>' : ''}<w:sz w:val="${size}"/></w:rPr><w:t xml:space="preserve">${esc(t)}</w:t></w:r></w:p>`;
  const cell = (width, content, fill) => `<w:tc><w:tcPr><w:tcW w:w="${width}" w:type="dxa"/>${fill ? `<w:shd w:val="clear" w:color="auto" w:fill="${fill}"/>` : ''}<w:vAlign w:val="center"/></w:tcPr>${content}</w:tc>`;
  const sizes = shares(widths);
  const table = (cols, border, body) => `<w:tbl><w:tblPr><w:tblW w:w="${INNER}" w:type="dxa"/>${border ? `<w:tblBorders>${['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map((s) => `<w:${s} w:val="single" w:sz="4" w:space="0" w:color="94A3B8"/>`).join('')}</w:tblBorders>` : ''}<w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="40" w:type="dxa"/><w:left w:w="80" w:type="dxa"/><w:bottom w:w="40" w:type="dxa"/><w:right w:w="80" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${cols.map((w) => `<w:gridCol w:w="${w}"/>`).join('')}</w:tblGrid>${body}</w:tbl>`;
  const half = Math.round(INNER / 2);
  const conditions = pairs(report.conditions).map((pair) => `<w:tr>${pair.map(([label, value]) => cell(half, text(`${label}: ${value}`, { size: 20 }))).join('')}</w:tr>`).join('');
  const head = `<w:tr><w:trPr><w:cantSplit/><w:tblHeader/></w:trPr>${columns.map((h, i) => cell(sizes[i], text(h, { bold: true, align: 'center' }), 'F1F5F9')).join('')}</w:tr>`;
  const body = rows.map((r, n) => `<w:tr><w:trPr><w:cantSplit/></w:trPr>${r.map((t, i) => cell(sizes[i], text(t, { bold: strong[n], align: left.includes(i) ? 'left' : 'center' }), strong[n] && 'F8FAFC')).join('')}</w:tr>`).join('');
  const empty = rows.length ? '' : text('Không có dữ liệu khớp điều kiện lọc.', { align: 'center', size: 20 });
  const document = `${XML}<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${text(report.title.toUpperCase(), { bold: true, size: 32, align: 'center', after: 160 })}${table([half, half], false, conditions)}${text('')}${table(sizes, true, head + body)}${empty || text('')}<w:sectPr><w:pgSz w:w="${SHEET.width}" w:h="${SHEET.height}" w:orient="landscape"/><w:pgMar w:top="${SHEET.margin}" w:right="${SHEET.margin}" w:bottom="${SHEET.margin}" w:left="${SHEET.margin}" w:header="360" w:footer="360" w:gutter="0"/></w:sectPr></w:body></w:document>`;
  return new Blob(zip([
    ['[Content_Types].xml', contentTypes([['/word/document.xml', 'wordprocessingml.document.main']])],
    ['_rels/.rels', rels([['officeDocument', 'word/document.xml']])],
    ['word/document.xml', document],
  ]), { type: `${DOC}.wordprocessingml.document` });
}

function toRtf(report) {
  const { columns, rows, widths, left, strong } = tableOf(report);
  // RTF chỉ chứa ASCII, chữ có dấu ghi bằng mã \u (số 16 bit có dấu)
  const plain = (t) => String(t).replace(/[\\{}]/g, '\\$&').replace(/[^\x20-\x7e]/g, (c) => `\\u${(c.charCodeAt(0) << 16) >> 16}?`);
  let edge = 0;
  const edges = shares(widths).map((w) => { edge += w; return edge; });
  const border = ['t', 'l', 'b', 'r'].map((s) => `\\clbrdr${s}\\brdrs\\brdrw10`).join('');
  const row = (cells, bold, head) => `\\trowd\\trgaph80${head ? '\\trhdr' : ''}${edges.map((x) => `${border}\\clvertalc\\cellx${x}`).join('')}\n${cells.map((t, i) => `\\pard\\intbl${left.includes(i) && !head ? '\\ql' : '\\qc'}${bold ? '\\b' : '\\b0'} ${plain(t)}\\cell`).join('')}\\row\n`;
  const lines = pairs(report.conditions).map((pair) => `\\pard\\tx${Math.round(INNER / 2)}\\fs20 ${pair.map(([label, value]) => plain(`${label}: ${value}`)).join('\\tab ')}\\par\n`).join('');
  return new Blob([`{\\rtf1\\ansi\\ansicpg1252\\deff0{\\fonttbl{\\f0\\fswiss Arial;}}\\paperw${SHEET.width}\\paperh${SHEET.height}\\landscape\\margl${SHEET.margin}\\margr${SHEET.margin}\\margt${SHEET.margin}\\margb${SHEET.margin}\n\\pard\\qc\\b\\fs32 ${plain(report.title.toUpperCase())}\\b0\\par\\par\n${lines}\\par\\fs18\n${row(columns, true, true)}${rows.map((r, n) => row(r, strong[n])).join('')}${rows.length ? '' : `\\pard\\qc ${plain('Không có dữ liệu khớp điều kiện lọc.')}\\par`}}`], { type: 'application/rtf' });
}

/* ---------- PDF, PowerPoint, TIFF: mỗi trang giấy là một hình ---------- */

async function toPdf(sheets) {
  const parts = [];
  const offsets = [];
  let size = 0;
  const add = (piece) => { const bytes = typeof piece === 'string' ? encoder.encode(piece) : piece; parts.push(bytes); size += bytes.length; };
  const object = (id, ...body) => { offsets[id] = size; add(`${id} 0 obj\n`); body.forEach(add); add('\nendobj\n'); };
  add('%PDF-1.4\n');
  add(Uint8Array.of(0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a));
  object(1, '<< /Type /Catalog /Pages 2 0 R >>');
  object(2, `<< /Type /Pages /Count ${sheets.length} /Kids [${sheets.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}] >>`);
  for (const [i, sheet] of sheets.entries()) {
    const canvas = await paintPage(sheet);
    const image = await toJpeg(canvas);
    const id = 3 + i * 3;
    const place = 'q 841.89 0 0 595.28 0 0 cm /Hinh Do Q';
    object(id, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 841.89 595.28] /Resources << /XObject << /Hinh ${id + 2} 0 R >> >> /Contents ${id + 1} 0 R >>`);
    object(id + 1, `<< /Length ${place.length} >>\nstream\n${place}\nendstream`);
    object(id + 2, `<< /Type /XObject /Subtype /Image /Width ${canvas.width} /Height ${canvas.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${image.length} >>\nstream\n`, image, '\nendstream');
  }
  const start = size;
  add(`xref\n0 ${offsets.length}\n0000000000 65535 f \n${offsets.slice(1).map((n) => `${String(n).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF`);
  return new Blob(parts, { type: 'application/pdf' });
}

const EMU = { width: 10692000, height: 7560000 }; // A4 ngang
const PML = `xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="${REL}" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"`;
const GROUP = '<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/>';
const COLORS = { dk1: '000000', lt1: 'FFFFFF', dk2: '1E293B', lt2: 'F1F5F9', accent1: '0369A1', accent2: '0D9488', accent3: 'D97706', accent4: 'DC2626', accent5: '7C3AED', accent6: '475569', hlink: '0369A1', folHlink: '7C3AED' };
const FILL = '<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>';
const THEME = `${XML}<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="Báo cáo"><a:themeElements><a:clrScheme name="Báo cáo">${Object.entries(COLORS).map(([k, v]) => `<a:${k}><a:srgbClr val="${v}"/></a:${k}>`).join('')}</a:clrScheme><a:fontScheme name="Báo cáo">${['major', 'minor'].map((k) => `<a:${k}Font><a:latin typeface="Arial"/><a:ea typeface=""/><a:cs typeface=""/></a:${k}Font>`).join('')}</a:fontScheme><a:fmtScheme name="Báo cáo"><a:fillStyleLst>${FILL.repeat(3)}</a:fillStyleLst><a:lnStyleLst>${`<a:ln w="9525">${FILL}</a:ln>`.repeat(3)}</a:lnStyleLst><a:effectStyleLst>${'<a:effectStyle><a:effectLst/></a:effectStyle>'.repeat(3)}</a:effectStyleLst><a:bgFillStyleLst>${FILL.repeat(3)}</a:bgFillStyleLst></a:fmtScheme></a:themeElements></a:theme>`;

async function toSlides(report, sheets) {
  const slides = [];
  for (const [i, sheet] of sheets.entries()) {
    const n = i + 1;
    slides.push(
      [`ppt/media/trang${n}.jpg`, await toJpeg(await paintPage(sheet))],
      [`ppt/slides/slide${n}.xml`, `${XML}<p:sld ${PML}><p:cSld><p:spTree>${GROUP}<p:pic><p:nvPicPr><p:cNvPr id="2" name="Trang ${n}" descr="${esc(report.title)}, trang ${n}"/><p:cNvPicPr/><p:nvPr/></p:nvPicPr><p:blipFill><a:blip r:embed="rId2"/><a:stretch><a:fillRect/></a:stretch></p:blipFill><p:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${EMU.width}" cy="${EMU.height}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr></p:pic></p:spTree></p:cSld></p:sld>`],
      [`ppt/slides/_rels/slide${n}.xml.rels`, rels([['slideLayout', '../slideLayouts/slideLayout1.xml'], ['image', `../media/trang${n}.jpg`]])],
    );
  }
  const type = 'presentationml';
  return new Blob(zip([
    ['[Content_Types].xml', contentTypes([['/ppt/presentation.xml', `${type}.presentation.main`], ['/ppt/slideMasters/slideMaster1.xml', `${type}.slideMaster`], ['/ppt/slideLayouts/slideLayout1.xml', `${type}.slideLayout`], ['/ppt/theme/theme1.xml', 'theme'], ...sheets.map((_, i) => [`/ppt/slides/slide${i + 1}.xml`, `${type}.slide`])], '<Default Extension="jpg" ContentType="image/jpeg"/>')],
    ['_rels/.rels', rels([['officeDocument', 'ppt/presentation.xml']])],
    ['ppt/presentation.xml', `${XML}<p:presentation ${PML}><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst><p:sldIdLst>${sheets.map((_, i) => `<p:sldId id="${256 + i}" r:id="rId${i + 2}"/>`).join('')}</p:sldIdLst><p:sldSz cx="${EMU.width}" cy="${EMU.height}"/><p:notesSz cx="${EMU.height}" cy="${EMU.width}"/></p:presentation>`],
    ['ppt/_rels/presentation.xml.rels', rels([['slideMaster', 'slideMasters/slideMaster1.xml'], ...sheets.map((_, i) => ['slide', `slides/slide${i + 1}.xml`])])],
    ['ppt/slideMasters/slideMaster1.xml', `${XML}<p:sldMaster ${PML}><p:cSld><p:bg><p:bgPr><a:solidFill><a:schemeClr val="bg1"/></a:solidFill><a:effectLst/></p:bgPr></p:bg><p:spTree>${GROUP}</p:spTree></p:cSld><p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/><p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst></p:sldMaster>`],
    ['ppt/slideMasters/_rels/slideMaster1.xml.rels', rels([['slideLayout', '../slideLayouts/slideLayout1.xml'], ['theme', '../theme/theme1.xml']])],
    ['ppt/slideLayouts/slideLayout1.xml', `${XML}<p:sldLayout ${PML} type="blank"><p:cSld name="Trống"><p:spTree>${GROUP}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>`],
    ['ppt/slideLayouts/_rels/slideLayout1.xml.rels', rels([['slideMaster', '../slideMasters/slideMaster1.xml']])],
    ['ppt/theme/theme1.xml', THEME],
    ...slides,
  ]), { type: `${DOC}.presentationml.presentation` });
}

/** Nén PackBits của TIFF: đoạn lặp ghi (1 - số lần, giá trị), đoạn khác nhau ghi (số byte - 1, các byte) */
function packBits(row, out) {
  let i = 0;
  while (i < row.length) {
    let run = 1;
    while (run < 128 && row[i + run] === row[i]) run += 1;
    if (run > 2) { out.push(257 - run, row[i]); i += run; } else {
      const from = i;
      while (i < row.length && i - from < 128 && !(row[i] === row[i + 1] && row[i] === row[i + 2])) i += 1;
      out.push(i - from - 1);
      for (let k = from; k < i; k += 1) out.push(row[k]);
    }
  }
}

async function toTiff(sheets) {
  const parts = [Uint8Array.of(0x49, 0x49, 42, 0, 0, 0, 0, 0)];
  let size = 8;
  let link = new DataView(parts[0].buffer, 4); // chỗ ghi vị trí của trang kế
  for (const sheet of sheets) {
    const canvas = await paintPage(sheet);
    const { width, height } = canvas;
    const { data } = canvas.getContext('2d').getImageData(0, 0, width, height);
    const packed = [];
    const row = new Uint8Array(width * 3);
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) { const p = (y * width + x) * 4; row[x * 3] = data[p]; row[x * 3 + 1] = data[p + 1]; row[x * 3 + 2] = data[p + 2]; }
      packBits(row, packed);
    }
    if (packed.length % 2) packed.push(0);
    const pixels = Uint8Array.from(packed);
    const at = size + pixels.length; // bảng thông tin của trang, theo sau là số bit mỗi màu và độ phân giải
    const tags = [[256, 4, 1, width], [257, 4, 1, height], [258, 3, 3, 0], [259, 3, 1, 32773], [262, 3, 1, 2], [273, 4, 1, size], [277, 3, 1, 3], [278, 4, 1, height], [279, 4, 1, pixels.length], [282, 5, 1, 0], [283, 5, 1, 0], [296, 3, 1, 2]];
    const after = at + 2 + tags.length * 12 + 4;
    tags[2][3] = after;
    tags[9][3] = after + 8;
    tags[10][3] = after + 8;
    const info = new DataView(new ArrayBuffer(after - at + 16));
    info.setUint16(0, tags.length, true);
    tags.forEach(([tag, type, count, value], i) => { const p = 2 + i * 12; info.setUint16(p, tag, true); info.setUint16(p + 2, type, true); info.setUint32(p + 4, count, true); info.setUint32(p + 8, value, true); });
    [8, 8, 8].forEach((bits, i) => info.setUint16(after - at + i * 2, bits, true));
    info.setUint32(after - at + 8, 96 * SHARPNESS, true);
    info.setUint32(after - at + 12, 1, true);
    link.setUint32(0, at, true);
    link = new DataView(info.buffer, 2 + tags.length * 12);
    parts.push(pixels, new Uint8Array(info.buffer));
    size = after + 16;
  }
  return new Blob(parts, { type: 'image/tiff' });
}

const MAKE = { xlsx: toExcel, csv: toCsv, docx: toWord, rtf: toRtf, pdf: (_, sheets) => toPdf(sheets), pptx: toSlides, tiff: (_, sheets) => toTiff(sheets) };

/** Tạo và tải file về máy, trả về tên file. sheets: các trang giấy đang được dàn trên trang (xem ReportPreview). */
export async function saveReport(format, report, sheets) {
  const name = fileName(report.title).replace(/xlsx$/, format);
  download(name, await MAKE[format](report, sheets));
  return name;
}
