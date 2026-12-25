import roomVideo from '../assets/live-phong.mp4';
import yardVideo from '../assets/live-san-oto.mp4';

export const SIZES = { 1: [1, 1], 4: [2, 2], 6: [3, 2], 9: [3, 3], 16: [4, 4], 25: [5, 5], 36: [6, 6] };
const SIZE_LIST = Object.keys(SIZES).map(Number);
const MAX = SIZE_LIST.at(-1);
export const gridFor = (n) => SIZE_LIST.find((g) => g >= n) ?? MAX;
const KEY = 'aioc.exam.live';
const pack = (layout) => JSON.stringify([layout.size, layout.cells]);
const pad = (list) => Array.from({ length: MAX }, (_, i) => list[i] ?? null);

export const streamOf = (camera, area) => (area?.kind === 'san' || area?.kind === 'xe' ? yardVideo : roomVideo);

export function readLayout(db) {
  try {
    const [size, cells] = JSON.parse(localStorage.getItem(KEY));
    if (SIZES[size] && Array.isArray(cells)) return { size, cells: pad(cells.map((id) => (db.cameras.some((c) => c.id === id) ? id : null))) };
  } catch { }
  const first = new Set(db.areas.filter((a) => a.centerId === db.centers[0]?.id).map((a) => a.id));
  return { size: 4, cells: pad(db.cameras.filter((c) => first.has(c.areaId)).slice(0, 4).map((c) => c.id)) };
}
export const saveLayout = (layout) => localStorage.setItem(KEY, pack(layout));
export const isSaved = (layout) => localStorage.getItem(KEY) === pack(layout);

export function place(layout, index, id) {
  const cells = [...layout.cells];
  const from = cells.indexOf(id);
  if (from >= 0) cells[from] = cells[index];
  cells[index] = id;
  return { ...layout, cells };
}
export const clear = (layout, index) => ({ ...layout, cells: layout.cells.map((id, i) => (i === index ? null : id)) });

export function fill(layout, ids) {
  const active = layout.cells.slice(0, layout.size);
  const add = ids.filter((id) => !active.includes(id));
  if (!add.length) return layout;
  const needed = active.filter(Boolean).length + add.length;
  const size = Math.max(layout.size, gridFor(needed));
  const cells = pad(active);
  add.forEach((id) => {
    const empty = cells.findIndex((x, i) => !x && i < size);
    if (empty >= 0) cells[empty] = id;
  });
  return { size, cells };
}
export const drop = (layout, ids) => ({ ...layout, cells: layout.cells.map((id) => (ids.includes(id) ? null : id)) });

export function resize(layout, size) {
  const cells = [...layout.cells];
  for (let i = size; i < MAX; i += 1) {
    const empty = cells.findIndex((id, k) => !id && k < size);
    if (cells[i] && empty >= 0) { cells[empty] = cells[i]; cells[i] = null; }
  }
  return { size, cells };
}
