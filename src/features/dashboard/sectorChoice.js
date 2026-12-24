// Lĩnh vực đang xem, nhớ theo phiên để mục "Bảng điều hành" ở menu quay về đúng chỗ.
import { findSector } from './sectors';

const KEY = 'aioc_demo_linh_vuc';
/** Màn tổng quan gộp mọi lĩnh vực */
export const ALL_SECTORS = 'tat-ca';
const valid = (id) => (id === ALL_SECTORS || findSector(id) ? id : null);
export const readSector = () => valid(sessionStorage.getItem(KEY));
export const saveSector = (id) => { if (valid(id)) sessionStorage.setItem(KEY, id); };
export const clearSector = () => sessionStorage.removeItem(KEY);
export const sectorUrl = (id) => `/dashboard?linhvuc=${id}`;
export { valid as validSector };
