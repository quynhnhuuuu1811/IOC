// Dữ liệu & hàm tiện ích cho trang Cần xử lý (chuyển từ public-hrm/redesign/can-xu-ly.html).

export const TODAY = '2026-12-19';

export const DEPTS = [
  { id: 'BGD', name: 'Ban Giám đốc' },
  { id: 'HCNS', name: 'Hành chính - Nhân sự' },
  { id: 'KT', name: 'Kế toán' },
  { id: 'KD', name: 'Kinh doanh' },
  { id: 'KTH', name: 'Kỹ thuật' },
  { id: 'CNTT', name: 'Công nghệ thông tin' },
  { id: 'VH', name: 'Vận hành' },
];
export const deptName = (id) => DEPTS.find((d) => d.id === id)?.name || id;

// Đơn mẫu của trang: khi khớp đơn từ API (cùng tên + ngày bắt đầu) thì dùng phần mô tả ở đây.
export const BASE_REQS = [
  { id: 1, type: 'leave', sub: 'Nghỉ phép năm', name: 'Trần Thu Hà', dept: 'KD', from: '21/12', to: '22/12', days: 2, why: 'Về quê có việc gia đình', sent: '2 giờ trước', meta: 'Phép năm còn <b>6/12 ngày</b>' },
  { id: 2, type: 'trip', sub: 'Công tác', name: 'Lê Quốc Bảo', dept: 'KTH', from: '21/12', to: '24/12', days: 4, why: 'Lắp đặt hệ thống camera tại Đà Nẵng', sent: '3 giờ trước', meta: 'Không cần chấm công trong thời gian công tác' },
  { id: 3, type: 'leave', sub: 'Nghỉ ốm', name: 'Phạm Thị Oanh', dept: 'CNTT', from: '19/12', to: '19/12', days: 1, why: 'Sốt, có giấy khám bệnh', sent: '09:12 hôm nay', meta: 'Trạng thái công: <b>Chờ duyệt đơn</b> (không tính nghỉ không phép)' },
  { id: 4, type: 'trip', sub: 'Công tác', name: 'Nguyễn Đức Phúc', dept: 'KD', from: '22/12', to: '23/12', days: 2, why: 'Gặp khách hàng tại Hà Nội', sent: 'Hôm qua', meta: 'Chuyến công tác thứ 3 trong tháng' },
  { id: 5, type: 'late', sub: 'Xin đi muộn', name: 'Võ Minh Khoa', dept: 'VH', from: '21/12', time: 'đến 09:30', why: 'Đưa con đi khám bệnh', sent: 'Hôm qua', meta: 'Đã đi muộn <b>8 lần</b> trong tháng' },
  { id: 6, type: 'late', sub: 'Xin về sớm', name: 'Đặng Thị Khánh', dept: 'KT', from: '19/12', time: 'về lúc 15:30', why: 'Đi làm thủ tục ngân hàng', sent: '10:40 hôm nay', meta: 'Đã về sớm <b>1 lần</b> trong tháng' },
  { id: 7, type: 'leave', sub: 'Nghỉ phép năm', name: 'Phạm Thanh Yến', dept: 'HCNS', from: '22/12', to: '23/12', days: 2, why: 'Đưa gia đình đi khám tổng quát', sent: '13:25 hôm nay', meta: 'Phép năm còn <b>7/12 ngày</b>' },
  { id: 8, type: 'trip', sub: 'Công tác', name: 'Mai Anh Tuấn', dept: 'KTH', from: '19/12', to: '20/12', days: 2, why: 'Bảo trì hệ thống camera AI tại Bình Dương', sent: '08:15 hôm nay', meta: 'Kèm biên bản kiểm tra hiện trường' },
  { id: 9, type: 'late', sub: 'Xin đi muộn', name: 'Trịnh Minh Châu', dept: 'CNTT', from: '19/12', time: 'đến 09:00', why: 'Hỗ trợ nâng cấp server đêm qua', sent: '07:50 hôm nay', meta: 'Có <b>3,5 giờ OT</b> đã duyệt tuần này' },
  { id: 10, type: 'leave', sub: 'Việc riêng', name: 'Lâm Ngọc Hân', dept: 'KT', from: '21/12', to: '21/12', days: 1, why: 'Làm thủ tục hành chính', sent: 'Hôm qua', meta: 'Phép năm còn <b>5/12 ngày</b>' },
  { id: 11, type: 'trip', sub: 'Công tác', name: 'Huỳnh Gia Huy', dept: 'KD', from: '23/12', to: '24/12', days: 2, why: 'Trình bày giải pháp Smart Face tại Cần Thơ', sent: 'Hôm qua', meta: 'Gặp khách hàng doanh nghiệp mới' },
  { id: 12, type: 'late', sub: 'Xin về sớm', name: 'Hoàng Thu Yến', dept: 'VH', from: '22/12', time: 'về lúc 15:30', why: 'Khám định kỳ nha khoa', sent: 'Hôm qua', meta: 'Chưa đi muộn/về sớm trong tháng' },
];

export const TYPE_OPTS = [['all', 'Tất cả loại đơn'], ['leave', 'Nghỉ phép'], ['trip', 'Công tác'], ['late', 'Đi muộn · về sớm']];

/* ---- ngày tháng ---- */
const pd = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); };
const iso = (d) => d.toISOString().slice(0, 10);
export const addD = (s, n) => iso(new Date(pd(s).getTime() + n * 864e5));
export const dm = (s) => `${s.slice(8, 10)}/${s.slice(5, 7)}`;
const WD = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
export const fromDM = (s) => (s ? `2026-${s.slice(3, 5)}-${s.slice(0, 2)}` : null);

export function rangeOf(rng, from, to) {
  if (rng === 'day') return [TODAY, TODAY];
  if (rng === 'week') { const mon = addD(TODAY, -((pd(TODAY).getUTCDay() + 6) % 7)); return [mon, addD(mon, 6)]; }
  if (rng === 'month') return [`${TODAY.slice(0, 8)}01`, iso(new Date(Date.UTC(+TODAY.slice(0, 4), +TODAY.slice(5, 7), 0)))];
  return from <= to ? [from, to] : [to, from];
}
export const rangeLabel = ([f, t]) => (f === t ? `${WD[pd(f).getUTCDay()]}, ${dm(f)}/${f.slice(0, 4)}` : `${dm(f)} – ${dm(t)}/${t.slice(0, 4)}`);
export const overlaps = (a, b, [f, t]) => a <= t && (b || a) >= f;

export const norm = (s) => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();

/** Chuyển đơn từ API thành dòng của bảng (gộp mô tả của đơn mẫu nếu khớp). */
export function toRow(x) {
  const dmOf = (s) => `${s.slice(8, 10)}/${s.slice(5, 7)}`;
  const base = BASE_REQS.find((r) => r.name === x.employee_name && fromDM(r.from) === x.start_date);
  const [k, ...rest] = String(x.reason || '').split(' · ');
  const type = x.request_type === 'business_trip' ? 'trip' : (x.request_type === 'late' || x.request_type === 'early') ? 'late' : 'leave';
  const own = {
    type,
    sub: type === 'trip' ? 'Công tác' : rest.length ? k : 'Nghỉ phép',
    name: x.employee_name,
    dept: DEPTS.find((d) => d.name === x.department_name)?.id || '',
    from: dmOf(x.start_date), to: dmOf(x.end_date || x.start_date), days: x.days_count,
    why: type === 'trip' ? k + (rest.length ? ` · ${rest.join(' · ')}` : '') : (rest.length ? rest.join(' · ') : k),
    sent: x.created_at ? `${x.created_at.slice(11, 16)} ${dmOf(x.created_at.slice(0, 10))}` : '',
    meta: x.is_late_submission ? `<b>Gửi muộn:</b> ${x.late_reason || 'Bổ sung sau ngày phát sinh'}` : 'Gửi từ trang cá nhân',
  };
  return {
    ...(base || own),
    id: x.id,
    code: x.employee_code || x.user_code || '',
    startDate: x.start_date,
    endDate: x.end_date || x.start_date,
    slaStatus: x.sla_status || 'on_time',
    isLateSubmission: !!x.is_late_submission,
    approvals: x.approvals || [],
    raw: x,
  };
}
