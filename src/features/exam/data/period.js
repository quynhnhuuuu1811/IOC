import { pad } from './mockData';

/** Khoảng ngày của thanh lọc: { mode, from, to }, ngày dạng yyyy-mm-dd và tính cả hai đầu. Bỏ trống đầu nào thì không giới hạn phía đó. */

export const PERIOD_MODES = { day: 'Ngày', week: 'Tuần', month: 'Tháng', range: 'Khoảng thời gian' };

const parse = (iso) => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); };
export const isoDay = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1, 2)}-${pad(d.getDate(), 2)}`;
export const showDay = (iso) => iso.split('-').reverse().join('/');

/** Ngày, tuần (từ thứ hai đến chủ nhật) hoặc tháng chứa ngày đã cho */
export function periodAt(mode, iso) {
  const d = parse(iso);
  const make = (a, b) => ({ mode, from: isoDay(a), to: isoDay(b) });
  if (mode === 'week') {
    const monday = d.getDate() - ((d.getDay() + 6) % 7);
    return make(new Date(d.getFullYear(), d.getMonth(), monday), new Date(d.getFullYear(), d.getMonth(), monday + 6));
  }
  if (mode === 'month') return make(new Date(d.getFullYear(), d.getMonth(), 1), new Date(d.getFullYear(), d.getMonth() + 1, 0));
  return { mode, from: iso, to: iso };
}

/** Ngày, tuần hoặc tháng liền trước (-1) hay liền sau (1) */
export function shiftPeriod({ mode, from }, by) {
  const d = parse(from);
  return periodAt(mode, isoDay(mode === 'month' ? new Date(d.getFullYear(), d.getMonth() + by, 1) : new Date(d.getFullYear(), d.getMonth(), d.getDate() + by * (mode === 'week' ? 7 : 1))));
}

export const inPeriod = ({ from, to }, iso) => Boolean(iso) && (!from || iso >= from) && (!to || iso <= to);

/** Đổi cách chọn: đang xem khoảng có hôm nay thì về hôm nay, không thì giữ ngày đầu của khoảng */
export function switchMode(period, mode, today) {
  if (mode === 'range') return { ...period, mode };
  return periodAt(mode, inPeriod(period, today) ? today : period.from || period.to);
}

export function periodText({ mode, from, to }) {
  if (!from || !to) return from ? `từ ${showDay(from)}` : `đến ${showDay(to)}`;
  if (mode === 'day') return showDay(from);
  if (mode === 'month') return `Tháng ${Number(from.slice(5, 7))}/${from.slice(0, 4)}`;
  return `${showDay(from)} - ${showDay(to)}`;
}

/** Đổi sang hai mốc ngày giờ mà các bộ lọc trong bảng đang dùng */
export const periodRange = ({ from, to }) => ({ from: from && `${from}T00:00`, to: to && `${to}T23:59` });
