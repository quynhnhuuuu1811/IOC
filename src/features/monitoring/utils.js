// Hàm tiện ích cho màn Giám sát trực tiếp (chuyển từ LiveMonitoring / PtzPad của bản gốc).

export const GRID_SIZES = [1, 4, 6, 8, 9, 16, 25, 36, 49, 64, 81, 100];

const GRID_LABELS = { 1: '1 x 1', 4: '2 x 2', 6: '1 + 5', 8: '1 + 7', 9: '3 x 3', 16: '4 x 4', 25: '5 x 5', 36: '6 x 6', 49: '7 x 7', 64: '8 x 8', 81: '9 x 9', 100: '10 x 10' };
export const gridLabel = (n) => GRID_LABELS[n] ?? `${n} ô`;

// Lớp lưới theo bản gốc (6 → 3x3 với ô đầu 2x2, 8 → 4x4 với ô đầu 3x3).
export const GRID_CLASS = {
  1: 'grid-cols-1 grid-rows-1',
  4: 'grid-cols-2 grid-rows-2',
  6: 'grid-cols-3 grid-rows-3',
  8: 'grid-cols-4 grid-rows-4',
  9: 'grid-cols-3 grid-rows-3',
  16: 'grid-cols-4 grid-rows-4',
  25: 'grid-cols-5 grid-rows-5',
  36: 'grid-cols-6 grid-rows-6',
  49: 'grid-cols-7 grid-rows-[repeat(7,minmax(0,1fr))]',
  64: 'grid-cols-8 grid-rows-[repeat(8,minmax(0,1fr))]',
  81: 'grid-cols-9 grid-rows-[repeat(9,minmax(0,1fr))]',
  100: 'grid-cols-10 grid-rows-[repeat(10,minmax(0,1fr))]',
};

/** Ô đầu tiên của bố cục 6 / 8 ô chiếm khối lớn */
export const cellSpan = (gridSize, i) => (i === 0 && gridSize === 6 ? 'col-span-2 row-span-2' : i === 0 && gridSize === 8 ? 'col-span-3 row-span-3' : '');

/** Ô lưới nhỏ nhất đủ chứa n camera */
export const gridFor = (n) => GRID_SIZES.find((g) => g >= n) ?? 100;

export const isOnline = (c) => String(c?.status ?? '').toUpperCase() === 'ONLINE';

/** "2 ngày 23 giờ" kể từ lần trực tuyến cuối */
export function sinceText(iso, now = Date.now()) {
  const t = iso ? new Date(iso).getTime() : NaN;
  if (!Number.isFinite(t)) return '';
  const mins = Math.max(0, Math.floor((now - t) / 60000));
  const d = Math.floor(mins / 1440);
  const h = Math.floor((mins % 1440) / 60);
  const m = mins % 60;
  if (d > 0) return `${d} ngày ${h} giờ`;
  if (h > 0) return `${h} giờ ${m} phút`;
  return `${m} phút`;
}

/** Dòng phụ hiển thị dưới tên camera ngoại tuyến */
export function offlineSubtitle(c) {
  if (isOnline(c)) return '';
  const s = String(c?.status ?? '').toUpperCase();
  if (s === 'MAINTENANCE') return 'Bảo trì';
  const since = sinceText(c?.last_online_at);
  return since ? `Đang tắt · ${since}` : 'Đang tắt';
}

/**
 * Dựng cây Địa điểm → Khu vực → Phân khu từ /user-management/hierarchy/tree,
 * gắn camera vào nút sâu nhất khớp; camera không khớp vào nhóm "Chưa phân khu".
 * Chỉ giữ các nhánh có camera (như bản gốc).
 */
export function buildTree(tree, cameras) {
  const sites = (Array.isArray(tree) ? tree : []).flatMap((o) => o.sites ?? []);
  const used = new Set();
  const take = (pred) => cameras.filter((c) => !used.has(c.id) && pred(c)).map((c) => { used.add(c.id); return c; });

  const nodes = sites.map((s) => {
    const areas = (s.areas ?? []).map((a) => {
      const zones = (a.zones ?? []).map((z) => ({
        key: `zone-${z.zone_id}`, level: 'zone', label: z.name, children: [],
        cameras: take((c) => String(c.zone_id) === String(z.zone_id)),
      }));
      return { key: `area-${a.area_id}`, level: 'area', label: a.name, children: zones, cameras: take((c) => String(c.area_id) === String(a.area_id)) };
    });
    return { key: `site-${s.site_id}`, level: 'site', label: s.name, children: areas, cameras: take((c) => String(c.site_id) === String(s.site_id)) };
  });
  const rest = cameras.filter((c) => !used.has(c.id));
  if (rest.length) nodes.push({ key: 'unassigned', level: 'unassigned', label: 'Chưa phân khu', children: [], cameras: rest });

  const finalize = (n) => {
    n.children = n.children.map(finalize).filter((x) => x.total > 0);
    const all = [...n.cameras, ...n.children.flatMap((x) => x.all)];
    return { ...n, all, total: all.length, online: all.filter(isOnline).length, offline: all.filter((c) => !isOnline(c)).length };
  };
  const out = nodes.map(finalize).filter((n) => n.total > 0);
  const branchKeys = [];
  const walk = (n) => { branchKeys.push(n.key); n.children.forEach(walk); };
  out.forEach(walk);
  return { nodes: out, branchKeys };
}

/** Tùy chọn Địa điểm / Khu vực / Phân khu cho bộ lọc trên thanh công cụ */
export function hierarchyOptions(tree, site, area) {
  const sites = (Array.isArray(tree) ? tree : []).flatMap((o) => o.sites ?? []);
  const siteOpts = sites.map((s) => ({ value: String(s.site_id), label: s.name }));
  const areaSrc = sites.filter((s) => site === 'all' || String(s.site_id) === site).flatMap((s) => s.areas ?? []);
  const areaOpts = areaSrc.map((a) => ({ value: String(a.area_id), label: a.name }));
  const zoneOpts = areaSrc.filter((a) => area === 'all' || String(a.area_id) === area)
    .flatMap((a) => a.zones ?? []).map((z) => ({ value: String(z.zone_id), label: z.name }));
  return { sites: siteOpts, areas: areaOpts, zones: zoneOpts };
}
