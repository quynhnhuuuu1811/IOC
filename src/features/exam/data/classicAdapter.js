import { STAGES, pad } from './mockData';
import { commit, indexBy, runningExams, todayAttempts } from './examStore';
import { reasonKeys } from '../model';

/**
 * Cầu nối tạm cho các màn chưa làm lại (screens/ClassicScreens.jsx): chuyển kho dữ liệu chung sang
 * dạng bảng cũ (1 dòng = 1 lượt thi hôm nay) và ghi thay đổi ngược về kho. Bỏ đi khi các màn đó đã làm lại.
 */
const TO_CLASSIC = { tu_dong: 'ok', thu_cong: 'ok', cho: 'wait', hau_kiem: 'check', vang: 'absent', chua_du: 'unresolved' };
const caseStatus = (stage) => (stage === 0 ? 'cho_xu_ly' : stage === 4 ? 'da_ket_luan' : 'dang_xu_ly');

export function toClassic(state) {
  const centers = indexBy(state.centers, 'id');
  const areas = state.areas.map((a, i) => ({
    id: i + 1, key: a.id, name: a.name, center: centers[a.centerId].name, phase: STAGES[a.stage].name, vehicle: a.vehicle, active: a.active,
    camera: state.cameras.filter((c) => c.areaId === a.id).map((c) => c.id).join(', '),
  }));
  const areaNo = Object.fromEntries(areas.map((a) => [a.key, a.id]));
  const exams = runningExams(state);
  const examById = indexBy(exams, 'id');
  const regs = indexBy(state.registrations, 'id');
  const people = indexBy(state.candidates, 'cccd');

  const rows = todayAttempts(state).map((a, i) => {
    const reg = regs[a.regId];
    const person = people[reg.cccd];
    return {
      id: i + 1, key: a.id, examId: a.examId, exam: examById[a.examId].name, sbd: reg.sbd, name: person.name, vehicle: reg.vehicle,
      center: centers[examById[a.examId].centerId].name, phase: STAGES[a.stage].name, area: areaNo[a.areaId] ?? 0, actual: areaNo[a.actualAreaId] ?? null,
      state: TO_CLASSIC[a.status], manual: a.status === 'thu_cong', avatar: person.photo, photo: a.capture, score: a.score,
      time: a.at ? new Date(a.at).toLocaleTimeString('vi-VN') : '', log: a.log,
    };
  });
  const rowByKey = indexBy(rows, 'key');
  const cases = state.cases.filter((c) => rowByKey[c.attemptId]).map((c) => {
    const row = rowByKey[c.attemptId];
    return {
      id: c.num, key: c.id, row: row.id, examId: row.examId, reason: reasonKeys.indexOf(c.reason), center: row.center, phase: row.phase,
      area: row.actual || row.area, photo: row.photo, time: new Date(c.openedAt).toLocaleTimeString('vi-VN'),
      stage: c.stage, owner: c.owner, result: c.result, log: c.log,
    };
  });
  return {
    date: state.date, centers: state.centers.map((c) => c.name), staff: [...state.accounts.map((a) => a.name), 'Tổ trưởng'],
    exams, areas, rows, cases, nextCase: Math.max(0, ...state.cases.map((c) => c.num)) + 1,
  };
}

export function applyClassic(db, message) {
  const areaKey = Object.fromEntries(db.areas.map((a) => [a.id, a.key]));
  const rowByKey = indexBy(db.rows, 'key');
  const caseByKey = indexBy(db.cases.filter((c) => c.key), 'key');
  const statusOf = (row) => (row.state === 'ok' ? (row.manual ? 'thu_cong' : 'tu_dong') : Object.keys(TO_CLASSIC).find((s) => TO_CLASSIC[s] === row.state));

  commit(message, 'Phân hệ sát hạch', (state) => {
    const attempts = state.attempts.map((a) => {
      const row = rowByKey[a.id];
      return row ? { ...a, status: statusOf(row), areaId: areaKey[row.area] ?? null, log: row.log } : a;
    });
    const values = (c) => ({ stage: c.stage, status: caseStatus(c.stage), owner: c.owner, result: c.result ?? '', log: c.log });
    return {
      attempts,
      cases: [
        ...state.cases.map((c) => (caseByKey[c.id] ? { ...c, ...values(caseByKey[c.id]) } : c)),
        ...db.cases.filter((c) => !c.key).map((c) => ({
          id: `HK-${pad(c.id, 4)}`, num: c.id, attemptId: db.rows.find((r) => r.id === c.row).key, reason: reasonKeys[c.reason], openedAt: Date.now(), ...values(c),
        })),
      ],
    };
  });
}
