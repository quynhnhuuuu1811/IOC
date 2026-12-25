import { useSyncExternalStore } from 'react';
import { DECISIONS, REASONS, STAGES, VEHICLES, createMockData, isOneDay, pad, stagesOf, today, turnKey, turnState } from './mockData';
import { CCCD, LIMIT, MIN_AGE, MIN_DATE, PHONE, SBD, ageProblem, lengthProblem, needText, optionalText, personProblem, sameText } from './rules';

let state = createMockData();
const listeners = new Set();
const subscribe = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
window.setInterval(() => { if (state.date !== today()) refreshData(); }, 20_000);
export function refreshData() {
  state = { ...state, date: today() };
  state = { ...state, exams: state.exams.map((e) => ({ ...e, status: statusOf(e) })) };
  listeners.forEach((fn) => fn());
}
export const getState = () => state;
export const useExamData = () => useSyncExternalStore(subscribe, getState);

export function commit(action, target, recipe) {
  const entry = { id: Math.max(0, ...state.auditLogs.map((l) => l.id)) + 1, sessionId: state.sessionId, at: Date.now(), action, target };
  state = { ...state, ...recipe(state), auditLogs: [entry, ...state.auditLogs] };
  listeners.forEach((fn) => fn());
}

export function readNotices(ids) {
  state = { ...state, seenNotices: [...new Set([...(state.seenNotices ?? []), ...ids])] };
  listeners.forEach((fn) => fn());
}

export const onlyErrors = (found) => Object.fromEntries(Object.entries(found).filter(([, text]) => text));

export const isVerified = (a) => a.status === 'tu_dong' || a.status === 'thu_cong';
export function verifyState(turns) {
  if (!turns.length) return { tone: 'neutral', label: 'Chưa có phần thi' };
  const bad = turns.find((a) => turnKey(a) === 'failed') ?? turns.find((a) => turnKey(a) === 'wrong_area');
  if (bad) return turnState(bad);
  const done = turns.filter((a) => turnKey(a) === 'success').length;
  if (!done) return { tone: 'neutral', label: 'Chưa xác thực' };
  return done < turns.length ? { tone: 'warning', label: `Xác thực ${done}/${turns.length}` } : { tone: 'success', label: 'Đã xác thực' };
}
export const indexBy = (list, key) => Object.fromEntries(list.map((x) => [x[key], x]));
export const pendingCases = (db) => db.cases.filter((c) => c.status === 'cho_xu_ly');
export const runningExams = (db) => db.exams.filter((e) => e.status === 'dang_dien_ra');
export const stageStarted = (db, examId, stage) => db.attempts.some((a) => a.examId === examId && a.stage === stage && a.at);
export const hasStarted = (db, examId) => db.attempts.some((a) => a.examId === examId && a.at);

export function examLock(db, id) {
  return hasStarted(db, id) ? 'Kỳ thi đã có lượt thi nên không xóa được.' : null;
}
export function areaLock(db, id) {
  return db.attempts.some((a) => a.areaId === id || a.actualAreaId === id) ? 'Khu vực đã được xếp lượt thi nên không xóa được.' : null;
}
export function centerLock(db, id) {
  return db.exams.some((e) => e.centerId === id) ? 'Cơ sở đã có kỳ thi nên không xóa được.' : null;
}

const nextId = (list, prefix, size) => prefix + pad(Math.max(0, ...list.map((x) => Number(x.id.slice(prefix.length)) || 0)) + 1, size);
const patch = (list, id, values) => list.map((x) => (x.id === id ? { ...x, ...values } : x));

export function saveCenter(id, values) {
  const key = id ?? nextId(state.centers, 'CS', 1);
  commit(id ? 'Sửa cơ sở' : 'Thêm cơ sở', values.name, (s) => ({ centers: id ? patch(s.centers, id, values) : [...s.centers, { id: key, ...values }] }));
  return key;
}
export function saveArea(id, values) {
  const key = id ?? nextId(state.areas.filter((a) => a.id.startsWith(`${values.centerId}-K`)), `${values.centerId}-K`, 2);
  commit(id ? 'Sửa khu vực' : 'Thêm khu vực', values.name, (s) => ({ areas: id ? patch(s.areas, id, values) : [...s.areas, { id: key, ...values }] }));
  return key;
}
export function areaErrors(db, v, id) {
  const center = db.centers.find((c) => c.id === v.centerId);
  const taken = center && db.areas.some((a) => a.id !== id && a.centerId === center.id && sameText(a.name, v.name));
  return onlyErrors({
    centerId: !center && 'Vui lòng chọn cơ sở.',
    name: needText(v.name, LIMIT.name, 'Tên khu vực', 'Vui lòng nhập tên khu vực.') || (taken && `${center.name} đã có khu vực tên này.`),
    vehicle: center && v.vehicle && !center.vehicles.includes(v.vehicle) && `${center.name} không sát hạch ${VEHICLES[v.vehicle].name.toLowerCase()}.`,
    capacity: !(Number.isInteger(v.capacity) && inRange(v.capacity, ...LIMIT.capacity)) && 'Sức chứa là số nguyên từ 1 đến 1000.',
  });
}
export function importAreas(list) {
  commit('Import khu vực', `${list.length} khu vực`, (s) => ({
    areas: list.reduce((all, v) => [...all, { id: nextId(all.filter((a) => a.id.startsWith(`${v.centerId}-K`)), `${v.centerId}-K`, 2), ...v }], s.areas),
  }));
}
export function deleteArea(area) {
  commit('Xóa khu vực', area.name, (s) => ({
    areas: s.areas.filter((a) => a.id !== area.id),
    cameras: s.cameras.map((c) => (c.areaId === area.id ? { ...c, areaId: null } : c)),
    terminals: s.terminals.map((t) => (t.areaId === area.id ? { ...t, areaId: null } : t)),
  }));
}
export function deleteCenter(center) {
  commit('Xóa cơ sở', center.name, (s) => {
    const gone = new Set(s.areas.filter((a) => a.centerId === center.id).map((a) => a.id));
    return {
      centers: s.centers.filter((c) => c.id !== center.id),
      areas: s.areas.filter((a) => !gone.has(a.id)),
      cameras: s.cameras.map((c) => (gone.has(c.areaId) ? { ...c, areaId: null } : c)),
      terminals: s.terminals.map((t) => (gone.has(t.areaId) ? { ...t, areaId: null } : t)),
    };
  });
}
export function assignCameras(area, ids) {
  commit('Gán camera', `${area.name}: ${ids.join(', ') || 'không có camera'}`, (s) => ({
    cameras: s.cameras.map((c) => (ids.includes(c.id) ? { ...c, areaId: area.id } : c.areaId === area.id ? { ...c, areaId: null } : c)),
  }));
}

const isLink = (text, protocols) => { if (/\s/.test(text)) return false; try { const { protocol, hostname } = new URL(text); return protocols.includes(protocol) && Boolean(hostname); } catch { return false; } };
export function cameraErrors(db, v, id) {
  const others = db.cameras.filter((c) => c.id !== id);
  const same = others.find((c) => c.stream === v.stream);
  return onlyErrors({
    centerId: !v.centerId && 'Vui lòng chọn cơ sở.',
    areaId: !v.areaId && 'Vui lòng chọn khu vực.',
    use: !v.use && 'Vui lòng chọn chức năng.',
    id: !v.id ? 'Vui lòng nhập mã camera.' : !/^[A-Z0-9_-]{2,30}$/.test(v.id) ? 'Mã camera gồm 2 đến 30 chữ không dấu, số, dấu gạch ngang hoặc gạch dưới.' : others.some((c) => c.id === v.id) && `Mã ${v.id} đã có trên hệ thống.`,
    name: needText(v.name, LIMIT.name, 'Tên camera', 'Vui lòng nhập tên camera.'),
    type: !v.type && 'Vui lòng chọn loại camera.',
    stream: !v.stream ? 'Vui lòng nhập đường dẫn link.' : lengthProblem(v.stream, LIMIT.link, 'Đường dẫn') || (!isLink(v.stream, ['rtsp:', 'rtsps:', 'rtmp:', 'http:', 'https:']) ? 'Đường dẫn chưa đúng, ví dụ rtsp://10.0.10.31:554/stream1.' : same && `Đường dẫn này đang dùng cho ${same.id}.`),
    url: !v.url ? 'Vui lòng nhập URL.' : lengthProblem(v.url, LIMIT.link, 'URL') || (!isLink(v.url, ['http:', 'https:']) && 'URL chưa đúng, ví dụ http://10.0.10.31.'),
    serverId: !v.serverId && 'Vui lòng chọn server.',
    license: needText(v.license, LIMIT.license, 'Giấy phép', 'Vui lòng nhập giấy phép sản phẩm.'),
  });
}
export const hideLogin = (link) => link.replace(/\/\/[^/]*@/, '//***@');
export const cameraLock = (db, id) => (db.attempts.some((a) => a.cameraId === id) ? 'Camera đã ghi nhận lượt thi nên không xóa được.' : null);
export function saveCamera(id, values) {
  commit(id ? 'Sửa camera' : 'Thêm camera', `${values.id}, ${values.name.toLowerCase()}`, (s) => ({ cameras: id ? patch(s.cameras, id, values) : [values, ...s.cameras] }));
}
export const importCameras = (list) => commit('Import camera', `${list.length} camera`, (s) => ({ cameras: [...list, ...s.cameras] }));
export const deleteCamera = (camera) => commit('Xóa camera', camera.id, (s) => ({ cameras: s.cameras.filter((c) => c.id !== camera.id) }));

export function macOf(text) {
  const hex = text.replace(/[\s:.-]/g, '').toUpperCase();
  return /^[0-9A-F]{12}$/.test(hex) ? hex.match(/../g).join(':') : text;
}
const isHost = (text) => (text.includes('//') ? isLink(text, ['http:', 'https:']) : /^[a-z0-9-]+(\.[a-z0-9-]+)*(:\d{1,5})?$/i.test(text) && isLink(`http://${text}`, ['http:']));
const inRange = (n, min, max) => n >= min && n <= max;
export function terminalErrors(db, v, id) {
  const others = db.terminals.filter((t) => t.id !== id);
  const usedBy = (key) => others.find((t) => t[key] === v[key]);
  return onlyErrors({
    centerId: !v.centerId && 'Vui lòng chọn cơ sở.',
    areaId: !v.areaId && 'Vui lòng chọn khu vực.',
    name: needText(v.name, LIMIT.name, 'Tên thiết bị', 'Vui lòng nhập tên thiết bị.'),
    use: !v.use && 'Vui lòng chọn chức năng thiết bị.',
    note: needText(v.note, LIMIT.note, 'Mô tả', 'Vui lòng nhập mô tả.'),
    imei: !v.imei ? 'Vui lòng nhập số IMEI.' : !/^\d{15}$/.test(v.imei) ? 'Số IMEI gồm đúng 15 chữ số.' : usedBy('imei') && `Số IMEI này đang dùng cho ${usedBy('imei').id}.`,
    mac: !v.mac ? 'Vui lòng nhập địa chỉ MAC.' : !/^([0-9A-F]{2}:){5}[0-9A-F]{2}$/.test(v.mac) ? 'Địa chỉ MAC chưa đúng, ví dụ 02:1A:2B:3C:4D:5E.' : usedBy('mac') && `Địa chỉ MAC này đang dùng cho ${usedBy('mac').id}.`,
    host: !v.host ? 'Vui lòng nhập địa chỉ máy chủ.' : lengthProblem(v.host, LIMIT.host, 'Địa chỉ máy chủ') || (!isHost(v.host) && 'Địa chỉ chưa đúng, ví dụ http://10.0.10.5:8080.'),
    threshold: !inRange(v.threshold, 0, 1) && 'Ngưỡng điểm là số từ 0 đến 1, ví dụ 0.8.',
    distance: !(Number.isInteger(v.distance) && inRange(v.distance, 10, 500)) && 'Khoảng cách là số nguyên từ 10 đến 500 cm.',
    interval: !(Number.isInteger(v.interval) && inRange(v.interval, 100, 60000)) && 'Thời gian là số nguyên từ 100 đến 60000 mili giây.',
    startTimer: !v.startTimer && 'Vui lòng chọn Bật hoặc Tắt.',
    screensaver: !v.screensaver && 'Vui lòng chọn Bật hoặc Tắt.',
  });
}
export const terminalLock = (db, id) => (db.attempts.some((a) => a.cameraId === id) ? 'Thiết bị đã ghi nhận lượt thi nên không xóa được.' : null);
export function saveTerminal(id, values) {
  const key = id ?? nextId(state.terminals, 'FACE-', 2);
  commit(id ? 'Sửa Face Terminal' : 'Thêm Face Terminal', `${key}, ${values.name}`, (s) => ({ terminals: id ? patch(s.terminals, id, values) : [{ id: key, device: 'face', ...values }, ...s.terminals] }));
  return key;
}
export const importTerminals = (list) => commit('Import Face Terminal', `${list.length} Face Terminal`, (s) => ({
  terminals: list.reduce((all, v) => [{ id: nextId(all, 'FACE-', 2), device: 'face', ...v }, ...all], s.terminals),
}));
export const deleteTerminal = (terminal) => commit('Xóa Face Terminal', terminal.id, (s) => ({ terminals: s.terminals.filter((t) => t.id !== terminal.id) }));

function statusOf({ from, schedule }) {
  if (from > state.date) return 'cho_thi';
  return Object.values(schedule).every((d) => d && d < state.date) ? 'hoan_thanh' : 'dang_dien_ra';
}
const sameDay = (vehicles, date) => Object.fromEntries(stagesOf({ vehicles }).map((s) => [s, date]));
export function planExam(exam, { vehicles, from }) {
  if (isOneDay(vehicles)) return { from, schedule: sameDay(vehicles, from) };
  const old = exam?.schedule ?? {};
  const LT = old.LT === undefined || old.LT === exam.from ? from : old.LT;
  return { from, schedule: { LT, SH: old.SH ?? '', DT: old.DT ?? '' } };
}
export function saveExam(id, values) {
  const key = id ?? nextId(state.exams, 'KT-', 2);
  const plan = planExam(state.exams.find((e) => e.id === id), values);
  const full = { ...values, ...plan, status: statusOf(plan) };
  commit(id ? 'Sửa kỳ thi' : 'Tạo kỳ thi', values.name, (s) => ({
    exams: id ? patch(s.exams, id, full) : [...s.exams, { id: key, no: pad(Number(values.name.match(/\d+/g)?.at(-1) ?? key.slice(3)) % 100, 2), ...full }],
  }));
  return key;
}
export function setStageDate(exam, stage, date) {
  const values = isOneDay(exam.vehicles)
    ? { from: date, schedule: sameDay(exam.vehicles, date) }
    : { from: exam.from, schedule: { ...exam.schedule, [stage]: date } };
  commit('Cập nhật ngày thi', `${exam.name}, ${STAGES[stage].name.toLowerCase()} ${date ? date.split('-').reverse().join('/') : 'chưa có lịch'}`, (s) => ({ exams: patch(s.exams, exam.id, { ...values, status: statusOf(values) }) }));
}
export function deleteExam(exam) {
  commit('Xóa kỳ thi', exam.name, (s) => ({
    exams: s.exams.filter((e) => e.id !== exam.id),
    registrations: s.registrations.filter((r) => r.examId !== exam.id),
    attempts: s.attempts.filter((a) => a.examId !== exam.id),
  }));
}

export function sbdProblem(db, exam, sbd, regId) {
  if (!sbd) return 'Vui lòng nhập số báo danh.';
  if (!SBD.test(sbd)) return 'SBD chỉ gồm chữ không dấu và số, tối đa 12 ký tự.';
  if (db.registrations.some((r) => r.examId === exam.id && r.id !== regId && r.sbd.toUpperCase() === sbd.toUpperCase())) return `SBD ${sbd} đã có trong kỳ thi này.`;
  return null;
}
export const profileErrors = (db, v) => onlyErrors({
  name: personProblem(v.name),
  cccd: !v.cccd ? 'Vui lòng nhập số CCCD.' : !CCCD.test(v.cccd) && 'Số CCCD phải đủ 12 chữ số.',
  dob: v.dob === null ? 'Ngày sinh phải theo dạng ngày/tháng/năm.' : v.dob > db.date ? 'Ngày sinh không được ở tương lai.' : v.dob && v.dob < MIN_DATE && 'Ngày sinh phải từ năm 1900 trở đi.',
  gender: v.gender && !['Nam', 'Nữ'].includes(v.gender) && 'Giới tính chỉ ghi Nam hoặc Nữ.',
  phone: v.phone && !PHONE.test(v.phone.replace(/[\s.-]/g, '')) && 'Số điện thoại chưa đúng, ví dụ 0900000001.',
  address: optionalText(v.address, LIMIT.address, 'Địa chỉ'),
});
export const profileAgeProblem = (db, person, v) => {
  const dates = db.registrations.filter((r) => r.cccd === person.cccd).map((r) => db.exams.find((e) => e.id === r.examId).from);
  return dates.length ? ageProblem(v.dob, v.cccd, dates.sort()[0]) : null;
};
export function examAgeProblem(db, examId, date) {
  const young = db.registrations.filter((r) => r.examId === examId).map((r) => db.candidates.find((c) => c.cccd === r.cccd)).filter((c) => ageProblem(c.dob, c.cccd, date));
  return young.length ? `${young.length} thí sinh chưa đủ ${MIN_AGE} tuổi vào ngày này.` : null;
}
export function candidateErrors(db, exam, v) {
  const known = db.candidates.find((c) => c.cccd === v.cccd);
  const joined = db.registrations.some((r) => r.examId === exam.id && r.cccd === v.cccd);
  const other = known && v.name && !sameText(known.name, v.name);
  const profile = profileErrors(db, v);
  return onlyErrors({
    ...profile,
    dob: profile.dob || ageProblem(v.dob || known?.dob, v.cccd, exam.from),
    sbd: sbdProblem(db, exam, v.sbd),
    ...(joined ? { cccd: 'CCCD này đã có trong kỳ thi.' } : other && { cccd: `CCCD này đã có hồ sơ mang tên ${known.name}.` }),
  });
}

const turnStarted = (db, a) => Boolean(a.at) || a.status !== 'cho' || db.cases.some((c) => c.attemptId === a.id);
export function registrationLock(db, regId) {
  return db.attempts.some((a) => a.regId === regId && turnStarted(db, a)) ? 'Thí sinh đã có lượt thi nên không xóa được.' : null;
}
export function candidateLock(db, cccd) {
  return db.registrations.some((r) => r.cccd === cccd && registrationLock(db, r.id)) ? 'Thí sinh đã có lượt thi nên không xóa được.' : null;
}

const lastNumber = (list, prefix) => Math.max(0, ...list.filter((x) => x.startsWith(prefix)).map((x) => Number(x.slice(prefix.length)) || 0));

function enroll(s, exam, { sbd, name, cccd, gender = '', dob = '', phone = '', address = '', photo = null, update = false }) {
  const vehicle = exam.vehicles[0];
  const own = s.registrations.filter((r) => r.examId === exam.id);
  const id = `${exam.id}-${pad(lastNumber(own.map((r) => r.id), `${exam.id}-`) + 1, 2)}`;
  const reg = { id, examId: exam.id, cccd, sbd, vehicle };
  const load = (area) => s.attempts.filter((a) => a.examId === exam.id && a.areaId === area.id).length;
  const areaFor = (stage) => s.areas.filter((a) => a.active && a.centerId === exam.centerId && a.stage === stage && (!a.vehicle || a.vehicle === vehicle))
    .reduce((best, a) => (!best || load(a) < load(best) ? a : best), null)?.id ?? null;
  const known = s.candidates.find((c) => c.cccd === cccd);
  return {
    ...s,
    candidates: known
      ? s.candidates.map((c) => (c === known ? { ...c, ...(update && { name, gender, dob, address }), ...(photo && { photo }) } : c))
      : [...s.candidates, { id: nextId(s.candidates, 'TS-', 4), cccd, name, gender, dob, phone, address, photo }],
    registrations: [...s.registrations, reg],
    attempts: [...s.attempts, ...VEHICLES[vehicle].stages.map((stage) => ({ id: `${reg.id}-${stage}`, regId: reg.id, examId: exam.id, stage, areaId: areaFor(stage), actualAreaId: null, status: 'cho', reason: null, score: null, at: null, capture: null, log: [] }))],
  };
}

export const addCandidate = (exam, person) => commit('Thêm thí sinh', `${person.name}, ${exam.name}`, (s) => enroll(s, exam, person));
export function importCandidates(exam, people) {
  commit('Nhập danh sách từ Excel', `${exam.name}, ${people.length} thí sinh`, (s) => people.reduce((next, p) => enroll(next, exam, p), s));
}
export function updateCandidate(person, reg, { sbd, ...profile }) {
  const { name, cccd } = profile;
  commit('Sửa thí sinh', `${name}${reg ? `, SBD ${sbd}` : ''}`, (s) => ({
    candidates: patch(s.candidates, person.id, profile),
    registrations: s.registrations.map((r) => (r.cccd !== person.cccd ? r : { ...r, cccd, sbd: r.id === reg?.id ? sbd : r.sbd })),
  }));
}
export function setPhotos(items) {
  const photos = Object.fromEntries(items.map((x) => [x.person.id, x.photo]));
  commit('Cập nhật ảnh nhận diện', items.length === 1 ? items[0].person.name : `${items.length} thí sinh`, (s) => ({ candidates: s.candidates.map((c) => (photos[c.id] ? { ...c, photo: photos[c.id] } : c)) }));
}
export function deleteRegistration(reg, person, exam) {
  commit('Xóa thí sinh khỏi kỳ thi', `${person.name}, ${exam.name}`, (s) => ({ registrations: s.registrations.filter((r) => r.id !== reg.id), attempts: s.attempts.filter((a) => a.regId !== reg.id) }));
}
export function deleteCandidate(person) {
  commit('Xóa hồ sơ thí sinh', person.name, (s) => {
    const gone = new Set(s.registrations.filter((r) => r.cccd === person.cccd).map((r) => r.id));
    return { candidates: s.candidates.filter((c) => c.id !== person.id), registrations: s.registrations.filter((r) => !gone.has(r.id)), attempts: s.attempts.filter((a) => !gone.has(a.regId)) };
  });
}
export const logExport = (source, count, noun = 'thí sinh') => commit('Xuất danh sách ra Excel', `${source.name}, ${count} ${noun}`, () => ({}));
export const logReport = (name, format, count, noun) => commit('Xuất báo cáo', `${name}, dạng ${format}, ${count} ${noun}`, () => ({}));

export const CURRENT_USER = 'Demo';
const logLine = (text, who = CURRENT_USER, file) => ({ who, text, file, time: new Date().toLocaleString('vi-VN') });
const editCases = (s, ids, recipe) => s.cases.map((c) => (ids.includes(c.id) ? { ...c, ...recipe(c) } : c));
const editTurn = (s, item, status) => (status ? s.attempts.map((a) => (a.id === item.attemptId ? { ...a, status } : a)) : s.attempts);

export function assignCases(ids, owner) {
  const text = owner === CURRENT_USER ? 'Tiếp nhận xử lý' : `Phân công cho ${owner}`;
  commit('Phân công hậu kiểm', `${ids.join(', ')}: ${owner}`, (s) => ({ cases: editCases(s, ids, (c) => ({ owner, status: 'dang_xu_ly', log: [logLine(text), ...c.log] })) }));
}
export function recognizeAgain(item, { photo, name, score }) {
  const turn = state.attempts.find((a) => a.id === item.attemptId);
  const point = (n) => (n / 100).toFixed(2);
  const text = turn.score == null ? `Thay ảnh và nhận diện, ngưỡng điểm ${point(score)}.` : `Thay ảnh và nhận diện lại, ngưỡng điểm từ ${point(turn.score)} thành ${point(score)}.`;
  commit('Nhận diện lại', `${item.id}: ngưỡng điểm ${point(score)}`, (s) => ({
    attempts: s.attempts.map((a) => (a.id === turn.id ? { ...a, capture: photo, score } : a)),
    cases: editCases(s, [item.id], (c) => ({ log: [logLine(text, CURRENT_USER, { name, url: photo }), ...c.log] })),
  }));
}
export function decideCase(item, key, note, file) {
  const { label, turn } = DECISIONS[key];
  commit('Kết luận hậu kiểm', `${item.id}: ${label.toLowerCase()}`, (s) => ({
    attempts: editTurn(s, item, turn),
    cases: editCases(s, [item.id], (c) => ({ owner: CURRENT_USER, status: 'da_ket_luan', result: label, note, log: [logLine(`${label}. Lý do: ${note}`, CURRENT_USER, file), ...c.log] })),
  }));
}
export function reopenCase(item, reason) {
  commit('Mở lại hồ sơ hậu kiểm', item.id, (s) => ({
    attempts: editTurn(s, item, 'hau_kiem'),
    cases: editCases(s, [item.id], (c) => ({ owner: CURRENT_USER, status: 'dang_xu_ly', result: '', note: '', log: [logLine(`Mở lại hồ sơ. ${reason}`), ...c.log] })),
  }));
}
