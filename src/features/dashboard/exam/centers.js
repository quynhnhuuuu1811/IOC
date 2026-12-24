// Dữ liệu trung tâm sát hạch suy ra từ camera mẫu, cùng quy ước với bản gốc:
// camera tắt ≤ 7 ngày là "Đang tắt", quá 7 ngày là "Mất kết nối"; trung tâm theo trạng thái camera của nó.
import { createContext, useContext } from 'react';
import { Car, Flame, Footprints, HardHat, Mic, ScanFace, Shield } from 'lucide-react';

const DAY = 864e5;
export const camStatus = (c, now = Date.now()) => (c.status === 'online' ? 'active' : now - c.since > 7 * DAY ? 'disconnected' : 'off');

export function buildCenters(places, cams, regions) {
  return places.map((p) => {
    const own = cams.filter((c) => c.place === p.id);
    const n = countStatus(own);
    const status = n.active ? 'active' : n.disconnected === own.length ? 'disconnected' : 'resting';
    return { ...p, regionName: regions.find((r) => r.id === p.region)?.name ?? '', address: p.address ?? '', cams: own, n, status, lastAt: n.active ? null : Math.max(...own.map((c) => c.since)) };
  });
}
/** Gom trung tâm theo khu vực; vị trí khu vực trên bản đồ là trung bình toạ độ các trung tâm. */
export function groupRegions(regions, centers) {
  return regions.map((r) => {
    const list = centers.filter((c) => c.region === r.id); const avg = (k) => list.reduce((s, c) => s + c[k], 0) / list.length;
    return { ...r, centers: list, lng: avg('lng'), lat: avg('lat') };
  }).filter((r) => r.centers.length);
}
export const byName = (list) => [...list].sort((a, b) => a.name.localeCompare(b.name, 'vi'));
export const countStatus = (cams) => cams.reduce((m, c) => { m[camStatus(c)] += 1; m.total += 1; return m; }, { total: 0, active: 0, off: 0, disconnected: 0 });
export const countCenters = (list) => list.reduce((m, c) => { m[c.status] += 1; m.total += 1; return m; }, { total: 0, active: 0, resting: 0, disconnected: 0 });

export function lastSeen(at) {
  if (at == null) return 'Đang hoạt động';
  const m = Math.floor((Date.now() - at) / 6e4);
  if (m < 1) return 'Vừa xong';
  if (m < 60) return `${m} phút trước`;
  return m < 1440 ? `${Math.floor(m / 60)} giờ trước` : `${Math.floor(m / 1440)} ngày trước`;
}
/** Chia phần trăm nguyên, tổng luôn đủ 100. */
export function percents(values) {
  const total = values.reduce((a, b) => a + b, 0);
  if (!total) return values.map(() => 0);
  const raw = values.map((v) => (v / total) * 100); const out = raw.map(Math.floor);
  const order = raw.map((v, i) => [v - out[i], i]).sort((a, b) => b[0] - a[0]);
  for (let i = 0, left = 100 - out.reduce((a, b) => a + b, 0); i < left; i += 1) out[order[i][1]] += 1;
  return out;
}
export const fold = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase().trim();

const OFF = { dot: 'bg-slate-400 dark:bg-slate-500', badge: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200/90 dark:border-slate-700', label: 'Đang tắt' };
export const STATUS = {
  active: { dot: 'bg-[#0f8540]', badge: 'bg-emerald-50 dark:bg-emerald-950/50 text-[#0c7237] dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-800/70', label: 'Đang hoạt động' },
  resting: OFF, off: OFF,
  disconnected: { dot: 'bg-rose-500', badge: 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border-rose-200/80 dark:border-rose-800/70', label: 'Mất kết nối' },
};

/** Biểu tượng và màu từng mô-đun AI theo bảng màu bản gốc. */
export const MODULE_LOOK = {
  face: [ScanFace, '#8b5cf6'], plate: [Car, '#3b82f6'], zone: [Shield, '#0f8540'], fire: [Flame, '#ef4444'],
  stt: [Mic, '#2563eb'], ppe: [HardHat, '#0f8540'], footfall: [Footprints, '#14b8a6'],
};

const Ctx = createContext(null);
export const CentersProvider = Ctx.Provider;
export const useCenters = () => useContext(Ctx);
