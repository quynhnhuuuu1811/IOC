import { PASS_SCORE, REASONS, turnKey, turnState } from './mockData';
import { indexBy } from './examStore';

export const isRecognized = (row) => Boolean(row.stateKey);

export { PASS_SCORE };
export const isBlurred = ({ turn }) => turn.reason === 'khong_ro' && typeof turn.capture !== 'string';
export const placeOf = ({ area, center }) => (area ? `${area.name}, ${center.name}` : 'Không rõ');
export const cameraOf = ({ turn, camera }) => (turn.cameraId ? `${turn.cameraId}${camera ? `, ${camera.name.toLowerCase()}` : ''}` : 'Chưa có');
export const scoreText = ({ score }) => (score == null ? 'Chưa có' : (score / 100).toFixed(2));
export const isLowScore = (turn) => turn.score != null && turn.score < PASS_SCORE;

export function historyOf(db) {
  const exams = indexBy(db.exams, 'id');
  const regs = indexBy(db.registrations, 'id');
  const people = indexBy(db.candidates, 'cccd');
  const areas = indexBy(db.areas, 'id');
  const centers = indexBy(db.centers, 'id');
  const devices = indexBy([...db.cameras, ...db.terminals], 'id');
  const cases = indexBy(db.cases, 'attemptId');
  const due = (a) => { const day = exams[a.examId].schedule[a.stage]; return Boolean(day) && day <= db.date; };
  return db.attempts.filter((a) => a.at || due(a)).sort((a, b) => (b.at ?? 0) - (a.at ?? 0)).map((turn) => {
    const reg = regs[turn.regId];
    const exam = exams[turn.examId];
    const area = areas[turn.actualAreaId ?? turn.areaId];
    const day = exam.schedule[turn.stage];
    const time = turn.at && new Date(turn.at);
    const file = cases[turn.id];
    const reason = turn.reason ?? file?.reason;
    const stateKey = turnKey({ ...turn, reason });
    return {
      turn, reg, area, file, exam, day, stateKey, state: turnState({ ...turn, reason }),
      person: people[reg.cccd], center: centers[area?.centerId ?? exam.centerId], camera: devices[turn.cameraId],
      device: turn.cameraId ? devices[turn.cameraId]?.device ?? 'camera' : '',
      planned: !turn.actualAreaId || turn.areaId === turn.actualAreaId ? null : areas[turn.areaId],
      when: time ? `${time.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })} ${time.toLocaleTimeString('vi-VN', { hour12: false })}` : day.split('-').reverse().join('/'),
      reason: reason === 'sai_khu_vuc' ? undefined : REASONS[reason],
    };
  });
}

export const emptyView = (db) => ({ from: `${db.date}T00:00`, to: '', examId: '', stage: '', centerId: '', areaId: '', query: '', page: 1 });
const fold = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replaceAll('đ', 'd');

export function turnFilter(view) {
  const from = view.from ? new Date(view.from).getTime() : -Infinity;
  const to = view.to ? new Date(view.to).getTime() + 59_999 : Infinity;
  const words = fold(view.query.trim());
  const inRange = ({ turn, day }) => (turn.at ? turn.at >= from && turn.at <= to
    : new Date(`${day}T00:00`).getTime() >= from && new Date(`${day}T23:59`).getTime() <= to);
  return (r) => inRange(r) && (!view.examId || r.exam.id === view.examId) && (!view.centerId || r.center?.id === view.centerId)
    && (!view.areaId || r.area?.id === view.areaId) && (!view.stage || r.turn.stage === view.stage)
    && (!words || [r.reg.sbd, r.person.name].some((text) => fold(text).includes(words)));
}
