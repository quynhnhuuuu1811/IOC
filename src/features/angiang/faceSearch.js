import { photoOf } from './photos';
import { shotOf } from './shots';

/* Tìm người theo ảnh, bản mẫu: so độ sáng tối của ảnh thu nhỏ, chạy ngay trên trình duyệt và không gửi ảnh đi đâu.
   Bản thật thay hàm này bằng dịch vụ nhận diện khuôn mặt. */
const N = 40;
/** Điểm so ảnh từ 0,9 trở xuống coi như không giống, từ 0,98 là cùng một tấm ảnh */
const percent = (v) => Math.round(Math.min(1, Math.max(0, (v - 0.9) / 0.08)) * 100);
const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
/** Thu một vùng vuông của ảnh về N x N điểm xám, đã trừ trung bình và chuẩn hóa */
function sign(img, scale = 1, dy = 0) {
  const c = document.createElement('canvas'); c.width = N; c.height = N; const g = c.getContext('2d', { willReadFrequently: true }); const w = img.naturalWidth, h = img.naturalHeight; const s = Math.min(w, h) * scale;
  g.imageSmoothingQuality = 'high'; g.drawImage(img, (w - s) / 2, Math.max(0, Math.min(h - s, (h - s) * (0.5 + dy))), s, s, 0, 0, N, N); const d = g.getImageData(0, 0, N, N).data;
  const v = Array.from({ length: N * N }, (_, i) => d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11); const m = v.reduce((a, b) => a + b, 0) / v.length; const len = Math.hypot(...v.map((x) => x - m)) || 1; return v.map((x) => (x - m) / len);
}
const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
const known = new Map(); const signOf = (src) => { if (!known.has(src)) known.set(src, load(src).then((i) => sign(i))); return known.get(src); };

/** people: [mã, hồ sơ, một lượt nhận diện nếu có]. Trả về { mã: phần trăm giống } của những người giống ảnh từ min phần trăm. Cách so này chỉ nhận ra đúng tấm ảnh đã có, không nhận ra cùng một người ở ảnh khác */
export async function findByPhoto(url, people, min) {
  const img = await load(url); const tries = [1, 0.9, 0.8, 0.7, 0.6].flatMap((s) => (s === 1 ? [0] : [-0.45, -0.37, -0.2, 0]).map((dy) => sign(img, s, dy)));
  const out = await Promise.all(people.map(async ([id, p, f]) => { const own = await Promise.all([photoOf(p), shotOf(f)].filter(Boolean).map(signOf)); return [id, Math.max(...own.flatMap((a) => tries.map((b) => dot(a, b))))]; }));
  return Object.fromEntries(out.map(([id, v]) => [id, percent(v)]).filter(([, v]) => v >= min));
}
