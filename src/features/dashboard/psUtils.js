// Tiện ích của PublicSecurityDashboard gốc (dashboard_type "xa_phuong"): phân tích cây tổ chức,
// chuẩn hoá sự kiện, tính số liệu theo kỳ, điểm nóng theo thôn/khu vực.

export const CATEGORY_KEYS = ['vehicles', 'violations', 'faces', 'restrictedZones', 'fights', 'crowds'];
export const SECURITY_KEYS = ['violations', 'restrictedZones', 'fights', 'crowds'];
export const FLOW_KEYS = ['vehicles', 'faces'];
export const CATEGORY_COLORS = { vehicles: '#3b82f6', violations: '#ef4444', faces: '#a855f7', restrictedZones: '#f97316', fights: '#e11d48', crowds: '#14b8a6' };
export const CATEGORY_SHORT = { vehicles: 'Phương tiện', violations: 'Vi phạm', faces: 'Khuôn mặt', restrictedZones: 'Vùng cấm', fights: 'Ẩu đả', crowds: 'Đám đông' };

/** meta có thể là object hoặc chuỗi JSON */
export function parseMeta(m) {
  if (!m) return {};
  if (typeof m === 'object') return m;
  if (typeof m === 'string') { try { return JSON.parse(m); } catch { return {}; } }
  return {};
}

export const norm = (v) => String(v || '').trim().toLowerCase().replace(/_/g, '-');

/** Tìm địa bàn theo id / code / siteId / tên */
export function findCommune(key, list = []) {
  if (!key || !Array.isArray(list) || list.length === 0) return null;
  if (typeof key === 'object') return findCommune(key.code || key.siteId || key.site_id || key.id || key.name, list);
  const k = norm(key);
  return list.find((s) => norm(s.id) === k || norm(s.code) === k || norm(s.siteId) === k || norm(s.site_id) === k || norm(s.name) === k) || null;
}

const gpsOf = (n) => {
  const meta = parseMeta(n?.meta);
  for (const c of [n?.gps_polygon, meta.gps_polygon, meta.points_gps, meta.polygon_gps]) {
    if (Array.isArray(c)) {
      const pts = c.filter((p) => Array.isArray(p) && p.length >= 2 && Number.isFinite(Number(p[0])) && Number.isFinite(Number(p[1]))).map((p) => [Number(p[0]), Number(p[1])]);
      if (pts.length) return pts;
    }
  }
  return [];
};

/** Cây /hierarchy/tree → { organizations, sites, areas, zones } (theo hierarchyParser gốc) */
export function parseTree(raw) {
  const roots = Array.isArray(raw) ? raw : Array.isArray(raw?.data) ? raw.data : Array.isArray(raw?.tree) ? raw.tree : raw && typeof raw === 'object' ? [raw] : [];
  const organizations = []; const sites = []; const areas = []; const zones = [];
  const byId = (a, b, k) => Number(a.id ?? a[k] ?? 0) - Number(b.id ?? b[k] ?? 0);
  roots.forEach((org) => {
    const orgMeta = parseMeta(org.meta);
    const oid = org.organization_id ?? org.id;
    organizations.push({ ...org, id: String(oid), organization_id: oid, meta: orgMeta, gps_polygon: gpsOf(org) });
    [...(org.sites || org.children || [])].sort((a, b) => byId(a, b, 'site_id')).forEach((s) => {
      const meta = parseMeta(s.meta);
      const sid = String(s.id ?? s.site_id);
      const site = {
        ...s, id: sid, site_id: s.site_id ?? s.id, organization_id: oid, meta, gps_polygon: gpsOf(s),
        latitude: s.latitude != null ? Number(s.latitude) : meta.center?.[1] ?? null,
        longitude: s.longitude != null ? Number(s.longitude) : meta.center?.[0] ?? null,
      };
      sites.push(site);
      [...(s.areas || s.children || [])].sort((a, b) => byId(a, b, 'area_id')).forEach((a) => {
        const am = parseMeta(a.meta);
        const area = { ...a, id: String(a.id ?? a.area_id), area_id: a.area_id ?? a.id, site_id: sid, siteId: sid, site_name: site.name, organization_id: oid, meta: am, gps_polygon: gpsOf(a) };
        areas.push(area);
        [...(a.zones || a.children || [])].sort((x, y) => byId(x, y, 'zone_id')).forEach((z) => {
          zones.push({ ...z, id: String(z.id ?? z.zone_id), zone_id: z.zone_id ?? z.id, area_id: area.id, areaId: area.id, area_name: area.name, site_id: sid, siteId: sid, organization_id: oid, meta: parseMeta(z.meta), gps_polygon: gpsOf(z) });
        });
      });
    });
  });
  const isDef = (x) => { const v = x?.is_default ?? x?.meta?.is_default ?? x?.meta?.default; return v === true || v === 'true' || v === 1; };
  sites.sort((a, b) => (isDef(a) ? 0 : 1) - (isDef(b) ? 0 : 1));
  return { organizations, sites, areas, zones };
}

/** Phân loại camera: an ninh / giao thông */
export function cameraType(c) {
  const meta = parseMeta(c.device_filters || c.meta);
  const t = String(c.camera_type || c.type || meta.camera_type || '').trim().toLowerCase();
  if (t === 'traffic' || t === 'security') return t;
  const mods = Array.isArray(c.ai_modules) ? c.ai_modules.map((m) => String(m).toUpperCase()) : [];
  if (mods.some((m) => m.includes('PLATE') || m.includes('TRAFFIC') || m.includes('ITS'))) return 'traffic';
  const n = String(c.name || '').toLowerCase();
  return n.includes('ngã') || n.includes('giao lộ') || n.includes('quốc lộ') || n.includes('chốt cửa ngõ') ? 'traffic' : 'security';
}

function payloadOf(ev) {
  for (const x of [ev?.payload, ev?.meta_data, ev?.data]) {
    if (!x) continue;
    if (typeof x === 'object' && !Array.isArray(x)) return x;
    if (typeof x === 'string') { try { const o = JSON.parse(x); if (o && typeof o === 'object') return o; } catch { /* bỏ qua */ } }
  }
  return {};
}

function eventCategory(ev, p = {}) {
  const type = String(ev?.event_type || ev?.type || '').toUpperCase();
  const mod = String(ev?.ai_module_code || ev?.module_code || '').toUpperCase();
  const beh = String(p?.anomaly_type || p?.behavior_type || '').toLowerCase();
  if (type.includes('FIGHT') || beh.includes('fight')) return 'fights';
  if (type.includes('CROWD') || beh.includes('crowd')) return 'crowds';
  if (mod === 'VIRTUAL_FENCE' || mod === 'ZONE' || type.includes('INTRUSION') || type.includes('LOITERING') || type.includes('ZONE') || beh.includes('intrusion') || beh.includes('loitering')) return 'restrictedZones';
  if (mod === 'SMART_FACE' || mod === 'FACE' || type.includes('FACE') || type.includes('PERSON')) return 'faces';
  if (mod === 'ITS' || mod.includes('PLATE') || type.includes('PLATE') || type.includes('VEHICLE')) {
    return mod.includes('BLACKLIST') || type.includes('BLACKLIST') || type.includes('VIOLATION') || !!p?.violation_type || !!ev?.is_blacklisted || !!ev?.is_violation ? 'violations' : 'vehicles';
  }
  return 'violations';
}

export function processingState(s) {
  const v = String(s || 'pending').trim().toLowerCase();
  if (['resolved', 'processed', 'closed', 'rejected'].includes(v)) return 'resolved';
  if (['processing', 'verifying', 'in_progress', 'acknowledged'].includes(v)) return 'verifying';
  return 'pending';
}

function eventTitle(ev, p, cat) {
  const t = ev?.title || p?.title || ev?.event_title || p?.event_title;
  if (t) return String(t);
  const plate = ev?.license_plate || p?.plate_number || p?.license_plate || '';
  if (plate) return cat === 'violations' ? `Cảnh báo phương tiện vi phạm: ${plate}` : `Nhận diện phương tiện biển số ${plate}`;
  const person = ev?.person_name || p?.person_name || '';
  if (person) return `Nhận diện đối tượng: ${person}`;
  const zone = p?.zone_name || ev?.zone_name || '';
  if (cat === 'restrictedZones' && zone) return `Xâm nhập khu vực cấm: ${zone}`;
  if (ev?.description || p?.description) return String(ev?.description || p?.description);
  if (ev?.ai_module_name) return String(ev.ai_module_name);
  return 'Cảnh báo an ninh trật tự';
}

export function snapshotOf(ev) {
  if (!ev) return null;
  return ev.snapshot_url || ev.snapshotUrl || ev.image_url || ev.thumbnail_url || ev.image || ev.snapshot || null;
}

/** Cửa sổ thời gian hiện tại / kỳ trước */
export function timeWindow(range = 'today', start = '', end = '', now = Date.now()) {
  const D = 864e5;
  if (range === 'yesterday') return { currentStartMs: now - 2 * D, currentEndMs: now - D, prevStartMs: now - 3 * D, prevEndMs: now - 2 * D, durationDays: 1, mode: 'yesterday' };
  if (range === 'week' || range === '7_days' || range === '7days') return { currentStartMs: now - 7 * D, currentEndMs: now, prevStartMs: now - 14 * D, prevEndMs: now - 7 * D, durationDays: 7, mode: '7days' };
  if (range === 'month' || range === '30_days' || range === '30days') return { currentStartMs: now - 30 * D, currentEndMs: now, prevStartMs: now - 60 * D, prevEndMs: now - 30 * D, durationDays: 30, mode: '30days' };
  if (range === 'custom' && start && end) {
    const s = new Date(`${start}T00:00:00`); const e = new Date(`${end}T23:59:59.999`);
    if (!Number.isNaN(s.getTime()) && !Number.isNaN(e.getTime()) && e >= s) {
      const a = s.getTime(); const b = e.getTime(); const len = Math.max(D, b - a + 1);
      return { currentStartMs: a, currentEndMs: b, prevStartMs: a - len, prevEndMs: a - 1, durationDays: Math.max(1, Math.round(len / D)), mode: 'custom' };
    }
  }
  return { currentStartMs: now - D, currentEndMs: now, prevStartMs: now - 2 * D, prevEndMs: now - D, durationDays: 1, mode: 'today' };
}

export const STATUS_LABEL = { resolved: 'Đã xử lý', verifying: 'Đang xác minh', pending: 'Chờ tiếp nhận xử lý' };

/** Sự kiện API → bản ghi hiển thị */
export function normalizeEvent(ev, idx, commune, cameraLookup) {
  const p = payloadOf(ev);
  const category = eventCategory(ev, p);
  const ts = ev?.event_time || ev?.created_at || ev?.timestamp;
  let d = ts ? new Date(ts) : new Date();
  if (Number.isNaN(d.getTime())) d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const cameraId = ev?.camera_id ?? p.camera_id ?? '';
  const cameraCode = ev?.camera_code || p.camera_code || '';
  const hit = cameraLookup?.get(String(cameraId)) || cameraLookup?.get(String(cameraCode).toLowerCase()) || null;
  const areaName = ev?.area_name || p.area_name || hit?.areaName || '';
  const status = processingState(ev?.processing_status || ev?.status);
  const img = snapshotOf(ev) || snapshotOf(p);
  return {
    id: ev?.id || `api-ev-${idx}`, category, color: CATEGORY_COLORS[category] || CATEGORY_COLORS.violations,
    title: eventTitle(ev, p, category), description: p.description || ev?.description || '',
    cameraName: ev?.camera_name || p.camera_name || '', camera_code: cameraCode, camera_id: cameraId,
    areaId: ev?.area_id ?? p.area_id ?? hit?.areaId ?? null, areaName,
    location: ev?.zone_name || p.zone_name || ev?.location_path || areaName || ev?.location || commune?.name || 'Địa bàn Xã Phường',
    time: `${pad(d.getHours())}:${pad(d.getMinutes())} - ${pad(d.getDate())}/${pad(d.getMonth() + 1)}`,
    timestampMs: d.getTime(), severity: String(ev?.severity || p.severity || 'medium').toLowerCase(),
    confidence: ev?.confidence ?? p.confidence ?? null, moduleName: ev?.ai_module_name || p.ai_module_name || '',
    processingStatus: status, statusLabel: STATUS_LABEL[status], image: img, snapshot: img, rawEvent: ev,
  };
}

export function periodLabels(mode) {
  if (mode === 'yesterday') return ['Hôm qua', 'Hôm kia'];
  if (mode === '7days' || mode === 'week') return ['7 ngày nay', '7 ngày trước'];
  if (mode === '30days' || mode === 'month') return ['30 ngày nay', '30 ngày trước'];
  if (mode === 'custom') return ['Kỳ đang chọn', 'Kỳ liền trước'];
  return ['Hôm nay', 'Hôm qua'];
}

/** Số liệu theo từng chuyên đề, kỳ hiện tại so với kỳ trước */
export function computeMetrics(events = [], range = 'today', start = '', end = '') {
  const w = timeWindow(range, start, end);
  const [currentLabel, compareLabel] = periodLabels(w.mode);
  const metrics = {};
  CATEGORY_KEYS.forEach((k) => {
    const list = events.filter((e) => e.category === k);
    const current = list.filter((e) => e.timestampMs >= w.currentStartMs && e.timestampMs <= w.currentEndMs + 6e4).length;
    const previous = list.filter((e) => e.timestampMs >= w.prevStartMs && e.timestampMs < w.currentStartMs).length;
    metrics[k] = { current, previous, diff: current - previous, percent: previous > 0 ? Math.round(((current - previous) / previous) * 100) : current > 0 ? 100 : 0, currentLabel, compareLabel };
  });
  return { metrics, windowInfo: w };
}

/** Điểm nóng và hạ tầng camera theo thôn / khu vực */
export function areaHealth(areas = [], cameras = [], events = []) {
  const map = new Map();
  const blank = (id, name) => ({ id, name, totalCameras: 0, onlineCameras: 0, offlineCameras: 0, totalEvents: 0, pendingEvents: 0, criticalEvents: 0 });
  areas.forEach((a) => map.set(String(a.id), blank(String(a.id), a.name || 'Khu vực chưa đặt tên')));
  const UN = '__unassigned__';
  const get = (id, name) => {
    const k = id != null && id !== '' ? String(id) : UN;
    if (!map.has(k)) map.set(k, blank(k, name || 'Khu vực chung'));
    return map.get(k);
  };
  cameras.forEach((c) => {
    const r = get(c.area_id ?? c.areaId, c.area_name || c.areaName);
    r.totalCameras += 1;
    if (String(c.status || 'ONLINE').toLowerCase() === 'offline') r.offlineCameras += 1; else r.onlineCameras += 1;
  });
  events.forEach((e) => {
    const r = get(e.areaId, e.areaName || e.location);
    r.totalEvents += 1;
    if (e.processingStatus === 'pending') r.pendingEvents += 1;
    if (e.severity === 'critical' || e.severity === 'high') r.criticalEvents += 1;
  });
  const rows = Array.from(map.values()).filter((r) => r.id !== UN || r.totalCameras > 0 || r.totalEvents > 0)
    .map((r) => ({ ...r, cameraUptimePct: r.totalCameras > 0 ? Math.round((r.onlineCameras / r.totalCameras) * 100) : 100 }));
  const hotspots = [...rows].sort((a, b) => b.totalEvents - a.totalEvents || b.criticalEvents - a.criticalEvents || b.pendingEvents - a.pendingEvents).slice(0, 8);
  const cameraHealth = [...rows].sort((a, b) => b.offlineCameras - a.offlineCameras || b.totalCameras - a.totalCameras);
  return { hotspots, cameraHealth };
}

/** Tóm tắt điều hành */
export function executiveSummary(metrics = {}, events = [], cameras = [], areas = []) {
  const sum = (keys, f) => keys.reduce((s, k) => s + Number(metrics?.[k]?.[f] ?? 0), 0);
  const tc = sum(CATEGORY_KEYS, 'current'); const tp = sum(CATEGORY_KEYS, 'previous');
  const sc = sum(SECURITY_KEYS, 'current'); const sp = sum(SECURITY_KEYS, 'previous');
  let pending = 0; let verifying = 0; let resolved = 0; let critical = 0;
  events.forEach((e) => {
    const s = e.processingStatus || processingState(e.processing_status || e.status);
    if (s === 'resolved') resolved += 1; else if (s === 'verifying') verifying += 1; else pending += 1;
    const sev = String(e.severity || '').toLowerCase();
    if (sev === 'critical' || sev === 'high') critical += 1;
  });
  const total = pending + verifying + resolved;
  const camTotal = cameras.length;
  const offline = cameras.filter((c) => String(c?.status || 'ONLINE').toLowerCase() === 'offline').length;
  const online = Math.max(0, camTotal - offline);
  return {
    totalEventsCurrent: tc, totalEventsDiff: tc - tp, totalEventsPercent: tp > 0 ? Math.round(((tc - tp) / tp) * 100) : tc > 0 ? 100 : 0,
    securityAlertsCurrent: sc, securityAlertsDiff: sc - sp, securityAlertsPercent: sp > 0 ? Math.round(((sc - sp) / sp) * 100) : sc > 0 ? 100 : 0,
    trafficFlowCurrent: sum(FLOW_KEYS, 'current'),
    pendingCount: pending, verifyingCount: verifying, resolvedCount: resolved, resolutionRate: total > 0 ? Math.round((resolved / total) * 100) : 100,
    criticalCount: critical, totalCameras: camTotal, onlineCameras: online, offlineCameras: offline,
    cameraUptimeRate: camTotal > 0 ? Math.round((online / camTotal) * 100) : 0, totalAreas: areas.length,
  };
}

export const listOf = (b) => (Array.isArray(b?.data) ? b.data : Array.isArray(b?.items) ? b.items : Array.isArray(b) ? b : []);
export function dedupeEvents(list = []) {
  const m = new Map();
  list.forEach((e, i) => { const k = e?.id != null ? String(e.id) : `raw-${i}-${e?.event_time || e?.created_at || ''}`; if (!m.has(k)) m.set(k, e); });
  return Array.from(m.values());
}
