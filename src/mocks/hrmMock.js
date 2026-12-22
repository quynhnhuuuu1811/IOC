// Dữ liệu giả cho giao diện HRM (Quản lý chấm công).
// Toàn bộ tên, phòng ban, giờ chấm công... đều là giả: không lấy từ hệ thống thật.
// Số liệu khớp với trang Tổng quan đã thiết kế lại (public-hrm/redesign/dashboard.html):
// 68 nhân viên, 6 phòng ban, thời điểm demo cố định Thứ Bảy 19/12/2026 16:05; tổng ngày, tuần, tháng 12 trùng với dashboard.
// Thêm/sửa/xóa được giữ trong bộ nhớ; khởi động lại server sẽ về dữ liệu ban đầu.

const ORG = 1;
const ORG_NAME = 'Công ty Demo';
const BASE_URL = import.meta.env?.BASE_URL || '/';
const apiPath = (p) => `${BASE_URL}${p.replace(/^\/+/, '')}`;
const TZ = '+07:00';
const pad = (n) => String(n).padStart(2, '0');

// ---------------- ngẫu nhiên có hạt giống ----------------
function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const hash = (str) => { let h = 2166136261; for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const pick = (r, arr) => arr[Math.floor(r() * arr.length)];
const shuffle = (r, arr) => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// ---------------- thời gian (giờ Việt Nam, cố định theo thời điểm demo) ----------------
/** Thời điểm demo: Thứ Bảy 19/12/2026 16:05 giờ Việt Nam (khớp dashboard). server.mjs cũng chỉnh đồng hồ trình duyệt về mốc này. */
export const DEMO_NOW = Date.UTC(2026, 11, 19, 9, 5, 0);
const BOOT = Date.now();
const vnNow = () => new Date(DEMO_NOW + 7 * 3600e3); // đọc bằng getUTC*
const ymd = (d) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
const todayStr = () => ymd(vnNow());
const parseDay = (s) => new Date(s.slice(0, 10) + 'T00:00:00Z');
const addDays = (s, n) => ymd(new Date(parseDay(s).getTime() + n * 864e5));
const hms = (sec) => `${pad(Math.floor(sec / 3600))}:${pad(Math.floor(sec / 60) % 60)}:${pad(sec % 60)}`;
const isoS = (day, sec) => `${day}T${hms(sec)}${TZ}`;
const stamp = (day = todayStr(), h = 9) => `${day}T${pad(h)}:00:00Z`;
const T = (s) => { const [h, m, x = 0] = s.split(':').map(Number); return h * 3600 + m * 60 + x; }; // 'HH:MM[:SS]' → giây

// ---------------- danh mục ----------------
const DEPT_DEF = [ // mã, tên, sĩ số (khớp dashboard)
  ['HCNS', 'Hành chính - Nhân sự', 8], ['KT', 'Kế toán', 9], ['KD', 'Kinh doanh', 16],
  ['KTH', 'Kỹ thuật', 12], ['CNTT', 'Công nghệ thông tin', 14], ['VH', 'Vận hành', 9],
];
const departments = DEPT_DEF.map(([code, name], i) => ({ id: i + 1, code, name, description: null, organization_id: ORG, parent_id: null, sort_order: i, employee_count: 0, is_delete: false, creation_time: '2026-01-05T02:00:00Z', updation_time: null }));
const depOf = (code) => departments.find((d) => d.code === code);

// ---------------- người duyệt đơn ----------------
export const APPROVERS = [
  { id: 'tp-kd', name: 'Phan Hữu Tài', title: 'Trưởng phòng Kinh doanh' },
  { id: 'hr', name: 'Ngô Mỹ Trang', title: 'HR · Trưởng phòng Nhân sự' },
  { id: 'gd', name: 'Nguyễn Văn Hùng', title: 'Giám đốc' },
];
// Người duyệt: người cùng phòng ban có cấp bằng hoặc cao hơn người gửi, hoặc Giám đốc (cấp trên chung).
// 3 lãnh đạo có tài khoản vai trò dùng mã riêng (tp-kd, hr, gd); những người khác dùng mã nhân viên.
const LEADER_CODE = { 'tp-kd': 'NV01126', hr: 'NV01007', gd: 'NV01168' };
const ADMIN_STEP = { id: 'admin', name: 'Quản trị hệ thống', title: 'Xác nhận đơn của Giám đốc' };
const empOfApv = (id) => employees.find((e) => e.code === (LEADER_CODE[id] || id) && !e.is_delete);
// Cấp: 4 Giám đốc · 3 Trưởng phòng / Kế toán trưởng · 2 Giám sát, chuyên viên, kỹ sư · 1 nhân viên
const LEVEL_NAME = { 4: 'Giám đốc', 3: 'Trưởng phòng', 2: 'Chuyên viên / Giám sát', 1: 'Nhân viên' };
function levelOf(e) {
  if (!e) return 0;
  if (e.code === LEADER_CODE.gd) return 4;
  const p = e.position || '';
  return /^Trưởng phòng|Kế toán trưởng/.test(p) ? 3 : /^(Giám sát|Chuyên viên|Kỹ sư|Kế toán tổng hợp|Quản trị hệ thống)/.test(p) ? 2 : 1;
}
const apv = (id) => {
  if (id === 'admin') return ADMIN_STEP;
  const lead = APPROVERS.find((x) => x.id === id), e = empOfApv(id); if (!e) return null;
  if (!lead && Object.values(LEADER_CODE).includes(e.code)) return null; // lãnh đạo chỉ dùng mã vai trò
  return { id, name: e.full_name, title: lead ? lead.title : `${e.position || 'Nhân viên'} · ${e.department_name}`, dep_code: e.code === LEADER_CODE.gd ? null : e.dep_code, level: levelOf(e) };
};
const allApvIds = () => [...APPROVERS.map((a) => a.id), ...employees.filter((e) => !e.is_delete && !Object.values(LEADER_CODE).includes(e.code)).map((e) => e.code)];
// Người gửi `me` được giao cho `id` duyệt không: không phải chính mình; Giám đốc luôn được; còn lại phải cùng phòng và cấp ≥ cấp người gửi.
function canAssign(me, id) {
  const a = apv(id); if (!a || id === 'admin') return false;
  const e = empOfApv(id); if (!me || e.code === me.code) return false;
  if (id === 'gd') return true;
  return e.dep_code === me.dep_code && levelOf(e) >= levelOf(me);
}
export const approverCandidates = (me) => allApvIds().filter((id) => !me || canAssign(me, id)).map(apv).filter(Boolean);
// Người duyệt mặc định theo phòng — quản trị hệ thống cấu hình được (chỉ người trong phòng hoặc Giám đốc).
const APPROVAL_DEFAULTS = { KD: ['tp-kd'], HCNS: ['hr'] }; // mặc định chỉ Trưởng phòng; Giám đốc do người gửi tự thêm khi cần
function defaultChain(dep) {
  if (APPROVAL_DEFAULTS[dep]?.length) return [...APPROVAL_DEFAULTS[dep]];
  const head = employees.filter((e) => !e.is_delete && e.dep_code === dep && !Object.values(LEADER_CODE).includes(e.code)).sort((x, y) => levelOf(y) - levelOf(x))[0];
  return head && levelOf(head) >= 2 ? [head.code] : ['gd'];
}
// Người duyệt cho đơn của chính `me`: lấy mặc định của phòng, bỏ người không hợp lệ (chính mình, cấp thấp hơn); không còn ai → Giám đốc; Giám đốc gửi → quản trị hệ thống xác nhận.
function ownChain(me) {
  const ids = defaultChain(me.dep_code).filter((id) => canAssign(me, id));
  return ids.length ? ids : canAssign(me, 'gd') ? ['gd'] : ['admin'];
}
function mkChain(ids, done = 0, at = null) {
  return ids.map((id, i) => ({ step: i + 1, approver_id: id, approver_name: apv(id).name, approver_title: apv(id).title, status: i < done ? 'approved' : 'pending', acted_at: i < done ? at : null, note: null }));
}
// Duyệt song song: mọi người được giao đều duyệt được, không theo thứ tự. Đơn được duyệt khi đủ tất cả; một người từ chối là đơn bị từ chối.
const myStep = (l, actor) => l.approvals?.find((s) => s.status === 'pending' && s.approver_id === actor);
const curStep = (l) => l.approvals?.find((s) => s.status === 'pending');


const positions = {
  HCNS: ['Trưởng phòng Nhân sự', 'Chuyên viên tuyển dụng', 'Chuyên viên C&B', 'Lễ tân'],
  KT: ['Kế toán trưởng', 'Kế toán tổng hợp', 'Kế toán thanh toán'],
  KD: ['Trưởng phòng Kinh doanh', 'Nhân viên kinh doanh', 'Chăm sóc khách hàng'],
  KTH: ['Kỹ sư điện', 'Kỹ thuật viên', 'Kỹ sư bảo trì'],
  CNTT: ['Lập trình viên', 'Kỹ sư AI', 'Quản trị hệ thống', 'Kiểm thử phần mềm'],
  VH: ['Giám sát vận hành', 'Nhân viên vận hành', 'Bảo vệ'],
};
// Những người được nhắc tên trên dashboard / trang Cần xử lý: giữ đúng phòng ban.
const NAMED = {
  HCNS: ['Ngô Mỹ Trang', 'Nguyễn Ngọc Linh'],
  KT: ['Dương Khánh Vy', 'Đặng Thị Khánh', 'Lâm Ngọc Hân'],
  KD: ['Phan Hữu Tài', 'Huỳnh Gia Huy', 'Lý Thu Ngân', 'Trần Văn Dũng', 'Trần Thu Hà', 'Nguyễn Đức Phúc', 'Nguyễn Văn Hùng', 'Đặng Đức Phúc'],
  KTH: ['Bùi Văn Sơn', 'Vũ Quốc Cường', 'Lê Quốc Bảo', 'Mai Anh Tuấn'],
  CNTT: ['Đỗ Bảo Anh', 'Phạm Thị Oanh', 'Trịnh Minh Châu', 'Nguyễn Thị Khánh'],
  VH: ['Hồ Thanh Long', 'Lê Hữu Thắng', 'Võ Minh Khoa'],
};
const ho = ['Nguyễn', 'Trần', 'Lê', 'Phạm', 'Hoàng', 'Huỳnh', 'Phan', 'Vũ', 'Võ', 'Đặng', 'Bùi', 'Đỗ', 'Hồ', 'Ngô', 'Dương', 'Lý', 'Trương', 'Cao', 'Đinh', 'Tạ'];
const dem = { m: ['Văn', 'Minh', 'Quốc', 'Đức', 'Thanh', 'Hữu', 'Gia', 'Công', 'Tuấn'], f: ['Thị', 'Ngọc', 'Thu', 'Thanh', 'Bảo', 'Mỹ', 'Khánh', 'Phương', 'Kim'] };
const ten = { m: ['An', 'Bình', 'Cường', 'Dũng', 'Hải', 'Hiếu', 'Huy', 'Khoa', 'Long', 'Nam', 'Phúc', 'Quang', 'Sơn', 'Tài', 'Thắng', 'Trung', 'Tuấn', 'Vinh', 'Đạt', 'Khang', 'Lộc', 'Toàn'],
  f: ['Anh', 'Chi', 'Dung', 'Giang', 'Hà', 'Hạnh', 'Hương', 'Lan', 'Linh', 'Mai', 'My', 'Ngân', 'Nhung', 'Oanh', 'Phương', 'Thảo', 'Trang', 'Vy', 'Yến', 'Quyên', 'Tâm', 'Uyên'] };
const FEMALE_MID = new Set(dem.f);

const R = rng(20261219);
const usedNames = new Set(Object.values(NAMED).flat());
const employees = [];
for (const [code, , size] of DEPT_DEF) {
  const dep = depOf(code);
  const names = [...NAMED[code]];
  while (names.length < size) {
    const g = R() < 0.5 ? 'm' : 'f'; let full;
    do full = `${pick(R, ho)} ${pick(R, dem[g])} ${pick(R, ten[g])}`; while (usedNames.has(full));
    usedNames.add(full); names.push(full);
  }
  names.forEach((full, k) => {
    const i = employees.length + 1;
    const ecode = `NV${String(1000 + i * 7).padStart(5, '0')}`;
    employees.push({
      id: i, code: ecode, user_code: ecode, full_name: full, name: full, gender: FEMALE_MID.has(full.split(' ')[1]) ? 2 : 1,
      department_id: dep.id, department_name: dep.name, dep_code: code, position: k === 0 ? positions[code][0] : pick(R, positions[code].slice(1)),
      email: `nv${String(i).padStart(3, '0')}@example.test`, phone_number: `09${String(10000000 + Math.floor(R() * 89999999)).slice(0, 8)}`,
      birthday: `${1980 + Math.floor(R() * 22)}-${pad(1 + Math.floor(R() * 12))}-${pad(1 + Math.floor(R() * 28))}`,
      address: null, citizen_id: null, card_id: null, card_front: null, card_back: null, avatar_path: null,
      snapshot_url: apiPath(`/api/v1/snapshot/image?object_key=mock%2Favatar%2F${ecode}`),
      face_registered: true, has_face: true, face_match: null, person_type: 1, status: 1, is_delete: false,
      organization_id: ORG, group_id: null, customer_group_id: null, time_recorder_id: null, similar_person_id: null,
      start_time: `2025-${pad(1 + Math.floor(R() * 12))}-01`, end_time: null, notes: null, job_duties: null,
      comp_guest: null, contactor: null, receiver: null, service_chassis_number: null, service_license_plate: null,
      creation_time: '2026-01-05T02:00:00Z', creator_id: 1, updation_time: '2026-06-01T02:00:00Z', updater_id: 1, deleter_id: null, deletion_time: null,
    });
  });
}
const byName = (n) => employees.find((e) => e.full_name === n);
const recount = () => { for (const d of departments) d.employee_count = employees.filter((e) => e.department_id === d.id && !e.is_delete).length; };
recount();

const workShifts = [
  { id: 1, name: 'Hành chính', start_time: '08:00:00', end_time: '17:00:00', late_threshold_minutes: 5, early_threshold_minutes: 5, is_default: true, is_delete: false, organization_id: ORG, creation_time: '2026-01-05T02:00:00Z', updation_time: null },
  { id: 2, name: 'Ca sáng', start_time: '06:00:00', end_time: '14:00:00', late_threshold_minutes: 5, early_threshold_minutes: 5, is_default: false, is_delete: false, organization_id: ORG, creation_time: '2026-01-05T02:00:00Z', updation_time: null },
  { id: 3, name: 'Ca chiều', start_time: '14:00:00', end_time: '22:00:00', late_threshold_minutes: 5, early_threshold_minutes: 5, is_default: false, is_delete: false, organization_id: ORG, creation_time: '2026-01-05T02:00:00Z', updation_time: null },
];

// Camera chấm công & máy FaceID: khớp khối "Camera chấm công" trên dashboard (5/6 thiết bị trực tuyến, Hầm xe B1 mất kết nối từ 15:12).
const cameras = [
  ['cam-cong-vao', 'Cổng chính - Vào'], ['cam-cong-ra', 'Cổng chính - Ra'], ['cam-tang-2', 'Camera khuôn mặt 01'], ['cam-ham-b1', 'Hầm xe B1'],
].map(([code, name], i) => ({ id: `cam-${i + 1}`, camera_id: `cam-${i + 1}`, code, camera_code: code, name, camera_name: name, status: i === 3 ? 'OFFLINE' : 'ONLINE', enabled: true, face_module_enabled: true, source: 'camera' }));
const faceDevices = [1, 2].map((n) => ({
  id: `faceid:FACEID_0${n}`, code: `FACEID_0${n}`, device_name: `FACEID_0${n}`, name: `Máy chấm công FaceID 0${n}`,
  description: `Máy chấm công khuôn mặt số 0${n}`, api_key_id: n, configured: true, source: 'faceid', status: 'active',
  event_count: 0, has_events: true, last_event_at: stamp(todayStr(), 8), last_used_at: stamp(todayStr(), 8),
}));
const CAM_IN = [cameras[0].name, cameras[0].name, cameras[2].name, faceDevices[0].code, faceDevices[1].code];
const CAM_OUT = [cameras[1].name, cameras[1].name, faceDevices[0].code, faceDevices[1].code];

const attendanceSettings = {
  organization_id: ORG, use_camera_filter: false, include_webhook_events: true, checkout_mode: 'DIRECTION_FIRST',
  min_checkout_gap_minutes: 30, min_score_match: 60, dedup_window_seconds: 60, checkin_grace_before_minutes: 60,
  overnight_checkout_grace_minutes: 240, updated_by: 'hrm',
};

const year = Number(todayStr().slice(0, 4));
const holidays = [
  [`${year}-01-01`, 'Tết Dương lịch'], ['2026-02-16', 'Tết Nguyên đán'], ['2026-02-17', 'Tết Nguyên đán'], ['2026-02-18', 'Tết Nguyên đán'],
  ['2026-02-19', 'Tết Nguyên đán'], ['2026-02-20', 'Tết Nguyên đán'], ['2026-04-26', 'Giỗ Tổ Hùng Vương'], [`${year}-04-30`, 'Ngày Giải phóng miền Nam'],
  [`${year}-05-01`, 'Quốc tế Lao động'], [`${year}-09-01`, 'Quốc khánh'], [`${year}-09-02`, 'Quốc khánh'],
].map(([holiday_date, name], i) => ({ id: i + 1, holiday_date, name, is_paid: true, is_recurring: !holiday_date.startsWith('2026-02') && holiday_date !== '2026-04-26', note: null, organization_id: ORG, is_delete: false, creation_time: '2026-01-05T02:00:00Z' }));
const isHoliday = (day) => holidays.some((h) => h.holiday_date === day && !h.is_delete);
const isSunday = (day) => parseDay(day).getUTCDay() === 0;

// ---------------- chấm công tháng 12: phân bổ đúng tổng của dashboard ----------------
// Mỗi ngày làm việc: n = số người có mặt, late = số người đi muộn (khớp DAILY của dashboard).
const DAILY = { '01': [63, 9], '02': [63, 8], '03': [62, 8], '04': [64, 7], '05': [63, 10],
  '07': [59, 15], '08': [58, 13], '09': [59, 14], '10': [58, 12], '11': [59, 14], '12': [59, 12],
  '14': [61, 17], '15': [60, 12], '16': [60, 10], '17': [61, 13], '18': [59, 8], '19': [56, 14] };
// Các đoạn ngày và tổng về sớm / nghỉ phép / công tác / vắng mặt của từng đoạn. Ghép lại ra đúng:
// hôm qua 18/12, tuần trước 07–12/12, tuần này 14–19/12 và tháng 01–19/12 trên dashboard.
const SEGMENTS = [
  { days: ['01', '02', '03', '04', '05'], early: 9, leave: 17, business_trip: 7, absent: 1 },
  { days: ['07', '08', '09', '10', '11', '12'], early: 14, leave: 25, business_trip: 18, absent: 13 },
  { days: ['14', '15', '16', '17'], early: 9, leave: 13, business_trip: 9, absent: 8 },
  { days: ['18'], early: 3, leave: 4, business_trip: 4, absent: 1 },
];
// Hôm nay theo phòng ban: [đúng giờ, đi muộn, về sớm, nghỉ phép, công tác, vắng mặt] (khớp DEPTS.day của dashboard).
const TODAY_BY_DEPT = { HCNS: [6, 1, 0, 1, 0, 0], KT: [6, 1, 1, 1, 0, 0], KD: [7, 4, 1, 1, 2, 1], KTH: [7, 3, 0, 1, 1, 0], CNTT: [8, 3, 1, 1, 0, 1], VH: [5, 2, 0, 0, 1, 1] };
const ST6 = ['ontime', 'late', 'early', 'leave', 'business_trip', 'absent'];
const dec = (dd) => `2026-12-${dd}`;

// Người được ghim trạng thái (để khớp các dòng chữ trên dashboard: "lần 3 tháng này", "đi muộn 8 lần"...).
// Giờ ghi theo 'HH:MM[:SS]'; out:null = chưa / không chấm công ra.
const PINS = {
  [dec('19')]: {
    'Ngô Mỹ Trang': { st: 'leave' }, 'Dương Khánh Vy': { st: 'leave' }, 'Lý Thu Ngân': { st: 'leave' }, 'Vũ Quốc Cường': { st: 'leave' }, 'Đỗ Bảo Anh': { st: 'leave' },
    'Phan Hữu Tài': { st: 'business_trip' }, 'Huỳnh Gia Huy': { st: 'business_trip' }, 'Bùi Văn Sơn': { st: 'business_trip' }, 'Hồ Thanh Long': { st: 'business_trip' },
    'Trần Văn Dũng': { st: 'absent' }, 'Phạm Thị Oanh': { st: 'absent' }, 'Lê Hữu Thắng': { st: 'absent' },
    'Nguyễn Ngọc Linh': { st: 'ontime', in: '07:52:40', inCam: cameras[0].name },
    'Đặng Đức Phúc': { st: 'early', in: '07:58:21', out: '15:47:03', outCam: cameras[1].name },
    'Nguyễn Thị Khánh': { st: 'late', in: '09:12:57', inCam: cameras[2].name },
    'Võ Minh Khoa': { st: 'late' },
  },
  [dec('18')]: {
    'Dương Khánh Vy': { st: 'leave' }, 'Phan Hữu Tài': { st: 'business_trip' }, 'Bùi Văn Sơn': { st: 'business_trip' },
  },
  [dec('17')]: { 'Phan Hữu Tài': { st: 'business_trip' }, 'Võ Minh Khoa': { st: 'late' } },
  [dec('15')]: { 'Võ Minh Khoa': { st: 'late' } },
  [dec('11')]: { 'Võ Minh Khoa': { st: 'late' }, 'Lê Hữu Thắng': { st: 'absent' } },
  [dec('10')]: { 'Võ Minh Khoa': { st: 'late' } },
  [dec('08')]: { 'Võ Minh Khoa': { st: 'late' }, 'Trần Văn Dũng': { st: 'absent' } },
  [dec('04')]: { 'Võ Minh Khoa': { st: 'late' } },
  [dec('02')]: { 'Võ Minh Khoa': { st: 'late' }, 'Trần Văn Dũng': { st: 'absent' } },
};
// Lượt nhận diện thêm (không làm đổi giờ vào/ra): lượt mới nhất ở Cổng chính - Vào trên dashboard & các lượt nghỉ trưa cho tài khoản cá nhân.
const EXTRA_EVENTS = [
  ['Nguyễn Ngọc Linh', dec('19'), '16:00:12', 'IN', cameras[0].name],
  ['Nguyễn Ngọc Linh', dec('19'), '12:03:18', 'OUT', cameras[1].name],
  ['Nguyễn Ngọc Linh', dec('19'), '13:01:44', 'IN', faceDevices[0].code],
  ['Nguyễn Văn Hùng', dec('19'), '12:08:25', 'OUT', cameras[1].name],
  ['Nguyễn Văn Hùng', dec('19'), '13:10:14', 'IN', cameras[0].name],
];
// Lượt mất kết nối: không có lượt nào ở Hầm xe B1 sau 15:12 hôm nay.

// Trạng thái chỉ xuất hiện đúng các ngày đã ghim cho những người này.
const PIN_ONLY = {};
for (const pins of Object.values(PINS)) for (const [n, p] of Object.entries(pins)) if (p.st === 'absent' || p.st === 'late') (PIN_ONLY[p.st] ??= new Set()).add(byName(n).code);
(PIN_ONLY.early ??= new Set()).add(byName('Đặng Thị Khánh').code); // có đơn OT tối 19/12 nên không về sớm
const grid = new Map(); // `${code}|${day}` → { st, inS, outS, inCam, outCam }
{
  const G = rng(1912);
  // 1) Chia số lượt về sớm / nghỉ / công tác / vắng của mỗi đoạn cho từng ngày: ngày nào vắng nhiều người hơn nhận nhiều lượt vắng hơn.
  const counts = {}; // dd → {late, early, leave, business_trip, absent}
  for (const seg of SEGMENTS) {
    for (const dd of seg.days) counts[dd] = { late: DAILY[dd][1], early: 0, leave: 0, business_trip: 0, absent: 0 };
    const pinned = (dd, st) => Object.values(PINS[dec(dd)] || {}).filter((p) => p.st === st).length;
    for (const [kind, capOf] of [['away', (dd) => 68 - DAILY[dd][0]], ['early', (dd) => DAILY[dd][0] - DAILY[dd][1]]]) {
      const cats = kind === 'away' ? ['leave', 'business_trip', 'absent'] : ['early'];
      const cap = Object.fromEntries(seg.days.map((dd) => [dd, capOf(dd)]));
      const pool = [];
      for (const c of cats) {
        let n = seg[c];
        for (const dd of seg.days) { const p = pinned(dd, c); counts[dd][c] += p; cap[dd] -= p; n -= p; } // lượt đã ghim đặt trước
        for (let i = 0; i < n; i++) pool.push(c);
      }
      for (const c of shuffle(G, pool)) { // mỗi lượt vào ngày còn nhiều chỗ nhất
        const dd = seg.days.reduce((a, b) => (cap[b] > cap[a] || (cap[b] === cap[a] && G() < 0.5) ? b : a));
        counts[dd][c]++; cap[dd]--;
      }
    }
  }
  const timesFor = (r, day, st, pin = {}) => {
    const today = day === todayStr();
    let inS = pin.in ? T(pin.in) : st === 'late' ? T('08:06') + Math.floor(r() * (today ? 3 : 12) * 60) : T('07:25') + Math.floor(r() * 40 * 60);
    let outS = pin.out !== undefined ? (pin.out && T(pin.out)) : st === 'early'
      ? (today ? T('15:20') : T('15:30')) + Math.floor(r() * (today ? 40 : 85) * 60)
      : today ? null : T('17:00') + Math.floor(r() * 75 * 60);
    return { inS, outS, inCam: pin.inCam || pick(r, CAM_IN), outCam: outS ? pin.outCam || pick(r, CAM_OUT) : '' };
  };
  const place = (e, day, st, pin) => {
    const r = rng(hash(e.code + day));
    grid.set(`${e.code}|${day}`, ['leave', 'business_trip', 'absent'].includes(st) ? { st } : { st, ...timesFor(r, day, st, pin) });
  };
  // 2) Gán người cho từng ngày: người ghim trước, phần còn lại chọn ngẫu nhiên (cố định theo hạt giống).
  for (const dd of Object.keys(DAILY)) {
    const day = dec(dd), pins = PINS[day] || {}, done = new Set();
    for (const [n, pin] of Object.entries(pins)) { const e = byName(n); place(e, day, pin.st, pin); done.add(e.code); }
    const fill = (people, need) => {
      let rest = shuffle(rng(hash('fill' + day + (people[0]?.dep_code || ''))), people.filter((e) => !done.has(e.code)));
      for (const st of ['absent', 'business_trip', 'leave', 'late', 'early', 'ontime']) {
        const k = need[st] - Object.entries(pins).filter(([n, p]) => p.st === st && people.includes(byName(n))).length;
        for (let i = 0; i < k; i++) {
          let j = st === 'ontime' ? 0 : rest.findIndex((e) => !PIN_ONLY[st]?.has(e.code)); if (j < 0) j = 0;
          const [e] = rest.splice(j, 1); place(e, day, st); done.add(e.code);
        }
      }
    };
    if (dd === '19') for (const [code, v] of Object.entries(TODAY_BY_DEPT)) fill(employees.filter((e) => e.dep_code === code), Object.fromEntries(ST6.map((s, i) => [s, v[i]])));
    else { const c = counts[dd]; fill(employees, { ...c, ontime: 68 - c.late - c.early - c.leave - c.business_trip - c.absent }); }
  }
}

// Giám đốc thuộc Ban Giám đốc, không nằm trong phòng Kinh doanh (để Trưởng phòng KD không thấy / quản lý Giám đốc).
// Chuyển sau khi đã sinh chấm công (số người từng phòng ngày 19/12 cố định theo dashboard; Giám đốc đi muộn hôm đó → Ban Giám đốc [0,1,0,0,0,0], Kinh doanh còn [7,3,1,1,2,1]) để mã nhân viên và dữ liệu ngẫu nhiên của người khác giữ nguyên.
{
  const bgd = { ...departments[0], id: departments.length + 1, code: 'BGD', name: 'Ban Giám đốc', sort_order: -1 };
  departments.unshift(bgd);
  const gd = employees.find((e) => e.full_name === 'Nguyễn Văn Hùng');
  Object.assign(gd, { department_id: bgd.id, department_name: bgd.name, dep_code: 'BGD', position: 'Giám đốc' });
}
recount();

// ---------------- đơn từ ----------------
// Đơn chờ duyệt: khớp 6 đơn trên dashboard / trang Cần xử lý (5 đơn nghỉ, công tác, xin đi muộn + 1 đơn OT).
// Đơn đã duyệt: suy ra từ các ngày nghỉ phép / công tác trong bảng công tháng 12, cộng các đơn được nhắc tên trên dashboard.
const leaveRequests = [];
const otRequests = [];
{
  const add = (e, type, start, end, reason, status, created, extra = {}) => leaveRequests.push({
    id: leaveRequests.length + 1, request_type: type, user_code: e.code, employee_code: e.code, employee_name: e.full_name, name: e.full_name,
    department_id: e.department_id, department_name: e.department_name, start_date: start, end_date: end,
    days_count: type === 'late' || type === 'early' ? 0.5 : workdaysBetween(start, end), reason, status, note: null, organization_id: ORG,
    created_at: created, updated_at: created, ...extra });
  // đang chờ duyệt
  add(byName('Trần Thu Hà'), 'leave', dec('21'), dec('22'), 'Nghỉ phép năm · Về quê có việc gia đình', 'pending', '2026-12-19T07:05:00Z');
  add(byName('Lê Quốc Bảo'), 'business_trip', dec('21'), dec('24'), 'Lắp đặt hệ thống camera tại Đà Nẵng', 'pending', '2026-12-19T06:05:00Z');
  add(byName('Phạm Thị Oanh'), 'leave', dec('19'), dec('19'), 'Nghỉ ốm · Sốt, có giấy khám bệnh', 'pending', '2026-12-19T02:12:00Z');
  add(byName('Nguyễn Đức Phúc'), 'business_trip', dec('22'), dec('23'), 'Gặp khách hàng tại Hà Nội', 'pending', '2026-12-18T08:30:00Z');
  add(byName('Võ Minh Khoa'), 'late', dec('21'), dec('21'), 'Xin đi muộn đến 09:30 · Đưa con đi khám bệnh', 'pending', '2026-12-18T09:10:00Z');
  // quá hạn: đã qua ngày xin mà chưa ai duyệt xong (ngày đó chấm công đang là vắng mặt)
  add(byName('Lê Ngọc Quyên'), 'leave', dec('16'), dec('16'), 'Nghỉ ốm · Sốt cao, đã đi khám', 'pending', '2026-12-16T00:40:00Z');
  add(byName('Đỗ Gia Bình'), 'business_trip', dec('17'), dec('17'), 'Phỏng vấn ứng viên tại Đồng Nai', 'pending', '2026-12-15T09:20:00Z');
  add(byName('Đặng Thị Khánh'), 'early', dec('19'), dec('19'), 'Xin về sớm lúc 15:30 · Đi làm thủ tục ngân hàng', 'pending', '2026-12-19T03:40:00Z');
  // đã duyệt, được nhắc trên dashboard
  const named = [
    ['Ngô Mỹ Trang', 'leave', '19', '19', 'Nghỉ phép năm'], ['Dương Khánh Vy', 'leave', '18', '19', 'Nghỉ ốm'],
    ['Lý Thu Ngân', 'leave', '19', '19', 'Việc riêng có lương'], ['Vũ Quốc Cường', 'leave', '19', '22', 'Nghỉ phép năm'],
    ['Đỗ Bảo Anh', 'leave', '19', '19', 'Nghỉ không lương'],
    ['Phan Hữu Tài', 'business_trip', '17', '20', 'Gặp khách hàng tại Hà Nội'], ['Huỳnh Gia Huy', 'business_trip', '19', '19', 'Gặp khách hàng tại Bình Dương'],
    ['Bùi Văn Sơn', 'business_trip', '18', '21', 'Lắp đặt hệ thống tại Đà Nẵng'], ['Hồ Thanh Long', 'business_trip', '19', '19', 'Kiểm kê kho Long An'],
  ];
  const covered = new Set();
  for (const [n, type, a, b, why] of named) {
    const e = byName(n); add(e, type, dec(a), dec(b), why, 'approved', stamp(addDays(dec(a), -3), 3));
    for (let d = dec(a); d <= dec(b); d = addDays(d, 1)) covered.add(`${e.code}|${d}`);
  }
  // phần còn lại của tháng 12: gộp các ngày nghỉ / công tác liền nhau của cùng một người thành một đơn
  const r = rng(77);
  const why = { leave: ['Nghỉ phép năm', 'Nghỉ ốm', 'Việc gia đình', 'Khám sức khỏe', 'Về quê'], business_trip: ['Gặp khách hàng tại Bình Dương', 'Hỗ trợ lắp đặt tại Đồng Nai', 'Hội thảo tại Hà Nội', 'Khảo sát công trình tại Long An'] };
  for (const e of employees) {
    let run = null;
    const flush = () => { if (run) add(e, run.type, run.from, run.to, pick(r, why[run.type]), 'approved', stamp(addDays(run.from, -2), 3)); run = null; };
    for (const dd of Object.keys(DAILY)) {
      const day = dec(dd), g = grid.get(`${e.code}|${day}`);
      const type = g && (g.st === 'leave' || g.st === 'business_trip') && !covered.has(`${e.code}|${day}`) ? g.st : null;
      if (type && run?.type === type && workdaysBetween(run.to, day) === 2) run.to = day; else { flush(); if (type) run = { type, from: day, to: day }; }
    }
    flush();
  }
  // Đơn cũ của Nguyễn Ngọc Linh (vai trò CBNV trong demo): đã duyệt / từ chối, không làm đổi số đơn chờ duyệt.
  const linh = byName('Nguyễn Ngọc Linh');
  add(linh, 'business_trip', '2026-10-20', '2026-10-21', 'Hỗ trợ tuyển dụng tại Bình Dương', 'approved', '2026-10-16T02:00:00Z');
  add(linh, 'leave', '2026-11-13', '2026-11-14', 'Nghỉ phép năm · Việc gia đình', 'approved', '2026-11-10T02:30:00Z');
  add(linh, 'business_trip', '2026-11-24', '2026-11-25', 'Phỏng vấn ứng viên tại Đồng Nai', 'approved', '2026-11-20T03:00:00Z');
  add(linh, 'leave', '2026-12-05', '2026-12-05', 'Việc riêng · Đi làm giấy tờ', 'rejected', '2026-12-03T04:00:00Z', { note: 'Trùng lịch phỏng vấn đã chốt, đề nghị đổi sang ngày khác' });
  // Chuỗi người duyệt của từng đơn: duyệt lần lượt theo thứ tự, mọi người đều duyệt thì đơn mới được duyệt; một người từ chối thì đơn bị từ chối.
  for (const l of leaveRequests) {
    const me = hrmEmployee(l.user_code); const ids = me ? ownChain(me) : defaultChain(depCodeOf(l));
    // Một số đơn người gửi tự thêm Giám đốc (công tác xa, nghỉ dài): Phúc (chuyến thứ 3 trong tháng), Bảo (4 ngày ở Đà Nẵng).
    if (l.status === 'pending' && ['Nguyễn Đức Phúc', 'Lê Quốc Bảo'].includes(l.employee_name) && !ids.includes('gd')) ids.push('gd');
    const done = l.status === 'approved' ? ids.length : l.employee_name === 'Nguyễn Đức Phúc' && l.status === 'pending' ? 1 : 0; // Phúc: trưởng phòng đã duyệt, chờ giám đốc
    l.approvals = mkChain(ids, done, l.created_at);
    if (l.status === 'rejected') Object.assign(l.approvals[0], { status: 'rejected', acted_at: l.updated_at, note: l.note });
  }
  leaveRequests.sort((a, b) => (b.status === 'pending') - (a.status === 'pending') || b.start_date.localeCompare(a.start_date));
  leaveRequests.forEach((l, i) => (l.id = i + 1));

  const ot = (e, d, from, to, hours, reason, status, created) => otRequests.push({ id: otRequests.length + 1, request_type: 'ot', user_code: e.code, employee_code: e.code,
    employee_name: e.full_name, name: e.full_name, department_id: e.department_id, department_name: e.department_name,
    start_date: d, end_date: d, ot_date: d, start_time: from, end_time: to, hours, reason, status, note: null, organization_id: ORG, created_at: created });
  const khanh = byName('Đặng Thị Khánh');
  ot(khanh, dec('19'), '17:30', '20:00', 2.5, 'Chốt sổ kế toán cuối năm', 'pending', '2026-12-19T03:40:00Z');
  // OT đã duyệt trong tháng của Đặng Thị Khánh = 8 giờ (khớp dòng "OT tháng này 8 giờ")
  ot(khanh, dec('16'), '17:30', '20:30', 3, 'Đối chiếu công nợ', 'approved', '2026-12-16T03:00:00Z');
  ot(khanh, dec('11'), '17:30', '20:00', 2.5, 'Lập báo cáo thuế', 'approved', '2026-12-11T03:00:00Z');
  ot(khanh, dec('04'), '17:30', '20:00', 2.5, 'Kiểm kê quỹ', 'approved', '2026-12-04T03:00:00Z');
  ot(byName('Trịnh Minh Châu'), dec('15'), '17:30', '21:00', 3.5, 'Xử lý sự cố hệ thống', 'approved', '2026-12-15T03:00:00Z');
  ot(byName('Hồ Thanh Long'), dec('12'), '17:30', '19:30', 2, 'Kiểm kê kho', 'approved', '2026-12-12T03:00:00Z');
}
function workdaysBetween(a, b) { let n = 0; for (let d = a; d <= b; d = addDays(d, 1)) if (!isSunday(d) && !isHoliday(d)) n++; return n; }
const approvedCover = (code, day) => leaveRequests.find((l) => l.user_code === code && l.status === 'approved' && l.start_date <= day && day <= l.end_date && (l.request_type === 'leave' || l.request_type === 'business_trip'));

// ---------------- chấm công theo ngày ----------------
const SHIFT_IN = T('08:00'), SHIFT_OUT = T('17:00');
// Trước tháng 12: sinh ngẫu nhiên có hạt giống theo nhân viên + ngày, tỷ lệ tương tự tháng 12.
function genericDay(e, day) {
  const r = rng(hash(e.code + day)); const x = r();
  if (x < 0.03) return { st: 'absent' };
  if (x < 0.085) return { st: 'leave' };
  if (x < 0.12) return { st: 'business_trip' };
  const late = r() < 0.18, early = !late && r() < 0.05;
  const inS = late ? T('08:06') + Math.floor(r() * 13 * 60) : T('07:25') + Math.floor(r() * 40 * 60);
  const outS = early ? T('15:30') + Math.floor(r() * 85 * 60) : T('17:00') + Math.floor(r() * 75 * 60);
  return { st: late ? 'late' : early ? 'early' : 'ontime', inS, outS, inCam: pick(r, CAM_IN), outCam: pick(r, CAM_OUT) };
}
const PERSONAL_CODES = new Set(['NV01014', 'NV01007', 'NV01126', 'NV01168']);
function buildPunches(e, day, g) {
  if (g.inS == null) return [];
  const src = (c) => (c.startsWith('FACEID') ? 'faceid' : 'camera');
  const scoreFor = (seed) => 89 + (hash(seed) % 10);
  const list = [{
    time: isoS(day, g.inS), sec: g.inS, direction: 'IN',
    camera: g.inCam, source: src(g.inCam), score_match: scoreFor(`${e.code}|${day}|IN|${g.inS}`),
  }];
  // Sinh lượt ra/vào nghỉ trưa cho ngày đi làm đầy đủ (luôn có với các tài khoản cá nhân để lịch sử điểm danh phong phú)
  const r = rng(hash(`mid|${e.code}|${day}`));
  const hasMidday = g.outS && g.outS >= T('15:00') && (PERSONAL_CODES.has(e.code) ? r() < 0.85 : r() < 0.45);
  const extraToday = EXTRA_EVENTS.filter(([n, d]) => d === day && byName(n)?.code === e.code);
  if (hasMidday && !extraToday.some(([, , t]) => T(t) >= T('11:30') && T(t) <= T('13:30'))) {
    const outMid = T('12:00') + Math.floor(r() * 14 * 60);
    const inMid = T('12:55') + Math.floor(r() * 18 * 60);
    const camOut = pick(r, CAM_OUT);
    const camIn = pick(r, CAM_IN);
    list.push({ time: isoS(day, outMid), sec: outMid, direction: 'OUT', camera: camOut, source: src(camOut), score_match: scoreFor(`${e.code}|${day}|MIDOUT`) });
    list.push({ time: isoS(day, inMid), sec: inMid, direction: 'IN', camera: camIn, source: src(camIn), score_match: scoreFor(`${e.code}|${day}|MIDIN`) });
  }
  for (const [, , t, dir, cam] of extraToday) {
    const sec = T(t);
    list.push({ time: isoS(day, sec), sec, direction: dir, camera: cam, source: src(cam), score_match: scoreFor(`${e.code}|${day}|EX|${t}`) });
  }
  if (g.outS) {
    list.push({
      time: isoS(day, g.outS), sec: g.outS, direction: 'OUT',
      camera: g.outCam, source: src(g.outCam), score_match: scoreFor(`${e.code}|${day}|OUT|${g.outS}`),
    });
  }
  list.sort((a, b) => a.sec - b.sec);
  return list.map(({ sec, ...p }) => p);
}
function dayRecord(e, day) {
  const base = { user_code: e.code, user_name: e.full_name, dep_name: e.department_name, rec_date: day, shift_name: 'Hành chính', shift_start: '08:00', shift_end: '17:00',
    schedule_source: 'default_shift', is_overnight: false, check_in_camera_id: '', check_out_camera_id: '' };
  const empty = { ...base, check_in: '-', check_out: '-', check_in_camera: '', check_out_camera: '', check_in_source: '', check_out_source: '', hours: '-', event_count: 0, punches: [] };
  if (day > todayStr() || e.start_time > day) return null;
  if (isHoliday(day)) return { ...empty, status: 'holiday' };
  if (isSunday(day)) return { ...empty, status: 'weekoff' };
  let g = grid.get(`${e.code}|${day}`) || (day < dec('01') ? genericDay(e, day) : null);
  if (!g) return null;
  if (g.st === 'absent' && approvedCover(e.code, day)) g = { st: approvedCover(e.code, day).request_type }; // duyệt đơn → không còn tính vắng mặt
  if (g.inS == null) return { ...empty, status: g.st };
  const src = (c) => (c.startsWith('FACEID') ? 'faceid' : 'camera');
  const punches = buildPunches(e, day, g);
  return { ...base, status: g.st, check_in: isoS(day, g.inS), check_in_camera: g.inCam, check_in_source: src(g.inCam),
    check_out: g.outS ? isoS(day, g.outS) : '-', check_out_camera: g.outS ? g.outCam : '', check_out_source: g.outS ? src(g.outCam) : '',
    hours: g.outS ? hms(g.outS - g.inS) : '-', event_count: punches.length, punches, _in: g.inS, _out: g.outS || null };
}
const strip = ({ _in, _out, ...x }) => x;
// Phạm vi dữ liệu theo vai trò, server đặt trước mỗi lời gọi API (kiểm tra quyền ở backend, không chỉ ẩn menu).
// null = toàn hệ thống; {deps:[mã phòng]} = chi nhánh / phạm vi HR; {self:mã NV} = chỉ dữ liệu của chính mình.
let SCOPE = null;
function depCodeOf(x) { return x.dep_code ?? departments.find((d) => d.id === Number(x.department_id))?.code; }
// actor = mã người duyệt của vai trò: đơn được giao cho người đó luôn xem được, kể cả ngoài phòng ban phụ trách.
export const inScope = (x, sc = SCOPE) => !sc || (sc.self ? (x.user_code ?? x.employee_code ?? x.code) === sc.self
  : !sc.deps || sc.deps.includes(depCodeOf(x)) || (!!sc.actor && !!x.approvals?.some((s) => s.approver_id === sc.actor)));
const activeEmployees = () => employees.filter((e) => !e.is_delete && inScope(e));
export function hrmEmployee(code) { return employees.find((e) => e.code === code); }
function daysOf(params) {
  const view = params.get('view') || params.get('view_mode') || 'day';
  const date = (params.get('date_str') || params.get('date') || params.get('from') || todayStr()).slice(0, 10);
  if (view === 'month') { const [y, m] = date.split('-').map(Number); const n = new Date(Date.UTC(y, m, 0)).getUTCDate(); return Array.from({ length: n }, (_, i) => `${y}-${pad(m)}-${pad(i + 1)}`); }
  if (view === 'week') { const d = parseDay(date); const mon = addDays(date, -((d.getUTCDay() + 6) % 7)); return Array.from({ length: 7 }, (_, i) => addDays(mon, i)); }
  const to = (params.get('to') || params.get('date_to') || '').slice(0, 10);
  if (to && to > date) { const out = []; for (let d = date; d <= to && out.length < 92; d = addDays(d, 1)) out.push(d); return out; }
  return [date];
}
function attendance(params) {
  const days = daysOf(params); const rows = [];
  for (const d of days) for (const e of activeEmployees()) { const rec = dayRecord(e, d); if (rec) rows.push(strip(rec)); }
  rows.sort((a, b) => b.rec_date.localeCompare(a.rec_date) || a.user_code.localeCompare(b.user_code));
  return { data: rows, total: rows.length, from: `${days[0]}T00:00:00`, to: `${addDays(days[days.length - 1], 1)}T00:00:00`, view_mode: params.get('view_mode') || params.get('view') || 'day' };
}
// Như API thật: absent = số lượt không có mặt (gồm cả nghỉ phép, công tác); thêm leave / business_trip để tách khi cần.
function summary(params) {
  const s = { total_employees: activeEmployees().length, present: 0, ontime: 0, late: 0, early: 0, late_and_early: 0, off_hours: 0, absent: 0, leave: 0, business_trip: 0 };
  for (const r of attendance(params).data) {
    if (r.status === 'weekoff' || r.status === 'holiday') { s[r.status] = (s[r.status] || 0) + 1; continue; }
    if (r.check_in !== '-') { s.present++; if (r.status in s) s[r.status]++; }
    // Vắng mặt chỉ tính trạng thái 'absent' (khớp với lọc Vắng mặt ở Bảng công và trang Tổng quan); nghỉ phép / công tác tính riêng.
    else if (r.status === 'absent') s.absent++; else if (r.status === 'leave' || r.status === 'business_trip') s[r.status]++;
  }
  return s;
}
function timesheet(params) {
  const now = vnNow(); const y = Number(params.get('year')) || now.getUTCFullYear(); const m = Number(params.get('month')) || now.getUTCMonth() + 1;
  const n = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const data = activeEmployees().map((e) => {
    const row = { user_code: e.code, user_name: e.full_name, dep_name: e.department_name, department_id: e.department_id, position: e.position, snapshot_url: e.snapshot_url,
      ontime: 0, late: 0, early: 0, absent: 0, leave: 0, business_trip: 0, holiday: 0, work_days: 0, total_work_hours: 0, ot_hours: 0, days: {} };
    let sec = 0;
    for (let i = 1; i <= n; i++) {
      const day = `${y}-${pad(m)}-${pad(i)}`;
      const rec = dayRecord(e, day); if (!rec) continue; row.days[day] = rec.status;
      if (rec.status === 'weekoff') continue;
      if (rec.status in row) row[rec.status]++;
      if (rec._in != null) { row.work_days++; if (rec._out) { sec += Math.min(rec._out, SHIFT_OUT) - Math.max(rec._in, SHIFT_IN) - 3600; row.ot_hours += Math.max(0, rec._out - SHIFT_OUT - 1800) / 3600; } }
    }
    row.total_work_hours = Math.round(sec / 360) / 10; row.ot_hours = Math.round(row.ot_hours * 10) / 10;
    return row;
  });
  return { data, year: y, month: m, total: data.length };
}
function history(params, moduleCode) {
  const limit = Number(params.get('limit')) || 20, offset = Number(params.get('offset')) || 0;
  const from = (params.get('from') || params.get('date_from') || todayStr()).slice(0, 10);
  const to = (params.get('to') || params.get('date_to') || from).slice(0, 10);
  const strangers = params.get('person_type') && !/^(1|EMPLOYEE)$/i.test(params.get('person_type'));
  const ev = [];
  const push = (e, d, sec, dir, cam) => {
    if (!inScope(e)) return;
    const id = hash(e.code + d + dir + sec);
    ev.push({ id, access_time: isoS(d, sec), direction: dir, user_code: e.code, user_name: e.full_name, department_id: e.department_id, department_name: e.department_name,
      person_type: 1, person_type_name: 'EMPLOYEE', score_match: 70 + (id % 28), camera_name: cam, device_name: cam, camera_code: cam, camera_id: cam,
      image: apiPath(`/api/v1/snapshot/image?object_key=mock%2Fface%2F${e.code}`), registered_image: e.snapshot_url, module_code: moduleCode, source: cam.startsWith('FACEID') ? 'faceid' : 'camera',
      processing_status: 'NEW', status: 1, organization_id: ORG, age: null, gender: null, area_id: null, area_name: null, device_id: null, event_id: null, event_type_id: null, person_id: e.id, server_url: null });
  };
  for (let d = to; d >= from && ev.length < 3000; d = addDays(d, -1)) {
    for (const e of activeEmployees()) {
      const rec = dayRecord(e, d); if (!rec || !rec.punches?.length) continue;
      for (const p of rec.punches) push(e, d, T(p.time.slice(11, 19)), p.direction, p.camera);
    }
  }
  if (strangers) ev.length = 0;
  ev.sort((a, b) => b.access_time.localeCompare(a.access_time));
  return { data: ev.slice(offset, offset + limit), total: ev.length, module_code: moduleCode, source: 'smart_face' };
}
function statistics() {
  const t = summary(new URLSearchParams());
  const m = summary(new URLSearchParams({ view: 'month', date_str: todayStr() }));
  return { total_employees: t.total_employees, face_registered: activeEmployees().filter((e) => e.face_registered).length,
    attendance_count_this_month: m.present, late_percent: m.present ? Math.round((m.late / m.present) * 1000) / 10 : 0, ontime_percent: m.present ? Math.round((m.ontime / m.present) * 1000) / 10 : 0,
    today: { present_total: t.present, ontime: t.ontime, late: t.late + t.late_and_early, early: t.early, off_hours: t.off_hours, absent: t.absent },
    total_visitors: 0, visitors_today: 0, visitors_in_building: 0, visitors_checked_out_today: 0 };
}


// ---------------- ảnh giả: không có ảnh thật nên dùng ảnh mặc định màu xám ----------------
export const hrmOrg = { id: ORG, name: ORG_NAME };

// mock/avatar/<mã>: ảnh nhân viên → nền xám nhạt + biểu tượng người (giống ảnh mặc định của app).
// mock/face/<mã>:   ảnh điểm danh → nền xám + bóng người đơn giản, khung góc mờ như ảnh chụp từ camera.
export function avatarSvg(key) {
  const k = decodeURIComponent(key || '');
  const person = '<g fill="none" stroke="#94a3b8" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"><circle cx="80" cy="62" r="20"/><path d="M44 124v-6a22 22 0 0 1 22-22h28a22 22 0 0 1 22 22v6"/></g>';
  if (k.includes('/face/')) {
    return '<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160"><rect width="160" height="160" fill="#e2e8f0"/>'
      + '<g fill="#cbd5e1"><circle cx="80" cy="66" r="26"/><path d="M30 160v-14a32 32 0 0 1 32-32h36a32 32 0 0 1 32 32v14z"/></g>'
      + '<g fill="none" stroke="#94a3b8" stroke-width="4" stroke-linecap="round"><path d="M18 40V22a4 4 0 0 1 4-4h18M120 18h18a4 4 0 0 1 4 4v18M142 120v18a4 4 0 0 1-4 4h-18M40 142H22a4 4 0 0 1-4-4v-18"/></g></svg>';
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160"><rect width="160" height="160" fill="#f1f5f9"/>${person}</svg>`;
}

// ---------------- camera, tổ chức, thời tiết (cho trang Tổng quan / Thiết bị) ----------------
const cameraRecords = () => cameras.map((c, i) => ({
  id: c.id, code: c.code, name: c.name, status: c.status, device_type: 'CAMERA_IP', ai_modules: c.face_module_enabled ? ['FACE'] : [],
  ip_address: `10.0.0.${21 + i}`, http_port: 80, rtsp_port: 554, onvif_port: 80, onvif_username: '', username: '', is_ptz: false, is_deleted: false,
  organization_id: ORG, company_id: ORG, site_id: 1, site_name: 'Văn phòng chính', area_id: null, area_name: null, zone_id: null, zone_name: null,
  admin_area_id: null, admin_area_name: null, node_id: null, node_path: null, latitude: null, longitude: null, description: '', device_filters: {},
  main_stream: `rtsp://admin:atin@10.0.0.${21 + i}:554/stream1`, sub_stream: `rtsp://admin:atin@10.0.0.${21 + i}:554/stream2`, sub_stream2: '', stream_url: `rtsp://admin:atin@10.0.0.${21 + i}:554/stream1`, mediamtx_path: `mock_${c.code}`, recording_config: null, vod_time_offset_sec: 0,
  last_online_at: stamp(todayStr(), 4), created_at: '2026-01-05T02:00:00Z', updated_at: '2026-06-01T02:00:00Z', deleted_at: null, deleted_by: null, deleted_mediamtx_path: null,
}));
function camerasResponse(params) {
  const mod = params.get('ai_module_code'); const data = cameraRecords().filter((c) => !mod || c.ai_modules.includes(mod.toUpperCase()));
  const online = data.filter((c) => c.status === 'ONLINE').length;
  return { data, total: data.length, counts: { total: data.length, online, offline: data.length - online, maintenance: 0 } };
}
const organization = { id: ORG, code: 'cong-ty-demo', slug: 'cong-ty-demo', name: ORG_NAME, address: 'TP. Hồ Chí Minh', parent_id: null, level: 0, path: String(ORG),
  status: 'active', business_type: 'OTHER', default_theme: null, default_font_scale: null, font_scale: null, latitude: 10.78, longitude: 106.7, allowed_email_domains: [],
  auto_join_enabled: false, default_join_role_id: null, meta: { code: 'cong-ty-demo', slug: 'cong-ty-demo' }, created_at: '2026-01-05T02:00:00Z', updated_at: '2026-06-01T02:00:00Z', is_deleted: false };
function weather() {
  const t = todayStr(); const now = vnNow(); const h = now.getUTCHours();
  return { enabled: true, locationName: 'TP. Hồ Chí Minh', shortName: 'TP. HCM', latitude: 10.78, longitude: 106.7, usedDefaultLocation: false, updatedAt: `${t}T${pad(h)}:00`,
    temp: 30.5, feelsLike: 33.1, tempMax: 32, tempMin: 24, humidity: 68, pressure: 1010, windSpeed: 9, windDirection: 'Đông Nam', windDirectionDeg: 135, windDirKey: 'kcn.weather.windSE',
    uvIndex: 7.2, visibilityKm: 10, precipitationMm: 0, precipitationSumMm: 0, rainMm: 0, weatherCode: 2, conditionKey: 'kcn.weather.condPartlyCloudy',
    aqi: 52, aqiStatusKey: 'kcn.weather.aqiModerate', pm25: 18.2, pm10: 27.5, co2: 450,
    daily: Array.from({ length: 5 }, (_, i) => ({ date: addDays(t, i), tempMax: 32 - (i % 2), tempMin: 24 + (i % 2), weatherCode: i % 3 ? 2 : 61, conditionKey: i % 3 ? 'kcn.weather.condPartlyCloudy' : 'kcn.weather.condRain', precipitationProbability: i % 3 ? 20 : 60, precipitationSumMm: i % 3 ? 0 : 4.5, uvIndexMax: 8 })),
    hourly: Array.from({ length: 12 }, (_, i) => ({ time: `${pad((h + i) % 24)}:00`, isNow: i === 0, temp: 30 - Math.abs(i - 3) * 0.6, humidity: 65 + i, weatherCode: 2, conditionKey: 'kcn.weather.condPartlyCloudy', precipitationMm: 0, precipitationProbability: 15 })) };
}

// ---------------- định tuyến ----------------
const collections = { employees, departments, holidays, 'leave-requests': leaveRequests, 'ot-requests': otRequests, 'work-shifts': workShifts };
const listResponse = (arr, params, extra = {}) => {
  let rows = arr.filter((x) => !x.is_delete && (arr === holidays || arr === workShifts || (arr === departments ? !SCOPE?.deps || SCOPE.deps.includes(x.code) : inScope(x))));
  const q = (params.get('search') || params.get('keyword') || params.get('q') || '').toLowerCase();
  if (q) rows = rows.filter((x) => JSON.stringify(x).toLowerCase().includes(q));
  for (const k of ['department_id', 'status', 'request_type']) if (params.get(k)) rows = rows.filter((x) => String(x[k]) === params.get(k));
  const limit = Number(params.get('limit') || params.get('page_size')) || rows.length; const offset = Number(params.get('offset')) || (Math.max(1, Number(params.get('page')) || 1) - 1) * limit;
  return { data: rows.slice(offset, offset + limit), items: rows.slice(offset, offset + limit), total: rows.length, server_time: new Date().toISOString(), ...extra };
};
let nextId = 5000;

// ---------------- báo cáo tuần (phân quyền chặt theo vai trò: Thành viên / Lead bộ phận / Sếp / Quản trị hệ thống) ----------------
// - Thành viên (staff): chỉ viết & gửi báo cáo của chính mình lên Lead bộ phận.
// - Lead (head = KD, hr = HCNS): chỉ xem & tiếp nhận báo cáo thành viên TRONG BỘ PHẬN MÌNH (không xem team khác), tổng hợp và push lên Sếp.
// - Sếp (leader / Giám đốc): xem tổng quan công ty và các báo cáo bộ phận đã được Lead push lên.
// - Quản trị hệ thống (admin): KHÔNG được xem nội dung báo cáo của bất kỳ bộ phận/thành viên nào; chỉ cấu hình hạn nộp.
const weeklyDeadline = { day: 'Thứ 6', time: '17:00', remindBefore: '2 giờ' };
const memberWeeklyReports = new Map(); // `${week}|${user_code}` → report
const deptWeeklyReports = new Map();   // `${week}|${dep_code}` → report

{
  const W = '2026-W52';
  const seedMember = (name, tasks, issues = [], nextPlans = [], proposals = '', evaluation = '') => {
    const e = byName(name); if (!e) return;
    memberWeeklyReports.set(`${W}|${e.code}`, {
      week: W, user_code: e.code, full_name: e.full_name, dep_code: e.dep_code, department_name: e.department_name,
      status: 'submitted', submitted_at: '2026-12-18T16:20:00+07:00',
      tasks: tasks.map((t, i) => ({ id: i + 1, title: t[0], done: t[1] })),
      issues: issues.map((text, i) => ({ id: i + 1, text })),
      nextPlans: nextPlans.map((text, i) => ({ id: i + 1, text })),
      proposals, evaluation,
      history: [{ at: '16:20 18/12', action: 'Đã gửi báo cáo tới Trưởng phòng' }],
    });
  };
  // Phòng Kinh doanh (KD) — thành viên đã nộp lên Trưởng phòng Phan Hữu Tài
  seedMember('Huỳnh Gia Huy', [['Chăm sóc 12 khách hàng doanh nghiệp tại Bình Dương', true], ['Gửi báo giá gói AI Camera cho 3 nhà máy mới', true], ['Chốt hợp đồng bảo trì quý 1/2027', false]], ['Khách hàng cần thêm bản demo tốc độ nhận diện ban đêm'], ['Ký biên bản nghiệm thu 2 dự án Bình Dương']);
  seedMember('Lý Thu Ngân', [['Cập nhật CRM 45 đầu mối khách hàng tháng 12', true], ['Hỗ trợ đối soát công nợ khách hàng khu vực Nam', true]], [], ['Chuẩn bị kịch bản hội thảo sản phẩm tháng 01']);
  seedMember('Trần Thu Hà', [['Hoàn thiện hồ sơ thầu gói Smart Face HCM', true], ['Bàn giao tài liệu giới thiệu ATIN Time v2', true]], [], ['Theo dõi kết quả mở thầu tuần sau']);
  // Phòng Hành chính - Nhân sự (HCNS) — thành viên nộp lên Trưởng phòng Ngô Mỹ Trang
  seedMember('Nguyễn Ngọc Linh', [['Hoàn tất đối soát chấm công tuần 51 toàn khối văn phòng', true], ['Phỏng vấn 4 ứng viên Kỹ sư AI', true], ['Cập nhật hồ sơ phép năm 2026', false]], ['Một số nhân sự mới chưa hoàn thiện ảnh đăng ký FaceID'], ['Tổng hợp bảng công tháng 12 chốt trước 25/12']);
  // Phòng Kỹ thuật (KTH) & CNTT & Kế toán (KT) — đã được Lead tổng hợp và push lên Sếp
  const seedDept = (code, leadName, submittedCount, summary, issues, nextPlans, proposals, evaluation) => {
    const dep = depOf(code); if (!dep) return;
    deptWeeklyReports.set(`${W}|${code}`, {
      week: W, dep_code: code, dep_name: dep.name, lead_name: leadName,
      status: 'submitted', pushed_at: '2026-12-19T14:30:00+07:00', submitted_members_seed: submittedCount,
      summary,
      issues: issues.map((text, i) => ({ id: i + 1, text })),
      nextPlans: nextPlans.map((text, i) => ({ id: i + 1, text })),
      proposals, evaluation,
    });
  };
  seedDept('CNTT', 'Đỗ Bảo Anh', 11,
    '• Hoàn tất nâng cấp mô-đun chấm công FaceID & tối ưu độ trễ nhận diện dưới 300ms.\n• Triển khai bản cập nhật hệ thống HRM v2.0.6 lên môi trường sản xuất.\n• Xử lý xong 100% ticket lỗi ưu tiên cao từ khối Vận hành.',
    ['Tải GPU giờ cao điểm 08:00–08:30 tăng 25% khi đồng bộ thêm 2 máy FaceID mới'],
    ['Tối ưu batch inference cho cụm camera cổng chính', 'Hoàn thiện báo cáo tổng kết kỹ thuật năm 2026'],
    'Đề xuất bổ sung thêm 1 node dự phòng cho cụm nhận diện khuôn mặt.',
    'Tiến độ toàn phòng đạt 95% kế hoạch tuần.');
  seedDept('KTH', 'Bùi Văn Sơn', 9,
    '• Lắp đặt & cấu hình hoàn thiện 4 camera AI tại chi nhánh Đà Nẵng.\n• Bảo trì định kỳ toàn bộ thiết bị cổng chính và kiểm tra tín hiệu Hầm xe B1.',
    ['Camera Hầm xe B1 suy hao nguồn PoE cần thay switch trong đầu tuần tới'],
    ['Thay switch PoE khu vực Hầm xe B1', 'Nghiệm thu hạ tầng chi nhánh Đà Nẵng'],
    'Phê duyệt dự trù vật tư switch PoE dự phòng.',
    'Đảm bảo SLA vận hành thiết bị đạt 98%.');
  seedDept('KT', 'Dương Khánh Vy', 7,
    '• Hoàn tất đối chiếu công nợ phải thu quý IV đạt 88%.\n• Lập dự thảo quyết toán thuế năm 2026 và chốt sổ tạm ứng tháng 12.',
    ['Một số hóa đơn công tác tháng 12 chưa nộp chứng từ gốc'],
    ['Hoàn tất bảng lương & thưởng tháng 12', 'Khóa sổ kế toán năm tài chính 2026'],
    'Nhắc các bộ phận hoàn thiện chứng từ thanh toán trước ngày 24/12.',
    'Đúng tiến độ quyết toán cuối năm.');
}

const emptyMemberReport = (week, emp) => ({
  week, user_code: emp.code, full_name: emp.full_name, dep_code: emp.dep_code, department_name: emp.department_name,
  status: 'empty', submitted_at: null, tasks: [], issues: [], nextPlans: [], proposals: '', evaluation: '', history: [],
});
const emptyDeptReport = (week, dep, leadName = '') => ({
  week, dep_code: dep.code, dep_name: dep.name, lead_name: leadName,
  status: 'empty', pushed_at: null, summary: '', issues: [], nextPlans: [], proposals: '', evaluation: '',
});

function weeklyReportsGet(params) {
  const week = params.get('week') || '2026-W52';
  const role = SCOPE?.role || 'admin';
  const me = SCOPE?.me ? hrmEmployee(SCOPE.me) : null;
  const workDepts = departments.filter((d) => !d.is_delete && d.code !== 'BGD');

  // 1) Quản trị hệ thống: KHÔNG xem báo cáo của bất kỳ bộ phận/thành viên nào (chỉ cấu hình hạn nộp)
  if (role === 'admin') {
    return {
      week, role_mode: 'admin', role_label: 'Quản trị hệ thống',
      can_view_company: false, can_view_dept: false, can_write_mine: false, can_config_deadline: true,
      deadline: { ...weeklyDeadline }, my_dept: null, my_report: null, dept_report: null, members: [], departments: [],
    };
  }

  const myReport = me ? (memberWeeklyReports.get(`${week}|${me.code}`) ?? emptyMemberReport(week, me)) : null;

  // 2) Thành viên (CBNV): chỉ thấy & gửi báo cáo của chính mình lên Lead bộ phận
  if (role === 'staff' || !me) {
    const dep = me ? depOf(me.dep_code) : null;
    const lead = dep ? employees.find((e) => !e.is_delete && e.dep_code === dep.code && levelOf(e) >= 3) : null;
    return {
      week, role_mode: 'member', role_label: 'Nhân viên',
      lead_name: lead?.full_name || 'Trưởng phòng',
      can_view_company: false, can_view_dept: false, can_write_mine: true, can_config_deadline: false,
      deadline: { ...weeklyDeadline },
      my_dept: dep ? { id: dep.id, code: dep.code, name: dep.name } : null,
      my_report: myReport, dept_report: null, members: [], departments: [],
    };
  }

  // 3) Lead bộ phận (Trưởng phòng KD / Trưởng phòng HCNS): CHỈ xem team của chính mình, không xem lẫn lộn team khác!
  if (role === 'head' || role === 'hr') {
    const dep = depOf(me.dep_code);
    const teamEmps = employees.filter((e) => !e.is_delete && e.dep_code === dep.code);
    const members = teamEmps.map((e) => {
      const rep = memberWeeklyReports.get(`${week}|${e.code}`);
      // Lead chỉ thấy chi tiết báo cáo mà thành viên đã gửi (submitted), không xem nháp chưa gửi
      const submitted = rep?.status === 'submitted';
      return {
        id: e.id, code: e.code, full_name: e.full_name, position: e.position,
        status: submitted ? 'submitted' : 'empty',
        submitted_at: submitted ? rep.submitted_at : null,
        report: submitted ? rep : null,
      };
    });
    const deptReport = deptWeeklyReports.get(`${week}|${dep.code}`) ?? emptyDeptReport(week, dep, me.full_name);
    const submittedCount = members.filter((m) => m.status === 'submitted').length;
    return {
      week, role_mode: 'lead', role_label: `Trưởng phòng · ${dep.name}`,
      can_view_company: false, can_view_dept: true, can_write_mine: true, can_config_deadline: false,
      deadline: { ...weeklyDeadline },
      my_dept: { id: dep.id, code: dep.code, name: dep.name, total_members: teamEmps.length, submitted_members: submittedCount },
      my_report: myReport,
      dept_report: deptReport,
      members,
      departments: [{ id: dep.id, code: dep.code, name: dep.name, total_members: teamEmps.length, submitted_members: submittedCount, status: deptReport.status }],
    };
  }

  // 4) Sếp (Giám đốc / leader): xem tổng quan các team & báo cáo tổng hợp đã được Lead push lên
  const deptSummaries = workDepts.map((d) => {
    const teamEmps = employees.filter((e) => !e.is_delete && e.dep_code === d.code);
    const lead = teamEmps.find((e) => levelOf(e) >= 3) || teamEmps[0];
    const saved = deptWeeklyReports.get(`${week}|${d.code}`);
    const pushed = saved?.status === 'submitted';
    const liveMemberCount = teamEmps.filter((e) => memberWeeklyReports.get(`${week}|${e.code}`)?.status === 'submitted').length;
    const submittedMembers = Math.max(liveMemberCount, saved?.submitted_members_seed || 0);
    return {
      id: d.id, code: d.code, name: d.name, lead_name: saved?.lead_name || lead?.full_name || '—',
      total_members: teamEmps.length, submitted_members: submittedMembers,
      status: pushed ? 'submitted' : 'empty',
      pushed_at: pushed ? saved.pushed_at : null,
      // Sếp chỉ thấy nội dung báo cáo tổng hợp của team đã được Lead push lên
      report: pushed ? saved : null,
      issues_count: pushed ? (saved.issues?.length || 0) : 0,
    };
  });
  return {
    week, role_mode: 'boss', role_label: 'Giám đốc',
    can_view_company: true, can_view_dept: true, can_write_mine: true, can_config_deadline: true,
    deadline: { ...weeklyDeadline },
    my_dept: { id: depOf('BGD')?.id, code: 'BGD', name: 'Ban Giám đốc' },
    my_report: myReport,
    dept_report: null,
    members: [],
    departments: deptSummaries,
  };
}

function weeklyReportsWrite(method, sub, body) {
  const role = SCOPE?.role || 'admin';
  const me = SCOPE?.me ? hrmEmployee(SCOPE.me) : null;
  const week = body?.week || '2026-W52';
  const nowStr = new Date(DEMO_NOW + (Date.now() - BOOT)).toISOString();
  const timeLabel = `${pad(vnNow().getUTCHours())}:${pad(vnNow().getUTCMinutes())} ${pad(vnNow().getUTCDate())}/${pad(vnNow().getUTCMonth() + 1)}`;

  if (sub === 'weekly-reports/deadline' && method === 'PUT') {
    if (role !== 'admin' && role !== 'leader') return { success: false, message: 'Không có quyền cấu hình hạn nộp' };
    Object.assign(weeklyDeadline, { day: body.day || weeklyDeadline.day, time: body.time || weeklyDeadline.time, remindBefore: body.remindBefore || weeklyDeadline.remindBefore });
    return { success: true, deadline: { ...weeklyDeadline } };
  }

  if (sub === 'weekly-reports/mine' && method === 'POST') {
    if (!me) return { success: false, message: 'Tài khoản quản trị hệ thống không có báo cáo cá nhân' };
    const key = `${week}|${me.code}`;
    const prev = memberWeeklyReports.get(key) ?? emptyMemberReport(week, me);
    const nextStatus = body.status === 'submitted' ? 'submitted' : 'draft';
    const next = {
      ...prev,
      tasks: Array.isArray(body.tasks) ? body.tasks : prev.tasks,
      issues: Array.isArray(body.issues) ? body.issues : prev.issues,
      nextPlans: Array.isArray(body.nextPlans) ? body.nextPlans : prev.nextPlans,
      proposals: body.proposals ?? prev.proposals,
      evaluation: body.evaluation ?? prev.evaluation,
      status: nextStatus,
      submitted_at: nextStatus === 'submitted' ? nowStr : prev.submitted_at,
      history: [{ at: timeLabel, action: nextStatus === 'submitted' ? 'Đã gửi báo cáo tới Trưởng phòng' : 'Lưu nháp' }, ...(prev.history || [])],
    };
    memberWeeklyReports.set(key, next);
    return { success: true, data: next };
  }

  if (sub === 'weekly-reports/department/aggregate' && method === 'POST') {
    if ((role !== 'head' && role !== 'hr') || !me) return { success: false, message: 'Chỉ Trưởng phòng mới có quyền tổng hợp báo cáo phòng ban.' };
    const dep = depOf(me.dep_code);
    const teamEmps = employees.filter((e) => !e.is_delete && e.dep_code === dep.code);
    const submitted = teamEmps.map((e) => memberWeeklyReports.get(`${week}|${e.code}`)).filter((r) => r?.status === 'submitted');
    const summaryLines = submitted.map((r) => `• ${r.full_name} (${r.user_code}): ${r.tasks.map((t) => `${t.done ? '[Xong] ' : ''}${t.title}`).join('; ') || 'Đã hoàn thành công việc được giao.'}`);
    const issues = submitted.flatMap((r) => (r.issues || []).map((x, idx) => ({ id: `${r.user_code}-${idx}`, text: `[${r.full_name}] ${x.text}` })));
    const nextPlans = submitted.flatMap((r) => (r.nextPlans || []).map((x, idx) => ({ id: `${r.user_code}-${idx}`, text: `[${r.full_name}] ${x.text}` })));
    const key = `${week}|${dep.code}`;
    const prev = deptWeeklyReports.get(key) ?? emptyDeptReport(week, dep, me.full_name);
    const next = {
      ...prev,
      lead_name: me.full_name,
      status: prev.status === 'submitted' ? 'submitted' : 'draft',
      summary: summaryLines.join('\n') || prev.summary || `Chưa có thành viên nào trong ${dep.name} gửi báo cáo tuần ${week}.`,
      issues: issues.length ? issues : prev.issues,
      nextPlans: nextPlans.length ? nextPlans : prev.nextPlans,
    };
    deptWeeklyReports.set(key, next);
    return { success: true, data: next, aggregated_count: submitted.length };
  }

  if (sub === 'weekly-reports/department' && method === 'POST') {
    if ((role !== 'head' && role !== 'hr') || !me) return { success: false, message: 'Chỉ Trưởng phòng mới có quyền lập hoặc gửi báo cáo phòng ban.' };
    const dep = depOf(me.dep_code);
    if (body.dep_code && body.dep_code !== dep.code) {
      return { success: false, message: 'Bạn không có quyền truy cập báo cáo của phòng ban khác.' };
    }
    const key = `${week}|${dep.code}`;
    const prev = deptWeeklyReports.get(key) ?? emptyDeptReport(week, dep, me.full_name);
    const nextStatus = body.status === 'submitted' ? 'submitted' : 'draft';
    const next = {
      ...prev,
      lead_name: me.full_name,
      status: nextStatus,
      pushed_at: nextStatus === 'submitted' ? nowStr : prev.pushed_at,
      summary: body.summary ?? prev.summary,
      issues: Array.isArray(body.issues) ? body.issues : prev.issues,
      nextPlans: Array.isArray(body.nextPlans) ? body.nextPlans : prev.nextPlans,
      proposals: body.proposals ?? prev.proposals,
      evaluation: body.evaluation ?? prev.evaluation,
    };
    deptWeeklyReports.set(key, next);
    return { success: true, data: next };
  }

  return undefined;
}

/** Trả về phản hồi giả cho một API của HRM, hoặc undefined nếu không có. */
export function hrmMock(method, p, params, body = {}, scope = null) {
  SCOPE = scope;
  const sf = p.match(/^\/api\/v1\/smart-face\/(.+?)\/?$/); const sub = sf?.[1];
  if (/^\/api\/v1\/ai-services\/(SMART_FACE|FACE)\/history$/i.test(p)) return history(params, p.split('/')[4].toUpperCase());
  if (method === 'GET' && p === '/api/v1/cameras') return camerasResponse(params);
  // Máy chấm công FaceID cho tab "FaceID" của trang Thiết bị
  if (p === '/api/v1/devices' || /^\/api\/v1\/devices\/.+/.test(p)) {
    const devId = p.startsWith('/api/v1/devices/') ? decodeURIComponent(p.slice('/api/v1/devices/'.length)) : null;
    if (method === 'GET' && !devId && String(params.get('device_type') || '').toUpperCase() === 'FACEID') {
      const items = faceDevices.filter((d) => !d.is_delete).map((d, i) => ({
        id: d.id, code: d.code, name: d.name, device_type: 'FACEID', status: d.status === 'OFFLINE' ? 'OFFLINE' : 'ONLINE',
        meta: { note: d.description ?? '', attendance: true, attendance_role: d.attendance_role || (i === 0 ? 'IN' : 'BOTH') },
      }));
      return { items, total: items.length };
    }
    if (method === 'POST' && !devId) {
      const code = body.code || `FACEID_0${faceDevices.length + 1}`;
      const item = {
        id: `faceid:${code}`, code, device_name: code, name: body.name || `Máy chấm công ${code}`,
        description: body.meta?.note ?? body.note ?? '', attendance_role: body.meta?.attendance_role || body.attendance_role || 'BOTH',
        source: 'faceid', status: body.status || 'ONLINE', is_delete: false,
      };
      faceDevices.push(item);
      return { success: true, data: item, ...item };
    }
    if (devId && (method === 'PUT' || method === 'PATCH')) {
      const d = faceDevices.find((x) => String(x.id) === devId || String(x.code) === devId);
      if (!d) return { success: false, message: 'Không tìm thấy thiết bị FaceID' };
      if (body.name !== undefined) d.name = body.name;
      if (body.code !== undefined) d.code = body.code;
      if (body.status !== undefined) d.status = body.status;
      if (body.meta?.note !== undefined || body.note !== undefined) d.description = body.meta?.note ?? body.note;
      if (body.meta?.attendance_role || body.attendance_role) d.attendance_role = body.meta?.attendance_role || body.attendance_role;
      return { success: true, data: d, ...d };
    }
    if (devId && method === 'DELETE') {
      const d = faceDevices.find((x) => String(x.id) === devId || String(x.code) === devId);
      if (d) d.is_delete = true;
      return { success: true };
    }
  }
  if (method === 'GET' && /^\/api\/v1\/weather\/current\/?$/.test(p)) return weather();
  if (method === 'GET' && p === '/api/v1/user-management/organizations') return { items: [organization], total: 1, page: 1, page_size: 100 };
  if (method === 'GET' && (p === `/api/v1/user-management/organizations/${ORG}` || p === `/api/v1/organizations/${ORG}`)) return { data: organization, ...organization };
  if (!sub) return undefined;
  if (method === 'GET') {
    if (sub === 'attendance') return attendance(params);
    if (sub === 'attendance/summary') return summary(params);
    if (sub === 'attendance/timesheet') return timesheet(params);
    if (sub === 'attendance/config') return { cameras: cameras.map((c) => ({ camera_id: c.id, camera_code: c.code, camera_name: c.name, status: c.status, face_module_enabled: c.face_module_enabled, role: 'BOTH', enabled: c.face_module_enabled })), enabled_camera_count: 3, settings: attendanceSettings };
    if (sub === 'attendance/adjustments') return { data: [], total: 0 };
    if (sub === 'statistics') return statistics();
    if (sub === 'devices') return { data: [...cameras, ...faceDevices], cameras, faceid_devices: faceDevices, counts: { cameras: cameras.length, faceid_devices: faceDevices.length } };
    if (sub === 'visitors') return { items: [], total: 0, limit: 20, offset: 0, server_time: new Date().toISOString(), summary: { total_today: 0, in_building: 0, checked_out_today: 0 } };
    if (sub === 'departments' || sub === 'work-shifts') return listResponse(collections[sub], new URLSearchParams()).data;
    if (sub === 'holidays') { const y = params.get('year'); return { data: holidays.filter((h) => !h.is_delete && (!y || h.holiday_date.startsWith(y))) }; }
    if (sub === 'approvers') { const me = SCOPE?.self && hrmEmployee(SCOPE.self); const data = approverCandidates(me || null); return { data, leaders: APPROVERS.map((a) => a.id).filter((id) => data.some((x) => x.id === id)), default: me ? ownChain(me) : [], levels: LEVEL_NAME, my_level: me ? levelOf(me) : null }; }
    if (sub === 'approval-defaults') return { data: departments.filter((d) => !d.is_delete && d.code !== 'BGD').map((d) => ({ dep_code: d.code, dep_name: d.name, approvers: defaultChain(d.code).map(apv).filter(Boolean) })) };
    if (sub === 'weekly-reports') return weeklyReportsGet(params);
    // awaiting=me: đơn đang đến lượt người duyệt của vai trò (quản trị: mọi đơn đang chờ).
    // Quá hạn: đơn còn chờ duyệt mà ngày xin đã qua (tính theo giờ demo).
    if (sub === 'leave-requests' || sub.startsWith('leave-requests/')) { const t = todayStr(); for (const l of leaveRequests) l.overdue = l.status === 'pending' && l.start_date < t; }
    if (sub === 'leave-requests' && params.get('awaiting') === 'me') return listResponse(leaveRequests.filter((l) => l.status === 'pending' && (SCOPE?.admin || !!myStep(l, SCOPE?.actor))), params);
    if (collections[sub]) return listResponse(collections[sub], params);
    const [col, id] = [sub.slice(0, sub.lastIndexOf('/')), sub.slice(sub.lastIndexOf('/') + 1)];
    const item = collections[col]?.find((x) => String(x.id) === id && (col === 'holidays' || col === 'work-shifts' || col === 'departments' || inScope(x))); if (item) return { data: item, ...item };
    return { data: [], items: [], total: 0 };
  }
  // thêm / sửa / xóa trong bộ nhớ
  if (sub.startsWith('weekly-reports')) return weeklyReportsWrite(method, sub, body);
  if (sub === 'attendance/config') { Object.assign(attendanceSettings, body?.settings ?? body); return { success: true, settings: attendanceSettings }; }
  if (sub === 'approval-defaults') {
    const ids = [...new Set((body?.approver_ids || []).filter((id) => id !== 'admin' && apv(id) && (id === 'gd' || apv(id).dep_code === body?.dep_code)))];
    if (!depOf(body?.dep_code)) return { success: false, message: 'Không tìm thấy phòng ban' };
    if (!ids.length) return { success: false, message: 'Chọn ít nhất một người duyệt' };
    APPROVAL_DEFAULTS[body.dep_code] = ids; return { success: true, dep_code: body.dep_code, approvers: ids.map(apv) };
  }
  const action = sub.match(/^(.+?)\/(\d+)(?:\/(approve|reject|cancel))?$/);
  const col = action ? action[1] : sub; const list = collections[col];
  if (!list) return { success: true, ...(body && typeof body === 'object' ? body : {}) };
  if (method === 'POST' && !action) {
    if (SCOPE?.self) { const me = hrmEmployee(SCOPE.self); Object.assign(body, { user_code: me.code, employee_code: me.code, employee_name: me.full_name, name: me.full_name, department_id: me.department_id, department_name: me.department_name, status: 'pending' }); }
    const nowIso = new Date(DEMO_NOW + (Date.now() - BOOT)).toISOString(); // giờ demo, chạy tiếp từ lúc khởi động
    const item = { id: ++nextId, ...body, organization_id: ORG, is_delete: false, creation_time: nowIso, created_at: nowIso };
    if (col === 'employees') { const dep = departments.find((d) => d.id === Number(item.department_id)); Object.assign(item, { code: item.code || item.user_code, user_code: item.user_code || item.code, name: item.full_name ?? item.name, department_name: dep?.name ?? null, snapshot_url: apiPath(`/api/v1/snapshot/image?object_key=mock%2Favatar%2F${item.code || item.user_code}`), status: 1, person_type: 1 }); }
    if (col === 'leave-requests' || col === 'ot-requests') item.status ??= 'pending';
    if (col === 'leave-requests') {
      const me = hrmEmployee(item.user_code || item.employee_code);
      const ids = [...new Set((Array.isArray(body.approver_ids) ? body.approver_ids : []).filter((id) => canAssign(me, id)))]; // cùng phòng, cấp ≥ mình, hoặc Giám đốc
      item.approvals = mkChain(ids.length ? ids : me ? ownChain(me) : ['gd']); delete item.approver_ids;
    }
    list.unshift(item); recount(); return { success: true, data: item, ...item };
  }
  const item = list.find((x) => String(x.id) === action?.[2] && (col === 'holidays' || col === 'work-shifts' || col === 'departments' || inScope(x)));
  if (!item) return { success: false, message: 'Không tìm thấy hoặc ngoài phạm vi được cấp' };
  if (method === 'DELETE') { item.is_delete = true; recount(); return { success: true }; }
  if (col === 'leave-requests' && item.approvals && (action[3] === 'approve' || action[3] === 'reject')) {
    // Người được giao duyệt phần của mình, ai trước cũng được (quản trị hệ thống xử lý thay một người còn chờ).
    if (item.status !== 'pending' || !curStep(item)) return { success: false, message: 'Đơn đã được xử lý xong' };
    const step = myStep(item, SCOPE?.actor) || (SCOPE?.admin ? curStep(item) : null);
    if (!step) return { success: false, message: item.approvals.some((s) => s.approver_id === SCOPE?.actor) ? 'Bạn đã duyệt đơn này rồi' : 'Bạn không được giao duyệt đơn này' };
    const now = new Date(DEMO_NOW + (Date.now() - BOOT)).toISOString();
    Object.assign(step, { status: action[3] === 'approve' ? 'approved' : 'rejected', acted_at: now, note: body?.note || null, ...(step.approver_id !== SCOPE?.actor ? { by_admin: true } : {}) });
    item.status = action[3] === 'reject' ? 'rejected' : item.approvals.every((s) => s.status === 'approved') ? 'approved' : 'pending';
    if (action[3] === 'reject') item.note = body?.note || null;
    item.updated_at = now; const rest = item.status === 'pending' ? item.approvals.filter((s) => s.status === 'pending').map((s) => s.approver_name) : [];
    return { success: true, data: item, ...item, next_approver: rest.length ? rest.join(', ') : null };
  }
  if (action[3]) item.status = { approve: 'approved', reject: 'rejected', cancel: 'cancelled' }[action[3]];
  else Object.assign(item, body, { updation_time: new Date().toISOString() });
  recount(); return { success: true, data: item, ...item };
}
