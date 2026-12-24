import { STAGES, VEHICLES, stagesOf } from './mockData';
import { TURN_KINDS, TURN_STATE, historyOf, turnFilter } from './turns';

/** Số liệu, phân trang và bảng xuất file của màn Báo cáo thống kê */

export const REPORT_TYPES = { summary: 'Theo quy trình', detail: 'Theo thí sinh' };
const TITLES = { summary: 'Báo cáo kết quả xác thực sát hạch', detail: 'Báo cáo chi tiết thí sinh sát hạch' };
export const REPORT_COLUMNS = {
  summary: ['STT', 'Khu vực / Phần thi', 'Cơ sở', 'Tổng lượt', 'Thành công', 'Sai khu vực', 'Không thành công', 'Tỷ lệ đạt'],
  detail: ['STT', 'SBD', 'Họ tên', 'Kỳ thi', 'Khu vực', 'Trạng thái', 'Cập nhật gần nhất'],
};
// Bề rộng cột trên giấy, tính theo phần trăm
const WIDTHS = { summary: [5, 31, 12, 10, 10, 10, 12, 10], detail: [5, 7, 18, 24, 22, 10, 14] };
const FLOW = ['LT', 'SH', 'DT', 'TH'];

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

const [PASSED, FAILED, WRONG_AREA] = TURN_KINDS;
/** Chỉ đếm lượt đã nhận diện, nên Thành công + Sai khu vực + Không thành công luôn bằng Tổng lượt */
function tally(turns) {
  const count = (kind) => turns.filter((r) => r.kind === kind).length;
  const total = turns.filter((r) => r.kind).length;
  const passed = count(PASSED);
  return { counts: [total, passed, count(WRONG_AREA), count(FAILED)], rate: total ? `${((passed * 100) / total).toLocaleString('vi-VN', { maximumFractionDigits: 1 })}%` : 'Chưa có' };
}

const NO_AREA = 'Chưa phân khu vực';

/** Mỗi dòng là một phần thi ở một khu vực, xếp theo thứ tự quy trình thi */
function summaryLines(rows) {
  const groups = new Map();
  rows.filter((r) => r.kind).forEach((r) => {
    const key = `${FLOW.indexOf(r.turn.stage)}/${r.center.id}/${r.area?.id ?? ''}`;
    groups.set(key, [...(groups.get(key) ?? []), r]);
  });
  return [...groups].sort(([a], [b]) => a.localeCompare(b)).map(([key, list], i) => ({ key, no: i + 1, area: list[0].area?.name ?? NO_AREA, stage: STAGES[list[0].turn.stage].name, center: list[0].center.name, ...tally(list) }));
}

/** Lượt vắng mặt không có giờ nhận diện nên tính vào cuối ngày thi; lượt còn chờ chỉ dùng khi thí sinh chưa có lượt nào khác */
const lastTouch = ({ turn, day }) => turn.at ?? (turn.status === 'vang' ? new Date(`${day}T23:59`).getTime() : 0);

/** Mỗi dòng là một thí sinh trong một kỳ thi, lấy theo lượt mới nhất khớp bộ lọc */
function detailLines(rows) {
  const latest = new Map();
  rows.forEach((r) => {
    const old = latest.get(r.reg.id);
    const newer = !old || lastTouch(r) > lastTouch(old) || (lastTouch(r) === lastTouch(old) && FLOW.indexOf(r.turn.stage) < FLOW.indexOf(old.turn.stage));
    if (newer) latest.set(r.reg.id, r);
  });
  return [...latest.values()]
    .sort((a, b) => a.exam.id.localeCompare(b.exam.id) || a.reg.sbd.localeCompare(b.reg.sbd))
    .map((r, i) => ({ key: r.reg.id, no: i + 1, sbd: r.reg.sbd, name: r.person.name, personId: r.person.id, examId: r.exam.id, exam: r.exam.name, area: r.area?.name ?? NO_AREA, center: r.center.name, state: r.state, at: r.turn.at ? r.when : 'Chưa có' }));
}

const timeText = (value) => { const [day, time] = value.split('T'); return `${day.split('-').reverse().join('/')} ${time}`; };
function rangeText({ from, to }) {
  if (from && to) return `${timeText(from)} đến ${timeText(to)}`;
  return from ? `Từ ${timeText(from)}` : to ? `Đến ${timeText(to)}` : 'Tất cả';
}

/** Báo cáo ứng với bộ lọc đang áp dụng. Khu vực là nơi thí sinh được xếp, không phải nơi camera ghi nhận. */
export function buildReport(db, view) {
  const query = view.type === 'detail' ? view.query.trim() : ''; // ô tìm thí sinh chỉ có ở tab Theo thí sinh
  const fits = turnFilter({ ...view, query });
  const rows = historyOf(db).map((r) => ({ ...r, area: r.planned ?? r.area })).filter((r) => fits(r) && (!view.vehicle || r.exam.vehicles.includes(view.vehicle)) && (!view.status || r.stateKey === view.status));
  const nameIn = (list, id, all = 'Tất cả') => list.find((x) => x.id === id)?.name ?? all;
  return {
    type: view.type, title: TITLES[view.type],
    conditions: [
      ['Cơ sở', nameIn(db.centers, view.centerId)], ['Kỳ thi', nameIn(db.exams, view.examId, view.vehicle ? `Tất cả kỳ thi ${VEHICLES[view.vehicle].exam}` : undefined)],
      ['Phần thi', STAGES[view.stage]?.name ?? 'Tất cả phần thi'], ['Khu vực', nameIn(db.areas, view.areaId)],
      ['Trạng thái', TURN_STATE[view.status]?.label ?? 'Tất cả'], ['Thời gian', rangeText(view)],
      ...(query ? [['SBD/tên thí sinh', query]] : []),
    ],
    lines: view.type === 'summary' ? summaryLines(rows) : detailLines(rows),
    total: tally(rows),
  };
}

/* ---------- Chia trang và bảng để in, xuất file ---------- */

// Số dòng vừa một trang A4 ngang. Trang đầu ít hơn vì có tiêu đề và điều kiện lọc.
const FIRST = 20;
const NEXT = 26;

/** Vị trí [đầu, cuối) của các dòng trên từng trang giấy */
export function paginate(count) {
  const pages = [];
  let start = 0;
  do {
    const end = Math.min(count, start + (pages.length ? NEXT : FIRST));
    pages.push([start, end]);
    start = end;
  } while (start < count);
  return pages;
}

/** Bảng phẳng dùng cho trang giấy và mọi loại file. left: cột canh trái. strong: dòng tổng cộng. */
export function tableOf({ type, lines, total }) {
  const rows = type === 'detail' ? lines.map((x) => [x.no, x.sbd, x.name, x.exam, `${x.area}, ${x.center}`, x.state.label, x.at])
    : lines.map((x) => [x.no, `${x.area}, ${x.stage.toLowerCase()}`, x.center, ...x.counts, x.rate]);
  if (type === 'summary' && lines.length) rows.push(['', 'Tổng cộng', '', ...total.counts, total.rate]);
  return { columns: REPORT_COLUMNS[type], widths: WIDTHS[type], left: type === 'detail' ? [2, 3, 4] : [1], rows, strong: rows.map((_, i) => i >= lines.length) };
}
