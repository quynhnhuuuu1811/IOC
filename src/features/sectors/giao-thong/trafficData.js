// Số liệu mẫu của dashboard Giao thông thông minh. Mọi tổng đều cộng từ từng điểm giám sát
// nên khi lọc theo điểm hoặc đổi kỳ, các khối trên trang vẫn khớp nhau.
import { HOURS, spread } from '@/features/dashboard/sectors';

export const RANGES = [['day', 'Ngày'], ['week', 'Tuần'], ['month', 'Tháng']];
const WEIGHT = { 'hang-xanh': 34, 'cau-sg': 27, nhc: 12, dbp: 19, 'bach-dang': 8 };
const IN_RATIO = [0.62, 0.66, 0.6, 0.54, 0.5, 0.48, 0.49, 0.5, 0.46, 0.38, 0.36, 0.5];
export const VEHICLES = [['Xe máy', 58], ['Ô tô con', 27], ['Xe tải', 11], ['Container', 4]];
export const VIOLATIONS = [['Vượt đèn đỏ', 21], ['Đi sai làn', 17], ['Quá tốc độ', 13], ['Dừng đỗ sai quy định', 8], ['Đi ngược chiều', 4]];
const VIOLATION_TOTAL = { day: 63, week: 402, month: 1690 };
const WATCH_TOTAL = { day: 2, week: 11, month: 46 };
const wave = (i) => 0.93 + 0.09 * Math.sin(i * 1.7) + 0.04 * Math.cos(i * 0.9);
const add = (a) => a.reduce((x, y) => x + y, 0);

/** Các cột thời gian của kỳ: nhãn, tổng xe, tỉ lệ xe vào. */
function buckets(sector, range) {
  if (range === 'day') return HOURS.map((t, i) => ({ t, total: sector.hourly[i], ratio: IN_RATIO[i] }));
  const days = range === 'week' ? 7 : 30;
  const today = add(sector.hourly);
  return Array.from({ length: days }, (_, i) => {
    const back = days - 1 - i;
    const d = new Date(Date.now() - back * 864e5);
    return { t: `${d.getDate()}/${d.getMonth() + 1}`, total: back ? Math.round(today * wave(back)) : today, ratio: 0.51 };
  });
}

/** Tổng hợp theo kỳ và điểm giám sát (`point` rỗng = tất cả). */
export function trafficSummary(sector, range, point) {
  const ids = sector.places.map((p) => p.id);
  const weights = ids.map((id) => WEIGHT[id]);
  const take = (total) => { const a = spread(total, weights); return point ? a[ids.indexOf(point)] : total; };
  const build = (r) => buckets(sector, r).map((b) => {
    const total = take(b.total); const vao = Math.round(total * b.ratio);
    return { t: b.t, vao, ra: total - vao };
  });
  const rows = build(range);
  const day = range === 'day' ? rows : build('day');
  const vao = add(rows.map((x) => x.vao)); const ra = add(rows.map((x) => x.ra));
  const total = vao + ra;
  const types = spread(total, VEHICLES.map((v) => v[1])).map((value, i) => ({ name: VEHICLES[i][0], value }));
  const violations = take(VIOLATION_TOTAL[range]);
  return {
    rows, vao, ra, total, types, violations,
    prev: Math.round(total * { day: 17950 / 18420, week: 0.982, month: 1.013 }[range]),
    inside: add(day.map((x) => x.vao - x.ra)), // số hiện tại, không phụ thuộc kỳ đang xem
    heavy: types[2].value + types[3].value,
    watch: take(WATCH_TOTAL[range]),
    byType: spread(violations, VIOLATIONS.map((v) => v[1])).map((value, i) => ({ name: VIOLATIONS[i][0], value })),
    peak: rows.reduce((a, b) => (b.vao + b.ra > a.vao + a.ra ? b : a)).t,
  };
}

/** Lượt xe và mật độ của từng điểm. Mật độ gán sẵn để khớp với việc đang mở. */
const DENSITY = { 'hang-xanh': 'high', nhc: 'jam' };
export function pointStats(sector, range) {
  const total = add(buckets(sector, range).map((b) => b.total));
  const scans = sector.places.map((p) => ({ id: p.id, name: p.name, value: trafficSummary(sector, range, p.id).total, density: DENSITY[p.id] ?? 'clear' }));
  return { total, scans };
}

const pick = (n, list) => list[n % list.length];
/** Một lượt nhận diện mẫu thứ n. Biển số che bớt và không gắn với xe thật. */
export function plateRead(sector, n, at) {
  const h = (n * 7919 + 104729) % 9973;
  const place = pick(h, ['hang-xanh', 'cau-sg', 'hang-xanh', 'dbp', 'nhc', 'cau-sg', 'bach-dang']);
  const type = pick(h >> 2, ['Xe máy', 'Ô tô con', 'Xe máy', 'Xe tải', 'Ô tô con', 'Xe máy', 'Container']);
  const bad = n % 6 === 4;
  return {
    id: n, at, place, type, dir: h % 2 ? 'Vào' : 'Ra',
    plate: `${pick(h, ['51', '59', '50', '61', '60'])}${pick(h >> 1, ['A', 'C', 'F', 'H', 'K'])}-***.${String(h % 100).padStart(2, '0')}`,
    status: bad ? pick(h >> 3, VIOLATIONS.map((v) => v[0])) : 'Bình thường', kind: bad ? 'violation' : 'ok',
  };
}
