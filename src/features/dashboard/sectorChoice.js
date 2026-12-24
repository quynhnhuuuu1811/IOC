// Quản lý lĩnh vực đang xem theo URL (/<sectorId>/...) và sessionStorage.
import { SECTORS, findSector } from './sectors';

const KEY = 'aioc_demo_linh_vuc';
/** Màn tổng quan gộp mọi lĩnh vực */
export const ALL_SECTORS = 'tat-ca';
export const SECTOR_IDS = SECTORS.map((s) => s.id);
const SECTOR_ID_SET = new Set(SECTOR_IDS);

const valid = (id) => (id === ALL_SECTORS || findSector(id) ? id : null);

/** Trích xuất sectorId từ pathname dạng /y-te/dashboard, /sat-hach/storage... */
export function sectorFromPath(pathname = '') {
  const seg = String(pathname || '').replace(/^\/+/, '').split('/')[0];
  return SECTOR_ID_SET.has(seg) ? seg : null;
}

/** Bỏ tiền tố /<sectorId> khỏi pathname để khớp tên trang / kiểm tra layout. */
export function stripSectorPrefix(pathname = '') {
  const clean = String(pathname || '');
  const seg = sectorFromPath(clean);
  if (!seg) return clean || '/';
  const rest = clean.slice(seg.length + 1);
  return rest.startsWith('/') ? rest : `/${rest}`;
}

/** Gắn tiền tố /<sectorId> vào một đường dẫn trang nội bộ (vd. /monitoring → /y-te/monitoring). */
export function prefixSectorPath(sectorId, path = '/dashboard') {
  const p = String(path || '/dashboard');
  if (!sectorId || sectorId === ALL_SECTORS || !SECTOR_ID_SET.has(sectorId)) return p;
  if (p === `/${sectorId}` || p.startsWith(`/${sectorId}/`)) return p;
  const normalized = p.startsWith('/') ? p : `/${p}`;
  return `/${sectorId}${normalized}`;
}

export const readSector = () => valid(sessionStorage.getItem(KEY));
export const saveSector = (id) => { if (valid(id)) sessionStorage.setItem(KEY, id); };
export const clearSector = () => sessionStorage.removeItem(KEY);

/** Xác định lĩnh vực đang mở từ URL (path ưu tiên hơn ?linhvuc=), dự phòng sessionStorage. */
export function activeSectorFromLocation(pathname = '', search = '') {
  const fromPath = sectorFromPath(pathname);
  if (fromPath) return fromPath;
  const lv = valid(new URLSearchParams(search || '').get('linhvuc'));
  if (lv) return lv;
  return readSector();
}

/** URL vào dashboard (hoặc trang con) của một lĩnh vực. */
export function sectorUrl(id, subPath = 'dashboard') {
  if (id === ALL_SECTORS) return `/dashboard?linhvuc=${ALL_SECTORS}`;
  if (SECTOR_ID_SET.has(id)) {
    const sub = String(subPath || 'dashboard').replace(/^\/+/, '');
    return `/${id}/${sub}`;
  }
  return `/dashboard?linhvuc=${id}`;
}

export { valid as validSector };
