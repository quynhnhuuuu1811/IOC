import { readPhoto } from './photos';

/**
 * Đọc thẻ CCCD bằng thiết bị gắn ngoài. Hai nguồn, cùng trả về một dạng { cccd, name, dob, gender, address, photo }:
 * 1. Đầu quét mã QR: cắm USB, hoạt động như bàn phím, gõ nguyên chuỗi trong mã QR. Mã QR không có ảnh.
 * 2. Máy đọc chip: phần mềm của hãng chạy trên máy tính mở sẵn một cổng WebSocket, đọc xong thẻ thì gửi JSON sang trang.
 * Khi có máy thật thì chỉ sửa READER_URL, START_MESSAGE và KEYS theo tài liệu của hãng.
 */
export const READER_URL = 'ws://127.0.0.1:8765';
const START_MESSAGE = { action: 'read' };
const RETRY_AFTER = 3000;
/** Tên trường mà phần mềm của máy đọc có thể dùng, xét từ trái sang phải */
const KEYS = {
  cccd: ['cccd', 'idNumber', 'citizenId', 'soCccd'],
  name: ['name', 'fullName', 'hoTen'],
  dob: ['dob', 'dateOfBirth', 'birthday', 'ngaySinh'],
  gender: ['gender', 'sex', 'gioiTinh'],
  address: ['address', 'residence', 'placeOfResidence', 'diaChi'],
  photo: ['photo', 'faceImage', 'portrait', 'image', 'anh'],
};

/** Thẻ giả để trình diễn khi chưa có thiết bị. Đổi thành null khi đưa vào sử dụng thật. */
export const SAMPLE_CARD = { cccd: '046095120345', name: 'Trần Minh Khang', dob: '1995-08-17', gender: 'Nam', address: 'Phường Thuận Hóa, TP Huế', photo: 45 };

/** Nhận ddMMyyyy, dd/MM/yyyy hoặc yyyy-MM-dd, trả về yyyy-MM-dd; ngày không có thật thì trả về chuỗi rỗng */
function isoDate(text) {
  const value = String(text ?? '').trim();
  const [, d, m, y] = value.match(/^(\d{2})[/.-]?(\d{2})[/.-]?(\d{4})$/) ?? [];
  const iso = y ? `${y}-${m}-${d}` : value.slice(0, 10);
  const date = new Date(`${iso}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(iso) ? iso : '';
}
function genderOf(text) {
  const value = String(text ?? '').trim().normalize().toLowerCase();
  if (['nam', 'm', 'male'].includes(value)) return 'Nam';
  return ['nữ', 'nu', 'f', 'female'].includes(value) ? 'Nữ' : '';
}
const clean = (text) => String(text ?? '').trim().replace(/\s+/g, ' ').normalize();

/** Trả về null khi dữ liệu không phải của thẻ CCCD */
function toCard({ cccd, name, dob, gender, address }) {
  const card = { cccd: clean(cccd), name: clean(name).slice(0, 70), dob: isoDate(dob), gender: genderOf(gender), address: clean(address).slice(0, 150), photo: null };
  return /^\d{12}$/.test(card.cccd) && card.name ? card : null;
}

/** Chuỗi trong mã QR: số CCCD|số CMND cũ|họ tên|ngày sinh|giới tính|địa chỉ|ngày cấp. Thẻ mới có thể thêm trường ở cuối, phần đó bỏ qua. */
export function parseQr(text) {
  const [cccd, , name, dob, gender, address] = text.trim().split('|');
  return toCard({ cccd, name, dob, gender, address });
}

/** Ảnh trên chip là base64 hoặc data URL. Trình duyệt không mở được (như JPEG 2000) thì trả về null để cán bộ tải ảnh khác. */
async function chipPhoto(value) {
  if (!value) return null;
  try {
    const bytes = Uint8Array.from(window.atob(String(value).replace(/^data:[^,]*,/, '').replace(/\s/g, '')), (c) => c.charCodeAt(0));
    const type = bytes[0] === 0x89 ? 'image/png' : 'image/jpeg';
    return await readPhoto(new File([bytes], 'chip', { type }));
  } catch { return null; }
}

/**
 * Nối với máy đọc chip và chờ thẻ, mất kết nối thì tự nối lại. Trả về hàm ngắt kết nối.
 * onStatus(true | false): đã nối được hay chưa; onCard(thẻ); onError(): đọc thẻ không thành công.
 */
export function listenReader({ onStatus, onCard, onError }) {
  let socket;
  let timer;
  let stopped = false;
  const connect = () => {
    socket = new WebSocket(READER_URL);
    socket.onopen = () => { onStatus(true); socket.send(JSON.stringify(START_MESSAGE)); };
    socket.onclose = () => { if (!stopped) { onStatus(false); timer = window.setTimeout(connect, RETRY_AFTER); } };
    socket.onmessage = async ({ data }) => {
      let message;
      try { message = JSON.parse(data); } catch { return; }
      if (!message || typeof message !== 'object') return;
      if (message.error) { onError(); return; }
      const body = message.data ?? message;
      const raw = Object.fromEntries(Object.entries(KEYS).map(([key, names]) => [key, body[names.find((n) => body[n])]]));
      if (!raw.cccd) return; // tin báo trạng thái của máy, không phải dữ liệu thẻ
      const card = toCard(raw);
      const photo = card && await chipPhoto(raw.photo);
      if (stopped) return;
      if (card) onCard({ ...card, photo }); else onError();
    };
  };
  connect();
  return () => { stopped = true; window.clearTimeout(timer); socket.close(); };
}
