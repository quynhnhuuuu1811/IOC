import { REASONS } from './mockData';
import { indexBy } from './examStore';

/** Lượt thi kèm thông tin thí sinh, kỳ thi, khu vực, camera, hồ sơ: nguồn chung cho Lịch sử nhận diện, Hậu kiểm và Báo cáo */

const STATE_OF = { tu_dong: 'valid', thu_cong: 'valid', cho: 'waiting', hau_kiem: 'review', vang: 'absent', chua_du: 'unclear' };
export const TURN_STATE = {
  valid: { label: 'Hợp lệ', tone: 'success' },
  waiting: { label: 'Chờ nhận diện', tone: 'warning' },
  review: { label: 'Cần hậu kiểm', tone: 'danger' },
  absent: { label: 'Vắng mặt', tone: 'neutral' },
  unclear: { label: 'Chưa đủ căn cứ', tone: 'warning' },
};

/** Loại nhận diện chỉ có 3 mức. Lượt chờ nhận diện hoặc vắng mặt thì chưa có lần nhận diện nào nên để trống. */
export const TURN_KINDS = ['Nhận diện thành công', 'Nhận diện không thành công', 'Sai khu vực'];
function kindOf(turn, reason) {
  const [success, failed, wrongArea] = TURN_KINDS;
  if (turn.status === 'cho' || turn.status === 'vang') return '';
  if (turn.status === 'tu_dong' || turn.status === 'thu_cong') return success;
  return reason === 'sai_khu_vuc' ? wrongArea : failed;
}

export const isBlurred = (row) => row.turn.reason === 'khong_ro'; // ảnh minh họa cho trường hợp không rõ mặt
export const placeOf = ({ area, center }) => (area ? `${area.name}, ${center.name}` : 'Không rõ');
export const cameraOf = ({ turn, camera }) => (turn.cameraId ? `${turn.cameraId}${camera ? `, ${camera.name.toLowerCase()}` : ''}` : 'Chưa có');
/** Điểm ghi theo thang 0 đến 1. Kho dữ liệu lưu theo phần trăm. */
export const scoreText = (turn) => (turn.score == null ? 'Chưa có' : (turn.score / 100).toFixed(2));
export const isLowScore = (turn) => turn.score != null && turn.score < 80;

/** Mỗi dòng là một lượt thi: lượt đã nhận diện mới nhất ở trên, lượt chưa có giờ nhận diện nằm cuối. */
export function historyOf(db) {
  const exams = indexBy(db.exams, 'id');
  const regs = indexBy(db.registrations, 'id');
  const people = indexBy(db.candidates, 'cccd');
  const areas = indexBy(db.areas, 'id');
  const centers = indexBy(db.centers, 'id');
  const cameras = indexBy(db.cameras, 'id');
  const cases = indexBy(db.cases, 'attemptId');
  // Bài chưa có lịch hoặc chưa tới ngày thi thì chưa phải lượt chờ
  const due = (a) => { const day = exams[a.examId].schedule[a.stage]; return Boolean(day) && day <= db.date; };
  return db.attempts.filter((a) => a.at || due(a)).sort((a, b) => (b.at ?? 0) - (a.at ?? 0)).map((turn) => {
    const reg = regs[turn.regId];
    const exam = exams[turn.examId];
    const area = areas[turn.actualAreaId ?? turn.areaId]; // nơi camera thực sự ghi nhận, có thể khác khu vực được xếp. Chưa nhận diện thì là khu vực dự kiến.
    const day = exam.schedule[turn.stage]; // ngày thi, dùng khi chưa có giờ nhận diện
    const time = turn.at && new Date(turn.at);
    const file = cases[turn.id];
    const stateKey = STATE_OF[turn.status];
    const reason = turn.reason ?? file?.reason;
    return {
      turn, reg, area, file, exam, day, stateKey, state: TURN_STATE[stateKey],
      person: people[reg.cccd], center: centers[area?.centerId ?? exam.centerId], camera: cameras[turn.cameraId],
      planned: !turn.actualAreaId || turn.areaId === turn.actualAreaId ? null : areas[turn.areaId],
      when: time ? `${time.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })} ${time.toLocaleTimeString('vi-VN', { hour12: false })}` : day.split('-').reverse().join('/'),
      kind: kindOf(turn, reason), reason: reason === 'sai_khu_vuc' ? undefined : REASONS[reason], // sai khu vực thì loại nhận diện đã nói đủ
    };
  });
}

/* ---------- Bộ lọc chung ---------- */

/** Mặc định xem từ 0 giờ hôm nay; bỏ trống cả hai ô thì xem mọi ngày */
export const emptyView = (db) => ({ from: `${db.date}T00:00`, to: '', examId: '', stage: '', centerId: '', areaId: '', query: '', page: 1 });
const fold = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replaceAll('đ', 'd');

/** Trả về hàm kiểm tra một dòng của historyOf có khớp bộ lọc không */
export function turnFilter(view) {
  const from = view.from ? new Date(view.from).getTime() : -Infinity;
  const to = view.to ? new Date(view.to).getTime() + 59_999 : Infinity; // tính trọn phút cuối
  const words = fold(view.query.trim());
  // Lượt chưa có giờ nhận diện chỉ tính khi khoảng lọc trùm trọn ngày thi của lượt đó
  const inRange = ({ turn, day }) => (turn.at ? turn.at >= from && turn.at <= to
    : new Date(`${day}T00:00`).getTime() >= from && new Date(`${day}T23:59`).getTime() <= to);
  return (r) => inRange(r) && (!view.examId || r.exam.id === view.examId) && (!view.centerId || r.center?.id === view.centerId)
    && (!view.areaId || r.area?.id === view.areaId) && (!view.stage || r.turn.stage === view.stage)
    && (!words || fold(`${r.file?.id ?? ''} ${r.reg.sbd} ${r.person.name} ${r.person.cccd}`).includes(words));
}
