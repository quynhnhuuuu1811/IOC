// Mockdata đồng bộ 100% cho lĩnh vực "Giám sát sát hạch" (sat-hach):
// Dựng trực tiếp từ nguồn SECTORS ('sat-hach') trong src/features/dashboard/sectors.js
// để toàn bộ các trang (/monitoring, /playback, /org/hierarchy, /devices, /events, /report,
// /storage, /ai-modules/face|plate|zone|fire) khớp tuyệt đối với ExamDashboard:
// 3 Khu vực · 12 Trung tâm sát hạch · 48 Camera (33 hoạt động / 11 đang tắt / 4 mất kết nối) · 4 Module AI.
import { SECTORS, cameraScene, camerasOf } from '@/features/dashboard/sectors';
import { activeSectorFromLocation, readSector } from '@/features/dashboard/sectorChoice';

const ORG_ID = 112;
const EXAM = SECTORS.find((s) => s.id === 'sat-hach');
const REGION_SITE_ID = { tt: 201, kv1: 202, kv2: 203 };
const PLACE_AREA_ID = Object.fromEntries((EXAM?.places || []).map((p, i) => [p.id, 301 + i]));

export const examSiteIdFor = (regionId) => REGION_SITE_ID[regionId] ?? 201;
export const examAreaIdFor = (placeId) => PLACE_AREA_ID[placeId] ?? 301;

const SCENE_AI = {
  'Cổng vào thi': ['FACE'],
  'Phòng thi lý thuyết': ['ZONE'],
  'Phòng mô phỏng': ['FIRE'],
  'Sân sa hình': ['PLATE', 'ZONE'],
};

const OPENED = Date.now();

/** Tạo ảnh chân dung SVG (khung nhận diện FaceID) để hiển thị rõ nét trên các màn Nhận diện khuôn mặt. */
function facePortrait(name, bg = '#0369a1', alert = false) {
  const initials = String(name || 'TS').trim().split(/\s+/).slice(-2).map((w) => w[0] || '').join('').toUpperCase() || 'TS';
  const ring = alert ? '#f43f5e' : '#34d399';
  const tag = alert ? 'KHÔNG KHỚP' : 'FACE ID';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0f172a"/><stop offset="100%" stop-color="${bg}"/></linearGradient></defs>
    <rect width="160" height="160" rx="14" fill="url(#g)"/>
    <circle cx="80" cy="64" r="26" fill="#e2e8f0" fill-opacity="0.92"/>
    <path d="M36 138c6-28 24-40 44-40s38 12 44 40" fill="#cbd5e1" fill-opacity="0.88"/>
    <text x="80" y="72" text-anchor="middle" font-family="system-ui,sans-serif" font-size="20" font-weight="800" fill="#0f172a">${initials}</text>
    <path d="M24 38V24h14M136 38V24h-14M24 122v14h14M136 122v14h-14" fill="none" stroke="${ring}" stroke-width="3.5" stroke-linecap="round"/>
    <rect x="40" y="132" width="80" height="20" rx="6" fill="${alert ? '#be123c' : '#065f46'}" fill-opacity="0.92"/>
    <text x="80" y="146" text-anchor="middle" font-family="system-ui,sans-serif" font-size="10" font-weight="700" fill="#ffffff">${tag}</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function buildDataset() {
  if (!EXAM) return null;
  const rawCams = camerasOf(EXAM);
  const regionMap = new Map(EXAM.regions.map((r) => [r.id, r]));
  const placeMap = new Map(EXAM.places.map((p) => [p.id, p]));

  // 1) 48 Camera sát hạch (khớp 1:1 với ExamDashboard)
  const cameras = rawCams.map((c, i) => {
    const [, , , rawSt = 'online', agoMin = 37 + i * 24] = EXAM.cameras[i];
    const place = placeMap.get(c.place);
    const region = regionMap.get(place?.region);
    const siteId = examSiteIdFor(place?.region);
    const areaId = examAreaIdFor(c.place);
    const zoneId = 401 + i;
    const online = rawSt === 'online';
    const lastMs = OPENED - agoMin * 60e3;
    const isDisconnected = !online && agoMin * 60e3 > 7 * 864e5;
    const mods = SCENE_AI[c.name] || ['FACE'];
    const fullName = `${c.name} · ${place?.short || place?.name || ''}`;
    const snap = cameraScene(c.scene, false);
    return {
      id: c.key,
      camera_id: c.key,
      code: c.code,
      camera_code: c.code,
      name: fullName,
      camera_name: fullName,
      short_name: c.name,
      scene: c.scene,
      status: online ? 'ONLINE' : 'OFFLINE',
      exam_status: online ? 'active' : isDisconnected ? 'disconnected' : 'off',
      is_active: true,
      is_deleted: false,
      organization_id: ORG_ID,
      company_id: ORG_ID,
      site_id: siteId,
      site_name: region?.name || 'Khu vực Trung tâm',
      area_id: areaId,
      area_name: place?.name || '',
      zone_id: zoneId,
      zone_name: c.name,
      latitude: (place?.lat ?? 10.8) + ((i % 4) - 1.5) * 0.0006,
      longitude: (place?.lng ?? 106.7) + ((i % 2) - 0.5) * 0.0006,
      ip_address: `10.80.${siteId - 200}.${20 + i}`,
      http_port: 80,
      rtsp_port: 554,
      main_stream: `rtsp://admin:atin@10.80.${siteId - 200}.${20 + i}:554/stream1`,
      sub_stream: `rtsp://admin:atin@10.80.${siteId - 200}.${20 + i}:554/stream2`,
      stream_url: `rtsp://admin:atin@10.80.${siteId - 200}.${20 + i}:554/stream1`,
      ai_modules: mods,
      device_type: 'CAMERA_IP',
      is_ptz: c.scene === 'yard',
      recording_config: { enabled: online, retention_days: 30, mode: 'continuous' },
      last_online_at: new Date(online ? OPENED : lastMs).toISOString(),
      created_at: '2026-01-10T02:00:00Z',
      updated_at: new Date(lastMs).toISOString(),
      snapshot_url: snap,
    };
  });

  // 2) Cây tổ chức: 1 Tổ chức → 3 Khu vực (Sites) → 12 Trung tâm (Areas) → 48 Phòng/Điểm thi (Zones)
  const sites = EXAM.regions.map((r) => {
    const sid = examSiteIdFor(r.id);
    const regionPlaces = EXAM.places.filter((p) => p.region === r.id);
    const areas = regionPlaces.map((p) => {
      const aid = examAreaIdFor(p.id);
      const areaCams = cameras.filter((c) => c.area_id === aid);
      const zones = areaCams.map((c) => ({
        id: c.zone_id,
        zone_id: c.zone_id,
        code: `${p.id}-${c.zone_id}`,
        name: c.zone_name,
        area_id: aid,
        site_id: sid,
        organization_id: ORG_ID,
        is_active: true,
        camera_count: 1,
      }));
      return {
        id: aid,
        area_id: aid,
        code: p.id,
        name: p.name,
        address: p.address,
        latitude: p.lat,
        longitude: p.lng,
        site_id: sid,
        organization_id: ORG_ID,
        is_active: true,
        camera_count: areaCams.length,
        online_cameras: areaCams.filter((c) => c.status === 'ONLINE').length,
        zones,
        children: zones,
        meta: { center: [p.lng, p.lat], address: p.address },
      };
    });
    const avgLng = regionPlaces.reduce((s, p) => s + p.lng, 0) / Math.max(1, regionPlaces.length);
    const avgLat = regionPlaces.reduce((s, p) => s + p.lat, 0) / Math.max(1, regionPlaces.length);
    return {
      id: sid,
      site_id: sid,
      code: r.id,
      name: r.name,
      address: 'TP. Hồ Chí Minh',
      latitude: avgLat,
      longitude: avgLng,
      organization_id: ORG_ID,
      organization_name: 'ATIN_HCM · Sát hạch lái xe',
      is_active: true,
      areas,
      children: areas,
      meta: { center: [avgLng, avgLat], is_default: r.id === 'tt' },
    };
  });

  const tree = [{
    id: ORG_ID,
    organization_id: ORG_ID,
    code: 'atin-hcm-exam',
    name: 'ATIN_HCM · Sát hạch lái xe',
    business_type: 'EXAM_CENTER',
    is_active: true,
    sites,
    children: sites,
    meta: { code: 'atin-hcm-exam', allow_org_map: true },
  }];

  // 3) Layout mẫu cho /monitoring
  const onlineCams = cameras.filter((c) => c.status === 'ONLINE');
  const layouts = [
    {
      id: 'exam-layout-1',
      name: 'Cổng vào thi — Khu vực Trung tâm',
      grid_size: 4,
      is_default: true,
      cameras: onlineCams.filter((c) => c.zone_name === 'Cổng vào thi').slice(0, 4).map((c, slot) => ({ camera_id: c.id, slot })),
      updated_at: new Date(OPENED - 1800e3).toISOString(),
    },
    {
      id: 'exam-layout-2',
      name: 'Sân sa hình — 4 Trung tâm đang thi',
      grid_size: 4,
      is_default: false,
      cameras: onlineCams.filter((c) => c.zone_name === 'Sân sa hình').slice(0, 4).map((c, slot) => ({ camera_id: c.id, slot })),
      updated_at: new Date(OPENED - 7200e3).toISOString(),
    },
    {
      id: 'exam-layout-3',
      name: 'Toàn bộ Trung tâm Thủ Đức (4 cam)',
      grid_size: 4,
      is_default: false,
      cameras: cameras.filter((c) => c.area_id === examAreaIdFor('thu-duc')).map((c, slot) => ({ camera_id: c.id, slot })),
      updated_at: new Date(OPENED - 10800e3).toISOString(),
    },
  ];

  // 4) Nhân sự trung tâm sát hạch (24 mã nhân viên NV2601–NV2624 phân bổ đủ 12 trung tâm)
  const CANDIDATES = [
    ['NV2601', 'Nguyễn Minh Khang', 'Sát hạch viên sân sa hình', true],
    ['NV2602', 'Trần Thị Ngọc Trâm', 'Giám thị phòng lý thuyết', true],
    ['NV2603', 'Lê Hoàng Phúc', 'Sát hạch viên đường trường', true],
    ['NV2604', 'Phạm Gia Huy', 'Kỹ thuật viên phòng mô phỏng', true],
    ['NV2605', 'Võ Thị Thanh Thảo', 'Cán bộ tiếp nhận hồ sơ', true],
    ['NV2606', 'Đặng Quốc Bảo', 'Điều phối xe sát hạch', true],
    ['NV2607', 'Bùi Anh Tuấn', 'Sát hạch viên sân sa hình', true],
    ['NV2608', 'Huỳnh Mỹ Linh', 'Giám thị phòng lý thuyết', true],
    ['NV2609', 'Đỗ Thành Đạt', 'Kỹ thuật viên hệ thống AI', true],
    ['NV2610', 'Ngô Phương Nhi', 'Cán bộ tiếp nhận hồ sơ', true],
    ['NV2611', 'Phan Đức Thịnh', 'Sát hạch viên đường trường', true],
    ['NV2612', 'Lý Khánh Vy', 'Giám thị phòng lý thuyết', true],
    ['NV2613', 'Trương Văn Kiên', 'Điều phối xe sát hạch', true],
    ['NV2614', 'Hoàng Thị Mai Anh', 'Cán bộ quản lý điểm thi', true],
    ['NV2615', 'Vũ Quang Huy', 'Sát hạch viên sân sa hình', true],
    ['NV2616', 'Dương Thảo Nguyên', 'Cán bộ tiếp nhận hồ sơ', true],
    ['NV2617', 'Tạ Minh Đức', 'Kỹ thuật viên bảo trì sân', false],
    ['NV2618', 'Nguyễn Hồng Quân', 'Nhân viên hỗ trợ kỹ thuật', false],
    ['NV2619', 'Nguyễn Văn Hùng', 'Giám thị trưởng hội đồng', true],
    ['NV2620', 'Trần Quốc Việt', 'Sát hạch viên sân sa hình', true],
    ['NV2621', 'Lê Thị Thu Hà', 'Giám thị phòng lý thuyết', true],
    ['NV2622', 'Phạm Đình Long', 'Sát hạch viên đường trường', true],
    ['NV2623', 'Võ Minh Trí', 'Kỹ thuật viên phòng mô phỏng', true],
    ['NV2624', 'Đoàn Ngọc Lan', 'Cán bộ tiếp nhận hồ sơ', true],
  ];
  const EXAM_VEHICLES = [
    ['51A-128.01', 'Xe sát hạch hạng B2', 'Trắng', 'Hyundai'],
    ['51A-245.16', 'Xe sát hạch hạng B1', 'Trắng', 'Toyota'],
    ['51A-309.42', 'Xe sát hạch hạng B2', 'Bạc', 'Toyota'],
    ['51C-418.09', 'Xe sát hạch hạng C', 'Xanh dương', 'Isuzu'],
    ['61A-310.88', 'Xe sát hạch hạng B2', 'Trắng', 'Toyota'],
    ['61A-512.34', 'Xe sát hạch hạng B1', 'Trắng', 'Hyundai'],
    ['72A-419.22', 'Xe sát hạch hạng B2', 'Bạc', 'Toyota'],
    ['72C-108.55', 'Xe sát hạch hạng C', 'Trắng', 'Thaco'],
  ];

  const evSeeds = [
    { place: 'cu-chi', zone: 'Sân sa hình', mod: 'ZONE', type: 'ZONE_INTRUSION', sev: 'HIGH', st: 'NEW', ago: 7, title: 'Người không phận sự đứng trong sân sa hình', desc: 'Camera sân sa hình phát hiện người đi bộ vượt ranh giới khu vực đang tổ chức thi thực hành.', owner: '' },
    { place: 'thu-duc', zone: 'Cổng vào thi', mod: 'FACE', type: 'FACE_MISMATCH', sev: 'CRITICAL', st: 'IN_PROGRESS', ago: 14, title: 'Thí sinh không khớp hồ sơ dự thi (TS260103)', desc: 'Đối chiếu FaceID tại cổng vào thi không trùng khớp ảnh hồ sơ CCCD dự thi hạng B2.', owner: 'Hội đồng sát hạch Thủ Đức' },
    { place: 'hoc-mon', zone: 'Cổng vào thi', mod: 'ZONE', type: 'CAMERA_OFFLINE', sev: 'CRITICAL', st: 'IN_PROGRESS', ago: 48, title: 'Mất kết nối toàn bộ 4 camera trung tâm', desc: 'Trung tâm Hóc Môn mất kết nối NVR liên tục trên 7 ngày, cần tổ kỹ thuật xử lý.', owner: 'Tổ kỹ thuật' },
    { place: 'binh-chanh', zone: 'Phòng mô phỏng', mod: 'FIRE', type: 'SMOKE_DETECTED', sev: 'HIGH', st: 'NEW', ago: 62, title: 'Cảnh báo nhiệt / khói nhẹ tại tủ nguồn phòng mô phỏng', desc: 'AI phát hiện dấu hiệu khói tại góc tủ kỹ thuật phòng thi mô phỏng.', owner: '' },
    { place: 'vung-tau', zone: 'Sân sa hình', mod: 'PLATE', type: 'VEHICLE_DETECTED', sev: 'LOW', st: 'RESOLVED', ago: 92, title: 'Xe sát hạch 72A-419.22 vào bài thi đường trường', desc: 'Nhận diện tự động xe sát hạch hạng B2 hợp lệ qua cổng sân sa hình.', owner: 'Giám thị sân Vũng Tàu' },
    { place: 'tan-uyen', zone: 'Cổng vào thi', mod: 'FACE', type: 'FACE_DETECTED', sev: 'LOW', st: 'RESOLVED', ago: 105, title: 'Xác thực thí sinh thành công: Nguyễn Minh Khang (TS260101)', desc: 'Khớp khuôn mặt 98% với hồ sơ dự thi ca sáng.', owner: 'Hệ thống tự động' },
    { place: 'ben-cat', zone: 'Phòng thi lý thuyết', mod: 'ZONE', type: 'ZONE_INTRUSION', sev: 'MEDIUM', st: 'DISPATCHED', ago: 122, title: 'Người không có thẻ giám thị vào khu vực chờ phòng thi', desc: 'Đã điều phối bảo vệ trung tâm kiểm tra thẻ ra vào.', owner: 'Bảo vệ Bến Cát' },
    { place: 'xuyen-moc', zone: 'Sân sa hình', mod: 'PLATE', type: 'TRAFFIC_VIOLATION', sev: 'MEDIUM', st: 'RESOLVED', ago: 138, title: 'Xe ngoài danh sách sát hạch đi vào khu vực sân thi (72C-108.55)', desc: 'Đã nhắc nhở di chuyển phương tiện ra khu bãi đỗ quy định.', owner: 'Điều phối Xuyên Mộc' },
    { place: 'thu-duc', zone: 'Sân sa hình', mod: 'PLATE', type: 'VEHICLE_DETECTED', sev: 'LOW', st: 'RESOLVED', ago: 170, title: 'Xe sát hạch 51A-128.01 hoàn thành bài thi sa hình', desc: 'Ghi nhận lượt ra cổng sân sa hình hạng B2.', owner: 'Hệ thống tự động' },
    { place: 'cu-chi', zone: 'Cổng vào thi', mod: 'FACE', type: 'FACE_DETECTED', sev: 'LOW', st: 'RESOLVED', ago: 195, title: 'Xác thực thí sinh thành công: Trần Thị Ngọc Trâm (TS260102)', desc: 'Khớp khuôn mặt 97% với hồ sơ dự thi hạng B1.', owner: 'Hệ thống tự động' },
    { place: 'thu-dau-mot', zone: 'Sân sa hình', mod: 'PLATE', type: 'VEHICLE_DETECTED', sev: 'LOW', st: 'RESOLVED', ago: 220, title: 'Xe sát hạch 61A-310.88 vào sân sa hình ca sáng', desc: 'Đọc biển số tự động chính xác 99%.', owner: 'Hệ thống tự động' },
    { place: 'binh-chanh', zone: 'Phòng thi lý thuyết', mod: 'ZONE', type: 'ZONE_INTRUSION', sev: 'HIGH', st: 'DISPATCHED', ago: 245, title: 'Phát hiện người ra vào cửa phụ phòng thi lý thuyết', desc: 'Cửa phụ mở ngoài thời gian đổi ca thi.', owner: 'Giám thị Bình Chánh' },
    { place: 'vung-tau', zone: 'Phòng mô phỏng', mod: 'FIRE', type: 'SMOKE_DETECTED', sev: 'MEDIUM', st: 'RESOLVED', ago: 280, title: 'Kiểm tra cảm biến nhiệt phòng máy mô phỏng', desc: 'Đã xác minh cảnh báo giả do bụi vệ sinh máy chiếu.', owner: 'Kỹ thuật Vũng Tàu' },
    { place: 'thu-duc', zone: 'Phòng thi lý thuyết', mod: 'ZONE', type: 'ZONE_INTRUSION', sev: 'MEDIUM', st: 'RESOLVED', ago: 340, title: 'Thí sinh di chuyển sang máy bên cạnh trong giờ thi', desc: 'Giám thị đã nhắc nhở và lập biên bản nhắc nhở.', owner: 'Giám thị Thủ Đức' },
    { place: 'cu-chi', zone: 'Sân sa hình', mod: 'PLATE', type: 'VEHICLE_DETECTED', sev: 'LOW', st: 'RESOLVED', ago: 380, title: 'Xe sát hạch 51A-245.16 vào bài thi ghép dọc', desc: 'Lưu lượng xe sát hạch ổn định.', owner: 'Hệ thống tự động' },
  ];

  const MOD_NAME = {
    FACE: 'Nhận diện khuôn mặt',
    PLATE: 'Hệ thống giám sát phương tiện',
    ZONE: 'Giám sát vùng cấm',
    FIRE: 'Cảnh báo cháy khói',
  };

  const events = evSeeds.map((e, i) => {
    const aid = examAreaIdFor(e.place);
    const cam = cameras.find((c) => c.area_id === aid && c.zone_name === e.zone) || cameras.find((c) => c.area_id === aid) || cameras[0];
    const at = new Date(OPENED - e.ago * 60e3).toISOString();
    return {
      id: 71001 + i,
      title: e.title,
      description: e.desc,
      event_type: e.type,
      ai_module_code: e.mod,
      module_code: e.mod,
      ai_module_name: MOD_NAME[e.mod] || e.mod,
      severity: e.sev,
      processing_status: e.st,
      status: e.st,
      confidence: 0.91 + (i % 8) * 0.01,
      event_time: at,
      created_at: at,
      organization_id: ORG_ID,
      site_id: cam.site_id,
      site_name: cam.site_name,
      area_id: cam.area_id,
      area_name: cam.area_name,
      zone_id: cam.zone_id,
      zone_name: cam.zone_name,
      camera_id: cam.id,
      camera_code: cam.code,
      camera_name: cam.name,
      location_path: `${cam.site_name} / ${cam.area_name} / ${cam.zone_name}`,
      assigned_to_name: e.owner || null,
      snapshot_url: cameraScene(cam.scene, e.sev === 'CRITICAL' || e.sev === 'HIGH'),
      image: cameraScene(cam.scene, e.sev === 'CRITICAL' || e.sev === 'HIGH'),
    };
  });

  // 5) Dữ liệu Smart Face (12 trung tâm làm phòng ban + 24 thí sinh/giám thị + lịch sử nhận diện + khách + chấm công + cấu hình)
  const PALETTE = ['#0369a1', '#0f766e', '#1d4ed8', '#4338ca', '#0e7490', '#15803d'];
  const faceDepartments = EXAM.places.map((p, i) => ({
    id: 301 + i,
    code: p.id.toUpperCase(),
    name: p.name,
    description: `${regionMap.get(p.region)?.name || ''} · ${p.address}`,
    organization_id: ORG_ID,
    employee_count: 0,
    is_delete: false,
    sort_order: i,
  }));

  const faceEmployees = CANDIDATES.map(([code, full_name, position, registered], i) => {
    const dep = faceDepartments[i % faceDepartments.length];
    dep.employee_count += 1;
    const bg = PALETTE[i % PALETTE.length];
    return {
      id: 801 + i,
      code,
      user_code: code,
      full_name,
      name: full_name,
      position,
      department_id: dep.id,
      department_name: dep.name,
      phone_number: `090${String(1234567 + i * 11111).slice(0, 7)}`,
      email: `${code.toLowerCase()}@sathach.atin.vn`,
      person_type: 1,
      face_registered: registered,
      has_face: registered,
      status: 1,
      is_delete: false,
      snapshot_url: registered ? facePortrait(full_name, bg, false) : null,
    };
  });

  const gateCams = cameras.filter((c) => c.zone_name === 'Cổng vào thi');
  const onlineGateCams = gateCams.filter((c) => c.status === 'ONLINE');
  const faceidDevices = EXAM.places.map((p) => ({
    id: `faceid-${p.id}`,
    name: `FaceID cổng · ${p.short}`,
    device_name: `FACEID-${p.id.toUpperCase()}`,
    site_id: examSiteIdFor(p.region),
    area_id: examAreaIdFor(p.id),
    status: p.id === 'hoc-mon' ? 'OFFLINE' : 'ONLINE',
  }));

  // 22 sự kiện nhân viên (EMPLOYEE) khớp đúng thiết bị theo trung tâm + 4 khách/thanh tra (CUSTOMER) + 4 người lạ (STRANGER)
  const employeeFaceEvents = faceEmployees.slice(0, 22).map((emp, i) => {
    const cam = gateCams.find((c) => c.area_id === emp.department_id) || onlineGateCams[i % onlineGateCams.length] || cameras[0];
    const fid = faceidDevices.find((f) => f.area_id === emp.department_id) || faceidDevices[0];
    const useFaceId = i % 3 === 1;
    const mismatch = i === 2 || i === 13;
    const at = new Date(OPENED - (i * 9 + 4) * 60e3).toISOString();
    const bg = PALETTE[i % PALETTE.length];
    return {
      id: 91001 + i,
      access_time: at,
      event_time: at,
      source: useFaceId ? 'faceid' : 'camera',
      direction: i % 4 === 0 ? 'OUT' : 'IN',
      user_code: emp.code,
      user_name: emp.full_name,
      person_name: emp.full_name,
      department_id: emp.department_id,
      department_name: emp.department_name,
      dep_name: emp.department_name,
      camera_id: useFaceId ? null : cam.id,
      camera_code: useFaceId ? fid.device_name : cam.code,
      camera_name: useFaceId ? fid.name : cam.name,
      device_name: useFaceId ? fid.device_name : cam.name,
      device_label: useFaceId ? fid.name : cam.name,
      score_match: mismatch ? (i === 2 ? 48.6 : 64.2) : 92.4 + (i % 7) * 1.1,
      person_type: 1,
      person_type_name: 'EMPLOYEE',
      image: facePortrait(emp.full_name, bg, mismatch),
      registered_image: facePortrait(emp.full_name, bg, false),
      snapshot_url: facePortrait(emp.full_name, bg, mismatch),
    };
  });

  const extraFaceEvents = [
    ['KH01', 'Nguyễn Tấn Dũng', 'CUSTOMER', 96.4, false, 'Thanh tra Sở GTVT'],
    ['KH02', 'Trần Văn Hòa', 'CUSTOMER', 95.1, false, 'Hội đồng sát hạch'],
    ['KH03', 'Lê Minh Tâm', 'CUSTOMER', 94.8, false, 'Kỹ thuật thiết bị chấm điểm'],
    ['KH04', 'Phạm Thị Bích Ngọc', 'CUSTOMER', 93.7, false, 'Đoàn kiểm tra liên ngành'],
    ['STR01', 'Người lạ #01 (Cổng vào thi)', 'STRANGER', 41.2, true, null],
    ['STR02', 'Người lạ #02 (Hành lang phòng thi)', 'STRANGER', 38.5, true, null],
    ['STR03', 'Người lạ #03 (Cổng sân sa hình)', 'STRANGER', 44.0, true, null],
    ['STR04', 'Người lạ #04 (Phòng chờ lý thuyết)', 'STRANGER', 36.8, true, null],
  ].map(([code, name, ptype, score, alert, depLabel], idx) => {
    const cam = onlineGateCams[(idx + 2) % onlineGateCams.length] || cameras[0];
    const at = new Date(OPENED - (idx * 17 + 12) * 60e3).toISOString();
    return {
      id: 91201 + idx,
      access_time: at,
      event_time: at,
      source: 'camera',
      direction: 'IN',
      user_code: ptype === 'STRANGER' ? '—' : code,
      user_name: name,
      person_name: name,
      department_id: ptype === 'STRANGER' ? null : cam.area_id,
      department_name: depLabel || cam.area_name,
      dep_name: depLabel || cam.area_name,
      camera_id: cam.id,
      camera_code: cam.code,
      camera_name: cam.name,
      device_name: cam.name,
      device_label: cam.name,
      score_match: score,
      person_type: ptype === 'CUSTOMER' ? 2 : 3,
      person_type_name: ptype,
      image: facePortrait(name, alert ? '#991b1b' : '#1d4ed8', alert),
      registered_image: alert ? null : facePortrait(name, '#1d4ed8', false),
      snapshot_url: facePortrait(name, alert ? '#991b1b' : '#1d4ed8', alert),
    };
  });

  const faceHistory = [...employeeFaceEvents, ...extraFaceEvents].sort(
    (a, b) => new Date(b.access_time) - new Date(a.access_time),
  );

  // Khách ra vào (Thanh tra, Hội đồng sát hạch, Kỹ thuật bảo trì, Khách liên hệ)
  const faceVisitors = [
    ['Nguyễn Tấn Dũng', '079082001425', '0903112233', 0, 'Nguyễn Văn Hùng', 'Thanh tra đột xuất kỳ sát hạch B2', '51A-804.12', 'KH-01', 165, null],
    ['Trần Văn Hòa', '079079008912', '0908445566', 1, 'Trần Quốc Việt', 'Giám sát Hội đồng sát hạch ca sáng', '51G-612.88', 'KH-02', 140, null],
    ['Lê Minh Tâm', '074091003344', '0912778899', 5, 'Võ Minh Trí', 'Hiệu chuẩn cảm biến chấm điểm xe sa hình', '61A-229.45', 'KH-03', 110, null],
    ['Phạm Thị Bích Ngọc', '079188005519', '0987665544', 2, 'Lê Thị Thu Hà', 'Kiểm tra hồ sơ dự thi và thiết bị FaceID', '51H-309.77', 'KH-04', 85, null],
    ['Đinh Quốc Khánh', '077085002190', '0938221100', 9, 'Phạm Đình Long', 'Bảo trì hệ thống camera sân sa hình', '72A-518.09', 'KH-05', 50, null],
    ['Vũ Thị Thanh Mai', '079192004871', '0909334411', 0, 'Đoàn Ngọc Lan', 'Nộp bổ sung hồ sơ đăng ký sát hạch', '51F-941.20', 'KH-06', 230, 125],
    ['Hoàng Gia Bảo', '074090007721', '0918556622', 6, 'Nguyễn Văn Hùng', 'Bàn giao thiết bị mô phỏng lái xe', '61C-118.64', 'KH-07', 260, 145],
    ['Phan Ngọc Anh', '079195006613', '0977889911', 7, 'Đoàn Ngọc Lan', 'Liên hệ lịch thi lại thực hành hạng B1', '61A-774.30', 'KH-08', 200, 155],
  ].map(([full_name, citizen_id, phone_number, depIdx, host_name, visit_purpose, license_plate, badge_number, inAgo, outAgo], i) => {
    const dep = faceDepartments[depIdx % faceDepartments.length];
    const checkIn = new Date(OPENED - inAgo * 60e3).toISOString();
    const checkOut = outAgo != null ? new Date(OPENED - outAgo * 60e3).toISOString() : null;
    return {
      id: 95001 + i,
      full_name,
      citizen_id,
      phone_number,
      department_id: dep.id,
      department_name: dep.name,
      host_name,
      visit_purpose,
      license_plate,
      badge_number,
      check_in_time: checkIn,
      check_out_time: checkOut,
      status: checkOut ? 'CHECKED_OUT' : 'IN_BUILDING',
      duration_minutes: checkOut ? Math.max(10, inAgo - outAgo) : inAgo,
      snapshot_url: facePortrait(full_name, PALETTE[(i + 2) % PALETTE.length], false),
    };
  });

  // Cấu hình chấm công & ca sát hạch
  let attendanceSettings = {
    checkout_mode: 'DIRECTION_FIRST',
    min_checkout_gap_minutes: 30,
    min_score_match: 85,
    dedup_window_seconds: 60,
    checkin_grace_before_minutes: 45,
    overnight_checkout_grace_minutes: 120,
  };
  let workShifts = [
    { id: 101, name: 'Ca sát hạch sáng', start_time: '07:30:00', end_time: '11:30:00', late_threshold_minutes: 15, early_threshold_minutes: 15, is_default: true, is_delete: false, organization_id: ORG_ID },
    { id: 102, name: 'Ca sát hạch chiều', start_time: '13:30:00', end_time: '17:30:00', late_threshold_minutes: 15, early_threshold_minutes: 15, is_default: false, is_delete: false, organization_id: ORG_ID },
  ];

  // Dữ liệu điểm danh / chấm công (khớp 24 hồ sơ)
  const buildAttendanceRows = (dateStr) => faceEmployees.map((emp, i) => {
    const cam = gateCams.find((c) => c.area_id === emp.department_id) || onlineGateCams[0] || cameras[0];
    const isAfternoon = i % 3 === 2;
    const shiftName = isAfternoon ? 'Ca sát hạch chiều' : 'Ca sát hạch sáng';
    let status = 'ontime';
    let checkIn = isAfternoon ? '13:22:14' : '07:18:40';
    let checkOut = isAfternoon ? '17:28:05' : '11:32:18';
    let hours = '4.0h';
    if (i === 2 || i === 9 || i === 15) {
      status = 'late';
      checkIn = isAfternoon ? '13:52:10' : '07:54:25';
      hours = '3.6h';
    } else if (i === 6) {
      status = 'early';
      checkOut = isAfternoon ? '16:45:00' : '10:52:30';
      hours = '3.4h';
    } else if (i === 16 || i === 17) {
      status = 'absent';
      checkIn = '-';
      checkOut = '-';
      hours = '-';
    }
    return {
      user_code: emp.code,
      user_name: emp.full_name,
      dep_name: emp.department_name,
      department_id: emp.department_id,
      rec_date: dateStr,
      shift_name: shiftName,
      shift_start: isAfternoon ? '13:30' : '07:30',
      shift_end: isAfternoon ? '17:30' : '11:30',
      check_in: checkIn === '-' ? '-' : `${dateStr}T${checkIn}+07:00`,
      check_out: checkOut === '-' ? '-' : `${dateStr}T${checkOut}+07:00`,
      check_in_camera: checkIn === '-' ? '' : cam.name,
      check_out_camera: checkOut === '-' ? '' : cam.name,
      hours,
      status,
      event_count: checkIn === '-' ? 0 : 2,
    };
  });

  // 6) Dữ liệu Plate (Xe sát hạch qua 12 sân sa hình)
  const yardCams = cameras.filter((c) => c.zone_name === 'Sân sa hình' && c.status === 'ONLINE');
  const plateHistory = Array.from({ length: 24 }, (_, i) => {
    const [plate, vLabel, vColor, brand] = EXAM_VEHICLES[i % EXAM_VEHICLES.length];
    const cam = yardCams[i % yardCams.length] || cameras[0];
    const at = new Date(OPENED - (i * 14 + 4) * 60e3).toISOString();
    return {
      id: 81001 + i,
      event_time: at,
      created_at: at,
      license_plate_text: plate,
      license_plate: plate,
      plate_number: plate,
      vehicle_type: vLabel.includes('hạng C') ? 'TRUCK' : 'CAR',
      vehicle_type_name: vLabel,
      vehicle_color: vColor,
      plate_color: 'WHITE',
      manufacturer: brand,
      direction: i % 2 === 0 ? 'IN' : 'OUT',
      confidence: 0.94 + (i % 5) * 0.01,
      camera_id: cam.id,
      camera_code: cam.code,
      camera_name: cam.name,
      area_name: cam.area_name,
      site_name: cam.site_name,
      snapshot_url: cameraScene('yard', false),
      image_url: cameraScene('yard', false),
      plate_image_url: cameraScene('yard', false),
    };
  });

  // 7) Lưu trữ NVR: khớp 5.1T / 8.2T (62%) trên SystemHealth (4.62 TB video từ 48 camera)
  const storageBreakdown = cameras.map((c, i) => {
    const on = c.status === 'ONLINE';
    const gb = Number((on ? 112.4 + (i % 7) * 9.5 : 19.2 + (i % 4) * 4.5).toFixed(2));
    const hrs = on ? 24 : 3.5;
    return {
      camera_id: c.id,
      camera_code: c.code,
      camera_name: c.name,
      camera_status: c.status,
      site_name: c.site_name,
      area_name: c.area_name,
      segment_count: on ? 288 : 42,
      duration_hours: hrs,
      total_duration_hours: hrs,
      size_gb: gb,
      total_size_gb: gb,
      total_bytes: Math.round(gb * 1024 * 1024 * 1024),
      last_record: c.last_online_at,
    };
  });
  let isRecordingEnabled = true;

  return {
    cameras, gateCams, faceidDevices, sites, tree, layouts, events,
    faceDepartments, faceEmployees, faceHistory, faceVisitors,
    get attendanceSettings() { return attendanceSettings; },
    set attendanceSettings(v) { attendanceSettings = v; },
    get workShifts() { return workShifts; },
    set workShifts(v) { workShifts = v; },
    get isRecordingEnabled() { return isRecordingEnabled; },
    set isRecordingEnabled(v) { isRecordingEnabled = v; },
    buildAttendanceRows, plateHistory, storageBreakdown,
  };
}

let CACHE = null;
const getData = () => (CACHE ||= buildDataset());
if (import.meta.hot) import.meta.hot.dispose(() => { CACHE = null; });

export const isExamSectorActive = () => {
  if (typeof window !== 'undefined') {
    const base = (import.meta.env?.BASE_URL || '/').replace(/\/+$/, '');
    const rawPath = window.location.pathname || '';
    const pathname = base && rawPath.startsWith(`${base}/`) ? rawPath.slice(base.length) : rawPath;
    const cur = activeSectorFromLocation(pathname, window.location.search);
    if (cur) return cur === 'sat-hach';
  }
  return readSector() === 'sat-hach';
};

/** Xử lý request API khi người dùng đang ở lĩnh vực "Giám sát sát hạch". Trả về undefined nếu dùng kho mặc định. */
export function examMockResponse(method, p, params, body = {}) {
  if (!isExamSectorActive()) return undefined;
  const ds = getData();
  if (!ds) return undefined;

  // Ảnh chụp camera sát hạch
  const snapMatch = p.match(/^\/api\/v1\/cameras\/([^/]+)\/snapshot$/);
  if (method === 'GET' && snapMatch) {
    const id = decodeURIComponent(snapMatch[1]);
    const cam = ds.cameras.find((c) => c.id === id || c.code === id);
    return { __svg: decodeURIComponent((cam?.snapshot_url || cameraScene('yard', false)).split(',')[1] || '') };
  }

  // Cây tổ chức / Sites / Areas
  if (method === 'GET' && p === '/api/v1/user-management/hierarchy/tree') return ds.tree;
  if (method === 'GET' && p === '/api/v1/user-management/sites') return { data: ds.sites, items: ds.sites, total: ds.sites.length };
  if (method === 'GET' && p === '/api/v1/areas') {
    const allAreas = ds.sites.flatMap((s) => s.areas);
    return { data: allAreas, items: allAreas, total: allAreas.length };
  }

  // Cameras & AI module cameras
  const modCamMatch = p.match(/^\/api\/v1\/ai-modules\/by-code\/([^/]+)\/cameras$/i);
  if (method === 'GET' && (p === '/api/v1/cameras' || modCamMatch)) {
    const modCode = (modCamMatch?.[1] || params.get('ai_module_code') || '').toUpperCase();
    const siteId = params.get('site_id');
    const areaId = params.get('area_id');
    const zoneId = params.get('zone_id');
    const st = (params.get('status') || '').toUpperCase();
    const q = (params.get('search') || params.get('q') || '').trim().toLowerCase();
    let rows = ds.cameras;
    if (modCode) rows = rows.filter((c) => c.ai_modules.includes(modCode));
    if (siteId) rows = rows.filter((c) => String(c.site_id) === String(siteId));
    if (areaId) rows = rows.filter((c) => String(c.area_id) === String(areaId));
    if (zoneId) rows = rows.filter((c) => String(c.zone_id) === String(zoneId));
    if (st) rows = rows.filter((c) => c.status === st);
    if (q) rows = rows.filter((c) => `${c.name} ${c.code} ${c.area_name} ${c.site_name}`.toLowerCase().includes(q));
    const online = rows.filter((c) => c.status === 'ONLINE').length;
    return { data: rows, items: rows, total: rows.length, counts: { total: rows.length, online, offline: rows.length - online, maintenance: 0 } };
  }

  // Chi tiết 1 camera sát hạch
  const singleCamMatch = p.match(/^\/api\/v1\/cameras\/([^/]+)$/);
  if (method === 'GET' && singleCamMatch) {
    const id = decodeURIComponent(singleCamMatch[1]);
    const cam = ds.cameras.find((c) => c.id === id || c.code === id);
    if (cam) return { success: true, data: cam };
  }

  // Loa gọi thí sinh theo 12 trung tâm sát hạch
  if (method === 'GET' && (p === '/api/v1/speakers/options' || p === '/api/v1/speakers')) {
    const speakers = EXAM.places.map((pl, idx) => ({
      id: `spk-${pl.id}`,
      code: `LOA-${String(idx + 1).padStart(2, '0')}`,
      name: `Loa gọi thí sinh · ${pl.name}`,
      site_id: examSiteIdFor(pl.region),
      area_id: examAreaIdFor(pl.id),
      status: pl.id === 'hoc-mon' ? 'OFFLINE' : 'ONLINE',
    }));
    return { data: speakers, items: speakers, total: speakers.length };
  }

  // Layouts cho LiveMonitoring
  if (p === '/api/v1/layouts') {
    if (method === 'GET') return { data: ds.layouts, items: ds.layouts, total: ds.layouts.length };
    if (method === 'POST') {
      const item = { id: `exam-layout-${Date.now()}`, ...body, updated_at: new Date().toISOString() };
      ds.layouts.unshift(item);
      return { success: true, data: item };
    }
  }

  // Events & Stats & Reports
  if (method === 'GET' && p === '/api/v1/events/stats') {
    const byType = ['FACE', 'PLATE', 'ZONE', 'FIRE'].map((code) => ({
      code,
      name: code,
      count: ds.events.filter((e) => e.ai_module_code === code).length,
    }));
    return {
      total: ds.events.length,
      today: ds.events.length,
      new_count: ds.events.filter((e) => e.processing_status === 'NEW').length,
      in_progress_count: ds.events.filter((e) => e.processing_status === 'IN_PROGRESS').length,
      dispatched_count: ds.events.filter((e) => e.processing_status === 'DISPATCHED').length,
      resolved_count: ds.events.filter((e) => e.processing_status === 'RESOLVED').length,
      rejected_count: 0,
      critical: ds.events.filter((e) => e.severity === 'CRITICAL').length,
      warning: ds.events.filter((e) => e.severity === 'HIGH').length,
      by_type: byType,
    };
  }
  if (method === 'GET' && (p === '/api/v1/events' || p === '/api/v1/reports/events')) {
    const siteId = params.get('site_id');
    const areaId = params.get('area_id');
    const zoneId = params.get('zone_id');
    const st = params.get('processing_status');
    const mod = (params.get('module_code') || '').toUpperCase();
    const sev = (params.get('severity') || '').toUpperCase();
    let rows = ds.events;
    if (siteId) rows = rows.filter((e) => String(e.site_id) === String(siteId));
    if (areaId) rows = rows.filter((e) => String(e.area_id) === String(areaId));
    if (zoneId) rows = rows.filter((e) => String(e.zone_id) === String(zoneId));
    if (st) rows = rows.filter((e) => e.processing_status === st);
    if (mod) rows = rows.filter((e) => e.ai_module_code === mod);
    if (sev) rows = rows.filter((e) => e.severity === sev);
    const limit = Number(params.get('limit')) || rows.length;
    const offset = Number(params.get('offset')) || 0;
    const slice = rows.slice(offset, offset + limit);
    return { data: slice, items: slice, total: rows.length };
  }
  const eventUpdateMatch = p.match(/^\/api\/v1\/events\/([^/]+)(?:\/(?:status|acknowledge|assign|dispatch|resolve))?$/);
  if ((method === 'PATCH' || method === 'PUT' || method === 'POST') && eventUpdateMatch) {
    const id = decodeURIComponent(eventUpdateMatch[1]);
    const ev = ds.events.find((e) => String(e.id) === id);
    if (ev) {
      if (body?.processing_status) ev.processing_status = body.processing_status;
      if (body?.status) ev.processing_status = body.status;
      if (body?.note !== undefined) ev.note = body.note;
      if (body?.assigned_to_name !== undefined) ev.assigned_to_name = body.assigned_to_name;
      if (p.endsWith('/resolve')) ev.processing_status = 'RESOLVED';
      if (p.endsWith('/dispatch')) ev.processing_status = 'DISPATCHED';
      if (p.endsWith('/acknowledge')) ev.processing_status = 'IN_PROGRESS';
      return { success: true, data: ev };
    }
  }

  // Danh sách mô-đun AI cho Sidebar & trang Báo cáo (/report)
  if (method === 'GET' && p === '/api/v1/ai-modules') {
    const SPECS = [
      ['FACE', 'Nhận diện khuôn mặt', 'Đối chiếu thí sinh tại cổng vào thi với hồ sơ dự thi.', 0.964],
      ['PLATE', 'Hệ thống giám sát phương tiện', 'Đọc biển số xe sát hạch vào ra sân sa hình.', 0.952],
      ['ZONE', 'Giám sát vùng cấm', 'Phát hiện người không phận sự vào khu vực thi.', 0.938],
      ['FIRE', 'Cảnh báo cháy khói', 'Cảnh báo sớm cháy khói tại phòng máy và nhà xe.', 0.915],
    ];
    const items = SPECS.map(([code, name, description, avg_confidence], i) => {
      const modCams = ds.cameras.filter((c) => c.ai_modules.includes(code));
      const enabled = modCams.filter((c) => c.status === 'ONLINE').length;
      const evCount = ds.events.filter((e) => e.ai_module_code === code).length;
      return {
        id: `exam-mod-${code.toLowerCase()}`,
        code,
        name,
        description,
        module_type: 'AI',
        applies_to: 'CAMERA',
        is_active: true,
        company_is_enabled: true,
        sort_order: i + 1,
        total_cameras: modCams.length,
        enabled_cameras: enabled,
        camera_count: modCams.length,
        avg_confidence,
        events_today: evCount,
      };
    });
    return { data: items, items, total: items.length };
  }

  // Tổng hợp báo cáo (/report)
  if (method === 'GET' && p === '/api/v1/dashboard/summary') {
    const active = ds.cameras.filter((c) => c.exam_status === 'active').length;
    const off = ds.cameras.filter((c) => c.exam_status === 'off').length;
    const disconnected = ds.cameras.filter((c) => c.exam_status === 'disconnected').length;
    const TYPE_LABELS = {
      FACE: 'Nhận diện khuôn mặt',
      PLATE: 'Hệ thống giám sát phương tiện',
      ZONE: 'Giám sát vùng cấm',
      FIRE: 'Cảnh báo cháy khói',
    };
    const eventsByType = ['FACE', 'PLATE', 'ZONE', 'FIRE'].map((code) => ({
      code,
      type: code,
      name: TYPE_LABELS[code],
      count: ds.events.filter((e) => e.ai_module_code === code).length,
    })).filter((x) => x.count > 0);
    return {
      cameras: { total: ds.cameras.length, online: active, active, off, offline: disconnected, disconnected },
      events: {
        total: ds.events.length,
        today: ds.events.length,
        critical: ds.events.filter((e) => e.severity === 'CRITICAL' || e.severity === 'HIGH').length,
        resolved: ds.events.filter((e) => e.processing_status === 'RESOLVED').length,
        byType: eventsByType,
      },
      eventsByType,
      provinceStats: ds.sites.map((s) => {
        const sc = ds.cameras.filter((c) => c.site_id === s.id);
        const onCount = sc.filter((c) => c.status === 'ONLINE').length;
        const se = ds.events.filter((e) => e.site_id === s.id);
        return {
          id: s.id,
          name: s.name,
          cameras: sc.length,
          camera_count: sc.length,
          online: onCount,
          online_cameras: onCount,
          events: se.length,
          events_today: se.length,
          centers: s.areas.length,
        };
      }),
    };
  }

  // Phát lại (/playback)
  if (method === 'GET' && p === '/api/v1/recordings/cameras-with-recordings') {
    const date = params.get('date') || new Date().toISOString().slice(0, 10);
    return { date, camera_codes: ds.cameras.filter((c) => c.status === 'ONLINE').map((c) => c.code) };
  }
  if (method === 'GET' && /^\/api\/v1\/recordings(\/segments)?$/.test(p)) {
    const date = params.get('date') || new Date().toISOString().slice(0, 10);
    const [y, m, d] = date.split('-').map(Number);
    const day0 = Date.UTC(y, m - 1, d) - 7 * 3600e3;
    const segs = [7, 8, 9, 10, 11, 13, 14, 15, 16].map((h, idx) => ({
      id: `seg-${idx}`,
      start_time: new Date(day0 + h * 3600e3).toISOString(),
      end_time: new Date(day0 + (h + 1) * 3600e3 - 15e3).toISOString(),
      duration: 3585,
    }));
    return { data: segs, segments: segs, total: segs.length };
  }

  // Lưu trữ (/storage) — khớp 5.1T / 8.2T (62%) với SystemHealth
  if (method === 'PUT' && p === '/api/v1/storage/recording-config') {
    if (typeof body?.is_record === 'boolean') ds.isRecordingEnabled = body.is_record;
    return { success: true, is_record: ds.isRecordingEnabled };
  }
  if (method === 'GET' && p === '/api/v1/storage/stats') {
    const recGb = Number(ds.storageBreakdown.reduce((s, c) => s + c.size_gb, 0).toFixed(1));
    const totalSegs = ds.storageBreakdown.reduce((s, c) => s + c.segment_count, 0);
    return {
      primary_disk: {
        device: '/dev/sda1',
        mount_point: '/recordings',
        fstype: 'ext4',
        total_gb: 8200,
        used_gb: 5100,
        free_gb: 3100,
        percent: 62,
        size_human: '8.2 TB',
        used_human: '5.1 TB',
        avail_human: '3.1 TB',
      },
      disk_usage: { total_gb: 8200, used_gb: 5100, free_gb: 3100, percent: 62, total_human: '8.2 TB', used_human: '5.1 TB', free_human: '3.1 TB' },
      disks: [
        { device: '/dev/sda1', mount_point: '/recordings', fstype: 'ext4', is_nvr_storage: true, percent: 62, used_gb: 5100, total_gb: 8200, free_gb: 3100, used_human: '5.1 TB', size_human: '8.2 TB', avail_human: '3.1 TB' },
        { device: '/dev/nvme0n1p2', mount_point: '/', fstype: 'ext4', is_nvr_storage: false, percent: 28, used_gb: 68, total_gb: 240, free_gb: 172, used_human: '68 GB', size_human: '240 GB', avail_human: '172 GB' },
        { device: '/dev/nvme1n1p1', mount_point: '/var/lib/postgresql', fstype: 'xfs', is_nvr_storage: false, percent: 15, used_gb: 18.4, total_gb: 120, free_gb: 101.6, used_human: '18.4 GB', size_human: '120 GB', avail_human: '101.6 GB' },
      ],
      recordings: { size_gb: recGb, segment_count: totalSegs, camera_count: ds.storageBreakdown.length },
      database: { size_pretty: '18.4 GB', size_mb: 18841, active_connections: 14, total_connections: 40 },
      recommendations: { daily_bandwidth_gb: 176.4 },
      system_metrics: {
        cpu: { percent: 34, cores: 16 },
        ram: { percent: 58, used_gb: 37.1, total_gb: 64 },
        host: { hostname: 'nvr-sathach-hcm-01', uptime_seconds: 1296400 },
      },
      recording_service: { is_record: ds.isRecordingEnabled, status: ds.isRecordingEnabled ? 'running' : 'paused', uptime_seconds: 1296400, active_cameras: 33 },
      block_devices: [
        { device: '/dev/sda', name: 'sda', model: 'PERC H755 NVMe RAID-6', type: 'RAID', is_primary: true, size_gb: 8200, size_human: '8.2 TB', partitions: [{ name: 'sda1', mount: '/recordings', fstype: 'ext4', size_gb: 8200 }] },
        { device: '/dev/nvme0n1', name: 'nvme0n1', model: 'Samsung PM9A3 OS', type: 'NVMe', is_primary: false, size_gb: 240, size_human: '240 GB', partitions: [{ name: 'nvme0n1p2', mount: '/', fstype: 'ext4', size_gb: 240 }] },
        { device: '/dev/nvme1n1', name: 'nvme1n1', model: 'Intel D7-P5520 DB', type: 'NVMe', is_primary: false, size_gb: 120, size_human: '120 GB', partitions: [{ name: 'nvme1n1p1', mount: '/var/lib/postgresql', fstype: 'xfs', size_gb: 120 }] },
      ],
      polled_at: new Date().toISOString(),
    };
  }
  if (method === 'GET' && p === '/api/v1/storage/recordings-breakdown') {
    const totalGb = Number(ds.storageBreakdown.reduce((s, c) => s + c.size_gb, 0).toFixed(1));
    const totalSegs = ds.storageBreakdown.reduce((s, c) => s + c.segment_count, 0);
    const totalHrs = Number(ds.storageBreakdown.reduce((s, c) => s + c.total_duration_hours, 0).toFixed(1));
    return {
      cameras: ds.storageBreakdown,
      polled_at: new Date().toISOString(),
      total_stats: { camera_count: ds.storageBreakdown.length, total_duration_hours: totalHrs, total_segments: totalSegs, total_size_gb: totalGb },
    };
  }
  if (method === 'GET' && p === '/api/v1/storage/system-breakdown') {
    const recGb = Number(ds.storageBreakdown.reduce((s, c) => s + c.size_gb, 0).toFixed(1));
    const dbGb = 18.4;
    const osGb = Number(Math.max(120, 5100 - recGb - dbGb).toFixed(1));
    const freeGb = Number((8200 - recGb - dbGb - osGb).toFixed(1));
    return {
      total_gb: 8200,
      breakdown: [
        { name: 'Bản ghi Camera', size_gb: recGb, color: '#0284c7' },
        { name: 'Cơ sở dữ liệu VMS', size_gb: dbGb, color: '#0f8540' },
        { name: 'Hệ điều hành & Khác', size_gb: osGb, color: '#f59e0b' },
        { name: 'Dung lượng trống', size_gb: freeGb, color: '#94a3b8' },
      ],
    };
  }
  if (method === 'GET' && p === '/api/v1/storage/bandwidth-by-hour') {
    // Đỉnh cao vào khung giờ sát hạch 07:00 – 17:00
    const hourlyMb = [3820, 3640, 3580, 3520, 3690, 4420, 6850, 9840, 11420, 11980, 11650, 10240, 8920, 10860, 11540, 11210, 9640, 7420, 5840, 5120, 4680, 4390, 4120, 3960];
    return {
      hourly_data: hourlyMb.map((mb, hour) => ({ hour, mb })),
      total_mb: hourlyMb.reduce((a, b) => a + b, 0),
    };
  }
  if (method === 'GET' && p === '/api/v1/storage/forecast-7-days') {
    const cur = 5100;
    const cap = 8200;
    const daily = 176.4;
    return {
      current_usage_gb: cur,
      total_capacity_gb: cap,
      daily_bandwidth_gb: daily,
      forecast_days: Array.from({ length: 7 }, (_, i) => ({
        day: i + 1,
        projected_usage_gb: Number((cur + daily * (i + 1)).toFixed(1)),
      })),
    };
  }

  // Thông tin AI module theo mã (/ai-modules/by-code/:code)
  const modInfoMatch = p.match(/^\/api\/v1\/ai-modules\/by-code\/([^/]+)$/i);
  if (method === 'GET' && modInfoMatch) {
    const code = decodeURIComponent(modInfoMatch[1]).toUpperCase();
    const META = {
      FACE: ['Nhận diện khuôn mặt', 'Đối chiếu thí sinh tại cổng vào thi với hồ sơ dự thi.'],
      PLATE: ['Hệ thống giám sát phương tiện', 'Đọc biển số xe sát hạch vào ra sân sa hình.'],
      ZONE: ['Giám sát vùng cấm', 'Phát hiện người không phận sự vào khu vực thi.'],
      FIRE: ['Cảnh báo cháy khói', 'Cảnh báo sớm cháy khói tại phòng máy và nhà xe.'],
    };
    if (META[code]) {
      const modCams = ds.cameras.filter((c) => c.ai_modules.includes(code));
      return {
        id: `exam-mod-${code.toLowerCase()}`,
        code,
        name: META[code][0],
        description: META[code][1],
        module_type: 'AI',
        applies_to: 'CAMERA',
        is_active: true,
        company_is_enabled: true,
        total_cameras: modCams.length,
        enabled_cameras: modCams.filter((c) => c.status === 'ONLINE').length,
        camera_count: modCams.length,
      };
    }
  }

  // Smart Face — đầy đủ 7 tab (Lịch sử nhận diện, Khách ra vào, Nhân viên, Phòng ban, Cấu hình chấm công, Chấm công, Thống kê)
  if (p === '/api/v1/smart-face/devices' && method === 'GET') {
    return {
      cameras: ds.gateCams.map((c) => ({
        id: c.id, camera_id: c.id, code: c.code, camera_code: c.code,
        name: c.name, camera_name: c.name, status: c.status,
        enabled: true, face_module_enabled: true, source: 'camera',
      })),
      faceid_devices: ds.faceidDevices,
    };
  }

  // Phòng ban (12 Trung tâm sát hạch) — GET / POST / PUT / DELETE
  if (p === '/api/v1/smart-face/departments') {
    if (method === 'GET') return ds.faceDepartments;
    if (method === 'POST') {
      const item = { id: Date.now(), code: body.code || 'TT', name: body.name || 'Trung tâm mới', description: body.description || null, organization_id: ORG_ID, employee_count: 0, is_delete: false };
      ds.faceDepartments.push(item);
      return { success: true, data: item };
    }
  }
  const depMatch = p.match(/^\/api\/v1\/smart-face\/departments\/([^/]+)$/);
  if (depMatch) {
    const id = decodeURIComponent(depMatch[1]);
    const idx = ds.faceDepartments.findIndex((d) => String(d.id) === id);
    if (idx >= 0) {
      if (method === 'PUT' || method === 'PATCH') {
        Object.assign(ds.faceDepartments[idx], body);
        return { success: true, data: ds.faceDepartments[idx] };
      }
      if (method === 'DELETE') {
        ds.faceDepartments.splice(idx, 1);
        return { success: true };
      }
    }
  }

  // Nhân viên / Thí sinh — GET / POST / PUT / DELETE / search-by-face
  if (p === '/api/v1/smart-face/employees') {
    if (method === 'GET') return { data: ds.faceEmployees, items: ds.faceEmployees, total: ds.faceEmployees.length };
    if (method === 'POST') {
      const dep = ds.faceDepartments.find((d) => String(d.id) === String(body.department_id));
      const full_name = body.full_name || body.name || 'Hồ sơ mới';
      const item = {
        id: Date.now(),
        code: body.code || body.user_code || `TS${String(Date.now()).slice(-6)}`,
        user_code: body.code || body.user_code || `TS${String(Date.now()).slice(-6)}`,
        full_name,
        name: full_name,
        position: body.position || 'Thí sinh sát hạch hạng B2',
        department_id: dep?.id ?? body.department_id ?? null,
        department_name: dep?.name ?? body.department_name ?? '—',
        phone_number: body.phone_number || null,
        email: body.email || null,
        person_type: 1,
        face_registered: !!body.face_registered,
        has_face: !!body.face_registered,
        status: 1,
        is_delete: false,
        snapshot_url: body.face_registered ? facePortrait(full_name, '#0369a1', false) : null,
      };
      ds.faceEmployees.unshift(item);
      if (dep) dep.employee_count += 1;
      return { success: true, data: item };
    }
  }
  if (p === '/api/v1/smart-face/employees/search-by-face' && method === 'POST') {
    const hits = ds.faceEmployees.filter((e) => e.face_registered).slice(0, 3);
    return { data: hits, items: hits, total: hits.length };
  }
  const empMatch = p.match(/^\/api\/v1\/smart-face\/employees\/([^/]+)$/);
  if (empMatch) {
    const id = decodeURIComponent(empMatch[1]);
    const idx = ds.faceEmployees.findIndex((e) => String(e.id) === id);
    if (idx >= 0) {
      if (method === 'PUT' || method === 'PATCH') {
        Object.assign(ds.faceEmployees[idx], body);
        return { success: true, data: ds.faceEmployees[idx] };
      }
      if (method === 'DELETE') {
        const [removed] = ds.faceEmployees.splice(idx, 1);
        const dep = ds.faceDepartments.find((d) => d.id === removed.department_id);
        if (dep && dep.employee_count > 0) dep.employee_count -= 1;
        return { success: true };
      }
    }
  }

  // Lịch sử nhận diện khuôn mặt + tìm bằng ảnh
  if (method === 'GET' && /^\/api\/v1\/ai-services\/(SMART_FACE|FACE)\/history$/i.test(p)) {
    const pt = params.get('person_type');
    const depId = params.get('department_id');
    const src = params.get('source');
    const minScore = Number(params.get('min_score')) || 0;
    const q = (params.get('q') || '').trim().toLowerCase();
    let rows = ds.faceHistory;
    if (pt && pt !== 'all') rows = rows.filter((e) => e.person_type_name === pt);
    if (depId && depId !== 'all') rows = rows.filter((e) => String(e.department_id) === String(depId));
    if (src && src !== 'all') rows = rows.filter((e) => e.source === src);
    if (minScore > 0) rows = rows.filter((e) => e.score_match >= minScore);
    if (q) rows = rows.filter((e) => `${e.user_code} ${e.user_name} ${e.department_name}`.toLowerCase().includes(q));
    const limit = Number(params.get('limit')) || rows.length;
    const offset = Number(params.get('offset')) || 0;
    const slice = rows.slice(offset, offset + limit);
    return { data: slice, items: slice, total: rows.length };
  }
  if (method === 'POST' && p === '/api/v1/smart-face/search-events') {
    const hits = ds.faceHistory.slice(0, 4);
    return { data: hits, items: hits, total: hits.length };
  }

  // Khách ra vào — GET / POST / PUT / DELETE / checkout / search-by-face
  if (p === '/api/v1/smart-face/visitors') {
    if (method === 'GET') {
      const inB = ds.faceVisitors.filter((v) => !v.check_out_time && v.status !== 'CHECKED_OUT').length;
      const outB = ds.faceVisitors.length - inB;
      return {
        items: ds.faceVisitors,
        data: ds.faceVisitors,
        total: ds.faceVisitors.length,
        limit: Number(params.get('limit')) || 20,
        offset: Number(params.get('offset')) || 0,
        summary: { total_today: ds.faceVisitors.length, in_building: inB, checked_out_today: outB },
      };
    }
    if (method === 'POST') {
      const dep = ds.faceDepartments.find((d) => String(d.id) === String(body.department_id));
      const full_name = body.full_name || 'Khách đến làm việc';
      const item = {
        id: Date.now(),
        full_name,
        citizen_id: body.citizen_id || '',
        phone_number: body.phone_number || '',
        department_id: dep?.id ?? null,
        department_name: dep?.name ?? body.department_name ?? 'Trung tâm Thủ Đức',
        host_name: body.host_name || 'Nguyễn Văn Hùng',
        visit_purpose: body.visit_purpose || 'Liên hệ công tác sát hạch',
        license_plate: body.license_plate || '',
        badge_number: body.badge_number || `KH-${String(ds.faceVisitors.length + 1).padStart(2, '0')}`,
        check_in_time: new Date().toISOString(),
        check_out_time: null,
        status: 'IN_BUILDING',
        duration_minutes: 1,
        snapshot_url: facePortrait(full_name, '#0369a1', false),
      };
      ds.faceVisitors.unshift(item);
      return { success: true, data: item };
    }
  }
  if (p === '/api/v1/smart-face/visitors/search-by-face' && method === 'POST') {
    const hits = ds.faceVisitors.slice(0, 2);
    return { data: hits, items: hits, total: hits.length };
  }
  const visCheckout = p.match(/^\/api\/v1\/smart-face\/visitors\/([^/]+)\/checkout$/);
  if (method === 'POST' && visCheckout) {
    const v = ds.faceVisitors.find((x) => String(x.id) === decodeURIComponent(visCheckout[1]));
    if (v) {
      v.check_out_time = new Date().toISOString();
      v.status = 'CHECKED_OUT';
      return { success: true, data: v };
    }
  }
  const visMatch = p.match(/^\/api\/v1\/smart-face\/visitors\/([^/]+)$/);
  if (visMatch) {
    const id = decodeURIComponent(visMatch[1]);
    const idx = ds.faceVisitors.findIndex((x) => String(x.id) === id);
    if (idx >= 0) {
      if (method === 'PUT' || method === 'PATCH') {
        Object.assign(ds.faceVisitors[idx], body);
        return { success: true, data: ds.faceVisitors[idx] };
      }
      if (method === 'DELETE') {
        ds.faceVisitors.splice(idx, 1);
        return { success: true };
      }
    }
  }

  // Cấu hình chấm công & Ca sát hạch
  if (p === '/api/v1/smart-face/attendance/config') {
    if (method === 'GET') {
      return {
        settings: ds.attendanceSettings,
        cameras: ds.gateCams.map((c) => ({
          camera_id: c.id,
          camera_code: c.code,
          camera_name: c.name,
          status: c.status,
          face_module_enabled: true,
          role: 'BOTH',
          enabled: c.status === 'ONLINE',
        })),
      };
    }
    if (method === 'PUT' || method === 'PATCH') {
      if (body?.settings) ds.attendanceSettings = { ...ds.attendanceSettings, ...body.settings };
      return { success: true, settings: ds.attendanceSettings };
    }
  }
  if (p === '/api/v1/smart-face/work-shifts') {
    if (method === 'GET') return ds.workShifts;
    if (method === 'POST') {
      const item = { id: Date.now(), is_delete: false, organization_id: ORG_ID, ...body };
      if (item.is_default) ds.workShifts.forEach((s) => { s.is_default = false; });
      ds.workShifts.push(item);
      return { success: true, data: item };
    }
  }
  const shiftMatch = p.match(/^\/api\/v1\/smart-face\/work-shifts\/([^/]+)$/);
  if (shiftMatch) {
    const id = decodeURIComponent(shiftMatch[1]);
    const idx = ds.workShifts.findIndex((s) => String(s.id) === id);
    if (idx >= 0) {
      if (method === 'PUT' || method === 'PATCH') {
        if (body?.is_default) ds.workShifts.forEach((s) => { s.is_default = false; });
        Object.assign(ds.workShifts[idx], body);
        return { success: true, data: ds.workShifts[idx] };
      }
      if (method === 'DELETE') {
        ds.workShifts.splice(idx, 1);
        return { success: true };
      }
    }
  }

  // Chấm công / Điểm danh thí sinh & giám thị
  if (method === 'GET' && p === '/api/v1/smart-face/attendance') {
    const dateStr = params.get('date_str') || new Date().toISOString().slice(0, 10);
    const rows = ds.buildAttendanceRows(dateStr);
    return { data: rows, items: rows, total: rows.length, view_mode: params.get('view') || 'day' };
  }
  if (method === 'GET' && p === '/api/v1/smart-face/attendance/summary') {
    const dateStr = params.get('date_str') || new Date().toISOString().slice(0, 10);
    const rows = ds.buildAttendanceRows(dateStr);
    const ontime = rows.filter((r) => r.status === 'ontime').length;
    const late = rows.filter((r) => r.status === 'late').length;
    const early = rows.filter((r) => r.status === 'early').length;
    const absent = rows.filter((r) => r.status === 'absent').length;
    return { total_employees: rows.length, present: rows.length - absent, ontime, late, early, late_and_early: 0, absent, off_hours: 0 };
  }

  // Thống kê Smart Face (khớp 486 thí sinh qua cổng trên ExamDashboard)
  if (method === 'GET' && p === '/api/v1/smart-face/statistics') {
    const inB = ds.faceVisitors.filter((v) => !v.check_out_time && v.status !== 'CHECKED_OUT').length;
    return {
      total_employees: 486,
      face_registered: 472,
      ontime_percent: 91.6,
      late_percent: 5.8,
      attendance_count_this_month: 6420,
      visitors_today: ds.faceVisitors.length,
      visitors_in_building: inB,
      visitors_checked_out_today: ds.faceVisitors.length - inB,
      total_visitors: ds.faceVisitors.length,
      today: { present_total: 474, ontime: 445, late: 28, early: 1, absent: 12, off_hours: 0, total: 486 },
    };
  }

  // Plate (Xe sát hạch)
  if (method === 'GET' && p === '/api/v1/ai-services/PLATE/history') return { data: ds.plateHistory, items: ds.plateHistory, total: ds.plateHistory.length };
  if (method === 'GET' && p === '/api/v1/ai-services/PLATE/history-filters') {
    return { data: { manufacturers: ['Toyota', 'Hyundai', 'Isuzu', 'Thaco'], vehicle_colors: ['Trắng', 'Bạc', 'Xanh dương'] } };
  }
  if (method === 'GET' && p === '/api/v1/ai-services/PLATE/whitelist') {
    const wl = [
      { id: 1, license_plate_text: '51A-128.01', owner_name: 'Xe sát hạch B2 · Thủ Đức', is_active: true },
      { id: 2, license_plate_text: '51A-245.16', owner_name: 'Xe sát hạch B1 · Củ Chi', is_active: true },
      { id: 3, license_plate_text: '61A-310.88', owner_name: 'Xe sát hạch B2 · Thủ Dầu Một', is_active: true },
      { id: 4, license_plate_text: '72A-419.22', owner_name: 'Xe sát hạch B2 · Vũng Tàu', is_active: true },
    ];
    return { data: wl, items: wl, total: wl.length };
  }

  // Zone / Fire history
  if (method === 'GET' && /^\/api\/v1\/ai-services\/(ZONE|FIRE)\/history$/i.test(p)) {
    const code = p.split('/')[4].toUpperCase();
    const rows = ds.events.filter((e) => e.ai_module_code === code);
    return { data: rows, items: rows, total: rows.length };
  }

  return undefined;
}
