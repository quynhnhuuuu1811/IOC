import roomVideo from '../assets/live-phong.mp4';
import yardVideo from '../assets/live-san-oto.mp4';

export const SIZES = { 1: [1, 1], 4: [2, 2], 6: [3, 2], 9: [3, 3], 16: [4, 4] }; // số ô: [cột, hàng]
const MAX = 16;
const KEY = 'aioc.exam.live';
const pack = (layout) => JSON.stringify([layout.size, layout.cells]);
const pad = (list) => Array.from({ length: MAX }, (_, i) => list[i] ?? null);

/**
 * Nguồn hình của một camera. Trình duyệt không phát được RTSP, nên khi nối thật thì trả về địa chỉ
 * mà máy chủ hình đã chuyển từ camera.stream sang dạng xem được trên web. Hiện dùng 2 hình minh họa: trong phòng và ngoài sân.
 */
export const streamOf = (camera, area) => (area?.kind === 'san' || area?.kind === 'xe' ? yardVideo : roomVideo);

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

/** Xếp nhiều camera vào các ô còn trống, hết ô thì dừng. Bỏ nhiều camera khỏi màn hình. */
export const fill = (layout, ids) => ids.reduce((next, id) => {
  const index = next.cells.findIndex((x, i) => !x && i < next.size);
  return index < 0 ? next : place(next, index, id);
}, layout);
export const drop = (layout, ids) => ({ ...layout, cells: layout.cells.map((id) => (ids.includes(id) ? null : id)) });

/** Đổi số ô. Camera nằm ngoài số ô mới được dồn vào các ô còn trống. */
export function resize(layout, size) {
  const cells = [...layout.cells];
  for (let i = size; i < MAX; i += 1) {
    const empty = cells.findIndex((id, k) => !id && k < size);
    if (cells[i] && empty >= 0) { cells[empty] = cells[i]; cells[i] = null; }
  }
  return { size, cells };
}
