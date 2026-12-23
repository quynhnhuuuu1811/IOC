import { isVerified } from './examStore';

const [OPEN, CLOSE] = [7, 17]; // khung giờ thi, có lượt sớm hoặc muộn hơn thì trục giờ tự nới ra

/**
 * Lượt nhận diện hôm nay chia theo giờ. attempts: các lượt thi có lịch hôm nay, regs: đăng ký theo id.
 * hours: mỗi giờ một mốc { hour, valid, review, current }, mốc 7 là từ 7:00 đến trước 8:00, giờ chưa tới thì để trống (null).
 * arrived: số người đã nhận diện, cộng dồn tới từng giờ. checked, valid: tổng số lượt đã nhận diện và số lượt hợp lệ.
 */
export function hourlyTurns(attempts, regs) {
  const turns = attempts.filter((a) => a.at && (isVerified(a) || a.status === 'hau_kiem')).map((a) => ({ hour: new Date(a.at).getHours(), valid: isVerified(a), cccd: regs[a.regId].cccd }));
  const now = new Date().getHours();
  const first = Math.min(OPEN, ...turns.map((t) => t.hour));
  const last = Math.max(CLOSE, ...turns.map((t) => t.hour));
  const range = Array.from({ length: last - first + 1 }, (_, i) => first + i);
  const hours = range.map((hour) => {
    const list = turns.filter((t) => t.hour === hour);
    const valid = list.filter((t) => t.valid).length;
    return hour > now ? { hour, valid: null, review: null } : { hour, valid, review: list.length - valid, current: hour === now };
  });
  const arrived = range.filter((hour) => hour <= now).map((hour) => new Set(turns.filter((t) => t.hour <= hour).map((t) => t.cccd)).size);
  return { hours, arrived, checked: turns.length, valid: turns.filter((t) => t.valid).length };
}
