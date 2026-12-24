import { REASONS, STAGES, STAGE_ORDER } from './data/mockData.js';

/** Từ vựng và quy tắc hậu kiểm của các màn cũ (screens/ClassicScreens.jsx). Dữ liệu lấy từ data/examStore.js. */
export const phases = STAGE_ORDER.map((s) => STAGES[s].name);
export const status = {
  ok: 'Đã xác thực',
  wait: 'Chờ ghi nhận',
  check: 'Cần hậu kiểm',
  absent: 'Vắng mặt',
  unresolved: 'Chưa xác thực',
};
export const stages = ['Chờ xử lý', 'Đang xử lý', 'Chờ bổ sung', 'Chờ tổ trưởng', 'Đã kết luận'];
export const reasonKeys = Object.keys(REASONS);
export const reasons = Object.values(REASONS);
export const decisions = [
  'Xác nhận đúng thí sinh',
  'Yêu cầu bổ sung',
  'Chuyển tổ trưởng',
  'Xác nhận vắng mặt',
  'Người ngoài danh sách',
  'Không đủ căn cứ',
  'Đã đối soát khu vực',
];
export const pad = (n, size = 2) => String(n).padStart(size, '0');
export const code = (id) => 'HK-' + pad(id, 4);
export const now = () => new Date().toLocaleString('vi-VN');
export const fmt = (d) => d.split('-').reverse().join('/');
export const fold = (t) =>
  String(t)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replaceAll('đ', 'd');
export const matches = (query, ...texts) => fold(texts.join(' ')).includes(fold(query.trim()));
export const areaName = (db, id) => db.areas.find((a) => a.id === id)?.name || 'Chưa phân khu vực';
export const byId = (arr, id) => arr.find((x) => x.id === Number(id));
export function openCase(db, row, reason, overrides = {}) {
  const existing = row && db.cases.find((c) => c.row === row.id && c.stage !== 4 && c.reason === reason);
  if (existing) return existing;
  const item = {
    id: db.nextCase++,
    reason,
    row: row?.id,
    area: row?.actual || row?.area,
    center: row?.center,
    examId: row?.examId,
    phase: row?.phase,
    time: row?.time || new Date().toLocaleTimeString('vi-VN'),
    photo: row?.photo,
    stage: 0,
    owner: '',
    log: [],
    ...overrides,
  };
  item.log.push({ time: item.time, text: 'Mở hồ sơ · ' + reasons[reason], who: 'Hệ thống' });
  db.cases.push(item);
  return item;
}
export function log(item, text, who = 'Demo', file) {
  item.log.unshift({ text, who, time: now(), file });
}
export function resolveCase(db, item, decision, id, note, file) {
  if (item.stage === 4) throw Error('Hồ sơ đã đóng.');
  if (item.row && Number(id) !== item.row) throw Error('Lượt thi không khớp hồ sơ.');
  const row = byId(db.rows, id);
  const chosen = decisions[decision];
  if (!chosen || !note.trim()) throw Error('Chọn kết luận và ghi căn cứ.');
  const action = chosen + ' · ' + note;
  if (decision === 0) {
    if (!row) throw Error('Chọn thí sinh để xác thực.');
    if (!item.row) {
      if (
        row.center !== item.center ||
        row.examId !== item.examId ||
        row.phase !== item.phase ||
        !['wait', 'check'].includes(row.state) ||
        row.photo
      )
        throw Error('Cần chọn lượt chưa có ảnh cùng cơ sở, kỳ thi và phần thi.');
      const linked = db.cases.filter((c) => c.row === row.id && c.stage !== 4 && [2, 7].includes(c.reason));
      for (const c of linked) {
        c.stage = 4;
        c.owner = 'Demo';
        c.result = chosen;
        log(c, 'Liên kết ' + code(item.id) + ' · ' + action);
      }
      item.row = row.id;
      row.actual = item.area;
      row.time = item.time;
      row.photo = item.photo;
      if (row.area !== item.area) openCase(db, row, 3);
    }
    row.state = 'ok';
    row.manual = true;
  }
  if (decision === 3) row.state = 'absent';
  if (decision === 5 && row && row.state !== 'ok') row.state = 'unresolved';
  if (decision === 6 && row && row.state === 'check') row.state = 'ok';
  item.owner = decision === 2 ? 'Tổ trưởng' : 'Demo';
  item.stage = decision === 1 ? 2 : decision === 2 ? 3 : 4;
  if (item.stage === 4) item.result = chosen;
  log(item, action, 'Demo', file);
  if (row && item.row === row.id) log(row, code(item.id) + ' · ' + action);
  if (item.reason === 3 && decision === 0) {
    item.stage = 3;
    item.owner = 'Tổ trưởng';
    item.result = '';
    log(item, 'Chờ tổ trưởng đối soát khu vực');
  }
}
