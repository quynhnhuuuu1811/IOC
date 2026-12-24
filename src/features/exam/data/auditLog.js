import { indexBy } from './examStore';
import { fileName, fold } from './sheetTable';
import { downloadWorkbook } from './xlsx';

/** Phân nhóm nhật ký theo tên thao tác, tên này do các hàm ghi trong examStore.js đặt */

export const LOG_GROUPS = {
  auth: { label: 'Đăng nhập, đăng xuất', tone: 'neutral' },
  data: { label: 'Thay đổi dữ liệu', tone: 'neutral' },
  review: { label: 'Xử lý hậu kiểm', tone: 'neutral' },
  sheet: { label: 'Nhập, xuất dữ liệu', tone: 'neutral' },
  config: { label: 'Thay đổi cấu hình', tone: 'neutral' },
};
const ACTIONS = {
  'Đăng nhập': ['auth', 'Tài khoản'],
  'Đăng xuất': ['auth', 'Tài khoản'],
  'Tạo kỳ thi': ['data', 'Kỳ thi'],
  'Sửa kỳ thi': ['data', 'Kỳ thi'],
  'Xóa kỳ thi': ['data', 'Kỳ thi'],
  'Cập nhật ngày thi': ['data', 'Kỳ thi'],
  'Thêm thí sinh': ['data', 'Thí sinh'],
  'Sửa thí sinh': ['data', 'Thí sinh'],
  'Xóa thí sinh khỏi kỳ thi': ['data', 'Thí sinh'],
  'Xóa hồ sơ thí sinh': ['data', 'Thí sinh'],
  'Cập nhật ảnh nhận diện': ['data', 'Thí sinh'],
  'Xác nhận thủ công': ['review', 'Hồ sơ hậu kiểm'],
  'Phân công hậu kiểm': ['review', 'Hồ sơ hậu kiểm'],
  'Kết luận hậu kiểm': ['review', 'Hồ sơ hậu kiểm'],
  'Mở lại hồ sơ hậu kiểm': ['review', 'Hồ sơ hậu kiểm'],
  'Rà soát lượt chờ': ['review', 'Hồ sơ hậu kiểm'],
  'Nhập danh sách từ Excel': ['sheet', 'Thí sinh'],
  'Xuất danh sách ra Excel': ['sheet', 'Danh sách xuất'],
  'Xuất báo cáo': ['sheet', 'Danh sách xuất'],
  'Import khu vực': ['sheet', 'Khu vực'],
  'Import camera': ['sheet', 'Camera'],
  'Import Face Terminal': ['sheet', 'Face Terminal'],
  'Thêm cơ sở': ['config', 'Khu vực'],
  'Sửa cơ sở': ['config', 'Khu vực'],
  'Xóa cơ sở': ['config', 'Khu vực'],
  'Thêm khu vực': ['config', 'Khu vực'],
  'Sửa khu vực': ['config', 'Khu vực'],
  'Xóa khu vực': ['config', 'Khu vực'],
  'Gán camera': ['config', 'Camera'],
  'Thêm camera': ['config', 'Camera'],
  'Sửa camera': ['config', 'Camera'],
  'Xóa camera': ['config', 'Camera'],
  'Thêm Face Terminal': ['config', 'Face Terminal'],
  'Sửa Face Terminal': ['config', 'Face Terminal'],
  'Xóa Face Terminal': ['config', 'Face Terminal'],
};
export const LOG_OBJECTS = [...new Set(Object.values(ACTIONS).map(([, object]) => object))];

const two = (n) => String(n).padStart(2, '0');
export const timeText = (ms) => { const d = new Date(ms); return `${two(d.getDate())}/${two(d.getMonth() + 1)}/${d.getFullYear()} ${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())}`; };
export function lengthText(ms) {
  const minutes = Math.round(ms / 60_000);
  return [minutes >= 60 && `${Math.floor(minutes / 60)} giờ`, (minutes % 60 > 0 || minutes < 60) && `${minutes % 60} phút`].filter(Boolean).join(' ');
}

/** Mỗi dòng là một thao tác kèm phiên làm việc và người thực hiện, mới nhất ở trên */
export function logsOf(db) {
  const sessions = indexBy(db.sessions, 'id');
  const accounts = indexBy(db.accounts, 'username');
  return db.auditLogs.map((log) => {
    const session = sessions[log.sessionId];
    const [group, object] = ACTIONS[log.action] ?? ['data', 'Khác'];
    return { ...log, session, account: accounts[session.username], group, object, when: timeText(log.at) };
  }).sort((a, b) => b.at - a.at || b.id - a.id);
}

/** Lọc theo mọi ô trừ nhóm thao tác, vì số trên từng nhóm phải đếm trước khi chọn nhóm */
export function logFilter(view) {
  const from = view.from ? new Date(view.from).getTime() : -Infinity;
  const to = view.to ? new Date(view.to).getTime() + 59_999 : Infinity;
  const words = fold(view.query);
  return ({ at, session, account, object, action, target }) => at >= from && at <= to && (!view.username || session.username === view.username)
    && (!view.object || object === view.object) && (!view.live || (view.live === 'on') === !session.end)
    && (!words || fold(`${account.name} ${session.username} ${session.ip} ${session.device} ${session.id} ${action} ${target}`).includes(words));
}

/** Gom các thao tác về phiên của chúng, giữ thứ tự mới nhất ở trên */
export function sessionsOf(logs) {
  const groups = new Map();
  for (const log of logs) {
    if (!groups.has(log.sessionId)) groups.set(log.sessionId, { ...log.session, account: log.account, logs: [] });
    groups.get(log.sessionId).logs.push(log);
  }
  return [...groups.values()];
}

export const exportLogs = (logs) => downloadWorkbook(fileName('Nhat ky he thong'), [{
  name: 'Nhật ký hệ thống',
  columns: ['STT', 'Thời gian', 'Người dùng', 'Tài khoản', 'Địa chỉ IP', 'Thiết bị', 'Mã phiên', 'Nhóm thao tác', 'Loại dữ liệu', 'Thao tác', 'Nội dung'],
  rows: logs.map((l, i) => [i + 1, l.when, l.account.name, l.session.username, l.session.ip, l.session.device, l.sessionId, LOG_GROUPS[l.group].label, l.object, l.action, l.target]),
}]);
