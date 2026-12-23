import { STAGES, VEHICLES, stagesOf } from './mockData';
import { isVerified } from './examStore';
import { historyOf, turnFilter } from './turns';

/** Số liệu và phân trang của màn Báo cáo thống kê */

export const REPORT_TYPES = { summary: 'Tổng hợp theo quy trình', detail: 'Danh sách chi tiết thí sinh' };
const TITLES = { summary: 'Báo cáo kết quả xác thực sát hạch', detail: 'Báo cáo chi tiết thí sinh sát hạch' };
export const REPORT_STATUS = { tu_dong: 'Xác thực tự động', thu_cong: 'Xác thực thủ công', cho: 'Chờ nhận diện', hau_kiem: 'Cần hậu kiểm', vang: 'Vắng mặt' };
const FLOW = ['LT', 'SH', 'DT', 'TH'];
export const DETAIL_COLUMNS = ['STT', 'SBD', 'Họ tên', 'CCCD', 'Bước quy trình', 'Khu vực', 'Thời gian xác thực', 'Thiết bị (Camera)', 'Trạng thái'];
const SUMMARY_COLUMNS = ['STT', 'Bước quy trình / Khu vực', 'Cơ sở', 'Tổng lượt', ...Object.values(REPORT_STATUS), 'Tỷ lệ hợp lệ'];
// Bề rộng cột, tính theo phần trăm
export const SUMMARY_WIDTHS = [5, 25, 10, 9, 9, 9, 9, 9, 7, 8];
export const DETAIL_WIDTHS = [4, 6, 16, 11, 9, 19, 14, 8, 13];

/** Lượt hậu kiểm xong mà chưa đủ căn cứ vẫn là chưa hoàn tất, tính chung vào Cần hậu kiểm để các cột cộng lại đúng tổng */
const statusOf = (turn) => (turn.status === 'chua_du' ? 'hau_kiem' : turn.status);

/* ---------- Bộ lọc phụ thuộc: cơ sở, loại kỳ thi → kỳ thi → bước → khu vực ---------- */

export function reportOptions(db, { centerId, vehicle, examId, stage }) {
  const exam = db.exams.find((e) => e.id === examId);
  const center = db.centers.find((c) => c.id === centerId);
  const stages = exam ? stagesOf(exam) : FLOW.filter((s) => (!center || stagesOf(center).includes(s)) && (!vehicle || VEHICLES[vehicle].stages.includes(s)));
  const place = exam?.centerId ?? centerId;
  return {
    exams: db.exams.filter((e) => (!centerId || e.centerId === centerId) && (!vehicle || e.vehicles.includes(vehicle))),
    stages: FLOW.filter((s) => stages.includes(s)),
    areas: db.areas.filter((a) => (!place || a.centerId === place) && (stage ? a.stage === stage : stages.includes(a.stage))),
  };
}

/** Đổi một ô lọc thì bỏ những ô phía sau không còn phù hợp */
export function narrow(db, view, values) {
  const next = { ...view, ...values };
  if (values.examId) next.centerId = db.exams.find((e) => e.id === values.examId).centerId;
  if (!reportOptions(db, next).exams.some((e) => e.id === next.examId)) next.examId = '';
  if (!reportOptions(db, next).stages.includes(next.stage)) next.stage = '';
  if (!reportOptions(db, next).areas.some((a) => a.id === next.areaId)) next.areaId = '';
  return next;
}

/* ---------- Số liệu ---------- */

function tally(turns) {
  const counts = Object.keys(REPORT_STATUS).map((key) => turns.filter((r) => statusOf(r.turn) === key).length);
  const valid = turns.filter((r) => isVerified(r.turn)).length;
  return { counts: [turns.length, ...counts], rate: turns.length ? `${Math.round((valid * 100) / turns.length)}%` : '' };
}

function summaryLines(db, view, rows) {
  const exam = db.exams.find((e) => e.id === view.examId);
  // Đã chọn một kỳ thi thì hiện đủ các bước của kỳ đó, kể cả bước chưa thi
  const stages = FLOW.filter((s) => rows.some((r) => r.turn.stage === s) || (exam && stagesOf(exam).includes(s) && (!view.stage || view.stage === s)));
  let no = 0;
  const lines = stages.flatMap((stage) => {
    const turns = rows.filter((r) => r.turn.stage === stage);
    const byArea = new Map();
    turns.forEach((r) => { const id = `${r.center.id}/${r.area?.id ?? ''}`; byArea.set(id, [...(byArea.get(id) ?? []), r]); });
    const day = exam?.schedule[stage];
    return [
      { kind: 'group', key: stage, label: STAGES[stage].name, center: '', ...tally(turns) },
      ...[...byArea].sort(([a], [b]) => a.localeCompare(b)).map(([id, list]) => { no += 1; return { kind: 'row', key: `${stage}/${id}`, no, label: list[0].area?.name ?? 'Chưa phân khu vực', center: list[0].center.name, ...tally(list) }; }),
      ...(turns.length ? [] : [{ kind: 'note', key: `${stage}/note`, label: exam && !day ? 'Chưa chọn ngày thi cho bước này.' : day > db.date ? 'Chưa tới ngày thi.' : 'Không có lượt thi nào khớp điều kiện lọc.' }]),
    ];
  });
  return rows.length ? [...lines, { kind: 'total', key: 'total', label: 'Tổng cộng', center: '', ...tally(rows) }] : [];
}

const detailLines = (rows) => [...rows]
  .sort((a, b) => a.exam.id.localeCompare(b.exam.id) || FLOW.indexOf(a.turn.stage) - FLOW.indexOf(b.turn.stage) || a.reg.sbd.localeCompare(b.reg.sbd))
  .map((r, i) => ({
    kind: 'row', key: r.turn.id, status: statusOf(r.turn),
    cells: [i + 1, r.reg.sbd, r.person.name, r.person.cccd, STAGES[r.turn.stage].name, `${r.area?.name ?? 'Chưa phân khu vực'}, ${r.center.name}`, r.turn.at ? r.when : 'Chưa có', r.turn.cameraId ?? 'Chưa có', REPORT_STATUS[statusOf(r.turn)]],
  }));

const timeText = (value) => { const [day, time] = value.split('T'); return `${day.split('-').reverse().join('/')} ${time}`; };
function rangeText({ from, to }) {
  if (from && to) return `${timeText(from)} đến ${timeText(to)}`;
  return from ? `Từ ${timeText(from)}` : to ? `Đến ${timeText(to)}` : 'Tất cả';
}

/** Báo cáo ứng với bộ lọc đang áp dụng. Khu vực là nơi thí sinh được xếp, không phải nơi camera ghi nhận. */
export function buildReport(db, view) {
  const fits = turnFilter(view);
  const rows = historyOf(db).map((r) => ({ ...r, area: r.planned ?? r.area })).filter((r) => fits(r) && (!view.vehicle || r.exam.vehicles.includes(view.vehicle)) && (!view.status || statusOf(r.turn) === view.status));
  const nameIn = (list, id, all = 'Tất cả') => list.find((x) => x.id === id)?.name ?? all;
  return {
    type: view.type, title: TITLES[view.type],
    conditions: [
      ['Cơ sở', nameIn(db.centers, view.centerId)], ['Kỳ thi', nameIn(db.exams, view.examId, view.vehicle ? `Tất cả kỳ thi ${VEHICLES[view.vehicle].exam}` : undefined)],
      ['Bước quy trình', STAGES[view.stage]?.name ?? 'Tất cả các bước'], ['Khu vực', nameIn(db.areas, view.areaId)],
      ['Trạng thái', REPORT_STATUS[view.status] ?? 'Tất cả'], ['Thời gian', rangeText(view)],
    ],
    lines: view.type === 'summary' ? summaryLines(db, view, rows) : detailLines(rows),
  };
}

/* ---------- Chia trang và bảng để xuất file ---------- */

// Số dòng vừa một trang A4 ngang. Trang đầu ít hơn vì có tiêu đề và điều kiện lọc.
const FIRST = 20;
const NEXT = 26;

export function paginate(lines) {
  const pages = [];
  let start = 0;
  do {
    let end = Math.min(lines.length, start + (pages.length ? NEXT : FIRST));
    if (end < lines.length && lines[end - 1].kind === 'group') end -= 1; // tên bước không nằm trơ ở cuối trang
    pages.push(lines.slice(start, end));
    start = end;
  } while (start < lines.length);
  return pages;
}

/** Bảng phẳng dùng cho mọi loại file. strong: dòng tên bước và dòng tổng cộng. */
export function tableOf({ type, lines }) {
  const strong = lines.map((x) => x.kind === 'group' || x.kind === 'total');
  return type === 'detail' ? { columns: DETAIL_COLUMNS, widths: DETAIL_WIDTHS, left: [2, 5], strong, rows: lines.map((x) => x.cells) }
    : { columns: SUMMARY_COLUMNS, widths: SUMMARY_WIDTHS, left: [1], strong, rows: lines.map((x) => [x.no ?? '', x.label, x.center ?? '', ...(x.counts ?? Array(6).fill('')), x.rate ?? '']) };
}
