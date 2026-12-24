/**
 * Dữ liệu mẫu dùng chung cho 9 màn hình của phân hệ sát hạch. Tên người, số CCCD, địa chỉ IP đều là giả.
 *
 * Quan hệ:
 *   Đơn vị quản lý → Cơ sở → Khu vực (Phòng / Sân / Xe) → Camera
 *   Kỳ thi → Bài thi (ô tô: Lý thuyết, Sa hình, Đường trường; xe máy: Lý thuyết, Thực hành)
 *   Thí sinh (1 CCCD duy nhất) → Đăng ký (mỗi kỳ thi 1 SBD) → Lượt thi (mỗi bài thi 1 lượt)
 *   Lượt thi bất thường → Hồ sơ hậu kiểm
 *
 * SBD gồm 4 số: 2 số đầu là số đợt, 2 số sau là thứ tự trong kỳ thi (1207 = đợt 12, người thứ 7).
 */

const toDay = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
/** Ngày hôm nay theo đồng hồ của máy, dạng 2026-12-23 */
export const today = () => toDay(new Date());

// Dữ liệu mẫu được xếp quanh ngày mở trang nên mở ngày nào cũng có kỳ thi đang diễn ra. day(-1) = hôm qua.
const OPENED = new Date();
const TODAY = toDay(OPENED);
const day = (offset) => toDay(new Date(OPENED.getFullYear(), OPENED.getMonth(), OPENED.getDate() + offset));

export const STAGES = {
  LT: { code: 'LT', name: 'Lý thuyết' },
  SH: { code: 'SH', name: 'Sa hình' },
  TH: { code: 'TH', name: 'Thực hành' },
  DT: { code: 'DT', name: 'Đường trường' },
};
export const STAGE_ORDER = ['LT', 'SH', 'TH', 'DT'];

/** Trình tự bài thi theo loại xe. exam, classes: tên loại kỳ thi và các hạng bằng đi kèm; name: loại xe của cơ sở và khu vực */
export const VEHICLES = {
  oto: { name: 'Ô tô', exam: 'Ô tô / Xe tải / Xe khách', classes: 'Hạng B, C1, C, D1, D2, D...', stages: ['LT', 'SH', 'DT'] },
  moto: { name: 'Xe máy', exam: 'Xe máy', classes: 'Hạng A1, A, B1', stages: ['LT', 'TH'] },
};
export const AREA_KINDS = { phong: 'Phòng', san: 'Sân', xe: 'Xe' };
/** Bài thi diễn ra ở một khu vực: sân ô tô thi sa hình, sân xe máy thi thực hành */
export const stageOf = (kind, vehicle) => ({ phong: 'LT', xe: 'DT' }[kind] ?? (vehicle === 'moto' ? 'TH' : 'SH'));
export const stagesOf = (exam) => STAGE_ORDER.filter((s) => exam.vehicles.some((v) => VEHICLES[v].stages.includes(s)));
/** Tên loại kỳ thi, dùng chung cho mọi màn */
export const examType = (exam) => VEHICLES[exam.vehicles[0]].exam;
/** Lựa chọn Loại kỳ thi cho Select, dòng nhỏ bên dưới là các hạng bằng */
export const EXAM_TYPES = Object.entries(VEHICLES).map(([id, x]) => [id, x.exam, x.classes]);
/** Mỗi kỳ thi chỉ một loại xe. Xe máy thi gọn trong một ngày; ô tô bắt buộc có ngày bắt đầu, ngày kết thúc (to) có thể để trống, mỗi bài có ngày riêng và được cập nhật dần */
export const isOneDay = (vehicles) => !vehicles.includes('oto');

export const EXAM_STATUS = { dang_dien_ra: 'Đang diễn ra', cho_thi: 'Chưa diễn ra', hoan_thanh: 'Đã hoàn thành' };
/** Trạng thái của một lượt nhận diện, chỉ có 3 mức, dùng chung cho mọi màn */
export const TURN_STATE = {
  success: { label: 'Thành công', tone: 'success' },
  failed: { label: 'Không thành công', tone: 'danger' },
  wrong_area: { label: 'Sai khu vực', tone: 'warning' },
};
export const NOT_YET = { label: 'Chưa nhận diện', tone: 'neutral' };
export const PASS_SCORE = 80; // từ 0.80 trở lên là nhận diện thành công
/** Khóa trong TURN_STATE. Lượt còn chờ hoặc vắng mặt thì chưa có lần nhận diện nào nên trả về chuỗi rỗng. */
export function turnKey({ status, reason, score }) {
  if (status === 'cho' || status === 'vang') return '';
  if (status === 'tu_dong' || status === 'thu_cong') return 'success';
  if (reason === 'sai_khu_vuc') return 'wrong_area';
  // Thay ảnh rồi nhận diện lại mà đủ điểm thì là thành công, dù hồ sơ còn chờ kết luận
  return status === 'hau_kiem' && score >= PASS_SCORE ? 'success' : 'failed';
}
export const turnState = (turn) => TURN_STATE[turnKey(turn)] ?? NOT_YET;
export const CASE_STATUS = { cho_xu_ly: 'Chờ xử lý', dang_xu_ly: 'Đang xử lý', da_ket_luan: 'Đã kết luận' };
export const REASONS = {
  chua_ro: 'Chưa rõ danh tính',
  khong_khop: 'Khuôn mặt không khớp',
  thieu_ghi_nhan: 'Thiếu ghi nhận',
  sai_khu_vuc: 'Vào sai khu vực',
  thieu_anh: 'Thiếu ảnh mẫu',
  khong_ro: 'Ảnh không rõ mặt',
  thay_nguoi: 'Nghi vấn thi hộ',
  su_co: 'Sự cố thiết bị',
};
/** Kết luận hậu kiểm. short: ghi gọn trong bảng; turn: trạng thái của lượt thi sau kết luận */
export const DECISIONS = {
  dung_nguoi: { label: 'Xác nhận đúng thí sinh', short: 'Đúng thí sinh', turn: 'thu_cong' },
  sai_nguoi: { label: 'Xác nhận sai thí sinh', short: 'Sai thí sinh', turn: 'sai_nguoi' },
};
export const CAMERA_USES = { nhan_dien: 'Nhận diện khuôn mặt', giam_sat: 'Giám sát khu vực' };
export const CAMERA_TYPES = { ban_cau: 'Bán cầu (Dome)', than_tru: 'Thân trụ (Bullet)', quay_quet: 'Quay quét (PTZ)', trong_xe: 'Gắn trong xe' };
export const CAMERA_STATUS = { online: 'Trực tuyến', offline: 'Mất kết nối' };

export const pad = (n, size) => String(n).padStart(size, '0');
/** at('2026-12-22', 8, 15) → mốc thời gian theo giờ địa phương */
export const at = (date, h, m = 0, s = 0) => { const [y, mo, d] = date.split('-').map(Number); return new Date(y, mo - 1, d, h, m, s).getTime(); };

/**
 * Mốc giờ trong dữ liệu mẫu. Các mốc hôm nay viết trong khoảng 7h đến 10h rồi giãn ra tới giờ mở trang (muộn nhất 16h40),
 * để biểu đồ theo giờ có đủ buổi sáng, buổi chiều. Mở trang trước 10h thì dồn lại để không có lượt nào ở tương lai.
 */
const moment = (date, h, m = 0, s = 0) => {
  const time = at(date, h, m, s);
  if (date !== TODAY) return time;
  const [midnight, open, last] = [0, 7, 10].map((hour) => at(TODAY, hour));
  if (OPENED < last) return midnight + ((time - midnight) * (OPENED - midnight)) / (last - midnight);
  return Math.round(open + ((time - open) * (Math.min(OPENED, at(TODAY, 16, 40)) - open)) / (last - open));
};

const accounts = [
  { username: 'demo', name: 'Demo', role: 'Quản trị hệ thống' },
  { username: 'hanh.lt', name: 'Lê Thị Hạnh', role: 'Cán bộ hậu kiểm' },
  { username: 'toan.vd', name: 'Vũ Đức Toàn', role: 'Cán bộ hậu kiểm' },
  { username: 'tam.nm', name: 'Nguyễn Minh Tâm', role: 'Quản lý kỳ thi' },
];

/* ---------- 5 cơ sở, 17 khu vực, 20 camera (mỗi cơ sở 4 camera) ---------- */

const centers = [
  ['CS1', 'Cơ sở 1', ['oto']],
  ['CS2', 'Cơ sở 2', ['moto']],
  ['CS3', 'Cơ sở 3', ['oto', 'moto']],
  ['CS4', 'Cơ sở 4', ['oto']],
  ['CS5', 'Cơ sở 5', ['moto']],
].map(([id, name, vehicles]) => ({ id, name, vehicles, active: true }));

// [cơ sở, mã, loại, bài thi, loại xe (null = cả hai), tên, sức chứa, vị trí các camera]
const areaSpec = [
  ['CS1', 'P01', 'phong', 'LT', null, 'Phòng lý thuyết 01', 20, ['Cửa vào']],
  ['CS1', 'S01', 'san', 'SH', 'oto', 'Sân sa hình 01', 20, ['Cổng vào sân']],
  ['CS1', 'X01', 'xe', 'DT', 'oto', 'Xe sát hạch 01', 8, ['Trong xe']],
  ['CS1', 'X02', 'xe', 'DT', 'oto', 'Xe sát hạch 02', 8, ['Trong xe']],
  ['CS2', 'P01', 'phong', 'LT', null, 'Phòng lý thuyết 01', 15, ['Cửa vào']],
  ['CS2', 'P02', 'phong', 'LT', null, 'Phòng lý thuyết 02', 15, ['Cửa vào']],
  ['CS2', 'S01', 'san', 'TH', 'moto', 'Sân thực hành 01', 30, ['Cổng vào sân', 'Vạch xuất phát']],
  ['CS3', 'P01', 'phong', 'LT', null, 'Phòng lý thuyết 01', 24, ['Cửa vào']],
  ['CS3', 'S01', 'san', 'SH', 'oto', 'Sân sa hình ô tô', 20, ['Cổng vào sân']],
  ['CS3', 'S02', 'san', 'TH', 'moto', 'Sân thực hành xe máy', 20, ['Cổng vào sân']],
  ['CS3', 'X01', 'xe', 'DT', 'oto', 'Xe sát hạch 01', 10, ['Trong xe']],
  ['CS4', 'P01', 'phong', 'LT', null, 'Phòng lý thuyết 01', 20, ['Cửa vào']],
  ['CS4', 'S01', 'san', 'SH', 'oto', 'Sân sa hình 01', 20, ['Cổng vào sân']],
  ['CS4', 'X01', 'xe', 'DT', 'oto', 'Xe sát hạch 01', 8, ['Trong xe']],
  ['CS4', 'X02', 'xe', 'DT', 'oto', 'Xe sát hạch 02', 8, ['Trong xe']],
  ['CS5', 'P01', 'phong', 'LT', null, 'Phòng lý thuyết 01', 20, ['Cửa vào', 'Trong phòng']],
  ['CS5', 'S01', 'san', 'TH', 'moto', 'Sân thực hành 01', 20, ['Cổng vào sân', 'Vạch xuất phát']],
];
const areas = areaSpec.map(([centerId, code, kind, stage, vehicle, name, capacity]) => ({ id: `${centerId}-${code}`, centerId, kind, stage, vehicle, name, capacity, active: true }));

// 18 trực tuyến, 2 mất kết nối
const BROKEN = { 'CS1-X02': 'offline', 'CS4-S01': 'offline' };
/** Máy chủ nhận hình và xử lý nhận diện, mỗi cơ sở một máy */
const servers = centers.map((c) => ({ id: `SV-${c.id}`, name: `Server ${c.name}`, centerId: c.id }));
const TYPE_OF = { phong: 'ban_cau', san: 'than_tru', xe: 'trong_xe' };
// Camera đầu tiên của mỗi khu vực dùng để nhận diện, các camera thêm chỉ giám sát
const cameras = areaSpec.flatMap(([centerId, code, kind, , , , , names]) => names.map((name, i) => ({ centerId, areaId: `${centerId}-${code}`, name, kind, i, key: `${centerId}-${code}${i ? `/${i}` : ''}` })))
  .map(({ centerId, areaId, name, kind, i, key }, n) => {
    const ip = `10.0.${centerId[2]}0.${11 + n}`;
    return {
      id: `CAM-${pad(n + 1, 2)}`, name, areaId, use: i ? 'giam_sat' : 'nhan_dien', type: TYPE_OF[kind],
      stream: `rtsp://${ip}:554/stream1`, url: `http://${ip}`, serverId: `SV-${centerId}`, license: `GSSH-2026-${pad(n + 1, 4)}`, status: BROKEN[key] ?? 'online',
    };
  });

/** Loại thiết bị nhận diện. Face Terminal chỉ chụp ảnh khuôn mặt, không ghi video */
export const DEVICE_TYPES = { camera: 'Camera', face: 'Face Terminal' };
/** Face Terminal chỉ có một chức năng */
export const FACE_USES = { nhan_dien: 'Nhận diện khuôn mặt' };
export const ON_OFF = { off: 'Tắt', on: 'Bật' };
/** Cấu hình ban đầu của một Face Terminal. threshold: ngưỡng điểm 0 đến 1; distance: cm; interval: mili giây giữa 2 lần nhận diện */
export const TERMINAL_DEFAULTS = { threshold: 0.8, distance: 80, interval: 2000, startTimer: 'off', screensaver: 'off', antiSpoof: false, autoStart: false, light: false, logo: null };
/** Face Terminal đặt ở lối vào, chạy song song với camera nhận diện của khu vực */
const terminals = ['CS1-P01', 'CS1-S01', 'CS2-P01', 'CS2-S01', 'CS3-P01', 'CS4-P01'].map((areaId, i) => ({ id: `FACE-${pad(i + 1, 2)}`, name: 'Face Terminal lối vào', areaId, device: 'face', use: 'nhan_dien',
  note: 'Gắn tại lối vào khu vực', imei: `8600000000000${pad(i + 11, 2)}`, mac: `02:00:00:00:00:${pad(i + 1, 2)}`, host: `http://10.0.${areaId[2]}0.5:8080`, ...TERMINAL_DEFAULTS, status: areaId === 'CS4-P01' ? 'offline' : 'online',
}));
const terminalAt = (areaId) => terminals.find((t) => t.areaId === areaId)?.id;

/** Khu vực có nhiều camera đang chạy thì chia đều theo thứ tự thí sinh, chỉ tính camera nhận diện */
const cameraAt = (areaId, n) => { const list = cameras.filter((c) => c.areaId === areaId && c.use === 'nhan_dien' && c.status === 'online'); return list[n % list.length]?.id ?? null; };

/* ---------- 80 thí sinh, mỗi người đúng một CCCD ---------- */

const NAMES = [
  // 0–14: ô tô đợt 12
  'Nguyễn Minh Anh', 'Trần Ngọc Hân', 'Lê Hoàng Nam', 'Phạm Thanh Thảo', 'Võ Thành Đạt', 'Đặng Thu Hà', 'Ngô Đức Huy', 'Nguyễn Kim Ngân',
  'Phan Tuấn Kiệt', 'Trần Khánh Linh', 'Đỗ Quang Minh', 'Lý Thanh Trúc', 'Vũ Gia Bảo', 'Nguyễn Hải Yến', 'Bùi Duy Khánh',
  // 15–34: xe máy đợt 24
  'Lê Thảo Vy', 'Trịnh Quang Huy', 'Mai Anh Thư', 'Đinh Quốc Trung', 'Phạm Bảo Ngọc', 'Trần Đình Khoa', 'Đỗ Thùy Dương', 'Hoàng Đức Long',
  'Trương Minh Châu', 'Bùi Thanh Sơn', 'Trần Phương Anh', 'Lê Nhật Minh', 'Võ Thị Hồng', 'Nguyễn Quốc Việt', 'Vũ Như Quỳnh', 'Hồ Thanh Tùng',
  'Lê Gia Hân', 'Nguyễn Tuấn Anh', 'Tạ Minh Trang', 'Phan Văn Hùng',
  // 35–44: ô tô đợt 08; 45–52: xe máy đợt 09
  'Ngô Bích Ngọc', 'Lê Mạnh Cường', 'Trần An Nhiên', 'Vương Anh Dũng', 'Đinh Ngọc Hà', 'Tôn Thất Bình', 'Hồ Thị Diệu Hiền', 'Lê Văn Tài',
  'Nguyễn Thị Lan', 'Phạm Hữu Phước', 'Trần Thị Mai', 'Hoàng Văn Lộc', 'Đỗ Thị Thanh', 'Cao Minh Trí', 'Lê Thị Kim Chi', 'Nguyễn Hữu Thắng',
  'Phan Thị Nhung', 'Trương Công Vinh',
  // 53–64: ô tô đợt 13
  'Võ Thị Thu Thảo', 'Dương Quốc Bảo', 'Bùi Thị Hương', 'Nguyễn Văn Sang', 'Lê Thị Ánh Nguyệt', 'Đặng Hoàng Phúc', 'Trần Thị Bích Trâm',
  'Phan Đình Nghĩa', 'Huỳnh Thị Yến Nhi', 'Lương Văn Khải', 'Nguyễn Thị Tuyết', 'Phùng Văn Long',
  // 65–79: chỉ thi ở các kỳ đã hoàn thành
  'Mai Thị Hồng Nhung', 'Đoàn Văn Quý', 'Tống Thị Hà My', 'Nguyễn Đăng Khôi', 'Lê Thị Cẩm Tú', 'Trần Quang Vinh', 'Phạm Thị Thúy',
  'Hồ Văn Toàn', 'Nguyễn Thị Quỳnh Như', 'Vũ Đình Trọng', 'Đinh Thị Lệ', 'Châu Văn Hiếu', 'Trần Thị Mỹ Duyên', 'Lý Quốc Đại', 'Nguyễn Thị Bảo Trân',
];
const WARDS = ['Thuận Hóa', 'Phú Xuân', 'Vỹ Dạ', 'An Cựu', 'Kim Long', 'Thủy Xuân', 'Hương An', 'Phú Bài'];
const NO_PHOTO = [33, 34, 52, 56, 60, 63]; // chưa tới làm thủ tục nên chưa có ảnh: 2 người xe máy đợt 24, 1 người đợt 09, 3 người ô tô đợt 13
const candidates = NAMES.map((name, i) => {
  const female = i % 2 === 1;
  const year = 1982 + ((i * 7) % 25);
  const century = (year >= 2000 ? 2 : 0) + (female ? 1 : 0);
  return {
    id: `TS-${pad(i + 1, 4)}`,
    cccd: `046${century}${pad(year % 100, 2)}${pad((i * 48271 + 10473) % 1_000_000, 6)}`,
    name, gender: female ? 'Nữ' : 'Nam',
    dob: `${year}-${pad(1 + ((i * 5) % 12), 2)}-${pad(1 + ((i * 11) % 28), 2)}`,
    phone: `09${pad((i * 7919 + 1203) % 100, 2)} 000 ${pad(i + 1, 3)}`,
    address: `Phường ${WARDS[i % WARDS.length]}, TP Huế`,
    photo: NO_PHOTO.includes(i) ? null : 1 + (i % 42), // ảnh trong public/exam/avatars; 43–48 để dành cho người lạ
  };
});

/* ---------- 7 kỳ thi ---------- */

// from: ngày thi (xe máy) hoặc ngày bắt đầu (ô tô). schedule: ngày thi của từng bài, '' = chưa có lịch.
const exam = (id, no, name, centerId, vehicles, from, schedule, status, description) => ({ id, no, name, centerId, vehicles, from, schedule, status, description });
const motoOn = (date) => ({ LT: date, TH: date });
const exams = [
  exam('KT-01', '12', 'Sát hạch ô tô đợt 12', 'CS1', ['oto'], day(-10), { LT: day(-10), SH: TODAY, DT: '' }, 'dang_dien_ra', 'Hạng B và C1.'),
  exam('KT-02', '24', 'Sát hạch xe máy đợt 24', 'CS2', ['moto'], TODAY, motoOn(TODAY), 'dang_dien_ra', 'Hạng A1 và A.'),
  exam('KT-03', '08', 'Sát hạch ô tô đợt 08', 'CS3', ['oto'], TODAY, { LT: TODAY, SH: TODAY, DT: day(15) }, 'dang_dien_ra', 'Hạng B.'),
  exam('KT-07', '09', 'Sát hạch xe máy đợt 09', 'CS3', ['moto'], TODAY, motoOn(TODAY), 'dang_dien_ra', 'Hạng A1.'),
  exam('KT-04', '13', 'Sát hạch ô tô đợt 13', 'CS4', ['oto'], day(6), { LT: day(6), SH: '', DT: '' }, 'cho_thi', 'Hạng B.'),
  exam('KT-05', '23', 'Sát hạch xe máy đợt 23', 'CS2', ['moto'], day(-7), motoOn(day(-7)), 'hoan_thanh', 'Hạng A1.'),
  exam('KT-06', '05', 'Sát hạch xe máy đợt 05', 'CS5', ['moto'], day(-12), motoOn(day(-12)), 'hoan_thanh', 'Hạng A1.'),
];

/* ---------- Đăng ký, lượt thi, hồ sơ hậu kiểm ---------- */

export function createMockData() {
  const registrations = [];
  const attempts = [];
  const cases = [];

  /** people: vị trí trong NAMES. roomOf/result nhận (bài thi, thứ tự thí sinh). Không có result = chờ nhận diện. */
  const enroll = (examId, people, { vehicleOf, roomOf, result }) => {
    const { no, centerId } = exams.find((e) => e.id === examId);
    people.forEach((person, n) => {
      const candidate = candidates[person];
      const vehicle = vehicleOf(n);
      const reg = { id: `${examId}-${pad(n + 1, 2)}`, examId, cccd: candidate.cccd, sbd: no + pad(n + 1, 2), vehicle };
      registrations.push(reg);
      VEHICLES[vehicle].stages.forEach((stage) => {
        const r = result(stage, n) ?? {};
        const areaId = `${centerId}-${roomOf(stage, n)}`;
        const status = r.status ?? 'cho';
        const attempt = {
          id: `${reg.id}-${stage}`, regId: reg.id, examId, stage, areaId, status, reason: r.reason ?? null,
          actualAreaId: status === 'cho' ? null : r.actual ? `${centerId}-${r.actual}` : areaId,
          // Thiết bị đã ghi nhận, là mã camera hoặc mã Face Terminal. Cứ 3 người thì 1 người đi qua Face Terminal; lượt có hồ sơ hậu kiểm lấy từ camera
          cameraId: status === 'cho' ? null : (n % 3 === 1 && !r.case && terminalAt(areaId)) || cameraAt(r.actual ? `${centerId}-${r.actual}` : areaId, n),
          score: r.score ?? null, at: r.at ?? null, capture: status === 'cho' ? null : r.capture ?? candidate.photo, log: [],
        };
        attempts.push(attempt);
        if (r.case) {
          const num = cases.length + 1;
          cases.push({ id: `HK-${pad(num, 4)}`, num, attemptId: attempt.id, reason: r.reason, openedAt: r.at, status: 'cho_xu_ly', owner: '', result: '', ...r.case, log: [{ who: 'Hệ thống', time: new Date(r.at).toLocaleString('vi-VN'), text: `Mở hồ sơ: ${REASONS[r.reason]}` }] });
        }
      });
    });
  };
  const range = (from, count) => Array.from({ length: count }, (_, i) => from + i);
  const ok = (h, m, n, date = TODAY) => ({ status: 'tu_dong', score: 91 + ((n * 5) % 9), at: moment(date, h, m, (n * 17) % 60) });
  const manual = (h, m, date = TODAY) => ({ status: 'thu_cong', score: 74, at: moment(date, h, m) });
  const flagged = (h, m, reason, score, extra) => ({ status: 'hau_kiem', reason, score, at: moment(TODAY, h, m), case: {}, ...extra });

  // Hai kỳ đã xong: 10 + 10 thí sinh, trong đó 5 người đang thi lại hôm nay (cùng CCCD)
  const finished = (date, closed) => (stage, n) => {
    const time = moment(date, stage === 'LT' ? 8 : 9, n * 4);
    if (stage === 'TH' && n === closed) return { status: 'thu_cong', score: 71, reason: 'khong_ro', at: time, case: { status: 'da_ket_luan', owner: 'Lê Thị Hạnh', result: 'Xác nhận đúng thí sinh', note: 'Ảnh mờ do ngược sáng, cán bộ đã đối chiếu CCCD tại chỗ và xác nhận đúng thí sinh.' } };
    return { status: 'tu_dong', score: 90 + ((n * 3) % 10), at: time };
  };
  const motoDone = { vehicleOf: () => 'moto', roomOf: (stage) => (stage === 'LT' ? 'P01' : 'S01') };
  enroll('KT-05', [1, 20, 26, ...range(65, 7)], { ...motoDone, result: finished(day(-7), 4) });
  enroll('KT-06', [8, 45, ...range(72, 8)], { ...motoDone, result: finished(day(-12), 6) });

  // Ô tô đợt 12: 15 thí sinh × 3 bài. Lý thuyết đã xong 10 ngày trước, hôm nay thi sa hình, đường trường chưa có lịch.
  enroll('KT-01', range(0, 15), {
    vehicleOf: () => 'oto',
    roomOf: (stage, n) => (stage === 'LT' ? 'P01' : stage === 'SH' ? 'S01' : n % 2 ? 'X02' : 'X01'),
    result: (stage, n) => {
      if (stage === 'LT') return n === 10 ? manual(8, 6, day(-10)) : ok(7, 40 + n, n, day(-10));
      if (stage === 'DT') return null;
      if (n === 8) return flagged(9, 34, 'khong_khop', 38, { capture: 47 });
      return n === 11 ? flagged(9, 52, 'khong_ro', 63) : n < 11 ? ok(9, 2 + n * 4, n) : null;
    },
  });
  // Xe máy đợt 24: 20 thí sinh × 2 bài
  enroll('KT-02', range(15, 20), {
    vehicleOf: () => 'moto',
    roomOf: (stage, n) => (stage === 'TH' ? 'S01' : n < 10 ? 'P01' : 'P02'),
    result: (stage, n) => {
      if (stage === 'LT') return n === 6 ? flagged(8, 14, 'khong_khop', 41, { capture: 43 }) : n < 18 ? ok(7, 6 + n * 4, n) : null;
      return n < 10 && n !== 6 ? ok(9, 10 + n * 4, n) : null;
    },
  });
  // Ô tô đợt 08: 10 thí sinh, lý thuyết và sa hình hôm nay, đường trường 15 ngày sau
  enroll('KT-03', range(35, 10), {
    vehicleOf: () => 'oto',
    roomOf: (stage) => ({ LT: 'P01', SH: 'S01', DT: 'X01' }[stage]),
    result: (stage, n) => {
      if (stage === 'LT') return ok(7, 14 + n * 5, n);
      if (stage === 'DT') return null;
      if (n === 6) return flagged(9, 47, 'sai_khu_vuc', 96, { actual: 'S02' });
      return n < 6 ? ok(9, 5 + n * 5, n) : null;
    },
  });
  // Xe máy đợt 09: 8 thí sinh, thi trong hôm nay
  enroll('KT-07', range(45, 8), {
    vehicleOf: () => 'moto',
    roomOf: (stage) => (stage === 'LT' ? 'P01' : 'S02'),
    result: (stage, n) => {
      if (stage === 'LT') return n === 3 ? manual(8, 9) : n < 7 ? ok(7, 22 + n * 6, n) : null;
      return n < 5 ? ok(9, 5 + n * 5, n) : null;
    },
  });
  // Ô tô đợt 13: 12 thí sinh, chưa tới ngày thi
  enroll('KT-04', range(53, 12), {
    vehicleOf: () => 'oto',
    roomOf: (stage, n) => (stage === 'LT' ? 'P01' : stage === 'SH' ? 'S01' : n % 2 ? 'X02' : 'X01'),
    result: () => null,
  });

  // Phiên làm việc: [ngày, tài khoản, thiết bị, giờ đăng nhập, giờ đăng xuất (null = đang hoạt động), thao tác trong phiên]
  const sessions = [];
  const auditLogs = [];
  [
    [day(-12), 'hanh.lt', 'Chrome, Windows', [7, 40], [11, 5], [[9, 40, 'Kết luận hậu kiểm', 'HK-0002: xác nhận đúng thí sinh']]],
    [day(-10), 'toan.vd', 'Edge, Windows', [7, 15], [11, 20], [[8, 6, 'Xác nhận thủ công', 'SBD 1211, phần thi lý thuyết']]],
    [day(-7), 'hanh.lt', 'Chrome, Windows', [7, 30], [11, 10], [[9, 30, 'Kết luận hậu kiểm', 'HK-0001: xác nhận đúng thí sinh'], [10, 45, 'Xuất danh sách ra Excel', 'Sát hạch xe máy đợt 23, 10 thí sinh']]],
    [day(-4), 'tam.nm', 'Chrome, Windows', [8, 2], [16, 48], [[8, 20, 'Tạo kỳ thi', 'Sát hạch xe máy đợt 09'], [8, 41, 'Nhập danh sách từ Excel', 'Sát hạch xe máy đợt 09, 8 thí sinh'], [14, 5, 'Cập nhật ảnh nhận diện', '7 thí sinh']]],
    [day(-1), 'tam.nm', 'Chrome, Windows', [8, 10], [17, 2], [[9, 12, 'Tạo kỳ thi', 'Sát hạch ô tô đợt 13'], [10, 30, 'Gán camera', 'Sân thực hành 01: CAM-07, CAM-08'], [15, 25, 'Sửa khu vực', 'Phòng lý thuyết 02']]],
    [TODAY, 'tam.nm', 'Chrome, Windows', [7, 5], null, [[7, 18, 'Nhập danh sách từ Excel', 'Sát hạch ô tô đợt 13, 12 thí sinh'], [7, 32, 'Cập nhật ngày thi', `Sát hạch ô tô đợt 08, đường trường ${day(15).split('-').reverse().join('/')}`], [8, 40, 'Sửa camera', 'Camera CAM-08'], [9, 15, 'Sửa kỳ thi', 'Sát hạch ô tô đợt 13']]],
    [TODAY, 'hanh.lt', 'Chrome, Windows', [7, 25], null, []],
    [TODAY, 'toan.vd', 'Edge, Windows', [7, 50], [8, 35], [[8, 9, 'Xác nhận thủ công', 'SBD 0904, phần thi lý thuyết']]],
    [TODAY, 'demo', 'Chrome, Windows', [9, 50], null, []],
  ].forEach(([date, username, device, start, end, actions], i) => {
    const session = { id: `PH-${pad(i + 1, 4)}`, username, device, ip: `10.0.10.${21 + accounts.findIndex((a) => a.username === username)}`, start: moment(date, ...start), end: end && moment(date, ...end) };
    sessions.push(session);
    [[...start, 'Đăng nhập', 'Phân hệ sát hạch'], ...actions, ...(end ? [[...end, 'Đăng xuất', 'Phân hệ sát hạch']] : [])]
      .forEach(([h, m, action, target]) => auditLogs.push({ id: auditLogs.length + 1, sessionId: session.id, at: moment(date, h, m), action, target }));
  });

  return structuredClone({ date: TODAY, centers, areas, servers, cameras, terminals, candidates, exams, registrations, attempts, cases, accounts, sessions, sessionId: sessions.at(-1).id, auditLogs });
}
