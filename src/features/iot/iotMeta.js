// Danh mục loại thiết bị / chỉ số đo IoT (chuyển từ iotDeviceService của bản gốc).

export const METRICS = [
  { value: 'TEMP', key: 'temperature', label: 'Nhiệt độ', unit: '°C', max: '40', min: '10' },
  { value: 'HUMIDITY', key: 'humidity', label: 'Độ ẩm', unit: '%', max: '85', min: '30' },
  { value: 'PH', key: 'ph', label: 'Độ pH', unit: 'pH', max: '9', min: '6' },
  { value: 'FLOW_IN', key: 'flow_in', label: 'Lưu lượng nước thải đầu vào', unit: 'm³/h', max: '2000', min: '' },
  { value: 'FLOW_OUT', key: 'flow_out', label: 'Lưu lượng nước thải đầu ra', unit: 'm³/h', max: '2000', min: '' },
  { value: 'FLOW', key: 'flow', label: 'Lưu lượng xả thải', unit: 'm³/ngày', max: '9000', min: '' },
  { value: 'TSS', key: 'tss', label: 'Hàm lượng chất rắn lơ lửng (TSS)', unit: 'mg/L', max: '50', min: '' },
  { value: 'COD', key: 'cod', label: 'Chỉ số COD', unit: 'mg/L', max: '100', min: '' },
  { value: 'AMONI', key: 'amoni', label: 'Hàm lượng Amoni', unit: 'mg/L', max: '5', min: '' },
  { value: 'AQI', key: 'aqi', label: 'Chỉ số AQI', unit: 'AQI', max: '100', min: '' },
  { value: 'PM25', key: 'pm2_5', label: 'Bụi mịn PM2.5', unit: 'µg/m³', max: '50', min: '' },
  { value: 'NOISE', key: 'noise', label: 'Tiếng ồn', unit: 'dB', max: '70', min: '' },
  { value: 'SMOKE', key: 'smoke_density', label: 'Mật độ khói', unit: 'OD/m', max: '0.15', min: '' },
  { value: 'VOLTAGE', key: 'voltage', label: 'Điện áp', unit: 'V', max: '240', min: '200' },
  { value: 'POWER', key: 'power', label: 'Công suất', unit: 'kW', max: '50', min: '' },
  { value: 'ENERGY', key: 'energy', label: 'Điện năng tiêu thụ', unit: 'kWh', max: '', min: '' },
  { value: 'WATER_LEVEL', key: 'water_level', label: 'Mực nước', unit: 'cm', max: '150', min: '' },
  { value: 'GAS', key: 'gas_ppm', label: 'Nồng độ khí Gas / CO', unit: 'ppm', max: '50', min: '' },
];

export const DEVICE_TYPES = [
  { value: 'SPEAKER_IP', label: 'Loa thông báo IP (IP Speaker)', short: 'Loa thông báo IP' },
  { value: 'ACCESS_CONTROL', label: 'Thiết bị kiểm soát ra vào' },
  { value: 'BARRIER', label: 'Cổng chắn / Barie tự động' },
  { value: 'plc_controller', label: 'Bộ điều khiển PLC / Tủ I/O' },
  { value: 'siren_beacon', label: 'Còi hú & Đèn cảnh báo' },
  { value: 'sos_button', label: 'Nút nhấn khẩn cấp (SOS)' },
  { value: 'lighting_controller', label: 'Tủ điều khiển chiếu sáng' },
  { value: 'motion_sensor', label: 'Cảm biến Chuyển động' },
  { value: 'fire_alarm', label: 'Cảm biến Khói / Báo cháy', metric: 'SMOKE' },
  { value: 'gas_sensor', label: 'Cảm biến Khí Gas / Rò rỉ khí', metric: 'GAS' },
  { value: 'water_level_sensor', label: 'Cảm biến Mực nước / Ngập úng', metric: 'WATER_LEVEL' },
  { value: 'smart_meter', label: 'Đồng hồ đo điện năng', metric: 'POWER' },
  { value: 'water_meter', label: 'Đồng hồ đo nước sạch', metric: 'FLOW' },
  { value: 'temperature_sensor', label: 'Cảm biến Nhiệt độ', metric: 'TEMP' },
  { value: 'humidity_sensor', label: 'Cảm biến Độ ẩm', metric: 'HUMIDITY' },
  { value: 'aqi_sensor', label: 'Cảm biến Chất lượng không khí (AQI)', metric: 'AQI' },
  { value: 'pm25_sensor', label: 'Cảm biến Bụi mịn PM2.5', metric: 'PM25' },
  { value: 'noise_sensor', label: 'Cảm biến Tiếng ồn', metric: 'NOISE' },
  { value: 'flow_in_sensor', label: 'Cảm biến Lưu lượng nước thải đầu vào', metric: 'FLOW_IN' },
  { value: 'flow_out_sensor', label: 'Cảm biến Lưu lượng nước thải đầu ra', metric: 'FLOW_OUT' },
  { value: 'flow_sensor', label: 'Cảm biến Lưu lượng xả thải', metric: 'FLOW' },
  { value: 'ph_sensor', label: 'Cảm biến Độ pH', metric: 'PH' },
  { value: 'tss_sensor', label: 'Cảm biến Chất rắn lơ lửng (TSS)', metric: 'TSS' },
  { value: 'cod_sensor', label: 'Cảm biến Nhu cầu oxy hóa học (COD)', metric: 'COD' },
  { value: 'amoni_sensor', label: 'Cảm biến Hàm lượng Amoni (NH4+)', metric: 'AMONI' },
];

const TYPE_LABEL = {
  IOT_SENSOR: 'Thiết bị / Cảm biến IoT chung', IP_SPEAKER: 'Loa thông báo IP', SPEAKER_IP: 'Loa thông báo IP',
  smart_gate: 'Cổng chắn / Barie tự động', smart_lock: 'Thiết bị kiểm soát ra vào', FIRE_ALARM: 'Cảm biến Khói / Báo cháy',
  POWER_METER: 'Đồng hồ đo điện năng', WATER_METER: 'Đồng hồ đo nước sạch', DRONE: 'Thiết bị bay tuần tra (Drone)',
  NVR: 'Đầu ghi hình mạng (NVR)', environment_sensor: 'Cảm biến Nhiệt độ',
};

export const isCameraType = (t) => ['CAMERA_IP', 'CAMERA_AI'].includes(String(t || '').toUpperCase());
export const subTypeOf = (d) => d?.meta?.sub_type || d?.device_type || 'IOT_SENSOR';
export const typeLabel = (t, fallback) => DEVICE_TYPES.find((x) => x.value === t)?.label ?? TYPE_LABEL[t] ?? fallback ?? t ?? '—';
export const metricOf = (v) => METRICS.find((m) => m.value === v || m.key === v || m.key === String(v).toLowerCase());
export const metricLabel = (v) => metricOf(v)?.label ?? v ?? '—';

/** Chuẩn hóa bản ghi thiết bị (hàm A trong iotDeviceService). */
export function normalizeDevice(e) {
  const meta = e.meta && typeof e.meta === 'object' ? e.meta : {};
  const st = String(e.status || 'ONLINE').toUpperCase();
  const on = st !== 'OFFLINE' && e.power_state !== false && e.is_active !== false && meta.is_active !== false && meta.power_state !== false;
  return {
    ...e,
    id: String(e.id),
    device_code: e.device_code || e.code || '',
    device_name: e.device_name || e.name || '',
    device_type: subTypeOf(e),
    ip_address: e.ip_address || meta.ip_address || meta.plc_ip || '',
    mac_address: e.mac_address || meta.mac_address || '',
    location: e.location || meta.location || '',
    site_id: e.site_id ?? meta.site_id ?? null,
    area_id: e.area_id ?? meta.area_id ?? null,
    zone_id: e.zone_id ?? meta.zone_id ?? null,
    meta,
    telemetry: e.telemetry && typeof e.telemetry === 'object' ? e.telemetry : meta.telemetry ?? {},
    last_seen_at: e.last_seen_at || meta.last_seen_at || null,
    status: on ? st : 'OFFLINE',
  };
}

/** Payload ghi thiết bị (hàm B trong iotDeviceService). */
export function devicePayload(f) {
  const meta = { ...(f.meta || {}) };
  if (f.device_type) meta.sub_type = f.device_type;
  for (const k of ['ip_address', 'mac_address', 'location', 'site_id', 'area_id', 'zone_id', 'metric', 'unit', 'min_value', 'max_value', 'breach_mode']) {
    if (f[k] !== undefined && f[k] !== '') meta[k] = f[k];
  }
  const body = {
    name: f.device_name, code: f.device_code, device_type: f.device_type || 'IOT_SENSOR', zone_id: f.zone_id || undefined,
    site_id: f.site_id || undefined, area_id: f.area_id || undefined,
    latitude: f.latitude === '' ? undefined : f.latitude, longitude: f.longitude === '' ? undefined : f.longitude, status: f.status, meta,
  };
  return Object.fromEntries(Object.entries(body).filter(([, v]) => v !== undefined));
}

/** Phẳng hóa cây tổ chức thành danh sách cơ sở / khu vực / phân vùng. */
export function flattenHierarchy(tree) {
  const sites = []; const areas = []; const zones = [];
  for (const org of Array.isArray(tree) ? tree : []) {
    for (const s of org.sites ?? []) {
      sites.push({ id: s.site_id, name: s.name, organization_id: org.organization_id });
      for (const a of s.areas ?? []) {
        areas.push({ id: a.area_id, name: a.name, site_id: s.site_id });
        for (const z of a.zones ?? []) zones.push({ id: z.zone_id, name: z.name, area_id: a.area_id, site_id: s.site_id });
      }
    }
  }
  return { sites, areas, zones };
}

export function timeAgo(v) {
  if (!v) return 'Chưa kết nối';
  const m = Math.floor((Date.now() - new Date(v).getTime()) / 60000);
  if (m < 1) return 'Vừa xong';
  if (m < 60) return `${m} phút trước`;
  if (m < 1440) return `${Math.floor(m / 60)} giờ trước`;
  return `${Math.floor(m / 1440)} ngày trước`;
}

export function thresholdText(min, max, unit = '') {
  const has = (v) => v !== null && v !== undefined && v !== '';
  if (has(min) && has(max)) return `${min} ~ ${max} ${unit}`.trim();
  if (has(max)) return `≥ ${max} ${unit}`.trim();
  if (has(min)) return `≤ ${min} ${unit}`.trim();
  return '—';
}

/** Tách CSV (hỗ trợ ngoặc kép, dấu phẩy hoặc chấm phẩy). */
function splitCsv(text) {
  const src = text.replace(/^\uFEFF/, '');
  const sep = (src.split('\n')[0].match(/;/g) || []).length > (src.split('\n')[0].match(/,/g) || []).length ? ';' : ',';
  const rows = []; let row = []; let cell = ''; let quoted = false;
  for (let i = 0; i < src.length; i += 1) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"' && src[i + 1] === '"') { cell += '"'; i += 1; } else if (ch === '"') quoted = false; else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === sep) { row.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i += 1;
      row.push(cell); rows.push(row); row = []; cell = '';
    } else cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((c) => c.trim()));
}

const IMPORT_COLUMNS = {
  device_code: ['mã thiết bị', 'device_code', 'code'],
  device_name: ['tên thiết bị', 'device_name', 'name'],
  device_type: ['loại thiết bị', 'device_type', 'type'],
  ip_address: ['địa chỉ ip', 'ip_address', 'ip'],
  mac_address: ['địa chỉ mac', 'mac_address', 'mac'],
  location: ['vị trí lắp đặt', 'location'],
};

/**
 * Đọc file CSV thiết bị IoT (cùng cột với file "Xuất Excel").
 * Trả về { items: [{ line, form }], errors: [string] }.
 */
export function parseDeviceCsv(text) {
  const rows = splitCsv(text);
  if (rows.length < 2) return { items: [], errors: ['File không có dòng dữ liệu nào.'] };
  const head = rows[0].map((h) => h.trim().toLowerCase());
  const idx = Object.fromEntries(Object.entries(IMPORT_COLUMNS).map(([k, names]) => [k, head.findIndex((h) => names.includes(h))]));
  if (idx.device_name < 0 || idx.device_code < 0) return { items: [], errors: ['Thiếu cột bắt buộc "Mã thiết bị" hoặc "Tên thiết bị".'] };
  const items = []; const errors = [];
  rows.slice(1).forEach((r, i) => {
    const line = i + 2;
    const get = (k) => (idx[k] >= 0 ? String(r[idx[k]] ?? '').trim() : '');
    const form = Object.fromEntries(Object.keys(IMPORT_COLUMNS).map((k) => [k, get(k)]));
    if (!form.device_code || !form.device_name) { errors.push(`Dòng ${line}: thiếu mã hoặc tên thiết bị.`); return; }
    const t = form.device_type.toLowerCase();
    const type = DEVICE_TYPES.find((x) => x.value.toLowerCase() === t || x.label.toLowerCase() === t || x.short?.toLowerCase() === t);
    if (form.device_type && !type) { errors.push(`Dòng ${line}: không nhận ra loại thiết bị "${form.device_type}".`); return; }
    form.device_type = type?.value || 'IOT_SENSOR';
    form.status = 'OFFLINE';
    items.push({ line, form });
  });
  return { items, errors };
}
