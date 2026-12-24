// Số liệu mẫu của dashboard An ninh đô thị. Bảng gốc là số theo chuyên đề × khu vực,
// mọi tổng, tỉ lệ và biểu đồ đều cộng từ đây nên lọc kiểu nào cũng khớp.
import { Car, Construction, OctagonX, ScanFace, Swords, Users } from 'lucide-react';
import { HOURS, spread } from '@/features/dashboard/sectors';
import { SERIES } from '@/features/dashboard/charts';

export const RANGES = [['day', 'Ngày'], ['week', 'Tuần'], ['month', 'Tháng']];
/** alert: cần người xử lý · còn lại là lượt nhận diện, chỉ để thống kê */
export const TOPICS = [
  { key: 'violations', name: 'Trật tự đô thị', hint: 'Lấn chiếm, đổ rác', icon: Construction, alert: true, color: SERIES[0] },
  { key: 'crowds', name: 'Đám đông', hint: 'Tụ tập bất thường', icon: Users, alert: true, color: SERIES[1] },
  { key: 'fights', name: 'Ẩu đả', hint: 'Xô xát, hung khí', icon: Swords, alert: true, color: SERIES[2] },
  { key: 'zones', name: 'Vùng cấm', hint: 'Vào khu vực hạn chế', icon: OctagonX, alert: true, color: SERIES[4] },
  { key: 'vehicles', name: 'Phương tiện', hint: 'Lượt đọc biển số', icon: Car, color: SERIES[0] },
  { key: 'faces', name: 'Khuôn mặt', hint: 'Lượt nhận diện', icon: ScanFace, color: SERIES[1] },
];
export const topicOf = (key) => TOPICS.find((t) => t.key === key);

/** Nhóm camera theo nhiệm vụ, xếp theo thứ tự camera của lĩnh vực. */
export const GROUPS = [['all', 'Tất cả'], ['security', 'An ninh'], ['order', 'Trật tự đô thị'], ['traffic', 'Giao thông']];
const CAM_GROUP = ['order', 'security', 'security', 'security', 'security', 'order', 'traffic', 'security'];
export const camGroup = (cam) => CAM_GROUP[Number(cam.key.split('-').pop())];
export const taskGroup = (task) => (task.topic === 'violations' ? 'order' : 'security');

const AREAS = ['ubnd', 'cho', 'cong-vien', 'pho-di-bo'];
const NOW = {
  day: { violations: [0, 3, 1, 1], crowds: [0, 0, 0, 1], fights: [0, 1, 0, 0], zones: [0, 0, 0, 0] },
  week: { violations: [3, 20, 8, 10], crowds: [0, 1, 0, 3], fights: [0, 1, 0, 1], zones: [2, 0, 0, 0] },
  month: { violations: [12, 88, 33, 43], crowds: [0, 4, 2, 13], fights: [0, 4, 1, 3], zones: [7, 0, 1, 1] },
};
const BEFORE = {
  day: { violations: [0, 3, 1, 1], crowds: [0, 0, 0, 0], fights: [0, 0, 0, 0], zones: [1, 0, 0, 0] },
  week: { violations: [4, 21, 8, 11], crowds: [0, 1, 1, 3], fights: [0, 1, 0, 0], zones: [3, 0, 0, 0] },
  month: { violations: [11, 84, 32, 41], crowds: [0, 5, 2, 12], fights: [0, 3, 1, 3], zones: [9, 0, 1, 1] },
};
const FLOW = { vehicles: [980, 1720, 560, 1600], faces: [410, 420, 130, 280] };
const SCALE = { day: 1, week: 6.83, month: 29.1 };
const DRIFT = { day: 0.96, week: 0.98, month: 1.02 };
Object.keys(SCALE).forEach((r) => Object.keys(FLOW).forEach((k) => {
  NOW[r][k] = FLOW[k].map((v) => Math.round(v * SCALE[r]));
  BEFORE[r][k] = NOW[r][k].map((v) => Math.round(v * DRIFT[r]));
}));

/** Vụ việc đã xử lý sẵn trong ngày; cộng với việc đang mở thì bằng số cảnh báo hôm nay. */
export const CLOSED_TODAY = [
  { id: 'c1', topic: 'violations', title: 'Bàn ghế để trên vỉa hè', place: 'cho', ago: 52 },
  { id: 'c2', topic: 'fights', title: 'Xô xát giữa hai tiểu thương', place: 'cho', ago: 88 },
  { id: 'c3', topic: 'violations', title: 'Xe máy đỗ kín lối đi bộ', place: 'pho-di-bo', ago: 121 },
  { id: 'c4', topic: 'violations', title: 'Dựng mái che lấn lòng đường', place: 'cho', ago: 154 },
  { id: 'c5', topic: 'violations', title: 'Bán hàng rong trước cổng chợ', place: 'cho', ago: 183 },
];

const HOUR_WEIGHT = [2, 6, 9, 8, 6, 5, 4, 5, 6, 8, 9, 5];
const wave = (i) => 10 + 1.4 * Math.sin(i * 1.7) + 0.8 * Math.cos(i * 0.9);
const add = (a) => a.reduce((x, y) => x + y, 0);

/**
 * Tổng hợp theo kỳ và khu vực.
 * @param extra cảnh báo phát sinh trong buổi demo: [{ topic, place }]
 */
export function urbanSummary(range, area, extra = []) {
  const at = area ? [AREAS.indexOf(area)] : AREAS.map((_, i) => i);
  const plus = (k, i) => extra.filter((x) => x.topic === k && x.place === AREAS[i]).length;
  const cell = (k, i) => NOW[range][k][i] + plus(k, i);
  const topics = TOPICS.map((t) => ({ ...t, value: add(at.map((i) => cell(t.key, i))), prev: add(at.map((i) => BEFORE[range][t.key][i])) }));
  const days = range === 'week' ? 7 : 30;
  const labels = range === 'day' ? HOURS : Array.from({ length: days }, (_, i) => { const d = new Date(Date.now() - (days - 1 - i) * 864e5); return `${d.getDate()}/${d.getMonth() + 1}`; });
  const weight = (k, i) => (range === 'day' ? HOUR_WEIGHT[i] + ((i + k) % 4) * 0.3 : wave(i + k * 3));
  const lines = topics.map((t, k) => spread(t.value, labels.map((_, i) => weight(k, i))));
  const rows = labels.map((t, i) => Object.fromEntries([['t', t], ...topics.map((x, k) => [x.key, lines[k][i]])]));
  const byArea = (keys) => AREAS.map((id, i) => ({ id, value: add(keys.map((k) => cell(k, i))) }));
  return { topics, rows, byArea };
}
