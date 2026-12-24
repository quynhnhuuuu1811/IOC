// Hàm dùng chung cho các màn biển số (bản gốc: PlateHistory, JourneyMapModal, trafficViolationUtils).
import { snapshotOf } from '../components/overlays';

const VEHICLE = {
  CAR: 'Ô tô', SEDAN: 'Ô tô', SUV: 'Ô tô', PICKUP: 'Ô tô', VAN: 'Ô tô', AUTO: 'Ô tô',
  MOTORCYCLE: 'Xe máy', MOTORBIKE: 'Xe máy', BIKE: 'Xe máy', MOTO: 'Xe máy', TWO_WHEELER: 'Xe hai bánh',
  BICYCLE: 'Xe đạp', TRUCK: 'Xe tải', CONTAINER: 'Xe đầu kéo', BUS: 'Xe khách', COACH: 'Xe khách',
  OTHER: 'Khác', UNKNOWN: 'Chưa xác định',
};
/** Loại phương tiện tiếng Việt. */
export const vehicleLabel = (v) => {
  if (!v || v === '-' || v === '—') return '—';
  return VEHICLE[String(v).trim().toUpperCase()] || String(v).trim();
};

const COLORS = { BLACK: 'Đen', BLUE: 'Xanh dương', DARK: 'Tối', GOLDEN: 'Vàng kim', GRAY: 'Xám', GREY: 'Xám', GREEN: 'Xanh lá', LIGHT: 'Sáng', RED: 'Đỏ', WHITE: 'Trắng', YELLOW: 'Vàng', SILVER: 'Bạc', BROWN: 'Nâu', ORANGE: 'Cam', PINK: 'Hồng', PURPLE: 'Tím', BEIGE: 'Be' };
export const colorLabel = (v) => (!v || v === '-' ? '-' : COLORS[String(v).trim().toUpperCase()] || v);

export const normPlate = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');

/** Chuỗi biển số của sự kiện (ưu tiên license_plate_text / payload.vehicle.license_plate.text). */
export function plateText(e) {
  if (!e || typeof e !== 'object') return '';
  const p = e.payload && typeof e.payload === 'object' ? e.payload : {};
  const v = p.vehicle && typeof p.vehicle === 'object' ? p.vehicle : {};
  const lp = v.license_plate && typeof v.license_plate === 'object' ? v.license_plate : {};
  for (const c of [e.license_plate_text, lp.text, p.plate_number, typeof p.license_plate === 'string' ? p.license_plate : '', e.plate_number, e.plate, e.normalized_license_plate]) {
    const s = c == null ? '' : String(c).trim();
    if (s && s !== '-' && s !== '—') return s;
  }
  return '';
}
/** Có biển số hợp lệ (chứa chữ số, không kết thúc _unk). */
export const hasPlate = (e) => { const s = plateText(e); return /[0-9]/.test(s) && !/_unk$/i.test(s); };

export const cameraOf = (e) => e.camera_name || e.camera_code || e.camera_location || e.location || e.location_zone || e.zone_name || e.area_name || '-';
export const brandOf = (e) => e.manufacturer || e.vehicle_brand || e.brand || e.make || '-';
export const vehicleColorOf = (e) => e.vehicle_color || e.color || e.car_color || '-';
export const plateColorOf = (e) => e.plate_color || e.license_plate_color || e.plateColor || e.payload?.plate_color || e.payload?.license_plate_color || '-';

/** Ảnh toàn cảnh. */
export const sceneSrc = (e) => (e && typeof e === 'object'
  ? snapshotOf({ snapshot_url: e.scene_snapshot_url || e.snapshot_url || e.snapshotUrl || e.snap_shot_url || null, image_url: e.image_url || e.imageUrl || null })
  : null);
/** Ảnh cắt biển số (nếu có). */
export function plateCropSrc(e) {
  if (!e || typeof e !== 'object') return null;
  const p = e.payload && typeof e.payload === 'object' ? e.payload : {};
  const v = p.vehicle && typeof p.vehicle === 'object' ? p.vehicle : {};
  const lp = v.license_plate && typeof v.license_plate === 'object' ? v.license_plate : {};
  const scene = sceneSrc(e);
  for (const c of [e.plate_crop_url, e.plate_snapshot_url, e.plate_image_url, e.license_plate_crop_url, e.license_plate_image_url, lp.crop_url, lp.snapshot_url, lp.image_url, v.plate_crop_url, p.plate_crop_url]) {
    if (!c) continue;
    const s = snapshotOf({ snapshot_url: c });
    if (s && s !== scene) return s;
  }
  return null;
}

/** Hướng Vào / Ra. */
export function directionOf(v) {
  const s = String(v || '').trim().toUpperCase();
  if (s === 'IN' || s === 'VÀO' || s === 'VAO') return 'IN';
  if (s === 'OUT' || s === 'RA') return 'OUT';
  return null;
}
