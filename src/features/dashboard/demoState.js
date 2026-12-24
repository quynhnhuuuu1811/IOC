// Trạng thái buổi demo: việc cần xử lý và bước kịch bản của từng lĩnh vực.
// Giữ ở cấp module để không mất khi sang trang khác rồi quay lại; tải lại trang thì về ban đầu.
import { useSyncExternalStore } from 'react';
import { EXAM_MODULES, SECTORS, camerasOf } from './sectors';

const opened = Date.now();
const initial = (sector) => ({
  step: 0, // 0 = chưa chạy, 1..5 = bước hiện tại
  stepAt: [],
  tasks: sector.tasks.map((t) => ({ ...t, at: opened - t.ago * 60e3, state: t.owner ? 'doing' : 'new' })),
  done: 0,
  closed: [], // việc đã đóng trong buổi demo, mới nhất trước
  mods: sector.layout === 'exam' ? Object.fromEntries(EXAM_MODULES.map((m) => [m[0], m[4]])) : {},
  // online: đang chạy · offline: mất kết nối · off: người dùng tắt
  cams: Object.fromEntries(camerasOf(sector).map((c, i) => [c.key, { status: sector.cameras[i][3] ?? 'online', since: opened - (sector.cameras[i][4] ?? 37 + i * 24) * 60e3 }])),
});
let state = Object.fromEntries(SECTORS.map((x) => [x.id, initial(x)]));
const subs = new Set();
const set = (id, next) => { state = { ...state, [id]: { ...state[id], ...next } }; subs.forEach((f) => f()); };

export const useDemoState = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => state);

const LEVEL = { critical: 0, high: 1, medium: 2 };
export const sortTasks = (list) => [...list].sort((a, b) => LEVEL[a.level] - LEVEL[b.level] || b.at - a.at);

export function acceptTask(id, taskId) {
  set(id, { tasks: state[id].tasks.map((t) => (t.id === taskId ? { ...t, state: 'doing', owner: 'Bạn' } : t)) });
}
export function finishTask(id, taskId) {
  set(id, { tasks: state[id].tasks.filter((t) => t.id !== taskId), done: state[id].done + 1, closed: [...state[id].tasks.filter((t) => t.id === taskId), ...state[id].closed] });
}

export function setCamera(id, key, status) {
  set(id, { cams: { ...state[id].cams, [key]: { status, since: Date.now() } } });
}

export function setModule(id, code, on) { set(id, { mods: { ...state[id].mods, [code]: on } }); }

/** Sang bước kế tiếp. Bước 2 sinh cảnh báo khẩn, bước 4 có người nhận, bước 5 đóng việc. */
export function nextStep(sector) {
  const cur = state[sector.id];
  if (cur.step >= 5) return cur.step;
  const step = cur.step + 1;
  const now = Date.now();
  const sid = `${sector.id}-kb`;
  let { tasks, done, closed } = cur;
  if (step === 2) tasks = [...tasks, { id: sid, title: sector.scenario.task, topic: sector.scenario.topic, place: sector.scenario.place, at: now, level: 'critical', owner: '', state: 'new' }];
  if (step === 4) tasks = tasks.map((t) => (t.id === sid ? { ...t, state: 'doing', owner: 'Người trực' } : t));
  if (step === 5 && tasks.some((t) => t.id === sid)) { closed = [...tasks.filter((t) => t.id === sid), ...closed]; tasks = tasks.filter((t) => t.id !== sid); done += 1; }
  // Kịch bản cần camera tại hiện trường nên tự bật lại nếu đang tắt
  const cam = camerasOf(sector).find((c) => c.place === sector.scenario.place);
  const cams = step === 1 && cam && cur.cams[cam.key].status !== 'online' ? { ...cur.cams, [cam.key]: { status: 'online', since: now } } : cur.cams;
  set(sector.id, { cams, step, stepAt: [...cur.stepAt, now], tasks, done, closed });
  return step;
}
export function resetSector(sector) { set(sector.id, initial(sector)); }
