// Tiện ích GIS cho trang Sơ đồ mặt bằng (bản gốc: FloorplanDrawingPage — chế độ "gis").

export const DEFAULT_CENTER = [106.558491, 20.317133];

const ZONE_COLORS = ['#3b82f6', '#0f8540', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16', '#f97316', '#6366f1', '#14b8a6'];

/** Màu phân khu: meta.color / fill_color / stroke_color, ngược lại lấy theo id như bản gốc. */
export function zoneColor(z, idx = 0) {
  if (!z) return ZONE_COLORS[0];
  const c = z.color || z.meta?.color || z.meta?.fill_color || z.meta?.stroke_color;
  if (c) return c;
  const id = z.id ?? z.zone_id ?? z.code ?? '';
  if (typeof id === 'number' && Number.isFinite(id)) return ZONE_COLORS[Math.abs(id) % ZONE_COLORS.length];
  if (typeof id === 'string' && id.length) {
    const m = id.match(/\d+/);
    if (m) return ZONE_COLORS[Number(m[0]) % ZONE_COLORS.length];
    let h = 0;
    for (let i = 0; i < id.length; i++) { h = (h << 5) - h + id.charCodeAt(i); h |= 0; }
    return ZONE_COLORS[Math.abs(h) % ZONE_COLORS.length];
  }
  return ZONE_COLORS[Math.abs(idx) % ZONE_COLORS.length];
}

const validPt = (p) => Array.isArray(p) && p.length >= 2 && Number.isFinite(Number(p[0])) && Number.isFinite(Number(p[1]));
const normPts = (arr) => (Array.isArray(arr) ? arr.filter(validPt).map((p) => [Number(p[0]), Number(p[1])]) : []);

/** Đa giác GPS [[lng,lat],...] của một nút cây (tổ chức/site/khu vực/phân khu). */
export function gpsPolygon(node) {
  if (!node) return [];
  const meta = node.meta && typeof node.meta === 'object' ? node.meta : {};
  for (const c of [node.gps_polygon, meta.gps_polygon, meta.points_gps, meta.polygon_gps, node.points_gps, node.polygon_gps]) {
    const pts = normPts(c);
    if (pts.length) return pts;
  }
  return [];
}

/** Trọng tâm diện tích của đa giác (rơi về trung bình đỉnh nếu suy biến) — như hàm gốc trong hierarchyParser. */
export function centroid(pts) {
  if (!pts.length) return null;
  const n = pts.length;
  const avg = () => { const s = pts.reduce((a, p) => [a[0] + p[0], a[1] + p[1]], [0, 0]); return [s[0] / n, s[1] / n]; };
  if (n <= 2) return avg();
  const xs = pts.map((p) => p[0]); const ys = pts.map((p) => p[1]);
  const [x0, y0] = [Math.min(...xs), Math.min(...ys)];
  let a = 0; let cx = 0; let cy = 0;
  for (let i = 0; i < n; i++) {
    const [x1, y1] = [pts[i][0] - x0, pts[i][1] - y0];
    const [x2, y2] = [pts[(i + 1) % n][0] - x0, pts[(i + 1) % n][1] - y0];
    const w = x1 * y2 - x2 * y1;
    a += w; cx += (x1 + x2) * w; cy += (y1 + y2) * w;
  }
  a *= 0.5;
  if (Math.abs(a) > 1e-12) {
    const f = 1 / (6 * a); const c = [x0 + cx * f, y0 + cy * f];
    if (c[0] >= x0 && c[0] <= Math.max(...xs) && c[1] >= y0 && c[1] <= Math.max(...ys)) return c;
  }
  return avg();
}

/** Tâm của site: meta.center → latitude/longitude → trọng tâm đa giác. */
export function siteCenter(site) {
  if (!site) return null;
  const c = site.meta?.center;
  if (validPt(c)) return [Number(c[0]), Number(c[1])];
  if (site.latitude != null && site.longitude != null) return [Number(site.longitude), Number(site.latitude)];
  return centroid(gpsPolygon(site));
}

export const fmtLatLng = (lngLat) => (lngLat ? `${Number(lngLat[1]).toFixed(6)}, ${Number(lngLat[0]).toFixed(6)}` : '');

/** "lat, lng" → [lng, lat] (chấp nhận cả thứ tự ngược nếu nhận ra được). */
export function parseLatLng(str) {
  const nums = String(str || '').split(/[,;\s]+/).map((x) => x.trim()).filter(Boolean).map(Number);
  if (nums.length < 2 || nums.some((n) => !Number.isFinite(n))) return null;
  let [lat, lng] = nums;
  if (Math.abs(lat) > 90 && Math.abs(lng) <= 90) [lat, lng] = [lng, lat];
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  return [lng, lat];
}

/** Điểm trong đa giác (ray casting). */
export function pointInPolygon([x, y], poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i]; const [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

export const closeRing = (pts) => (pts.length ? [[...pts, pts[0]]] : []);
