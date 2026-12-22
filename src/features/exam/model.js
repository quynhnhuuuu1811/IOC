export const KEY = 'aioc.exam.demo.v1';
export const centers = ['Bình Chánh', 'Thủ Đức'];
export const phases = ['Lý thuyết', 'Mô phỏng', 'Sa hình', 'Đường trường'];
export const staff = ['Demo', 'Lê Thị Hạnh', 'Vũ Đức Toàn', 'Nguyễn Minh Tâm', 'Trưởng ca'];
export const status = {
  ok: 'Đã xác thực',
  wait: 'Chờ ghi nhận',
  check: 'Cần hậu kiểm',
  absent: 'Vắng mặt',
  unresolved: 'Chưa xác thực',
};
export const stages = ['Chưa phân công', 'Đang xử lý', 'Chờ bổ sung', 'Chờ trưởng ca', 'Đã đóng'];
export const reasons = [
  'Chưa rõ danh tính',
  'Khuôn mặt không khớp',
  'Thiếu ghi nhận',
  'Sai khu vực',
  'Thiếu ảnh mẫu',
  'Ảnh không rõ',
  'Nghi vấn thay người',
  'Sự cố thiết bị',
];
export const decisions = [
  'Xác nhận đúng thí sinh',
  'Yêu cầu bổ sung',
  'Chuyển trưởng ca',
  'Xác nhận vắng mặt',
  'Người ngoài danh sách',
  'Không đủ căn cứ',
  'Đã đối soát khu vực',
];
export const pad = (n, size = 2) => String(n).padStart(size, '0');
export const sbd = (id) => '26' + pad(id, 4);
export const code = (id) => 'HK-' + pad(id, 4);
export const now = () => new Date().toLocaleString('vi-VN');
export const today = () => new Date().toLocaleDateString('sv-SE');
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
    id: db.cases.length + 1,
    reason,
    row: row?.id,
    area: row?.actual || row?.area,
    center: row?.center,
    shift: row?.shift,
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
export function seed() {
  const db = { date: today(), areas: [], rows: [], cases: [] };
  centers.forEach((center, i) =>
    ['Phòng lý thuyết 01', 'Phòng lý thuyết 02', 'Phòng mô phỏng', 'Sân sa hình', 'Xe sát hạch 01'].forEach(
      (name, k) => {
        const id = i * 5 + k + 1;
        db.areas.push({
          id,
          name,
          center,
          phase: phases[Math.max(k - 1, 0)],
          camera: 'CAM-' + pad(id),
          owner: staff[(id % 3) + 1],
          active: true,
        });
      },
    ),
  );
  const names =
    'Nguyễn Minh Anh|Trần Ngọc Hân|Lê Hoàng Nam|Phạm Thanh Thảo|Võ Thành Đạt|Đặng Thu Hà|Ngô Đức Huy|Nguyễn Kim Ngân|Phan Tuấn Kiệt|Trần Khánh Linh|Đỗ Quang Minh|Lý Thanh Trúc|Vũ Gia Bảo|Nguyễn Hải Yến|Bùi Duy Khánh|Lê Thảo Vy|Trịnh Quang Huy|Mai Anh Thư|Đinh Quốc Trung|Phạm Bảo Ngọc|Trần Đình Khoa|Đỗ Thùy Dương|Hoàng Đức Long|Trương Minh Châu|Bùi Thanh Sơn|Trần Phương Anh|Lê Nhật Minh|Võ Thị Hồng|Nguyễn Quốc Việt|Vũ Như Quỳnh|Hồ Thanh Tùng|Lê Gia Hân|Nguyễn Tuấn Anh|Tạ Minh Trang|Phan Văn Hùng|Ngô Bích Ngọc|Lê Mạnh Cường|Trần An Nhiên|Vương Anh Dũng|Đinh Ngọc Hà'.split(
      '|',
    );
  names.forEach((name, i) => {
    const id = i + 1,
      center = centers[+(i >= 25)],
      area = [15, 31].includes(id) ? 0 : (i >= 25 ? 5 : 0) + [1, 1, 2, 3, 4, 5, 1, 2, 3, 1][i % 10],
      a = byId(db.areas, area);
    const reason = { 3: 1, 7: 2, 12: 5, 19: 3, 27: 4, 33: 7, 38: 6 }[id];
    const state =
      reason != null
        ? 'check'
        : [5, 10, 15, 21, 25, 31, 35].includes(id)
          ? 'wait'
          : [14, 30].includes(id)
            ? 'absent'
            : 'ok';
    const shift = i % 10 >= 7 ? 'Ca 2' : 'Ca 1',
      hasImage = (state === 'ok' || state === 'check') && ![2, 7].includes(reason);
    const row = {
      id,
      name,
      center,
      area,
      shift,
      phase: a?.phase || phases[0],
      grade: i % 4 ? 'B' : 'C1',
      state,
      avatar: id === 27 ? null : id,
      photo: hasImage ? (reason === 1 ? 43 : id) : null,
      actual: hasImage ? (reason === 3 ? 2 : area) : null,
      score: hasImage
        ? state === 'ok'
          ? 92 + ((i * 5) % 8)
          : reason === 3
            ? 96
            : reason === 4
              ? null
              : 58 + (i % 11)
        : null,
      time: hasImage ? (shift === 'Ca 1' ? '08:' : '13:') + pad(55 - i) + ':' + pad(13 + i) : '',
      log: [],
    };
    db.rows.push(row);
    if (reason != null)
      openCase(db, row, reason, {
        time: row.time || '09:00:00',
        owner: [12, 33].includes(id) ? staff[1] : '',
        stage: [12, 33].includes(id) ? 1 : 0,
      });
  });
  for (const [photo, area, time] of [
    [7, 1, '08:52:14'],
    [44, 3, '08:40:53'],
    [47, 6, '08:14:00'],
  ]) {
    const a = byId(db.areas, area);
    openCase(db, null, 0, { photo, area, center: a.center, phase: a.phase, shift: 'Ca 1', time });
  }
  return db;
}
export function load() {
  const data = localStorage.getItem(KEY);
  return data ? JSON.parse(data) : seed();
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
        row.shift !== item.shift ||
        row.phase !== item.phase ||
        !['wait', 'check'].includes(row.state) ||
        row.photo
      )
        throw Error('Cần chọn lượt chưa có ảnh cùng trung tâm, ca và phần thi.');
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
  item.owner = decision === 2 ? 'Trưởng ca' : 'Demo';
  item.stage = decision === 1 ? 2 : decision === 2 ? 3 : 4;
  if (item.stage === 4) item.result = chosen;
  log(item, action, 'Demo', file);
  if (row && item.row === row.id) log(row, code(item.id) + ' · ' + action);
  if (item.reason === 3 && decision === 0) {
    item.stage = 3;
    item.owner = 'Trưởng ca';
    item.result = '';
    log(item, 'Chờ trưởng ca đối soát khu vực');
  }
}
