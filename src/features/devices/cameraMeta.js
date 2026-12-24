// Tiện ích dữ liệu cho màn Quản lý camera: cây phân cấp, Module AI, trạng thái.
import { assetUrl, listOf, unwrap } from '@/lib/api';

export const STATUS_LABEL = { ONLINE: 'Trực tuyến', OFFLINE: 'Ngoại tuyến', MAINTENANCE: 'Bảo trì' };
export const statusOf = (c) => String(c?.status || '').trim().toUpperCase();

/** Gom Cơ sở / Phân khu / Zone từ /user-management/hierarchy/tree */
export function parseHierarchy(body) {
  const d = unwrap(body);
  const orgs = Array.isArray(d) ? d : d ? [d] : [];
  const sites = []; const areas = []; const zones = [];
  for (const org of orgs) {
    for (const s of org?.sites ?? []) {
      sites.push({ id: s.site_id, name: s.name, code: s.code, orgId: org.organization_id });
      for (const a of s.areas ?? []) {
        areas.push({ id: a.area_id, name: a.name, code: a.code, siteId: s.site_id });
        for (const z of a.zones ?? []) zones.push({ id: z.zone_id, name: z.name, code: z.code, areaId: a.area_id, siteId: s.site_id });
      }
    }
  }
  return { orgs, sites, areas, zones };
}

// Nhóm bài toán AI hiển thị trong tab "Module AI" (theo bản gốc)
export const AI_CATEGORIES = [
  { key: 'all', label: 'Tất cả bài toán AI' },
  { key: 'security', label: 'An ninh & an toàn chung' },
  { key: 'traffic', label: 'Giao thông & biển số' },
  { key: 'environment', label: 'Môi trường' },
];
const TRAFFIC = new Set(['SIDEWALK_ENCROACHMENT', 'PLATE']);
const ENVIRONMENT = new Set(['DANGER_ZONE_HAND_INTRUSION', 'LITTERING_DETECTION', 'WATER_LEVEL_DETECTION', 'FIRE']);
export const categoryOf = (code) => (TRAFFIC.has(code) ? 'traffic' : ENVIRONMENT.has(code) ? 'environment' : 'security');

/** Danh sách Module AI gán được cho camera: con của nhóm Anomaly trước, sau đó các module gốc (bỏ nhóm bán lẻ). */
export function assignableModules(body) {
  const all = listOf(body);
  const anomaly = all.find((m) => m.code === 'ANOMALY');
  const isRetail = (m) => /^RETAIL/.test(m.code);
  const children = all.filter((m) => m.module_type === 'AI' && anomaly && m.parent_id === anomaly.id && !isRetail(m));
  const roots = all.filter((m) => m.module_type === 'AI' && !m.parent_id && !isRetail(m));
  const byCode = (a, b) => a.code.localeCompare(b.code);
  return [...children.sort(byCode), ...roots.sort(byCode)];
}

/** Toàn bộ Module AI cho bộ lọc "Dịch vụ AI" */
export function filterModules(body) {
  return listOf(body).filter((m) => m.code);
}

export const snapshotUrl = (c) => assetUrl(`/api/v1/cameras/${encodeURIComponent(c.code)}/snapshot`);
