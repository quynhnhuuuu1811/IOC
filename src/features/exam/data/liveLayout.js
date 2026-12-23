import roomVideo from '../assets/live-phong.mp4';
import carYardVideo from '../assets/live-san-oto.mp4';
import motoYardVideo from '../assets/live-san-xe-may.mp4';
import inCarVideo from '../assets/live-trong-xe.mp4';

export const SIZES = { 1: [1, 1], 4: [2, 2], 6: [3, 2], 9: [3, 3], 16: [4, 4] }; // số ô: [cột, hàng]
const MAX = 16;
const KEY = 'aioc.exam.live';
const pack = (layout) => JSON.stringify([layout.size, layout.cells]);
const pad = (list) => Array.from({ length: MAX }, (_, i) => list[i] ?? null);

/**
 * Nguồn hình của một camera. Trình duyệt không phát được RTSP, nên khi nối thật thì trả về địa chỉ
 * mà máy chủ hình đã chuyển từ camera.stream sang dạng xem được trên web. Hiện dùng hình minh họa theo loại khu vực.
 */
export function streamOf(camera, area) {
  if (area?.kind === 'xe') return inCarVideo;
  if (area?.kind === 'san') return area.vehicle === 'moto' ? motoYardVideo : carYardVideo;
  return roomVideo;
}

/** Bố cục: size là số ô đang hiện, cells là mã camera ở từng ô. Luôn giữ đủ 16 ô để đổi số ô không làm mất camera đã chọn. */
export function readLayout(db) {
  try {
    const [size, cells] = JSON.parse(localStorage.getItem(KEY));
    if (SIZES[size] && Array.isArray(cells)) return { size, cells: pad(cells.map((id) => (db.cameras.some((c) => c.id === id) ? id : null))) };
  } catch { /* chưa lưu lần nào hoặc dữ liệu hỏng thì dùng bố cục mặc định */ }
  const first = new Set(db.areas.filter((a) => a.centerId === db.centers[0]?.id).map((a) => a.id));
  return { size: 9, cells: pad(db.cameras.filter((c) => first.has(c.areaId)).slice(0, 9).map((c) => c.id)) };
}
export const saveLayout = (layout) => localStorage.setItem(KEY, pack(layout));
export const isSaved = (layout) => localStorage.getItem(KEY) === pack(layout);

/** Đặt camera vào một ô. Camera đang ở ô khác thì hai ô đổi chỗ cho nhau. */
export function place(layout, index, id) {
  const cells = [...layout.cells];
  const from = cells.indexOf(id);
  if (from >= 0) cells[from] = cells[index];
  cells[index] = id;
  return { ...layout, cells };
}
export const clear = (layout, index) => ({ ...layout, cells: layout.cells.map((id, i) => (i === index ? null : id)) });

/** Đổi số ô. Camera nằm ngoài số ô mới được dồn vào các ô còn trống. */
export function resize(layout, size) {
  const cells = [...layout.cells];
  for (let i = size; i < MAX; i += 1) {
    const empty = cells.findIndex((id, k) => !id && k < size);
    if (cells[i] && empty >= 0) { cells[empty] = cells[i]; cells[i] = null; }
  }
  return { size, cells };
}
