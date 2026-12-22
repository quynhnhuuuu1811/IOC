// Chuẩn hóa cây tổ chức (bản gốc: HierarchyPage chunk — La/wt/X/ze) và tiện ích mã slug (slugUtils).

export const MAX_ORG_CODE = 50;
export const MAX_CODE = 64;
export const MAX_NAME = 255;

/** Cơ sở mặc định (meta.is_default) */
export function isDefaultSite(n) {
  const v = n?.meta?.is_default;
  return v === true || v === 'true' || v === 1;
}

/** Nút đang dừng hoạt động (bản thân hoặc cấp trên) */
export function isInactive(n) {
  return n ? n.is_active === false || n.status === 'inactive' || n.status === 'paused' || n.status === 'OFFLINE' || n.orgStatus === 'inactive' : false;
}

/** API → cây có type/key/parentKey (giữ nguyên trạng thái kế thừa từ cấp trên như bản gốc) */
export function normalizeTree(raw) {
  const list = Array.isArray(raw) ? raw : Array.isArray(raw?.tree) ? raw.tree : Array.isArray(raw?.data) ? raw.data : [];
  return list
    .filter((o) => o && Number(o.organization_id || o.id || 0) !== 0 && String(o.code || '').trim().toUpperCase() !== 'SYSTEM')
    .map((o) => {
      const orgId = o.organization_id || o.id;
      const orgKey = `org-${orgId}`;
      const orgActive = o.is_active !== false && o.status !== 'inactive' && o.status !== 'paused';
      const orgStatus = orgActive ? 'active' : 'inactive';
      const sites = (Array.isArray(o.sites) ? o.sites : []).map((s) => {
        const siteId = s.site_id || s.id;
        const siteKey = `site-${siteId}`;
        const siteActive = orgActive && s.is_active !== false && s.status !== 'inactive';
        const areas = (Array.isArray(s.areas) ? s.areas : []).map((a) => {
          const areaId = a.area_id || a.id;
          const areaKey = `area-${areaId}`;
          const areaActive = siteActive && a.is_active !== false && a.status !== 'inactive';
          const zones = (Array.isArray(a.zones) ? a.zones : []).map((z) => {
            const zoneId = z.zone_id || z.id;
            const own = z.is_active !== false && z.status !== 'inactive' && z.status !== 'OFFLINE' && z?.meta?.status !== 'OFFLINE';
            return { ...z, id: zoneId, zone_id: zoneId, area_id: areaId, site_id: siteId, organization_id: orgId, is_active: areaActive && own, _parentInactive: !areaActive, orgStatus, type: 'zone', key: `zone-${zoneId}`, parentKey: areaKey, children: [] };
          });
          return { ...a, id: areaId, area_id: areaId, site_id: siteId, organization_id: orgId, is_active: areaActive, _parentInactive: !siteActive, orgStatus, type: 'area', key: areaKey, parentKey: siteKey, children: zones };
        });
        return { ...s, id: siteId, site_id: siteId, organization_id: orgId, is_active: siteActive, _parentInactive: !orgActive, orgStatus, type: 'site', key: siteKey, parentKey: orgKey, _originalAreas: areas, children: areas };
      });
      return { ...o, id: orgId, organization_id: orgId, is_active: orgActive, _parentInactive: false, status: orgStatus, orgStatus, type: 'organization', key: orgKey, parentKey: null, children: sites };
    });
}

/** Cây → danh sách phẳng theo thứ tự hiển thị, kèm depth */
export function flattenTree(roots) {
  const out = [];
  const walk = (nodes, depth) => {
    for (const n of nodes) {
      out.push({ ...n, depth });
      if (n.children?.length) walk(n.children, depth + 1);
    }
  };
  walk(roots, 0);
  return out;
}

/** Tạo mã slug từ tên (bản gốc: slugUtils.s) */
export function slugify(s) {
  if (!s || typeof s !== 'string') return '';
  return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd')
    .replace(/[^a-z0-9\s_-]/g, '').trim().replace(/[\s_]+/g, '-').replace(/-+/g, '-').replace(/^-+|-+$/g, '');
}

/** Mã hợp lệ (bản gốc: slugUtils.i) */
export const isValidSlug = (s) => typeof s === 'string' && !!s.trim() && /^[a-z0-9_-]+$/.test(s.trim());

/** Thông điệp lỗi API (bản gốc: Y) */
export function errorMessage(e) {
  const status = e?.status;
  const detail = e?.body?.detail || e?.body?.message || e?.message;
  if (status === 403 || (typeof detail === 'string' && /permission|forbidden|khong co quyen/i.test(detail))) return 'KHÔNG CÓ QUYỀN THỰC HIỆN THAO TÁC NÀY';
  return typeof detail === 'string' && detail ? detail : 'Có lỗi xảy ra';
}
