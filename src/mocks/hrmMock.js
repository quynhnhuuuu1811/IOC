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
  // Cấu hình độc lập hạn chốt công, hạn duyệt đơn trước ngày chốt công và thời gian nhắc nhở
  timesheet_close_day: 21,
  timesheet_close_time: '17:00',
  approval_deadline_days_before_close: 1,
  approval_reminder_hours_before: 48,
  auto_remind_approver_and_hr: true,
  notify_hr_and_director_on_close_overdue: true,
};
const configAuditLogs = [
  {
    id: 'CFG-1',
    at: '2026-12-01T08:30:00+07:00',
    actor_id: 'hr',
    actor_name: 'Ngô Mỹ Trang',
    actor_role: 'HR',
    action: 'config_update',
    detail: 'Khởi tạo cấu hình hạn chốt công ngày 21 (17:00), hạn duyệt trước 1 ngày, nhắc trước 48 giờ',
    note: null,
  },
];

const toVnIso = (ms) => {
  const d = new Date(ms + 7 * 3600e3);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}T${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}${TZ}`;
};
const nowDemoMs = () => DEMO_NOW + (Date.now() - BOOT);
const periodKey = (y, m) => `${y}-${pad(m)}`;
const nextPeriodKey = (p) => {
  const [y, m] = p.split('-').map(Number);
  return m === 12 ? `${y + 1}-01` : `${y}-${pad(m + 1)}`;
};
function periodDeadlines(period) {
  const [y, m] = period.split('-').map(Number);
  const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const closeDay = Math.min(Math.max(1, Number(attendanceSettings.timesheet_close_day) || 25), lastDay);
  const [ch, cm] = String(attendanceSettings.timesheet_close_time || '17:00').split(':').map((x) => Number(x) || 0);
  const closeMs = Date.UTC(y, m - 1, closeDay, ch - 7, cm, 0);
  const leadDays = Math.max(0, Number(attendanceSettings.approval_deadline_days_before_close) || 0);
  const remindHours = Math.max(1, Number(attendanceSettings.approval_reminder_hours_before) || 24);
  const approvalDeadlineMs = closeMs - leadDays * 864e5;
  const remindMs = approvalDeadlineMs - remindHours * 3600e3;
  return {
    period, year: y, month: m,
    closeMs, closeIso: toVnIso(closeMs),
    approvalDeadlineMs, approvalDeadlineIso: toVnIso(approvalDeadlineMs),
    remindMs, remindIso: toVnIso(remindMs),
  };
}
const ROLE_LABELS = { admin: 'Quản trị hệ thống', leader: 'Giám đốc', head: 'Trưởng phòng', hr: 'HR', staff: 'CBNV' };
function actorInfo(sc = SCOPE) {
  const role = sc?.role || (sc?.admin ? 'admin' : 'staff');
  const me = sc?.me ? hrmEmployee(sc.me) : null;
  return {
    actor_id: sc?.actor || sc?.me || role,
    name: me?.full_name || (role === 'admin' ? 'Quản trị viên' : 'Hệ thống'),
    role,
    role_label: ROLE_LABELS[role] || role,
  };
}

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
  // đơn gửi muộn trong tháng 12 (đã qua ngày nghỉ/công tác mới gửi đơn, bắt buộc có lý do gửi muộn)
  add(byName('Lê Ngọc Quyên'), 'leave', dec('16'), dec('16'), 'Nghỉ ốm · Sốt cao, đã đi khám', 'pending', '2026-12-17T02:40:00Z', {
    is_late_submission: true,
    late_reason: 'Nhập viện đột xuất trong ngày 16/12, bổ sung đơn ngay sau khi có giấy khám bệnh',
  });
  add(byName('Đỗ Gia Bình'), 'business_trip', dec('17'), dec('17'), 'Phỏng vấn ứng viên tại Đồng Nai', 'pending', '2026-12-18T02:20:00Z', {
    is_late_submission: true,
    late_reason: 'Phát sinh lịch phỏng vấn gấp từ đối tác cuối buổi sáng, lập đơn bổ sung sau khi về văn phòng',
  });
  add(byName('Đặng Thị Khánh'), 'early', dec('19'), dec('19'), 'Xin về sớm lúc 15:30 · Đi làm thủ tục ngân hàng', 'pending', '2026-12-19T03:40:00Z');
  // đơn quá hạn duyệt (thuộc kỳ công tháng 11/2026, đã vượt hạn duyệt 20/11 nhưng vẫn giữ trạng thái Chờ duyệt, không tự hủy/từ chối)
  add(byName('Trần Văn Dũng'), 'leave', '2026-11-24', '2026-11-24', 'Nghỉ ốm · Khám ngoại trú theo lịch hẹn bác sĩ', 'pending', '2026-11-25T02:15:00Z', {
    is_late_submission: true,
    late_reason: 'Chờ lấy giấy xác nhận khám bệnh của bệnh viện để đính kèm theo đơn',
  });
  add(byName('Nguyễn Ngọc Linh'), 'business_trip', '2026-11-26', '2026-11-26', 'Hỗ trợ ngày hội tuyển dụng tại Thủ Đức', 'pending', '2026-11-27T01:45:00Z', {
    is_late_submission: true,
    late_reason: 'Phát sinh lịch hỗ trợ đột xuất, hoàn tất đơn ngay sau khi kết thúc sự kiện',
  });
  // đơn thuộc kỳ công tháng 01/2027 (trạng thái thời hạn: Trong hạn)
  add(byName('Lý Thu Ngân'), 'leave', '2027-01-04', '2027-01-05', 'Nghỉ phép năm · Về quê có việc gia đình đầu năm', 'pending', '2026-12-19T06:40:00Z');
  add(byName('Đỗ Bảo Anh'), 'business_trip', '2027-01-06', '2027-01-08', 'Triển khai hệ thống Smart Face tại chi nhánh Hà Nội', 'pending', '2026-12-19T05:20:00Z');
  // bổ sung đơn chờ duyệt đa phòng ban để bảng Cần xử lý trực quan hơn
  add(byName('Phạm Thanh Yến'), 'leave', dec('22'), dec('23'), 'Nghỉ phép năm · Đưa gia đình đi khám tổng quát', 'pending', '2026-12-19T06:25:00Z');
  add(byName('Mai Anh Tuấn'), 'business_trip', dec('19'), dec('20'), 'Bảo trì hệ thống camera AI tại Bình Dương', 'pending', '2026-12-19T01:15:00Z');
  add(byName('Trịnh Minh Châu'), 'late', dec('19'), dec('19'), 'Xin đi muộn đến 09:00 · Hỗ trợ nâng cấp server đêm qua', 'pending', '2026-12-19T00:50:00Z');
  add(byName('Lâm Ngọc Hân'), 'leave', dec('21'), dec('21'), 'Việc riêng · Làm thủ tục hành chính', 'pending', '2026-12-18T10:15:00Z');
  add(byName('Huỳnh Gia Huy'), 'business_trip', dec('23'), dec('24'), 'Trình bày giải pháp Smart Face tại Cần Thơ', 'pending', '2026-12-18T07:45:00Z');
  add(byName('Hoàng Thu Yến'), 'early', dec('22'), dec('22'), 'Xin về sớm lúc 15:30 · Khám định kỳ nha khoa', 'pending', '2026-12-18T06:30:00Z');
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
  // Đơn cũ của Nguyễn Ngọc Linh (CBNV) & Ngô Mỹ Trang (HR): đã duyệt / từ chối, không làm đổi số đơn chờ duyệt.
  const linh = byName('Nguyễn Ngọc Linh');
  add(linh, 'business_trip', '2026-10-20', '2026-10-21', 'Hỗ trợ tuyển dụng tại Bình Dương', 'approved', '2026-10-16T02:00:00Z');
  add(linh, 'leave', '2026-11-13', '2026-11-14', 'Nghỉ phép năm · Việc gia đình', 'approved', '2026-11-10T02:30:00Z');
  add(linh, 'business_trip', '2026-11-24', '2026-11-25', 'Phỏng vấn ứng viên tại Đồng Nai', 'approved', '2026-11-20T03:00:00Z');
  add(linh, 'leave', '2026-12-05', '2026-12-05', 'Việc riêng · Đi làm giấy tờ', 'rejected', '2026-12-03T04:00:00Z', { note: 'Trùng lịch phỏng vấn đã chốt, đề nghị đổi sang ngày khác' });
  const trang = byName('Ngô Mỹ Trang');
  add(trang, 'business_trip', '2026-11-18', '2026-11-19', 'Làm việc với đối tác đào tạo nhân sự tại Đồng Nai', 'approved', '2026-11-14T02:00:00Z');
  add(trang, 'business_trip', '2026-12-10', '2026-12-11', 'Hội thảo chính sách lao động & C&B tại Hà Nội', 'approved', '2026-12-07T02:30:00Z');
  // Chuỗi người duyệt của từng đơn: duyệt lần lượt theo thứ tự, mọi người đều duyệt thì đơn mới được duyệt; một người từ chối thì đơn bị từ chối.
  for (const l of leaveRequests) {
    const me = hrmEmployee(l.user_code); const ids = me ? ownChain(me) : defaultChain(depCodeOf(l));
    // Một số đơn người gửi tự thêm Giám đốc (công tác xa, nghỉ dài): Phúc (chuyến thứ 3 trong tháng), Bảo (4 ngày ở Đà Nẵng).
    if (l.status === 'pending' && ['Nguyễn Đức Phúc', 'Lê Quốc Bảo'].includes(l.employee_name) && !ids.includes('gd')) ids.push('gd');
    const done = l.status === 'approved' ? ids.length : l.employee_name === 'Nguyễn Đức Phúc' && l.status === 'pending' ? 1 : 0; // Phúc: trưởng phòng đã duyệt, chờ giám đốc
    l.approvals = mkChain(ids, done, l.created_at);
    if (l.status === 'rejected') Object.assign(l.approvals[0], { status: 'rejected', acted_at: l.updated_at, note: l.note });
    const createdDay = String(l.created_at || '').slice(0, 10);
    if (l.is_late_submission == null) l.is_late_submission = !!(createdDay && l.start_date && createdDay > l.start_date);
    if (l.late_reason === undefined) l.late_reason = l.is_late_submission ? 'Bổ sung đơn sau ngày phát sinh' : null;
    l.reminder_count = 0;
    l.last_reminded_at = null;
    l.adjustment_id = null;
    l.audit_logs = [
      {
        id: `AUD-INIT-${l.user_code}-${l.start_date}`,
        at: l.created_at,
        actor_id: l.user_code,
        actor_name: l.employee_name,
        actor_role: 'CBNV',
        action: l.is_late_submission ? 'create_late' : 'create',
        from_status: null,
        to_status: 'pending',
        detail: l.is_late_submission ? 'Tạo đơn bổ sung (Gửi muộn)' : 'Tạo đơn mới',
        note: l.late_reason || null,
      },
    ];
    if (l.status === 'approved') {
      l.resolved_sla_status = 'on_time';
      l.audit_logs.push({
        id: `AUD-APV-${l.user_code}-${l.start_date}`,
        at: l.updated_at,
        actor_id: l.approvals[l.approvals.length - 1]?.approver_id || 'hr',
        actor_name: l.approvals[l.approvals.length - 1]?.approver_name || 'Người duyệt',
        actor_role: 'Người duyệt',
        action: 'approve',
        from_status: 'pending',
        to_status: 'approved',
        detail: 'Đã phê duyệt đơn',
        note: null,
      });
    } else if (l.status === 'rejected') {
      l.resolved_sla_status = 'on_time';
      l.audit_logs.push({
        id: `AUD-REJ-${l.user_code}-${l.start_date}`,
        at: l.updated_at,
        actor_id: l.approvals[0]?.approver_id || 'hr',
        actor_name: l.approvals[0]?.approver_name || 'Người duyệt',
        actor_role: 'Người duyệt',
        action: 'reject',
        from_status: 'pending',
        to_status: 'rejected',
        detail: 'Từ chối phê duyệt đơn',
        note: l.note || null,
      });
    } else if (l.start_date < '2026-12-01') {
      l.reminder_count = 1;
      l.last_reminded_at = '2026-11-28T09:00:00+07:00';
      l.audit_logs.push({
        id: `AUD-REM-${l.user_code}-${l.start_date}`,
        at: '2026-11-28T09:00:00+07:00',
        actor_id: 'system',
        actor_name: 'Hệ thống HRM',
        actor_role: 'Hệ thống',
        action: 'remind_overdue',
        from_status: 'pending',
        to_status: 'pending',
        detail: 'Tự động nhắc Người duyệt và HR do đơn đã quá hạn duyệt trước kỳ chốt công',
        note: 'Đơn vẫn giữ trạng thái Chờ duyệt (không tự động hủy hoặc từ chối)',
      });
    }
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
  ot(byName('Huỳnh Gia Huy'), dec('19'), '17:30', '19:30', 2, 'Hoàn thiện báo giá dự án AI Camera Bình Dương', 'pending', '2026-12-19T05:10:00Z');
  ot(byName('Lý Thu Ngân'), dec('17'), '17:30', '19:30', 2, 'Chuẩn bị tài liệu hội thảo khách hàng tháng 01', 'approved', '2026-12-17T04:00:00Z');
  ot(byName('Trần Thu Hà'), dec('18'), '17:30', '20:00', 2.5, 'Hoàn thiện hồ sơ thầu gói Smart Face HCM', 'approved', '2026-12-18T03:30:00Z');
  ot(byName('Nguyễn Ngọc Linh'), dec('18'), '17:30', '19:30', 2, 'Đối soát chấm công & hồ sơ phép cuối năm', 'approved', '2026-12-18T04:20:00Z');
  ot(byName('Phạm Thanh Yến'), dec('19'), '17:30', '19:00', 1.5, 'Hoàn tất thủ tục tiếp nhận nhân sự mới', 'pending', '2026-12-19T06:00:00Z');
}
function workdaysBetween(a, b) { let n = 0; for (let d = a; d <= b; d = addDays(d, 1)) if (!isSunday(d) && !isHoliday(d)) n++; return n; }
const approvedCover = (code, day) => leaveRequests.find((l) => l.user_code === code && l.status === 'approved' && l.start_date <= day && day <= l.end_date && (l.request_type === 'leave' || l.request_type === 'business_trip'));
const pendingCover = (code, day) => leaveRequests.find((l) => l.user_code === code && l.status === 'pending' && l.start_date <= day && day <= l.end_date && (l.request_type === 'leave' || l.request_type === 'business_trip'));
const pendingTimeException = (code, day) => leaveRequests.find((l) => l.user_code === code && l.status === 'pending' && l.start_date <= day && day <= l.end_date && (l.request_type === 'late' || l.request_type === 'early'));

// ---------------- chốt công, ngoại lệ & bản ghi điều chỉnh công ----------------
const timesheetClosures = new Map(); // 'YYYY-MM' -> closure record (snapshot bất biến sau khi chốt)
const attendanceAdjustments = [];    // bản ghi điều chỉnh công phát sinh khi đơn được xử lý sau chốt công
const customNotifications = [];      // thông báo nhắc duyệt / quá hạn chốt phát sinh trong phiên

function computeSlaFields(req, refMs = DEMO_NOW) {
  const period = String(req.start_date || todayStr()).slice(0, 7);
  const d = periodDeadlines(period);
  let sla_status = 'on_time';
  if (req.status === 'pending') {
    if (refMs > d.approvalDeadlineMs) sla_status = 'overdue';
    else if (refMs >= d.remindMs) sla_status = 'due_soon';
  } else if (req.resolved_sla_status) {
    sla_status = req.resolved_sla_status;
  } else {
    const tMs = Date.parse(req.updated_at || req.created_at) || refMs;
    sla_status = tMs > d.approvalDeadlineMs ? 'overdue' : tMs >= d.remindMs ? 'due_soon' : 'on_time';
  }
  const closure = timesheetClosures.get(period);
  const periodLocked = closure && (closure.status === 'closed' || closure.status === 'closed_with_exceptions');
  return {
    approval_status: req.status,
    sla_status,
    overdue: req.status === 'pending' && sla_status === 'overdue',
    due_soon: req.status === 'pending' && sla_status === 'due_soon',
    approval_deadline_at: d.approvalDeadlineIso,
    timesheet_period: period,
    timesheet_close_at: d.closeIso,
    period_locked: !!periodLocked,
  };
}
function syncRequestSla(req) {
  Object.assign(req, computeSlaFields(req, DEMO_NOW));
  return req;
}
function syncAllRequestSla() {
  for (const l of leaveRequests) syncRequestSla(l);
}
function pendingRequestsForPeriod(period) {
  const [y, m] = period.split('-').map(Number);
  const first = `${period}-01`;
  const last = `${period}-${pad(new Date(Date.UTC(y, m, 0)).getUTCDate())}`;
  return leaveRequests.filter((l) => !l.is_delete && l.status === 'pending' && l.start_date <= last && (l.end_date || l.start_date) >= first);
}
function periodListOfRequest(req) {
  const out = new Set();
  const s = req.start_date;
  const e = req.end_date || s;
  if (!s) return [];
  for (let d = s; d <= e && out.size < 4; d = addDays(d, 1)) out.add(d.slice(0, 7));
  return [...out];
}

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
function dayRecordLive(e, day, { forClosure = false } = {}) {
  const base = { user_code: e.code, user_name: e.full_name, dep_name: e.department_name, rec_date: day, shift_name: 'Hành chính', shift_start: '08:00', shift_end: '17:00',
    schedule_source: 'default_shift', is_overnight: false, check_in_camera_id: '', check_out_camera_id: '' };
  const empty = { ...base, check_in: '-', check_out: '-', check_in_camera: '', check_out_camera: '', check_in_source: '', check_out_source: '', hours: '-', event_count: 0, punches: [] };
  if (day > todayStr() || e.start_time > day) return null;
  if (isHoliday(day)) return { ...empty, status: 'holiday' };
  if (isSunday(day)) return { ...empty, status: 'weekoff' };
  let g = grid.get(`${e.code}|${day}`) || (day < dec('01') ? genericDay(e, day) : null);
  if (!g) return null;
  const apvReq = approvedCover(e.code, day);
  const pendReq = pendingCover(e.code, day);
  const pendTime = pendingTimeException(e.code, day);
  if (g.st === 'absent' && apvReq) g = { st: apvReq.request_type };
  else if (g.st === 'absent' && pendReq) {
    // Đơn chưa duyệt không mặc định tính là nghỉ không phép; khi chốt công có ngoại lệ sẽ chuyển thành Treo công (0 công kỳ này).
    g = { st: forClosure ? 'suspended_pending' : 'pending_request', pendingReq: pendReq };
  }
  const pendingMeta = pendReq
    ? { pending_request_id: pendReq.id, pending_request_type: pendReq.request_type, has_pending_exception: true }
    : pendTime
      ? { pending_request_id: pendTime.id, pending_request_type: pendTime.request_type, has_pending_exception: true }
      : { pending_request_id: null, pending_request_type: null, has_pending_exception: false };
  if (g.inS == null) return { ...empty, ...pendingMeta, status: g.st };
  const src = (c) => (c.startsWith('FACEID') ? 'faceid' : 'camera');
  const punches = buildPunches(e, day, g);
  return { ...base, ...pendingMeta, status: g.st, check_in: isoS(day, g.inS), check_in_camera: g.inCam, check_in_source: src(g.inCam),
    check_out: g.outS ? isoS(day, g.outS) : '-', check_out_camera: g.outS ? g.outCam : '', check_out_source: g.outS ? src(g.outCam) : '',
    hours: g.outS ? hms(g.outS - g.inS) : '-', event_count: punches.length, punches, _in: g.inS, _out: g.outS || null };
}
function dayRecord(e, day) {
  const period = String(day || '').slice(0, 7);
  const closure = timesheetClosures.get(period);
  if (closure && (closure.status === 'closed' || closure.status === 'closed_with_exceptions')) {
    const snap = closure.daySnapshots?.get(`${e.code}|${day}`);
    if (snap) return { ...snap };
  }
  return dayRecordLive(e, day);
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
// Như API thật: absent = số lượt vắng mặt không có đơn; đơn chưa duyệt nằm riêng ở pending_hold (không tính nghỉ không phép).
function summary(params) {
  const s = { total_employees: activeEmployees().length, present: 0, ontime: 0, late: 0, early: 0, late_and_early: 0, off_hours: 0, absent: 0, leave: 0, business_trip: 0, pending_hold: 0 };
  for (const r of attendance(params).data) {
    if (r.status === 'weekoff' || r.status === 'holiday') { s[r.status] = (s[r.status] || 0) + 1; continue; }
    if (r.check_in !== '-') { s.present++; if (r.status in s) s[r.status]++; }
    else if (r.status === 'absent') s.absent++;
    else if (r.status === 'leave' || r.status === 'business_trip') s[r.status]++;
    else if (r.status === 'pending_request' || r.status === 'suspended_pending') s.pending_hold++;
  }
  return s;
}
function computeTimesheetRows(y, m, emps, { forClosure = false, daySnapshots = null } = {}) {
  const n = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return emps.map((e) => {
    const row = { user_code: e.code, user_name: e.full_name, dep_name: e.department_name, department_id: e.department_id, dep_code: e.dep_code, position: e.position, snapshot_url: e.snapshot_url,
      ontime: 0, late: 0, early: 0, absent: 0, leave: 0, business_trip: 0, holiday: 0, pending_hold: 0, pending_exceptions: 0, work_days: 0, total_work_hours: 0, ot_hours: 0, days: {} };
    let sec = 0;
    for (let i = 1; i <= n; i++) {
      const day = `${y}-${pad(m)}-${pad(i)}`;
      const rec = forClosure ? dayRecordLive(e, day, { forClosure: true }) : dayRecord(e, day);
      if (!rec) continue;
      if (daySnapshots) daySnapshots.set(`${e.code}|${day}`, { ...rec });
      row.days[day] = rec.status;
      if (rec.status === 'weekoff') continue;
      if (rec.status === 'pending_request' || rec.status === 'suspended_pending') {
        row.pending_hold++;
        continue; // Treo công tạm tính 0 công kỳ này, không gộp vào absent
      }
      if (rec.has_pending_exception && rec._in != null) row.pending_exceptions++;
      if (rec.status in row) row[rec.status]++;
      if (rec._in != null) { row.work_days++; if (rec._out) { sec += Math.min(rec._out, SHIFT_OUT) - Math.max(rec._in, SHIFT_IN) - 3600; row.ot_hours += Math.max(0, rec._out - SHIFT_OUT - 1800) / 3600; } }
    }
    row.total_work_hours = Math.round(sec / 360) / 10; row.ot_hours = Math.round(row.ot_hours * 10) / 10;
    return row;
  });
}
function getClosureState(y, m) {
  const period = periodKey(y, m);
  const d = periodDeadlines(period);
  const saved = timesheetClosures.get(period);
  const pendingReqs = pendingRequestsForPeriod(period).map((r) => {
    syncRequestSla(r);
    return {
      id: r.id, user_code: r.user_code, employee_name: r.employee_name, department_name: r.department_name, dep_code: depCodeOf(r),
      request_type: r.request_type, start_date: r.start_date, end_date: r.end_date, days_count: r.days_count,
      status: r.status, sla_status: r.sla_status, is_late_submission: !!r.is_late_submission,
    };
  });
  const locked = saved && (saved.status === 'closed' || saved.status === 'closed_with_exceptions');
  const isOverdue = !locked && DEMO_NOW > d.closeMs;
  const status = locked ? saved.status : isOverdue ? 'overdue' : 'open';
  const periodAdjs = attendanceAdjustments.filter((a) => a.source_period === period && inScope(a));
  return {
    period, year: y, month: m,
    status,
    locked: !!locked,
    is_overdue: isOverdue,
    close_deadline_at: d.closeIso,
    approval_deadline_at: d.approvalDeadlineIso,
    remind_at: d.remindIso,
    closed_at: saved?.closed_at || null,
    closed_by: saved?.closed_by || null,
    is_late_close: !!saved?.is_late_close,
    late_close_reason: saved?.late_close_reason || null,
    note: saved?.note || null,
    pending_count: pendingReqs.filter((r) => inScope(r)).length,
    total_pending_count: pendingReqs.length,
    pending_requests: pendingReqs.filter((r) => inScope(r)),
    exception_count: saved?.exception_count || 0,
    exception_request_ids: saved?.exception_request_ids || [],
    notified_overdue_to: isOverdue ? ['HR', 'Ban Giám đốc'] : (saved?.notified_overdue_to || []),
    adjustments_count: periodAdjs.length,
    audit_logs: saved?.audit_logs || (isOverdue ? [{
      id: `CLS-OVD-${period}`,
      at: d.closeIso,
      actor_id: 'system',
      actor_name: 'Hệ thống HRM',
      actor_role: 'Hệ thống',
      action: 'close_overdue_alert',
      from_status: 'open',
      to_status: 'overdue',
      detail: `Quá hạn chốt công kỳ ${pad(m)}/${y} — đã gửi cảnh báo tới HR và Ban Giám đốc`,
      note: 'Khi chốt muộn bắt buộc nhập lý do chốt muộn',
    }] : []),
  };
}
function recordPostCloseAdjustment(req, resolution, actor, note = null) {
  const periods = periodListOfRequest(req);
  const created = [];
  const nowIso = toVnIso(nowDemoMs());
  for (const period of periods) {
    const closure = timesheetClosures.get(period);
    if (!closure || (closure.status !== 'closed' && closure.status !== 'closed_with_exceptions')) continue;
    const isLeaveOrTrip = req.request_type === 'leave' || req.request_type === 'business_trip';
    let adjustment_type = 'credit_workday';
    let delta_work_days = 0;
    let new_status = req.request_type;
    let summaryText = '';
    if (resolution === 'approved') {
      if (isLeaveOrTrip) {
        adjustment_type = 'credit_workday';
        delta_work_days = Number(req.days_count) || 1;
        new_status = req.request_type;
        summaryText = `Duyệt đơn ${req.request_type === 'leave' ? 'nghỉ phép' : 'công tác'} sau khi chốt công kỳ ${period} — bù +${delta_work_days} công sang kỳ ${nextPeriodKey(period)} (không ghi đè bảng công đã chốt)`;
      } else {
        adjustment_type = 'waive_violation';
        delta_work_days = 0;
        new_status = 'ontime';
        summaryText = `Duyệt đơn ${req.request_type === 'late' ? 'đi muộn' : 'về sớm'} sau khi chốt công kỳ ${period} — gỡ ghi nhận vi phạm ở kỳ ${nextPeriodKey(period)}`;
      }
    } else {
      adjustment_type = 'finalize_unexcused';
      delta_work_days = 0;
      new_status = isLeaveOrTrip ? 'absent' : req.request_type;
      summaryText = `Đơn bị ${resolution === 'rejected' ? 'từ chối' : 'hủy'} sau khi chốt công kỳ ${period} — chốt ngoại lệ thành ${isLeaveOrTrip ? 'nghỉ không phép' : 'giữ nguyên chấm công thực tế'}`;
    }
    const adj = {
      id: `ADJ-${period.replace('-', '')}-${String(attendanceAdjustments.length + 1).padStart(3, '0')}`,
      request_id: req.id,
      request_type: req.request_type,
      user_code: req.user_code,
      employee_name: req.employee_name,
      department_id: req.department_id,
      department_name: req.department_name,
      dep_code: depCodeOf(req),
      source_period: period,
      apply_to_period: nextPeriodKey(period),
      target_dates: req.start_date === req.end_date ? req.start_date : `${req.start_date} → ${req.end_date}`,
      days_count: Number(req.days_count) || 1,
      delta_work_days,
      adjustment_type,
      resolution,
      previous_status: isLeaveOrTrip ? 'suspended_pending' : 'pending_exception',
      new_status,
      summary: summaryText,
      actor_id: actor.actor_id,
      actor_name: actor.name,
      actor_role: actor.role_label,
      note: note || null,
      created_at: nowIso,
    };
    attendanceAdjustments.unshift(adj);
    req.adjustment_id = adj.id;
    closure.audit_logs.unshift({
      id: `AUD-${adj.id}`,
      at: nowIso,
      actor_id: actor.actor_id,
      actor_name: actor.name,
      actor_role: actor.role_label,
      action: 'post_close_adjustment',
      from_status: closure.status,
      to_status: closure.status,
      detail: `Tạo bản ghi điều chỉnh ${adj.id} cho ${req.employee_name} (${adj.target_dates}) — giữ nguyên bảng công đã chốt`,
      note: summaryText,
    });
    created.push(adj);
  }
  return created;
}
function closeTimesheet(body = {}) {
  const actor = actorInfo(SCOPE);
  if (!SCOPE?.admin && SCOPE?.role !== 'hr') {
    return { success: false, message: 'Bạn không có quyền chốt công. Chỉ HR hoặc Quản trị hệ thống được thực hiện.' };
  }
  const y = Number(body.year) || vnNow().getUTCFullYear();
  const m = Number(body.month) || vnNow().getUTCMonth() + 1;
  const period = periodKey(y, m);
  const existing = timesheetClosures.get(period);
  if (existing && (existing.status === 'closed' || existing.status === 'closed_with_exceptions')) {
    return { success: false, message: `Bảng công tháng ${pad(m)}/${y} đã được chốt và khóa dữ liệu.` };
  }
  const d = periodDeadlines(period);
  const isOverdue = DEMO_NOW > d.closeMs;
  const pendingReqs = pendingRequestsForPeriod(period);
  const mode = body.mode || 'normal';
  if (pendingReqs.length > 0 && mode !== 'with_exceptions') {
    return {
      success: false,
      code: 'PENDING_REQUESTS_EXIST',
      pending_count: pendingReqs.length,
      message: `Còn ${pendingReqs.length} đơn chưa duyệt trong tháng ${pad(m)}/${y}. Vui lòng xử lý trước hoặc chọn chốt công có ngoại lệ.`,
    };
  }
  if (isOverdue && !String(body.late_reason || '').trim()) {
    return {
      success: false,
      code: 'LATE_REASON_REQUIRED',
      message: `Kỳ công tháng ${pad(m)}/${y} đã quá hạn chốt (${d.closeIso.slice(0, 16).replace('T', ' ')}). Bắt buộc nhập lý do chốt muộn.`,
    };
  }
  // Đóng băng snapshot bất biến toàn công ty tại thời điểm chốt (ngày có đơn chờ duyệt chuyển thành Treo công, 0 công kỳ này, không phải nghỉ không phép)
  const allEmps = employees.filter((e) => !e.is_delete);
  const daySnapshots = new Map();
  const rows = computeTimesheetRows(y, m, allEmps, { forClosure: true, daySnapshots });
  const nowIso = toVnIso(nowDemoMs());
  const nextStatus = pendingReqs.length > 0 ? 'closed_with_exceptions' : 'closed';
  const prevLogs = existing?.audit_logs || [];
  const closure = {
    period, year: y, month: m,
    status: nextStatus,
    closed_at: nowIso,
    closed_by: actor,
    is_late_close: isOverdue,
    late_close_reason: isOverdue ? String(body.late_reason).trim() : null,
    note: body.note ? String(body.note).trim() : null,
    exception_count: pendingReqs.length,
    exception_request_ids: pendingReqs.map((r) => r.id),
    notified_overdue_to: isOverdue ? ['HR', 'Ban Giám đốc'] : [],
    snapshot: rows,
    daySnapshots,
    audit_logs: [
      {
        id: `CLS-${period}-${Date.now()}`,
        at: nowIso,
        actor_id: actor.actor_id,
        actor_name: actor.name,
        actor_role: actor.role_label,
        action: nextStatus === 'closed_with_exceptions' ? 'close_with_exceptions' : 'close_normal',
        from_status: isOverdue ? 'overdue' : 'open',
        to_status: nextStatus,
        detail: `${nextStatus === 'closed_with_exceptions' ? `Chốt công có ngoại lệ (${pendingReqs.length} đơn đang chờ duyệt → Treo công)` : 'Chốt công đúng quy trình'}${isOverdue ? ' · Chốt muộn' : ''}`,
        note: [isOverdue ? `Lý do chốt muộn: ${String(body.late_reason).trim()}` : null, body.note ? String(body.note).trim() : null].filter(Boolean).join(' | ') || null,
      },
      ...prevLogs,
    ],
  };
  timesheetClosures.set(period, closure);
  return { success: true, closure: getClosureState(y, m) };
}
// Khởi tạo sẵn 2 kỳ mẫu để minh họa đầy đủ:
// - Tháng 10/2026: Đã chốt đúng hạn (snapshot bất biến) + 1 bản ghi điều chỉnh công sau khi chốt
// - Tháng 11/2026: Quá hạn chốt (chưa chốt, còn 2 đơn quá hạn đang chờ duyệt, đã thông báo HR & Ban Giám đốc)
{
  const prevScope = SCOPE;
  SCOPE = null;
  const allEmps = employees.filter((e) => !e.is_delete);
  const octSnaps = new Map();
  const octRows = computeTimesheetRows(2026, 10, allEmps, { forClosure: true, daySnapshots: octSnaps });
  const phuc = byName('Nguyễn Đức Phúc');
  timesheetClosures.set('2026-10', {
    period: '2026-10', year: 2026, month: 10,
    status: 'closed',
    closed_at: '2026-10-21T16:35:00+07:00',
    closed_by: { actor_id: 'hr', name: 'Ngô Mỹ Trang', role: 'hr', role_label: 'HR' },
    is_late_close: false,
    late_close_reason: null,
    note: 'Đã đối soát đủ công tháng 10/2026',
    exception_count: 0,
    exception_request_ids: [],
    notified_overdue_to: [],
    snapshot: octRows,
    daySnapshots: octSnaps,
    audit_logs: [
      {
        id: 'CLS-2026-10-ADJ1',
        at: '2026-10-23T10:15:00+07:00',
        actor_id: 'tp-kd',
        actor_name: 'Phan Hữu Tài',
        actor_role: 'Trưởng phòng',
        action: 'post_close_adjustment',
        from_status: 'closed',
        to_status: 'closed',
        detail: 'Tạo bản ghi điều chỉnh ADJ-202610-001 cho Nguyễn Đức Phúc (2026-10-19) — giữ nguyên bảng công đã chốt',
        note: 'Duyệt đơn nghỉ ốm sau khi chốt công kỳ 2026-10 — bù +1 công sang kỳ 2026-11',
      },
      {
        id: 'CLS-2026-10-INIT',
        at: '2026-10-21T16:35:00+07:00',
        actor_id: 'hr',
        actor_name: 'Ngô Mỹ Trang',
        actor_role: 'HR',
        action: 'close_normal',
        from_status: 'open',
        to_status: 'closed',
        detail: 'Chốt công đúng hạn kỳ 10/2026 và khóa dữ liệu bảng công',
        note: 'Đã đối soát đủ công tháng 10/2026',
      },
    ],
  });
  if (phuc) {
    attendanceAdjustments.push({
      id: 'ADJ-202610-001',
      request_id: null,
      request_type: 'leave',
      user_code: phuc.code,
      employee_name: phuc.full_name,
      department_id: phuc.department_id,
      department_name: phuc.department_name,
      dep_code: phuc.dep_code,
      source_period: '2026-10',
      apply_to_period: '2026-11',
      target_dates: '2026-10-19',
      days_count: 1,
      delta_work_days: 1,
      adjustment_type: 'credit_workday',
      resolution: 'approved',
      previous_status: 'suspended_pending',
      new_status: 'leave',
      summary: 'Duyệt đơn nghỉ ốm sau khi chốt công kỳ 2026-10 — bù +1 công sang kỳ 2026-11 (không ghi đè bảng công đã chốt)',
      actor_id: 'tp-kd',
      actor_name: 'Phan Hữu Tài',
      actor_role: 'Trưởng phòng',
      note: 'Đã bổ sung giấy ra viện hợp lệ',
      created_at: '2026-10-23T10:15:00+07:00',
    });
  }
  const linhEmp = byName('Nguyễn Ngọc Linh');
  if (linhEmp) {
    attendanceAdjustments.push({
      id: 'ADJ-202610-002',
      request_id: null,
      request_type: 'leave',
      user_code: linhEmp.code,
      employee_name: linhEmp.full_name,
      department_id: linhEmp.department_id,
      department_name: linhEmp.department_name,
      dep_code: linhEmp.dep_code,
      source_period: '2026-10',
      apply_to_period: '2026-11',
      target_dates: '2026-10-15',
      days_count: 1,
      delta_work_days: 1,
      adjustment_type: 'credit_workday',
      resolution: 'approved',
      previous_status: 'suspended_pending',
      new_status: 'leave',
      summary: 'Duyệt đơn nghỉ phép sau khi chốt công kỳ 2026-10 — bù +1 công sang kỳ 2026-11 (không ghi đè bảng công đã chốt)',
      actor_id: 'hr',
      actor_name: 'Ngô Mỹ Trang',
      actor_role: 'HR',
      note: 'Xác nhận nghỉ phép năm hợp lệ',
      created_at: '2026-10-24T09:10:00+07:00',
    });
  }
  const chauEmp = byName('Trịnh Minh Châu');
  if (chauEmp) {
    attendanceAdjustments.push({
      id: 'ADJ-202610-003',
      request_id: null,
      request_type: 'late',
      user_code: chauEmp.code,
      employee_name: chauEmp.full_name,
      department_id: chauEmp.department_id,
      department_name: chauEmp.department_name,
      dep_code: chauEmp.dep_code,
      source_period: '2026-10',
      apply_to_period: '2026-11',
      target_dates: '2026-10-18',
      days_count: 0.5,
      delta_work_days: 0,
      adjustment_type: 'waive_violation',
      resolution: 'approved',
      previous_status: 'pending_exception',
      new_status: 'ontime',
      summary: 'Duyệt đơn đi muộn sau khi chốt công kỳ 2026-10 — gỡ ghi nhận đi muộn ở kỳ 2026-11',
      actor_id: 'hr',
      actor_name: 'Ngô Mỹ Trang',
      actor_role: 'HR',
      note: 'Hỗ trợ triển khai hệ thống ban đêm',
      created_at: '2026-10-24T11:20:00+07:00',
    });
  }
  syncAllRequestSla();
  SCOPE = prevScope;
}
function timesheet(params) {
  const now = vnNow(); const y = Number(params.get('year')) || now.getUTCFullYear(); const m = Number(params.get('month')) || now.getUTCMonth() + 1;
  const period = periodKey(y, m);
  const closure = getClosureState(y, m);
  const saved = timesheetClosures.get(period);
  const data = closure.locked && saved?.snapshot
    ? saved.snapshot.filter((r) => inScope(r))
    : computeTimesheetRows(y, m, activeEmployees());
  const adjustments = attendanceAdjustments.filter((a) => (a.source_period === period || a.apply_to_period === period) && inScope(a));
  return { data, year: y, month: m, total: data.length, closure, adjustments, settings: attendanceSettings };
}
function buildNotifications() {
  syncAllRequestSla();
  const role = SCOPE?.role || 'admin';
  const items = [];
  // 1. Nhắc đơn quá hạn / sắp quá hạn cho Người duyệt & HR
  if (role !== 'staff') {
    const overdueReqs = leaveRequests.filter((l) => !l.is_delete && l.status === 'pending' && l.sla_status === 'overdue' && inScope(l));
    for (const r of overdueReqs) {
      items.push({
        id: `notif-ovd-req-${r.id}`,
        level: 'danger',
        type: 'request_overdue',
        title: `Đơn quá hạn duyệt · ${r.employee_name}`,
        message: `Đơn ${r.request_type === 'business_trip' ? 'công tác' : r.request_type === 'leave' ? 'nghỉ phép' : 'đi muộn/về sớm'} (${r.start_date}) đã quá hạn duyệt trước chốt công. Đơn vẫn giữ trạng thái Chờ duyệt.`,
        at: r.last_reminded_at || r.approval_deadline_at,
        link: '/can-xu-ly',
      });
    }
    const dueSoonCount = leaveRequests.filter((l) => !l.is_delete && l.status === 'pending' && l.sla_status === 'due_soon' && inScope(l)).length;
    if (dueSoonCount > 0) {
      items.push({
        id: 'notif-duesoon-dec',
        level: 'warning',
        type: 'request_due_soon',
        title: `${dueSoonCount} đơn sắp quá hạn duyệt tháng 12`,
        message: `Hạn duyệt trước chốt công: ${periodDeadlines('2026-12').approvalDeadlineIso.slice(0, 16).replace('T', ' ')}.`,
        at: toVnIso(DEMO_NOW),
        link: '/can-xu-ly',
      });
    }
  }
  // 2. Cảnh báo quá hạn chốt công cho HR & Giám đốc (và Quản trị hệ thống)
  if (role === 'hr' || role === 'leader' || role === 'admin') {
    const nov = getClosureState(2026, 11);
    if (nov.status === 'overdue') {
      items.push({
        id: 'notif-close-ovd-2026-11',
        level: 'danger',
        type: 'timesheet_close_overdue',
        title: 'Quá hạn chốt công tháng 11/2026',
        message: `Kỳ công tháng 11/2026 đã quá hạn chốt (${nov.close_deadline_at.slice(0, 16).replace('T', ' ')}). Thông báo tới HR và Ban Giám đốc.`,
        at: nov.close_deadline_at,
        link: '/cham-cong?tab=timesheet',
      });
    }
  }
  // 2b. Thông báo cá nhân cho CBNV (đơn của mình đang chờ duyệt / báo cáo tuần)
  if (role === 'staff' && SCOPE?.me) {
    const myPending = leaveRequests.filter((l) => !l.is_delete && l.user_code === SCOPE.me && l.status === 'pending');
    for (const r of myPending) {
      items.push({
        id: `notif-staff-req-${r.id}`,
        level: r.sla_status === 'overdue' ? 'danger' : 'warning',
        type: 'my_request_status',
        title: `Đơn ${r.request_type === 'business_trip' ? 'công tác' : 'nghỉ phép'} (${r.start_date}) đang chờ duyệt`,
        message: r.sla_status === 'overdue'
          ? 'Đơn đã quá hạn duyệt trước kỳ chốt công — hệ thống đã nhắc Người duyệt & HR; ngày này không tính nghỉ không phép.'
          : `Đang chờ người duyệt xác nhận trước ${r.approval_deadline_at.slice(0, 16).replace('T', ' ')}.`,
        at: r.last_reminded_at || r.created_at,
        link: r.request_type === 'business_trip' ? '/don-cong-tac' : '/don-nghi-phep',
      });
    }
    items.push({
      id: 'notif-staff-weekly',
      level: 'warning',
      type: 'weekly_report',
      title: 'Báo cáo tuần 2026-W52 đã gửi tới Trưởng phòng',
      message: 'Bạn có thể xem lại hoặc cập nhật nội dung báo cáo tuần tại mục Báo cáo tuần.',
      at: '2026-12-18T16:20:00+07:00',
      link: '/bao-cao-tuan',
    });
  }
  // 3. Thông báo phát sinh trong phiên (nhắc duyệt thủ công, chốt công...)
  for (const n of customNotifications) {
    if (!n.roles || n.roles.includes(role)) items.unshift(n);
  }
  return items;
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
function statistics(params = new URLSearchParams()) {
  const depFilter = params.get('dep_code') || '';
  const userFilter = params.get('user_code') || '';
  const allScopedEmps = activeEmployees();
  const emps = allScopedEmps.filter((e) => (!depFilter || e.dep_code === depFilter) && (!userFilter || e.code === userFilter));
  const summarizeFor = (days) => {
    const s = { total_employees: emps.length, present: 0, ontime: 0, late: 0, early: 0, late_and_early: 0, off_hours: 0, absent: 0, leave: 0, business_trip: 0, pending_hold: 0, total_hours: 0 };
    for (const d of days) {
      for (const e of emps) {
        const r = dayRecord(e, d);
        if (!r || r.status === 'weekoff' || r.status === 'holiday') continue;
        if (r.check_in !== '-') {
          s.present++;
          if (r.status in s) s[r.status]++;
          if (r._in != null && r._out != null) s.total_hours += Math.max(0, (r._out - r._in - 3600) / 3600);
        } else if (r.status === 'absent') s.absent++;
        else if (r.status === 'leave' || r.status === 'business_trip') s[r.status]++;
        else if (r.status === 'pending_request' || r.status === 'suspended_pending') s.pending_hold++;
      }
    }
    s.total_hours = Math.round(s.total_hours * 10) / 10;
    return s;
  };
  const workDaysAll = Object.keys(DAILY).sort((a, b) => Number(a) - Number(b));
  const t = summarizeFor([todayStr()]);
  const m = summarizeFor(workDaysAll.map((dd) => dec(dd)));
  const workDays = workDaysAll.slice(-12); // 12 ngày làm việc gần nhất theo thứ tự thời gian
  const daily_series = workDays.map((dd) => {
    const day = dec(dd);
    const s = summarizeFor([day]);
    return {
      key: day,
      label: `${dd}/12`,
      present: s.present,
      ontime: s.ontime,
      late: s.late + s.late_and_early,
      early: s.early,
      leave: s.leave,
      business_trip: s.business_trip,
      pending_hold: s.pending_hold || 0,
      absent: s.absent,
      hours: s.total_hours,
      total: s.total_employees,
      rate: s.total_employees ? Math.round((s.present / s.total_employees) * 1000) / 10 : 0,
    };
  });
  // Tổng hợp theo phòng ban trong phạm vi được cấp
  const deptMap = new Map();
  for (const e of emps) {
    if (!deptMap.has(e.dep_code)) {
      deptMap.set(e.dep_code, { code: e.dep_code, name: e.department_name, total: 0, present: 0, ontime: 0, late: 0, early: 0, leave: 0, business_trip: 0, pending_hold: 0, absent: 0 });
    }
    const row = deptMap.get(e.dep_code);
    row.total++;
    const rec = dayRecord(e, todayStr());
    if (!rec) continue;
    if (rec.check_in !== '-') {
      row.present++;
      if (rec.status === 'ontime') row.ontime++;
      else if (rec.status === 'late' || rec.status === 'late_and_early') row.late++;
      else if (rec.status === 'early') row.early++;
    } else if (rec.status === 'leave') row.leave++;
    else if (rec.status === 'business_trip') row.business_trip++;
    else if (rec.status === 'pending_request' || rec.status === 'suspended_pending') row.pending_hold++;
    else if (rec.status === 'absent') row.absent++;
  }
  const by_department = [...deptMap.values()]
    .map((d) => ({ ...d, away: d.leave + d.business_trip + d.pending_hold + d.absent, rate: d.total ? Math.round((d.present / d.total) * 1000) / 10 : 0 }))
    .sort((a, b) => b.total - a.total);
  const selectedEmp = userFilter ? emps[0] || null : null;
  return {
    total_employees: t.total_employees,
    face_registered: emps.filter((e) => e.face_registered).length,
    attendance_count_this_month: m.present,
    late_percent: m.present ? Math.round(((m.late + m.late_and_early) / m.present) * 1000) / 10 : 0,
    ontime_percent: m.present ? Math.round((m.ontime / m.present) * 1000) / 10 : 0,
    selected_employee: selectedEmp ? { code: selectedEmp.code, full_name: selectedEmp.full_name, dep_code: selectedEmp.dep_code, department_name: selectedEmp.department_name, position: selectedEmp.position } : null,
    scoped_departments: [...new Map(allScopedEmps.map((e) => [e.dep_code, { code: e.dep_code, name: e.department_name }])).values()],
    scoped_employees: allScopedEmps
      .filter((e) => !depFilter || e.dep_code === depFilter)
      .map((e) => ({ code: e.code, full_name: e.full_name, dep_code: e.dep_code, department_name: e.department_name, position: e.position })),
    today: {
      present_total: t.present, ontime: t.ontime, late: t.late + t.late_and_early, early: t.early,
      off_hours: t.off_hours, leave: t.leave, business_trip: t.business_trip, pending_hold: t.pending_hold || 0, absent: t.absent,
      total: t.total_employees,
    },
    month: {
      present_total: m.present, ontime: m.ontime, late: m.late + m.late_and_early, early: m.early,
      off_hours: m.off_hours, leave: m.leave, business_trip: m.business_trip, pending_hold: m.pending_hold || 0, absent: m.absent,
      total: m.present + m.leave + m.business_trip + (m.pending_hold || 0) + m.absent,
      work_days: workDaysAll.length,
    },
    daily_series,
    by_department,
    total_visitors: 0, visitors_today: 0, visitors_in_building: 0, visitors_checked_out_today: 0,
  };
}
function employeeMonthlyStats(params) {
  const code = params.get('user_code') || params.get('employee_code') || '';
  const emp = employees.find((e) => !e.is_delete && e.code === code);
  if (!emp || !inScope(emp)) return { success: false, message: 'Không tìm thấy nhân viên hoặc ngoài phạm vi phòng ban được cấp' };
  const now = vnNow();
  const y = Number(params.get('year')) || now.getUTCFullYear();
  const m = Number(params.get('month')) || now.getUTCMonth() + 1;
  const period = periodKey(y, m);
  const n = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const first = `${period}-01`;
  const last = `${period}-${pad(n)}`;
  const closure = getClosureState(y, m);
  const saved = timesheetClosures.get(period);
  const daily_records = [];
  for (let i = 1; i <= n; i++) {
    const day = `${period}-${pad(i)}`;
    const rec = dayRecord(emp, day);
    if (rec) daily_records.push(strip(rec));
  }
  const snapRow = closure.locked && saved?.snapshot ? saved.snapshot.find((r) => r.user_code === emp.code) : null;
  const summaryRow = snapRow || computeTimesheetRows(y, m, [emp])[0];
  syncAllRequestSla();
  const requests = leaveRequests
    .filter((l) => !l.is_delete && l.user_code === emp.code && l.start_date <= last && (l.end_date || l.start_date) >= first)
    .sort((a, b) => (b.start_date || '').localeCompare(a.start_date || ''));
  const adjustments = attendanceAdjustments.filter((a) => a.user_code === emp.code && (a.source_period === period || a.apply_to_period === period));
  return {
    success: true,
    employee: {
      code: emp.code, full_name: emp.full_name, dep_code: emp.dep_code,
      department_name: emp.department_name, position: emp.position, email: emp.email, phone_number: emp.phone_number,
    },
    year: y, month: m, period,
    closure,
    summary: summaryRow,
    daily_records,
    requests,
    adjustments,
  };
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
  const seedMember = (week, name, tasks, issues = [], nextPlans = [], proposals = '', evaluation = '', submittedAt = '2026-12-18T16:20:00+07:00', timeLabel = '16:20 18/12') => {
    const e = byName(name); if (!e) return;
    memberWeeklyReports.set(`${week}|${e.code}`, {
      week, user_code: e.code, full_name: e.full_name, dep_code: e.dep_code, department_name: e.department_name,
      status: 'submitted', submitted_at: submittedAt,
      tasks: tasks.map((t, i) => ({ id: i + 1, title: t[0], done: t[1] })),
      issues: issues.map((text, i) => ({ id: i + 1, text })),
      nextPlans: nextPlans.map((text, i) => ({ id: i + 1, text })),
      proposals, evaluation,
      history: [
        { at: timeLabel, action: 'Đã gửi báo cáo tới Trưởng phòng' },
        { at: timeLabel.replace(/^\d{2}:\d{2}/, '14:10'), action: 'Lưu nháp báo cáo tuần' },
      ],
    });
  };
  const seedDept = (week, code, leadName, submittedCount, summary, issues, nextPlans, proposals, evaluation, pushedAt = '2026-12-19T14:30:00+07:00') => {
    const dep = depOf(code); if (!dep) return;
    deptWeeklyReports.set(`${week}|${code}`, {
      week, dep_code: code, dep_name: dep.name, lead_name: leadName,
      status: 'submitted', pushed_at: pushedAt, submitted_members_seed: submittedCount,
      summary,
      issues: issues.map((text, i) => ({ id: i + 1, text })),
      nextPlans: nextPlans.map((text, i) => ({ id: i + 1, text })),
      proposals, evaluation,
    });
  };

  // ==================== TUẦN 2026-W52 (Tuần hiện tại) ====================
  const W = '2026-W52';
  // Phòng Kinh doanh (KD) — 7 thành viên đã nộp lên Trưởng phòng Phan Hữu Tài
  seedMember(W, 'Huỳnh Gia Huy',
    [['Chăm sóc 12 khách hàng doanh nghiệp tại Bình Dương', true], ['Gửi báo giá gói AI Camera cho 3 nhà máy mới', true], ['Chốt hợp đồng bảo trì quý 1/2027', false]],
    ['Khách hàng cần thêm bản demo tốc độ nhận diện ban đêm tại khu vực thiếu sáng'],
    ['Ký biên bản nghiệm thu 2 dự án Bình Dương', 'Gặp khách hàng khu công nghiệp VSIP II'],
    'Đề xuất bộ phận Kỹ thuật hỗ trợ 1 bộ demo lưu động cho lịch gặp khách hàng tuần tới.',
    'Hoàn thành 90% mục tiêu tuần, tiến độ chốt hợp đồng tích cực.', '2026-12-18T15:45:00+07:00', '15:45 18/12');
  seedMember(W, 'Lý Thu Ngân',
    [['Cập nhật CRM 45 đầu mối khách hàng tháng 12', true], ['Hỗ trợ đối soát công nợ khách hàng khu vực phía Nam', true], ['Gửi thư mời hội thảo sản phẩm tháng 01/2027', true]],
    ['Một số đầu mối doanh nghiệp chưa phản hồi lịch hẹn do giai đoạn chốt năm'],
    ['Chuẩn bị kịch bản hội thảo sản phẩm tháng 01', 'Theo dõi phản hồi báo giá nhóm khách hàng khu công nghiệp'],
    'Bổ sung thêm brochure bản in cho gói giải pháp Smart Face & Chấm công.',
    'Hoàn thành 100% đầu việc được giao đúng hạn.', '2026-12-18T16:05:00+07:00', '16:05 18/12');
  seedMember(W, 'Trần Thu Hà',
    [['Hoàn thiện hồ sơ thầu gói Smart Face HCM', true], ['Bàn giao tài liệu giới thiệu ATIN Time v2 cho đối tác', true], ['Phối hợp kiểm tra điều khoản bảo hành với phòng Kế toán', true]],
    ['Cần bổ sung chứng nhận năng lực thiết bị trước ngày nộp thầu 24/12'],
    ['Theo dõi kết quả mở thầu tuần sau', 'Hoàn thiện phụ lục hợp đồng khách hàng Cần Thơ'],
    'Đề nghị phòng Kỹ thuật gửi sớm bản thông số kỹ thuật chuẩn hóa của máy FaceID.',
    'Đạt 100% kế hoạch tuần, hồ sơ thầu đã sẵn sàng nộp.', '2026-12-18T16:15:00+07:00', '16:15 18/12');
  seedMember(W, 'Nguyễn Đức Phúc',
    [['Khảo sát nhu cầu triển khai chấm công khuôn mặt tại 2 doanh nghiệp Hà Nội', true], ['Lập phương án giá gói 500 nhân sự cho khách hàng khối logistics', true], ['Báo cáo tiến độ doanh số quý IV/2026', false]],
    ['Lịch bay công tác dày nên cần thêm thời gian đối chiếu chi phí triển khai ngoại tỉnh'],
    ['Chốt hợp đồng với khách hàng Hà Nội', 'Tổng hợp doanh số tháng 12'],
    'Kiến nghị áp dụng chính sách chiết khấu bảo trì năm đầu cho hợp đồng trên 5 thiết bị.',
    'Đạt 85% kế hoạch, dự kiến hoàn tất hợp đồng lớn trong tuần sau.', '2026-12-18T16:30:00+07:00', '16:30 18/12');
  seedMember(W, 'Trần Văn Dũng',
    [['Liên hệ chăm sóc 20 khách hàng cũ gia hạn gói bảo trì năm 2027', true], ['Hỗ trợ demo trực tuyến hệ thống HRM cho 2 đối tác mới', true]],
    ['3 khách hàng đang chờ phê duyệt ngân sách đầu năm mới ký gia hạn'],
    ['Theo sát 5 hợp đồng gia hạn bảo trì cuối năm', 'Cập nhật danh sách khách hàng tiềm năng quý I/2027'],
    'Cần tài liệu so sánh tính năng gói mới để gửi nhóm khách hàng nâng cấp.',
    'Đạt 90% mục tiêu chăm sóc khách hàng.', '2026-12-18T16:40:00+07:00', '16:40 18/12');
  seedMember(W, 'Đặng Đức Phúc',
    [['Theo dõi tiến độ giao hàng thiết bị cho dự án Đồng Nai', true], ['Phối hợp hỗ trợ khách hàng nghiệm thu hệ thống cổng vào', true]],
    [],
    ['Hoàn tất biên bản bàn giao dự án Đồng Nai', 'Lập kế hoạch kinh doanh tháng 01/2027'],
    'Không có đề xuất phát sinh.',
    'Hoàn thành đúng tiến độ cam kết với khách hàng.', '2026-12-18T16:50:00+07:00', '16:50 18/12');
  seedMember(W, 'Phan Hữu Tài',
    [['Điều phối 4 dự án trọng điểm tại Hà Nội, Bình Dương, Đà Nẵng', true], ['Rà soát chỉ tiêu doanh số quý IV toàn phòng Kinh doanh', true], ['Họp nghiệm thu tiến độ với đối tác chiến lược', true]],
    ['Một số hồ sơ thầu cần phối hợp chặt với Kỹ thuật & Kế toán trong tuần chốt năm'],
    ['Tổng hợp báo cáo kết quả kinh doanh năm 2026', 'Trình kế hoạch chỉ tiêu quý I/2027 lên Ban Giám đốc'],
    'Đề xuất phê duyệt sớm chính sách thưởng doanh số quý IV.',
    'Toàn phòng bám sát mục tiêu doanh số quý IV (đạt 94%).', '2026-12-18T17:00:00+07:00', '17:00 18/12');

  // Phòng Hành chính - Nhân sự (HCNS) — 6 thành viên đã nộp lên Trưởng phòng Ngô Mỹ Trang
  seedMember(W, 'Nguyễn Ngọc Linh',
    [['Hoàn tất đối soát chấm công tuần 51 toàn khối văn phòng', true], ['Phỏng vấn 4 ứng viên Kỹ sư AI và tổng hợp đánh giá', true], ['Cập nhật hồ sơ phép năm 2026 cho 68 nhân sự', false]],
    ['Một số nhân sự mới chưa hoàn thiện ảnh đăng ký FaceID nên cần đối chiếu thủ công'],
    ['Tổng hợp bảng công tháng 12 trước kỳ chốt công', 'Gửi thông báo nhắc duyệt đơn tồn đọng tới các Trưởng phòng'],
    'Đề xuất thiết lập nhắc nhở tự động cho người duyệt trước hạn chốt công 48 giờ.',
    'Hoàn thành 90% kế hoạch tuần, đảm bảo dữ liệu chấm công chính xác.', '2026-12-18T16:20:00+07:00', '16:20 18/12');
  seedMember(W, 'Phạm Thanh Yến',
    [['Hoàn thiện thủ tục tiếp nhận 2 nhân sự mới phòng CNTT', true], ['Rà soát hợp đồng thử việc hết hạn trong tháng 12', true], ['Cập nhật danh sách bảo hiểm xã hội tháng 12', true]],
    ['1 ứng viên cần gia hạn thời gian bổ sung hồ sơ gốc đến đầu tuần sau'],
    ['Tổ chức buổi định hướng hội nhập cho nhân sự mới', 'Chuẩn bị hồ sơ gia hạn hợp đồng lao động tháng 01/2027'],
    'Bổ sung checklist bàn giao thiết bị chuẩn hóa giữa HCNS và CNTT.',
    'Hoàn thành 100% đầu việc nhân sự trong tuần.', '2026-12-18T15:50:00+07:00', '15:50 18/12');
  seedMember(W, 'Đỗ Thu Nhung',
    [['Kiểm tra văn phòng phẩm, trang thiết bị phòng họp tầng 2', true], ['Điều phối đặt vé công tác & lưu trú cho 4 chuyến công tác tuần này', true], ['Tổng hợp chi phí vận hành văn phòng tháng 12', true]],
    ['Lịch công tác đột xuất cuối tuần làm chi phí vé máy bay tăng cao'],
    ['Chốt danh sách đặt lịch phòng họp tổng kết cuối năm', 'Thanh toán chứng từ hành chính tháng 12 với phòng Kế toán'],
    'Khuyến nghị các bộ phận gửi đơn công tác trước tối thiểu 2 ngày làm việc.',
    'Đảm bảo công tác hậu cần thông suốt 100%.', '2026-12-18T16:10:00+07:00', '16:10 18/12');
  seedMember(W, 'Võ Mỹ Giang',
    [['Đối soát dữ liệu nghỉ phép, công tác và đơn đi muộn/về sớm tuần 51', true], ['Hỗ trợ giải đáp chính sách phép năm cho CBNV các phòng', true]],
    ['Còn 2 đơn bổ sung từ kỳ trước đang chờ quản lý bộ phận phê duyệt'],
    ['Phối hợp Kế toán chuẩn bị dữ liệu tính lương tháng 12', 'Lưu trữ hồ sơ điều chỉnh công sau chốt'],
    'Đề xuất bổ sung quy trình bản ghi điều chỉnh công cho đơn duyệt sau chốt công.',
    'Hoàn thành 95% kế hoạch C&B tuần.', '2026-12-18T16:25:00+07:00', '16:25 18/12');
  seedMember(W, 'Đỗ Gia Bình',
    [['Tham gia ngày hội tuyển dụng kỹ thuật tại Đồng Nai', true], ['Sàng lọc 35 hồ sơ ứng viên vị trí Kỹ sư triển khai & CSKH', true]],
    ['Nguồn ứng viên kỹ sư có kinh nghiệm AI Camera tại khu vực tỉnh còn khan hiếm'],
    ['Sắp xếp lịch phỏng vấn vòng 2 cho 6 ứng viên đạt yêu cầu', 'Tổng hợp báo cáo tuyển dụng quý IV'],
    'Đề xuất mở rộng kênh tuyển dụng liên kết các trường cao đẳng/đại học kỹ thuật.',
    'Đạt 100% chỉ tiêu hồ sơ sàng lọc tuần.', '2026-12-18T16:35:00+07:00', '16:35 18/12');
  seedMember(W, 'Ngô Mỹ Trang',
    [['Rà soát quy trình phê duyệt đơn từ & chốt công chuẩn hóa toàn công ty', true], ['Phê duyệt kế hoạch tuyển dụng quý I/2027 các khối', true], ['Họp đánh giá nhân sự định kỳ cuối năm', true]],
    ['Cần đồng bộ quy định xử lý đơn quá hạn và chốt công có ngoại lệ trước kỳ lương tháng 12'],
    ['Thực hiện chốt công tháng 12 và xử lý các ngoại lệ còn tồn', 'Trình Ban Giám đốc báo cáo tổng kết nhân sự năm 2026'],
    'Đề nghị Ban Giám đốc phê duyệt áp dụng quy trình hạn duyệt trước ngày chốt công từ tháng 12.',
    'Toàn phòng HCNS hoàn thành tốt tiến độ tuần 52.', '2026-12-18T16:55:00+07:00', '16:55 18/12');

  // Ban Giám đốc — báo cáo cá nhân của Giám đốc Nguyễn Văn Hùng
  seedMember(W, 'Nguyễn Văn Hùng',
    [['Rà soát báo cáo tiến độ các phòng ban tuần 52', true], ['Phê duyệt quy trình quản lý đơn từ, hạn duyệt & chốt công HRM', true], ['Làm việc với đối tác chiến lược về kế hoạch triển khai năm 2027', true]],
    ['Cần đẩy nhanh tiến độ xử lý các đơn tồn đọng trước kỳ chốt công cuối năm'],
    ['Chủ trì cuộc họp tổng kết năm 2026 toàn công ty', 'Phê duyệt ngân sách & kế hoạch nhân sự quý I/2027'],
    'Các Trưởng phòng đảm bảo nộp báo cáo phòng ban đúng hạn trước 17:00 Thứ 6 hằng tuần.',
    'Tiến độ vận hành chung toàn công ty ổn định, đạt 95% kế hoạch.', '2026-12-19T10:30:00+07:00', '10:30 19/12');

  // Phòng ban đã tổng hợp & gửi Giám đốc tuần 2026-W52
  seedDept(W, 'CNTT', 'Đỗ Bảo Anh', 11,
    '• Hoàn tất nâng cấp mô-đun chấm công FaceID & tối ưu độ trễ nhận diện dưới 300ms.\n• Triển khai bản cập nhật hệ thống HRM v2.0.6 lên môi trường sản xuất.\n• Xử lý xong 100% ticket lỗi ưu tiên cao từ khối Vận hành.',
    ['Tải GPU giờ cao điểm 08:00–08:30 tăng 25% khi đồng bộ thêm 2 máy FaceID mới'],
    ['Tối ưu batch inference cho cụm camera cổng chính', 'Hoàn thiện báo cáo tổng kết kỹ thuật năm 2026'],
    'Đề xuất bổ sung thêm 1 node dự phòng cho cụm nhận diện khuôn mặt.',
    'Tiến độ toàn phòng đạt 95% kế hoạch tuần.');
  seedDept(W, 'KTH', 'Bùi Văn Sơn', 9,
    '• Lắp đặt & cấu hình hoàn thiện 4 camera AI tại chi nhánh Đà Nẵng.\n• Bảo trì định kỳ toàn bộ thiết bị cổng chính và kiểm tra tín hiệu Hầm xe B1.',
    ['Camera Hầm xe B1 suy hao nguồn PoE cần thay switch trong đầu tuần tới'],
    ['Thay switch PoE khu vực Hầm xe B1', 'Nghiệm thu hạ tầng chi nhánh Đà Nẵng'],
    'Phê duyệt dự trù vật tư switch PoE dự phòng.',
    'Đảm bảo SLA vận hành thiết bị đạt 98%.');
  seedDept(W, 'KT', 'Dương Khánh Vy', 7,
    '• Hoàn tất đối chiếu công nợ phải thu quý IV đạt 88%.\n• Lập dự thảo quyết toán thuế năm 2026 và chốt sổ tạm ứng tháng 12.',
    ['Một số hóa đơn công tác tháng 12 chưa nộp chứng từ gốc'],
    ['Hoàn tất bảng lương & thưởng tháng 12', 'Khóa sổ kế toán năm tài chính 2026'],
    'Nhắc các bộ phận hoàn thiện chứng từ thanh toán trước ngày 24/12.',
    'Đúng tiến độ quyết toán cuối năm.');
  seedDept(W, 'VH', 'Hồ Thanh Long', 7,
    '• Đảm bảo vận hành ổn định 100% ca trực kiểm soát ra vào cổng chính và kho Long An.\n• Hoàn tất kiểm kê định kỳ thiết bị tuần 52 và lập nhật ký sự cố nguồn Hầm xe B1.',
    ['Một số ca trực sáng đầu tuần có lượt xe ra vào tăng cao giờ 07:45–08:15'],
    ['Phối hợp phòng Kỹ thuật thay thế switch PoE Hầm xe B1', 'Hoàn thiện lịch trực lễ Tết Dương lịch 2027'],
    'Đề xuất bổ sung 1 biển hướng dẫn làn chấm công FaceID tại sảnh tầng 1.',
    'Đảm bảo an toàn vận hành 100%, không xảy ra sự cố gián đoạn.');

  // ==================== TUẦN 2026-W51 (Tuần trước — đầy đủ để kiểm tra chuyển tuần) ====================
  const W51 = '2026-W51';
  seedMember(W51, 'Nguyễn Ngọc Linh',
    [['Tổng hợp chấm công tuần 50 và gửi nhắc bổ sung đơn nghỉ phép', true], ['Đăng tuyển 3 vị trí Kỹ sư AI & Triển khai trên 4 kênh tuyển dụng', true]],
    [], ['Đối soát chấm công tuần 51', 'Phỏng vấn vòng 1 nhóm ứng viên Kỹ sư AI'],
    'Không có đề xuất.', 'Hoàn thành 100% kế hoạch tuần 51.', '2026-12-11T16:15:00+07:00', '16:15 11/12');
  seedMember(W51, 'Huỳnh Gia Huy',
    [['Khảo sát 4 nhà máy tại Bình Dương và lập dự toán sơ bộ', true], ['Bàn giao hợp đồng bảo trì khu công nghiệp Sóng Thần', true]],
    [], ['Gửi báo giá chi tiết cho 3 nhà máy mới'], '', 'Hoàn thành đúng tiến độ.', '2026-12-11T16:00:00+07:00', '16:00 11/12');
  seedMember(W51, 'Phan Hữu Tài',
    [['Chốt chỉ tiêu doanh số tháng 12 cho toàn phòng Kinh doanh', true], ['Gặp gỡ 3 khách hàng doanh nghiệp trọng điểm', true]],
    [], ['Điều phối 4 dự án trọng điểm tuần 52'], '', 'Đạt 96% kế hoạch tuần 51.', '2026-12-11T16:45:00+07:00', '16:45 11/12');
  seedMember(W51, 'Ngô Mỹ Trang',
    [['Hoàn tất rà soát quỹ phép năm 2026 toàn công ty', true], ['Phối hợp Kế toán đối soát bảng lương tháng 11', true]],
    [], ['Hoàn thiện quy trình chốt công & ngoại lệ tháng 12'], '', 'Đạt 100% kế hoạch tuần 51.', '2026-12-11T16:50:00+07:00', '16:50 11/12');
  seedDept(W51, 'HCNS', 'Ngô Mỹ Trang', 7,
    '• Hoàn tất đối soát chấm công tuần 50 và cập nhật quỹ phép năm cho 68 nhân sự.\n• Tiếp nhận 2 nhân sự mới khối kỹ thuật và triển khai tuyển dụng quý I/2027.',
    [], ['Chuẩn hóa quy trình chốt công & bản ghi điều chỉnh công'], '', 'Hoàn thành 100% kế hoạch tuần 51.', '2026-12-12T15:00:00+07:00');
  seedDept(W51, 'KD', 'Phan Hữu Tài', 13,
    '• Ký mới 2 hợp đồng triển khai camera AI và hoàn tất khảo sát 4 nhà máy Bình Dương.\n• Doanh số lũy kế đạt 88% kế hoạch quý IV.',
    ['Cần đẩy nhanh tiến độ hồ sơ thầu dự án HCM'], ['Hoàn thiện hồ sơ thầu gói Smart Face HCM'], '', 'Tiến độ doanh số tốt.', '2026-12-12T15:20:00+07:00');
  seedDept(W51, 'CNTT', 'Đỗ Bảo Anh', 12,
    '• Hoàn tất kiểm thử phiên bản HRM v2.0.6 trên staging và tối ưu truy vấn lịch sử nhận diện.',
    [], ['Triển khai bản cập nhật HRM v2.0.6 lên production'], '', 'Đạt 100% kế hoạch sprint.', '2026-12-12T14:40:00+07:00');
  seedDept(W51, 'KTH', 'Bùi Văn Sơn', 10,
    '• Hoàn thiện lắp đặt 2 máy FaceID mới tại sảnh tầng 1 và kiểm tra đồng bộ dữ liệu.',
    [], ['Triển khai 4 camera AI tại chi nhánh Đà Nẵng'], '', 'Hoàn thành đúng lịch hẹn.', '2026-12-12T14:50:00+07:00');
  seedDept(W51, 'KT', 'Dương Khánh Vy', 8,
    '• Chi trả lương tháng 11 đúng hạn và tổng hợp công nợ đầu tháng 12.',
    [], ['Đối chiếu công nợ quý IV và dự thảo quyết toán thuế'], '', 'Đúng tiến độ kế toán.', '2026-12-12T15:10:00+07:00');
  seedDept(W51, 'VH', 'Hồ Thanh Long', 8,
    '• Vận hành ổn định 100% ca trực, hoàn tất kiểm kê kho thiết bị tuần 51.',
    [], ['Rà soát thiết bị khu vực Hầm xe B1'], '', 'Ổn định, an toàn.', '2026-12-12T15:05:00+07:00');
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
  if (method === 'GET' && /^\/api\/v1\/notifications\/count\/?$/.test(p)) { const items = buildNotifications(); return { count: items.length, unread: items.length }; }
  if (method === 'GET' && /^\/api\/v1\/notifications\/?$/.test(p)) { const items = buildNotifications(); return { data: items, items, total: items.length, unread: items.length }; }
  if (method === 'GET' && p === '/api/v1/user-management/organizations') return { items: [organization], total: 1, page: 1, page_size: 100 };
  if (method === 'GET' && (p === `/api/v1/user-management/organizations/${ORG}` || p === `/api/v1/organizations/${ORG}`)) return { data: organization, ...organization };
  if (!sub) return undefined;
  if (method === 'GET') {
    if (sub === 'attendance') return attendance(params);
    if (sub === 'attendance/summary') return summary(params);
    if (sub === 'attendance/timesheet') return timesheet(params);
    if (sub === 'attendance/employee-monthly') return employeeMonthlyStats(params);
    if (sub === 'attendance/timesheet/closures') {
      const list = [getClosureState(2026, 12), getClosureState(2026, 11), getClosureState(2026, 10)];
      return { data: list, total: list.length };
    }
    if (sub === 'attendance/config') return { cameras: cameras.map((c) => ({ camera_id: c.id, camera_code: c.code, camera_name: c.name, status: c.status, face_module_enabled: c.face_module_enabled, role: 'BOTH', enabled: c.face_module_enabled })), enabled_camera_count: 3, settings: attendanceSettings, audit_logs: configAuditLogs };
    if (sub === 'attendance/adjustments') {
      const period = params.get('period');
      const rows = attendanceAdjustments.filter((a) => inScope(a) && (!period || a.source_period === period || a.apply_to_period === period));
      return { data: rows, total: rows.length };
    }
    if (sub === 'statistics') return statistics(params);
    if (sub === 'devices') return { data: [...cameras, ...faceDevices], cameras, faceid_devices: faceDevices, counts: { cameras: cameras.length, faceid_devices: faceDevices.length } };
    if (sub === 'visitors') {
      const vis = [
        ['VIS-001', 'Nguyễn Minh Tuấn', 'Công ty TNHH Tân Phát', 'Họp triển khai AI Camera', 'Phan Hữu Tài', 'Kinh doanh', '2026-12-19T08:30:00+07:00', '2026-12-19T10:15:00+07:00', 'CHECKED_OUT'],
        ['VIS-002', 'Lê Thị Hồng Nhung', 'Đối tác Phần mềm Sao Việt', 'Nghiệm thu tích hợp HRM', 'Đỗ Bảo Anh', 'Công nghệ thông tin', '2026-12-19T09:10:00+07:00', '2026-12-19T11:40:00+07:00', 'CHECKED_OUT'],
        ['VIS-003', 'Trần Quang Huy', 'Ứng viên Kỹ sư AI', 'Phỏng vấn chuyên môn vòng 2', 'Ngô Mỹ Trang', 'Hành chính - Nhân sự', '2026-12-19T09:45:00+07:00', '2026-12-19T11:05:00+07:00', 'CHECKED_OUT'],
        ['VIS-004', 'Phạm Đức Mạnh', 'KCN VSIP Bình Dương', 'Demo hệ thống FaceID', 'Huỳnh Gia Huy', 'Kinh doanh', '2026-12-19T13:30:00+07:00', '2026-12-19T15:10:00+07:00', 'CHECKED_OUT'],
        ['VIS-005', 'Võ Thị Kim Liên', 'Ngân hàng TMCP Á Châu', 'Đối chiếu hồ sơ thanh toán', 'Dương Khánh Vy', 'Kế toán', '2026-12-19T14:00:00+07:00', '2026-12-19T15:25:00+07:00', 'CHECKED_OUT'],
        ['VIS-006', 'Hoàng Anh Đức', 'Nhà cung cấp Thiết bị Hikvision', 'Bàn giao lô camera AI', 'Bùi Văn Sơn', 'Kỹ thuật', '2026-12-19T14:40:00+07:00', null, 'IN_BUILDING'],
        ['VIS-007', 'Đặng Thị Mai Anh', 'Ứng viên Chuyên viên C&B', 'Phỏng vấn nhân sự', 'Nguyễn Ngọc Linh', 'Hành chính - Nhân sự', '2026-12-19T15:15:00+07:00', null, 'IN_BUILDING'],
        ['VIS-008', 'Bùi Tiến Dũng', 'Đối tác Logistics Miền Nam', 'Khảo sát gói chấm công', 'Nguyễn Đức Phúc', 'Kinh doanh', '2026-12-19T15:35:00+07:00', null, 'IN_BUILDING'],
      ].map(([code, full_name, company, purpose, host_name, department_name, check_in, check_out, status], idx) => ({
        id: idx + 1, code, full_name, name: full_name, company, purpose, host_name, department_name,
        check_in, check_out, status, camera_name: cameras[0].name,
        snapshot_url: apiPath(`/api/v1/snapshot/image?object_key=mock%2Favatar%2F${code}`),
      }));
      return { items: vis, data: vis, total: vis.length, limit: 20, offset: 0, server_time: toVnIso(DEMO_NOW), summary: { total_today: vis.length, in_building: 3, checked_out_today: 5 } };
    }
    if (sub === 'departments' || sub === 'work-shifts') return listResponse(collections[sub], new URLSearchParams()).data;
    if (sub === 'holidays') { const y = params.get('year'); return { data: holidays.filter((h) => !h.is_delete && (!y || h.holiday_date.startsWith(y))) }; }
    if (sub === 'approvers') { const me = SCOPE?.self && hrmEmployee(SCOPE.self); const data = approverCandidates(me || null); return { data, leaders: APPROVERS.map((a) => a.id).filter((id) => data.some((x) => x.id === id)), default: me ? ownChain(me) : [], levels: LEVEL_NAME, my_level: me ? levelOf(me) : null }; }
    if (sub === 'approval-defaults') return { data: departments.filter((d) => !d.is_delete && d.code !== 'BGD').map((d) => ({ dep_code: d.code, dep_name: d.name, approvers: defaultChain(d.code).map(apv).filter(Boolean) })) };
    if (sub === 'weekly-reports') return weeklyReportsGet(params);
    // awaiting=me: đơn đang đến lượt người duyệt của vai trò (quản trị: mọi đơn đang chờ).
    // Cập nhật độc lập trạng thái thời hạn (on_time / due_soon / overdue) theo hạn duyệt trước ngày chốt công.
    if (sub === 'leave-requests' || sub.startsWith('leave-requests/')) syncAllRequestSla();
    if (sub === 'leave-requests' && params.get('awaiting') === 'me') return listResponse(leaveRequests.filter((l) => l.status === 'pending' && (SCOPE?.admin || !!myStep(l, SCOPE?.actor))), params);
    if (collections[sub]) return listResponse(collections[sub], params);
    const [col, id] = [sub.slice(0, sub.lastIndexOf('/')), sub.slice(sub.lastIndexOf('/') + 1)];
    const item = collections[col]?.find((x) => String(x.id) === id && (col === 'holidays' || col === 'work-shifts' || col === 'departments' || inScope(x))); if (item) return { data: item, ...item };
    return { data: [], items: [], total: 0 };
  }
  // thêm / sửa / xóa trong bộ nhớ
  if (sub.startsWith('weekly-reports')) return weeklyReportsWrite(method, sub, body);
  if (sub === 'attendance/timesheet/close' && method === 'POST') return closeTimesheet(body);
  if (sub === 'attendance/config') {
    const patch = body?.settings ?? body;
    Object.assign(attendanceSettings, patch);
    syncAllRequestSla();
    const actor = actorInfo(SCOPE);
    configAuditLogs.unshift({
      id: `CFG-${Date.now()}`,
      at: toVnIso(nowDemoMs()),
      actor_id: actor.actor_id,
      actor_name: actor.name,
      actor_role: actor.role_label,
      action: 'config_update',
      detail: `Cập nhật cấu hình: chốt công ngày ${attendanceSettings.timesheet_close_day} (${attendanceSettings.timesheet_close_time}), hạn duyệt trước ${attendanceSettings.approval_deadline_days_before_close} ngày, nhắc trước ${attendanceSettings.approval_reminder_hours_before} giờ`,
      note: null,
    });
    return { success: true, settings: attendanceSettings, audit_logs: configAuditLogs };
  }
  if (sub === 'approval-defaults') {
    const ids = [...new Set((body?.approver_ids || []).filter((id) => id !== 'admin' && apv(id) && (id === 'gd' || apv(id).dep_code === body?.dep_code)))];
    if (!depOf(body?.dep_code)) return { success: false, message: 'Không tìm thấy phòng ban' };
    if (!ids.length) return { success: false, message: 'Chọn ít nhất một người duyệt' };
    APPROVAL_DEFAULTS[body.dep_code] = ids; return { success: true, dep_code: body.dep_code, approvers: ids.map(apv) };
  }
  const action = sub.match(/^(.+?)\/(\d+)(?:\/(approve|reject|cancel|remind))?$/);
  const col = action ? action[1] : sub; const list = collections[col];
  if (col === 'holidays' && !SCOPE?.admin) return { success: false, message: 'Chỉ Quản trị hệ thống mới có quyền thêm, sửa hoặc xóa ngày nghỉ lễ.' };
  if (!list) return { success: true, ...(body && typeof body === 'object' ? body : {}) };
  if (method === 'POST' && !action) {
    if (SCOPE?.self) { const me = hrmEmployee(SCOPE.self); Object.assign(body, { user_code: me.code, employee_code: me.code, employee_name: me.full_name, name: me.full_name, department_id: me.department_id, department_name: me.department_name, status: 'pending' }); }
    const nowIso = toVnIso(nowDemoMs());
    const actor = actorInfo(SCOPE);
    const item = { id: ++nextId, ...body, organization_id: ORG, is_delete: false, creation_time: nowIso, created_at: nowIso, updated_at: nowIso };
    if (col === 'employees') { const dep = departments.find((d) => d.id === Number(item.department_id)); Object.assign(item, { code: item.code || item.user_code, user_code: item.user_code || item.code, name: item.full_name ?? item.name, department_name: dep?.name ?? null, snapshot_url: apiPath(`/api/v1/snapshot/image?object_key=mock%2Favatar%2F${item.code || item.user_code}`), status: 1, person_type: 1 }); }
    if (col === 'leave-requests' || col === 'ot-requests') item.status ??= 'pending';
    if (col === 'leave-requests') {
      const isLateSub = Boolean(item.start_date && item.start_date < todayStr());
      const lateReason = String(body.late_reason || '').trim();
      if (isLateSub && !lateReason) {
        return { success: false, message: 'Đơn gửi muộn sau ngày nghỉ/công tác bắt buộc nhập lý do gửi muộn.' };
      }
      const me = hrmEmployee(item.user_code || item.employee_code);
      const ids = [...new Set((Array.isArray(body.approver_ids) ? body.approver_ids : []).filter((id) => canAssign(me, id)))];
      item.approvals = mkChain(ids.length ? ids : me ? ownChain(me) : ['gd']); delete item.approver_ids;
      item.is_late_submission = isLateSub;
      item.late_reason = isLateSub ? lateReason : null;
      item.reminder_count = 0;
      item.last_reminded_at = null;
      item.adjustment_id = null;
      item.audit_logs = [{
        id: `AUD-NEW-${item.id}`,
        at: nowIso,
        actor_id: actor.actor_id,
        actor_name: actor.name,
        actor_role: actor.role_label,
        action: isLateSub ? 'create_late' : 'create',
        from_status: null,
        to_status: 'pending',
        detail: isLateSub ? 'Tạo đơn bổ sung (Gửi muộn)' : 'Tạo đơn mới',
        note: isLateSub ? `Lý do gửi muộn: ${lateReason}` : null,
      }];
      syncRequestSla(item);
    }
    list.unshift(item); recount(); return { success: true, data: item, ...item };
  }
  const item = list.find((x) => String(x.id) === action?.[2] && (col === 'holidays' || col === 'work-shifts' || col === 'departments' || inScope(x)));
  if (!item) return { success: false, message: 'Không tìm thấy hoặc ngoài phạm vi được cấp' };
  if (method === 'DELETE') { item.is_delete = true; recount(); return { success: true }; }
  if (col === 'leave-requests' && action[3] === 'remind') {
    if (item.status !== 'pending') return { success: false, message: 'Chỉ nhắc nhở được với đơn đang chờ duyệt' };
    const actor = actorInfo(SCOPE);
    const nowIso = toVnIso(nowDemoMs());
    const pendingNames = (item.approvals || []).filter((s) => s.status === 'pending').map((s) => s.approver_name);
    item.reminder_count = (item.reminder_count || 0) + 1;
    item.last_reminded_at = nowIso;
    item.audit_logs = [
      ...(item.audit_logs || []),
      {
        id: `AUD-REM-${item.id}-${Date.now()}`,
        at: nowIso,
        actor_id: actor.actor_id,
        actor_name: actor.name,
        actor_role: actor.role_label,
        action: 'remind_manual',
        from_status: 'pending',
        to_status: 'pending',
        detail: `Gửi nhắc duyệt tới ${pendingNames.join(', ') || 'Người duyệt'} và HR`,
        note: body?.note || null,
      },
    ];
    customNotifications.unshift({
      id: `notif-rem-${item.id}-${Date.now()}`,
      level: 'warning',
      type: 'request_reminder',
      title: `Nhắc duyệt đơn · ${item.employee_name}`,
      message: `${actor.name} đã gửi nhắc duyệt tới ${pendingNames.join(', ') || 'Người duyệt'} và HR cho đơn ngày ${item.start_date}.`,
      at: nowIso,
      roles: ['admin', 'hr', 'leader', 'head'],
      link: '/can-xu-ly',
    });
    syncRequestSla(item);
    return { success: true, data: item, ...item, reminded_to: [...pendingNames, 'HR'] };
  }
  if (col === 'leave-requests' && item.approvals && (action[3] === 'approve' || action[3] === 'reject')) {
    // Người được giao duyệt phần của mình, ai trước cũng được (quản trị hệ thống xử lý thay một người còn chờ).
    // Cho phép duyệt đơn sau ngày nghỉ phép / công tác theo đúng RBAC.
    if (item.status !== 'pending' || !curStep(item)) return { success: false, message: 'Đơn đã được xử lý xong' };
    const step = myStep(item, SCOPE?.actor) || (SCOPE?.admin ? curStep(item) : null);
    if (!step) return { success: false, message: item.approvals.some((s) => s.approver_id === SCOPE?.actor) ? 'Bạn đã duyệt đơn này rồi' : 'Bạn không được giao duyệt đơn này' };
    const prevStatus = item.status;
    const prevSla = computeSlaFields(item, DEMO_NOW).sla_status;
    const nowIso = toVnIso(nowDemoMs());
    const actor = actorInfo(SCOPE);
    Object.assign(step, { status: action[3] === 'approve' ? 'approved' : 'rejected', acted_at: nowIso, note: body?.note || null, ...(step.approver_id !== SCOPE?.actor ? { by_admin: true } : {}) });
    item.status = action[3] === 'reject' ? 'rejected' : item.approvals.every((s) => s.status === 'approved') ? 'approved' : 'pending';
    if (action[3] === 'reject') item.note = body?.note || null;
    item.updated_at = nowIso;
    if (item.status !== 'pending') item.resolved_sla_status = prevSla;
    const rest = item.status === 'pending' ? item.approvals.filter((s) => s.status === 'pending').map((s) => s.approver_name) : [];
    const adjustments = item.status !== 'pending' ? recordPostCloseAdjustment(item, item.status, actor, body?.note || null) : [];
    item.audit_logs = [
      ...(item.audit_logs || []),
      {
        id: `AUD-${action[3].toUpperCase()}-${item.id}-${Date.now()}`,
        at: nowIso,
        actor_id: actor.actor_id,
        actor_name: actor.name,
        actor_role: actor.role_label,
        action: action[3],
        from_status: prevStatus,
        to_status: item.status,
        detail: action[3] === 'approve'
          ? (item.status === 'approved'
            ? (adjustments.length ? `Phê duyệt hoàn tất sau chốt công · tạo điều chỉnh ${adjustments.map((a) => a.id).join(', ')}` : 'Phê duyệt đơn hoàn tất')
            : `Phê duyệt bước ${step.step} · còn chờ ${rest.join(', ')}`)
          : (adjustments.length ? `Từ chối đơn sau chốt công · tạo điều chỉnh ${adjustments.map((a) => a.id).join(', ')}` : 'Từ chối phê duyệt đơn'),
        note: body?.note || null,
      },
    ];
    syncRequestSla(item);
    return { success: true, data: item, ...item, next_approver: rest.length ? rest.join(', ') : null, adjustments };
  }
  if (col === 'leave-requests' && action[3] === 'cancel') {
    if (item.status !== 'pending') return { success: false, message: 'Chỉ hủy được đơn đang chờ duyệt' };
    const actor = actorInfo(SCOPE);
    if (!SCOPE?.admin && SCOPE?.me !== item.user_code) return { success: false, message: 'Chỉ người tạo đơn hoặc Quản trị hệ thống mới có quyền hủy đơn' };
    const prevSla = computeSlaFields(item, DEMO_NOW).sla_status;
    const nowIso = toVnIso(nowDemoMs());
    item.status = 'cancelled';
    item.resolved_sla_status = prevSla;
    item.updated_at = nowIso;
    const adjustments = recordPostCloseAdjustment(item, 'cancelled', actor, body?.note || null);
    item.audit_logs = [
      ...(item.audit_logs || []),
      {
        id: `AUD-CANCEL-${item.id}-${Date.now()}`,
        at: nowIso,
        actor_id: actor.actor_id,
        actor_name: actor.name,
        actor_role: actor.role_label,
        action: 'cancel',
        from_status: 'pending',
        to_status: 'cancelled',
        detail: adjustments.length ? `Hủy đơn sau chốt công · tạo điều chỉnh ${adjustments.map((a) => a.id).join(', ')}` : 'Người gửi đã hủy đơn',
        note: body?.note || null,
      },
    ];
    syncRequestSla(item);
    return { success: true, data: item, ...item, adjustments };
  }
  if (action[3]) item.status = { approve: 'approved', reject: 'rejected', cancel: 'cancelled' }[action[3]];
  else Object.assign(item, body, { updation_time: new Date().toISOString() });
  recount(); return { success: true, data: item, ...item };
}
