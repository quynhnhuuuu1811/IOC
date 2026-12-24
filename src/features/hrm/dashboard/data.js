// Số liệu mẫu của trang Tổng quan chấm công — chuyển nguyên từ public-hrm/redesign/dashboard.html
// (thời điểm demo cố định: Thứ Bảy 19/12/2026 16:05). Chỉ mục "Cần xử lý" lấy từ API (leave-requests?awaiting=me).

// Thứ tự trạng thái cố định: [ontime, late, early, leave, trip, absent]
export const ST = ['ontime', 'late', 'early', 'leave', 'trip', 'absent'];

// Hôm nay, số người theo phòng ban. lateMin: số phút đi muộn trung bình mỗi lượt.
export const DEPTS = [
  { id: 'BGD', name: 'Ban Giám đốc', size: 1, day: [0, 1, 0, 0, 0, 0], lateMin: 8 },
  { id: 'HCNS', name: 'Hành chính - Nhân sự', size: 8, day: [6, 1, 0, 1, 0, 0], lateMin: 8 },
  { id: 'KT', name: 'Kế toán', size: 9, day: [6, 1, 1, 1, 0, 0], lateMin: 10 },
  { id: 'KD', name: 'Kinh doanh', size: 15, day: [7, 3, 1, 1, 2, 1], lateMin: 15 },
  { id: 'KTH', name: 'Kỹ thuật', size: 12, day: [7, 3, 0, 1, 1, 0], lateMin: 11 },
  { id: 'CNTT', name: 'Công nghệ thông tin', size: 14, day: [8, 3, 1, 1, 0, 1], lateMin: 12 },
  { id: 'VH', name: 'Vận hành', size: 9, day: [5, 2, 0, 0, 1, 1], lateMin: 13 },
];

// Tổng toàn công ty của từng kỳ.
export const PERIOD = {
  day: { days: 1, range: '19/12', totals: null },
  week: { days: 6, range: '14 – 19/12', totals: { late: 74, early: 15, leave: 22, trip: 17, absent: 12 } },
  month: { days: 17, range: '01 – 19/12', totals: { late: 196, early: 38, leave: 64, trip: 42, absent: 26 } },
};
export const PERIOD_TITLE = { day: 'Hôm nay', week: 'Tuần này', month: 'Tháng 12' };

// Chia tổng cho phòng ban theo trọng số (phần dư lớn nhất); "đúng giờ" bù cho đủ sĩ số × số ngày.
function splitTotals(totals, days, weight) {
  const rows = DEPTS.map((d) => ({ ...d, v: ST.map(() => 0) }));
  ST.forEach((k, si) => {
    if (k === 'ontime') return;
    const tot = totals[k] || 0;
    const w = DEPTS.map((d) => weight(d, si));
    const W = w.reduce((a, b) => a + b, 0);
    const raw = w.map((x) => (tot * x) / W);
    const fl = raw.map(Math.floor);
    const rem = tot - fl.reduce((a, b) => a + b, 0);
    raw.map((x, i) => [x - fl[i], i]).sort((a, b) => b[0] - a[0]).slice(0, rem).forEach(([, i]) => fl[i]++);
    fl.forEach((n, i) => { rows[i].v[si] = n; });
  });
  rows.forEach((r) => { r.v[0] = r.size * days - r.v.slice(1).reduce((a, b) => a + b, 0); });
  return rows;
}

function buildPeriod(p) {
  const P = PERIOD[p];
  if (!P.totals) return DEPTS.map((d) => ({ ...d, v: [...d.day] }));
  return splitTotals(P.totals, P.days, (d, si) => d.day[si] + (0.6 * d.size) / 11);
}

export const pct = (a, b) => (b ? (a / b) * 100 : 0);
export const fmt = (n, d = 0) => Number(n).toLocaleString('vi-VN', { minimumFractionDigits: d, maximumFractionDigits: d });

/** Tổng của kỳ p cho các phòng ban thỏa `keep(id)`. */
export function periodTotals(p, keep) {
  const rows = buildPeriod(p).filter((r) => keep(r.id));
  const days = PERIOD[p].days;
  const v = ST.map(() => 0);
  let size = 0;
  let lateMin = 0;
  rows.forEach((r) => {
    r.v.forEach((n, i) => { v[i] += n; });
    size += r.size * days;
    lateMin += r.v[1] * r.lateMin;
  });
  const o = { size };
  ST.forEach((k, i) => { o[k] = v[i]; });
  o.present = o.ontime + o.late + o.early;
  o.on = o.ontime;
  o.away = o.size - o.present;
  o.lateAvg = o.late ? lateMin / o.late : 0;
  return o;
}

export const deptName = (id) => DEPTS.find((d) => d.id === id)?.name || id;
export const deptIdByName = (name) => DEPTS.find((d) => d.name === name)?.id || '';

export const CAMS = [
  { name: 'Cổng chính - Vào', place: 'Sảnh tầng 1 · chiều vào' },
  { name: 'Cổng chính - Ra', place: 'Sảnh tầng 1 · chiều ra' },
  { name: 'Camera khuôn mặt 01', place: 'Hành lang tầng 2' },
  { name: 'Hầm xe B1', place: 'Lối vào nhà xe', off: '15:12' },
];
export const FACEID = { online: 2, total: 2 };
