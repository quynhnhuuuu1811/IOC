// Dữ liệu mô phỏng đồng bộ cho bảng điều hành demo ATIN_HCM (Chi nhánh HCM):
// 5 khu vực (Giao thông, Vỉa hè, Nhà máy, Giáo dục, Chính phủ), 12 camera trực tuyến với tọa độ GPS thật
// trong ranh giới Chi nhánh HCM, và sự kiện AI đa chuyên đề trải đều 30 ngày gần nhất (Ngày / Tuần / Tháng).

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Ảnh SVG minh họa CCTV sắc nét theo loại camera / chuyên đề (không phụ thuộc Internet). */
export function cctvPreviewSvg({ title = 'Camera', tag = 'AN NINH', accent = '#38bdf8', scene = 'street' }) {
  const esc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const bg = scene === 'traffic'
    ? '<rect width="640" height="360" fill="#0f172a"/><polygon points="210,360 285,155 355,155 430,360" fill="#1e293b"/><line x1="320" y1="165" x2="320" y2="355" stroke="#fbbf24" stroke-width="4" stroke-dasharray="18 14"/><rect x="255" y="220" width="54" height="34" rx="7" fill="#38bdf8" opacity=".88"/><rect x="334" y="264" width="60" height="38" rx="8" fill="#f97316" opacity=".85"/><rect x="268" y="182" width="38" height="22" rx="5" fill="#94a3b8" opacity=".75"/><rect x="251" y="216" width="62" height="42" rx="4" fill="none" stroke="#38bdf8" stroke-width="2" stroke-dasharray="6 4"/>'
    : scene === 'face'
      ? '<rect width="640" height="360" fill="#111827"/><rect x="70" y="55" width="500" height="250" rx="10" fill="#1e293b" opacity=".55"/><circle cx="320" cy="148" r="40" fill="#334155"/><path d="M250 278c8-48 34-74 70-74s62 26 70 74" fill="#334155"/><g stroke="#a855f7" stroke-width="3" fill="none"><path d="M258 118V96h22M360 96h22v22M382 184v22h-22M280 206h-22v-22"/></g><rect x="258" y="216" width="124" height="22" rx="4" fill="#a855f7" opacity=".85"/><text x="320" y="231" fill="#ffffff" font-family="sans-serif" font-size="11" font-weight="700" text-anchor="middle">FACE MATCH 98%</text>'
      : scene === 'factory'
        ? '<rect width="640" height="360" fill="#0b1324"/><rect x="60" y="130" width="520" height="190" fill="#172554" opacity=".45"/><polygon points="110,320 190,190 450,190 530,320" fill="#f97316" opacity=".16" stroke="#f97316" stroke-width="2.5" stroke-dasharray="10 6"/><rect x="140" y="210" width="85" height="62" rx="6" fill="#334155"/><rect x="400" y="220" width="90" height="58" rx="6" fill="#334155"/><text x="320" y="260" fill="#fdba74" font-family="sans-serif" font-size="12" font-weight="700" text-anchor="middle">VIRTUAL FENCE · ZONE A</text>'
        : '<rect width="640" height="360" fill="#0f172a"/><polygon points="80,360 220,140 420,140 560,360" fill="#1e293b"/><line x1="220" y1="140" x2="80" y2="360" stroke="#475569" stroke-width="3"/><line x1="420" y1="140" x2="560" y2="360" stroke="#475569" stroke-width="3"/><circle cx="290" cy="230" r="14" fill="#14b8a6" opacity=".85"/><circle cx="332" cy="245" r="14" fill="#14b8a6" opacity=".85"/><circle cx="364" cy="224" r="13" fill="#14b8a6" opacity=".75"/><rect x="266" y="202" width="118" height="68" rx="6" fill="none" stroke="#14b8a6" stroke-width="2" stroke-dasharray="6 4"/>';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360">
    ${bg}
    <g stroke="${accent}" stroke-opacity=".22" stroke-width="1">
      <line x1="0" y1="90" x2="640" y2="90"/><line x1="0" y1="180" x2="640" y2="180"/><line x1="0" y1="270" x2="640" y2="270"/>
      <line x1="160" y1="0" x2="160" y2="360"/><line x1="320" y1="0" x2="320" y2="360"/><line x1="480" y1="0" x2="480" y2="360"/>
    </g>
    <rect x="0" y="0" width="640" height="360" fill="url(#vig)"/>
    <defs><linearGradient id="vig" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#020617" stop-opacity=".35"/><stop offset="55%" stop-color="#020617" stop-opacity="0"/><stop offset="100%" stop-color="#020617" stop-opacity=".75"/></linearGradient></defs>
    <text x="20" y="344" fill="#94a3b8" font-family="monospace" font-size="11">${esc(tag)} · ${esc(title)} · 1080p 25fps</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/** Khu vực Vỉa hè bổ sung nếu cây capture chưa có (để đủ 5 khu vực như bản staging). */
export const EXTRA_AREA_VIA_HE = {
  id: '85',
  area_id: 85,
  code: 'via-he',
  name: 'Vỉa hè',
  site_id: '51',
  siteId: '51',
  site_name: 'Chi nhánh HCM',
  organization_id: 112,
  is_active: true,
  meta: { center: [106.7098, 20.9122] },
  gps_polygon: [
    [106.7068, 20.9136],
    [106.7136, 20.9136],
    [106.7136, 20.9106],
    [106.7068, 20.9106],
  ],
};

/** 12 camera mô phỏng cho Chi nhánh HCM (khớp tên & cấu trúc trang staging). */
export function buildDemoCameras(siteId = 51) {
  const sid = Number(siteId) || 51;
  const defs = [
    { id: 'cam-demo-1', code: 'demo1', name: 'Camera demo 1', area_id: 82, area_name: 'Giao thông', zone_name: 'Cổng chính Giao thông', type: 'traffic', ai_modules: ['PLATE', 'FACE'], status: 'ONLINE', lat: 20.9099, lng: 106.7016, scene: 'traffic', accent: '#3b82f6' },
    { id: 'cam-sw-4', code: 'cam_sidewalk_4', name: 'Cam vỉa hè 4', area_id: 85, area_name: 'Vỉa hè', zone_name: 'Tuyến vỉa hè Bắc', type: 'security', ai_modules: ['SIDEWALK_ENCROACHMENT', 'CROWD_DETECTION'], status: 'ONLINE', lat: 20.9129, lng: 106.7118, scene: 'street', accent: '#14b8a6' },
    { id: 'cam-sw-3', code: 'cam_sidewalk_3', name: 'Cam vỉa hè 3', area_id: 85, area_name: 'Vỉa hè', zone_name: 'Ngã tư Vỉa hè Đông', type: 'traffic', ai_modules: ['PLATE', 'SIDEWALK_ENCROACHMENT'], status: 'ONLINE', lat: 20.9124, lng: 106.7102, scene: 'traffic', accent: '#3b82f6' },
    { id: 'cam-sw-2', code: 'cam_sidewalk_2', name: 'Cam vỉa hè 2', area_id: 85, area_name: 'Vỉa hè', zone_name: 'Tuyến vỉa hè Trung tâm', type: 'security', ai_modules: ['FIGHT_DETECTION', 'ZONE'], status: 'ONLINE', lat: 20.9117, lng: 106.7089, scene: 'street', accent: '#ef4444' },
    { id: 'cam-sw-1', code: 'cam_sidewalk_1', name: 'Cam vỉa hè 1', area_id: 85, area_name: 'Vỉa hè', zone_name: 'Cổng vào Vỉa hè Nam', type: 'security', ai_modules: ['SIDEWALK_ENCROACHMENT', 'FACE'], status: 'ONLINE', lat: 20.9112, lng: 106.7076, scene: 'street', accent: '#f97316' },
    { id: 'cam-face-3', code: 'camera-nhan-dien-3', name: 'Camera nhận diện 3', area_id: 82, area_name: 'Giao thông', zone_name: 'Sảnh kiểm soát 3', type: 'security', ai_modules: ['FACE', 'CROWD_DETECTION'], status: 'ONLINE', lat: 20.9092, lng: 106.7035, scene: 'face', accent: '#a855f7' },
    { id: 'cam-face-2', code: 'camera-nhan-dien-2', name: 'Camera nhận diện 2', area_id: 82, area_name: 'Giao thông', zone_name: 'Sảnh kiểm soát 2', type: 'security', ai_modules: ['FACE'], status: 'ONLINE', lat: 20.9088, lng: 106.7019, scene: 'face', accent: '#a855f7' },
    { id: 'cam-face-1', code: 'camera-nhan-dien-1', name: 'Camera nhận diện 1', area_id: 82, area_name: 'Giao thông', zone_name: 'Sảnh kiểm soát 1', type: 'security', ai_modules: ['FACE', 'ZONE'], status: 'ONLINE', lat: 20.9104, lng: 106.7031, scene: 'face', accent: '#a855f7' },
    { id: 'cam-fac-1', code: 'cam_factory_1', name: 'Camera Kho Nhà máy 1', area_id: 84, area_name: 'Nhà máy', zone_name: 'Hàng rào khu vực cấm A', type: 'security', ai_modules: ['ZONE', 'FIRE'], status: 'ONLINE', lat: 20.9058, lng: 106.7162, scene: 'factory', accent: '#f97316' },
    { id: 'cam-fac-2', code: 'cam_factory_2', name: 'Camera Cổng Nhà máy 2', area_id: 84, area_name: 'Nhà máy', zone_name: 'Cổng xe tải Nhà máy', type: 'traffic', ai_modules: ['PLATE', 'PPE'], status: 'ONLINE', lat: 20.9054, lng: 106.7191, scene: 'factory', accent: '#3b82f6' },
    { id: 'cam-edu-1', code: 'cam_edu_1', name: 'Camera Cổng Giáo dục', area_id: 81, area_name: 'Giáo dục', zone_name: 'Cổng chính khu Giáo dục', type: 'security', ai_modules: ['FACE', 'CROWD_DETECTION'], status: 'ONLINE', lat: 20.9065, lng: 106.6876, scene: 'street', accent: '#14b8a6' },
    { id: 'cam-gov-1', code: 'cam_gov_1', name: 'Camera Khu Chính phủ', area_id: 83, area_name: 'Chính phủ', zone_name: 'Sảnh tiếp dân Chính phủ', type: 'security', ai_modules: ['FACE', 'ZONE'], status: 'ONLINE', lat: 20.9108, lng: 106.7221, scene: 'face', accent: '#a855f7' },
  ];
  return defs.map((c) => ({
    ...c,
    site_id: sid,
    latitude: c.lat,
    longitude: c.lng,
    camera_type: c.type,
    snapshot_url: cctvPreviewSvg({ title: c.name, tag: c.type === 'traffic' ? 'GIAO THÔNG' : 'AN NINH', accent: c.accent, scene: c.scene }),
  }));
}

const NAMES = [
  'Mai Khánh Huy', 'Trần Minh Quân', 'Nguyễn Thị Ngọc Anh', 'Lê Hoàng Nam', 'Phạm Gia Bảo',
  'Võ Thảo Vy', 'Đặng Quốc Khánh', 'Bùi Thanh Tùng', 'Đỗ Minh Thư', 'Huỳnh Tuấn Kiệt',
  'Ngô Phương Linh', 'Phan Đức Anh',
];
const PLATES = [
  '51H-842.19', '51K-309.45', '59X3-612.88', '51G-715.20', '51F-992.10',
  '50E-418.77', '51L-204.63', '61A-883.14', '59P2-551.09', '51D-670.32',
];

const CATEGORY_SPECS = {
  faces: {
    module_code: 'FACE',
    module_name: 'Nhận diện khuôn mặt',
    event_type: 'FACE_DETECTED',
    scene: 'face',
    accent: '#a855f7',
    camIds: ['cam-demo-1', 'cam-face-1', 'cam-face-2', 'cam-face-3', 'cam-edu-1', 'cam-gov-1'],
    makeTitle: (r) => `Nhận diện đối tượng: ${NAMES[Math.floor(r() * NAMES.length)]}`,
    desc: 'Hệ thống nhận diện khuôn mặt AI khớp dữ liệu hồ sơ quản lý địa bàn.',
    sevWeights: [['medium', 0.84], ['low', 0.14], ['high', 0.02]],
  },
  vehicles: {
    module_code: 'PLATE',
    module_name: 'Giám sát phương tiện',
    event_type: 'VEHICLE_DETECTED',
    scene: 'traffic',
    accent: '#3b82f6',
    camIds: ['cam-demo-1', 'cam-sw-3', 'cam-fac-2'],
    makeTitle: (r) => `Nhận diện phương tiện biển số ${PLATES[Math.floor(r() * PLATES.length)]}`,
    desc: 'Ghi nhận lưu lượng phương tiện qua chốt giám sát giao thông tự động.',
    sevWeights: [['low', 0.65], ['medium', 0.35]],
  },
  violations: {
    module_code: 'PLATE',
    module_name: 'Vi phạm trật tự & Giao thông',
    event_type: 'TRAFFIC_VIOLATION',
    scene: 'traffic',
    accent: '#ef4444',
    camIds: ['cam-demo-1', 'cam-sw-1', 'cam-sw-3', 'cam-sw-4', 'cam-fac-2'],
    makeTitle: (r) => {
      const pick = r();
      if (pick < 0.4) return `Lấn chiếm vỉa hè kinh doanh tự phát`;
      if (pick < 0.72) return `Cảnh báo phương tiện vi phạm: ${PLATES[Math.floor(r() * PLATES.length)]}`;
      return `Dừng đỗ sai quy định tại tuyến trọng điểm`;
    },
    desc: 'Phát hiện vi phạm trật tự đô thị / an toàn giao thông cần lực lượng trực ban xác minh.',
    sevWeights: [['high', 0.55], ['critical', 0.25], ['medium', 0.2]],
  },
  restrictedZones: {
    module_code: 'ZONE',
    module_name: 'Giám sát vùng cấm',
    event_type: 'ZONE_INTRUSION',
    scene: 'factory',
    accent: '#f97316',
    camIds: ['cam-fac-1', 'cam-gov-1', 'cam-face-1', 'cam-sw-2'],
    makeTitle: (r) => (r() < 0.55 ? 'Xâm nhập khu vực cấm: Hàng rào kho thiết bị' : 'Vượt ranh giới vùng hạn chế ngoài giờ'),
    desc: 'Đối tượng di chuyển vào vùng hàng rào ảo đã thiết lập cảnh báo.',
    sevWeights: [['high', 0.6], ['critical', 0.3], ['medium', 0.1]],
  },
  crowds: {
    module_code: 'CROWD_DETECTION',
    module_name: 'Phát hiện đám đông',
    event_type: 'CROWD_DETECTED',
    scene: 'street',
    accent: '#14b8a6',
    camIds: ['cam-sw-4', 'cam-edu-1', 'cam-face-3', 'cam-sw-1'],
    makeTitle: (r) => `Phát hiện tụ tập đông người (${12 + Math.floor(r() * 16)} người)`,
    desc: 'Mật độ người tập trung vượt ngưỡng cảnh báo tại khu vực công cộng.',
    sevWeights: [['medium', 0.5], ['high', 0.4], ['critical', 0.1]],
  },
  fights: {
    module_code: 'FIGHT_DETECTION',
    module_name: 'Phát hiện ẩu đả',
    event_type: 'FIGHT_DETECTED',
    scene: 'street',
    accent: '#e11d48',
    camIds: ['cam-sw-2', 'cam-sw-4', 'cam-face-2'],
    makeTitle: () => 'Cảnh báo xô xát / ẩu đả tại khu vực công cộng',
    desc: 'Mô hình AI phát hiện hành vi bạo lực cần điều phối xử lý khẩn cấp.',
    sevWeights: [['critical', 0.75], ['high', 0.25]],
  },
};

function pickWeighted(r, weights) {
  const x = r();
  let acc = 0;
  for (const [val, w] of weights) { acc += w; if (x <= acc) return val; }
  return weights[0][0];
}

// Trọng số theo khung giờ (0..5 ứng với 02:00, 06:00, 10:00, 14:00, 18:00, 22:00)
const HOUR_WEIGHTS = [0.04, 0.14, 0.22, 0.16, 0.30, 0.14];

function pickTimestampInDay(r, dayStartMs, maxMs) {
  const bucket = (() => {
    const x = r();
    let acc = 0;
    for (let i = 0; i < HOUR_WEIGHTS.length; i++) { acc += HOUR_WEIGHTS[i]; if (x <= acc) return i; }
    return 4;
  })();
  const hour = bucket * 4 + Math.floor(r() * 4);
  const minute = Math.floor(r() * 60);
  const second = Math.floor(r() * 60);
  let ts = dayStartMs + (hour * 3600 + minute * 60 + second) * 1000;
  if (ts > maxMs) {
    // Nếu khung giờ rơi vào tương lai so với hiện tại, đưa gọn về 24h vừa qua
    ts -= 864e5;
  }
  return ts;
}

/**
 * Sinh bộ sự kiện AI phong phú cho 30 ngày gần nhất (ổn định theo hạt giống, cập nhật theo giờ hiện tại):
 * - 24h hiện tại: ~218 sự kiện trải đủ 6 chuyên đề (Khuôn mặt, Phương tiện, Vi phạm, Vùng cấm, Đám đông, Ẩu đả)
 * - 24h trước (Hôm qua): ~196 sự kiện để các thẻ KPI hiển thị tỷ lệ tăng/giảm thực tế
 * - 28 ngày trước đó: đủ dữ liệu cho tab Tuần, Tháng và Khoảng thời gian
 */
export function buildDemoEvents(cameras = [], nowMs = Date.now()) {
  const r = mulberry32(20261223);
  const camMap = new Map(cameras.map((c) => [c.id, c]));
  const todayStart = new Date(nowMs);
  todayStart.setHours(0, 0, 0, 0);
  const today0 = todayStart.getTime();
  const maxMs = nowMs - 2 * 60e3;

  // Số lượng mỗi ngày: [faces, vehicles, violations, restrictedZones, crowds, fights]
  const DAILY_PLAN = {
    0: { faces: 118, vehicles: 62, violations: 18, restrictedZones: 10, crowds: 7, fights: 3 },
    1: { faces: 96, vehicles: 54, violations: 25, restrictedZones: 12, crowds: 5, fights: 4 },
  };

  const out = [];
  let seq = 90000;

  for (let daysAgo = 0; daysAgo < 30; daysAgo++) {
    const plan = DAILY_PLAN[daysAgo] || {
      faces: 24 + Math.floor(r() * 14),
      vehicles: 14 + Math.floor(r() * 10),
      violations: 4 + Math.floor(r() * 5),
      restrictedZones: 2 + Math.floor(r() * 3),
      crowds: 1 + Math.floor(r() * 3),
      fights: r() < 0.35 ? 1 : 0,
    };
    const dayStart = today0 - daysAgo * 864e5;
    const dayCap = daysAgo === 0 ? maxMs : dayStart + 864e5 - 1000;

    for (const [catKey, count] of Object.entries(plan)) {
      const spec = CATEGORY_SPECS[catKey];
      for (let i = 0; i < count; i++) {
        seq += 1;
        const camId = spec.camIds[Math.floor(r() * spec.camIds.length)];
        const cam = camMap.get(camId) || cameras[0];
        const ts = daysAgo === 0
          ? pickTimestampInDay(r, today0, maxMs)
          : dayStart + Math.floor(r() * (dayCap - dayStart));
        const sev = pickWeighted(r, spec.sevWeights);
        // Sự kiện cũ chủ yếu đã xử lý; 24h gần nhất có đủ Đã xử lý / Đang xác minh / Chờ xử lý
        const stRoll = r();
        const processing_status = daysAgo === 0
          ? (stRoll < 0.54 ? 'RESOLVED' : stRoll < 0.72 ? 'PROCESSING' : 'NEW')
          : (stRoll < 0.86 ? 'RESOLVED' : stRoll < 0.94 ? 'PROCESSING' : 'NEW');
        const conf = Math.round((0.84 + r() * 0.15) * 100) / 100;
        const title = spec.makeTitle(r);

        out.push({
          id: `demo-ev-${seq}`,
          title,
          description: spec.desc,
          event_type: spec.event_type,
          ai_module_code: spec.module_code,
          ai_module_name: spec.module_name,
          severity: sev.toUpperCase(),
          processing_status,
          status: processing_status,
          confidence: conf,
          is_violation: catKey === 'violations',
          camera_id: cam?.id || camId,
          camera_code: cam?.code || camId,
          camera_name: cam?.name || 'Camera demo 1',
          area_id: cam?.area_id ?? 82,
          area_name: cam?.area_name || 'Giao thông',
          zone_name: cam?.zone_name || cam?.area_name || 'Chi nhánh HCM',
          location: `${cam?.area_name || 'Giao thông'} · Chi nhánh HCM`,
          event_time: new Date(ts).toISOString(),
          snapshot_url: cam?.snapshot_url || cctvPreviewSvg({ title, tag: spec.module_name, accent: spec.accent, scene: spec.scene }),
        });
      }
    }
  }

  return out;
}
