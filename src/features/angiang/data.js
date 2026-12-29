/** Dữ liệu mẫu của module An Giang. Tên người, biển số, địa chỉ IP đều là giá trị bịa. */
export const DAY = 86400000;
export const startOfDay = (t = Date.now()) => new Date(t).setHours(0, 0, 0, 0);

const rng = (n) => () => { n = (n * 16807) % 2147483647; return n / 2147483647; };
const pick = (r, a) => a[Math.floor(r() * a.length)];

export const MODULES = [
  { code: 'FACE', name: 'Nhận diện khuôn mặt', short: 'Khuôn mặt', desc: 'Phát hiện và nhận dạng khuôn mặt người trong thời gian thực', tone: 'purple', cat: 'An ninh', path: 'ai-modules/face' },
  { code: 'PLATE', name: 'Giám sát phương tiện', short: 'Biển số', desc: 'Nhận diện biển số và theo dõi phương tiện ra vào khuôn viên', tone: 'sky', cat: 'Phương tiện', path: 'ai-modules/plate' },
  { code: 'ZONE', name: 'Giám sát vùng cấm', short: 'Vùng cấm', desc: 'Phát hiện xâm nhập / vi phạm vùng giám sát', tone: 'teal', cat: 'An ninh', path: 'ai-modules/zone' },
  { code: 'CROWD', name: 'Phát hiện đám đông', short: 'Đám đông', desc: 'Đếm số người và cảnh báo khi đám đông vượt ngưỡng', tone: 'slate', cat: 'An ninh', path: 'ai-modules/crowd_detection' },
];
export const moduleOf = (code) => MODULES.find((m) => m.code === code);

export const KINDS = { staff: ['Cán bộ nhân viên', 'sky'], vip: ['VIP', 'purple'], guest: ['Khách', 'slate'], contractor: ['Nhà thầu', 'teal'], black: ['Danh sách đen', 'rose'], other: ['Khác', 'emerald'], stranger: ['Người lạ', 'amber'] };
export const REASONS = { stranger: ['Người lạ', 'rose'], noduty: ['Không có nhiệm vụ', 'rose'], offhour: ['Ngoài giờ cho phép', 'rose'] };
export const WD = [[1, 'T2'], [2, 'T3'], [3, 'T4'], [4, 'T5'], [5, 'T6'], [6, 'T7'], [0, 'CN']];

export const LEVELS = { org: 'Tổ chức', site: 'Cơ sở', area: 'Khu vực', zone: 'Phân vùng' };
export const VEHICLES = ['Ô tô', 'Xe máy', 'Xe tải', 'Xe container', 'Xe khách'];
export const COLORS = ['Trắng', 'Đen', 'Đỏ', 'Xanh dương', 'Bạc', 'Xám'];
export const SHIRTS = ['Trắng', 'Đen', 'Xanh dương', 'Đỏ', 'Xám', 'Vàng', 'Xanh lá'];
export const PLATE_COLORS = ['Trắng', 'Vàng', 'Xanh', 'Đỏ'];

const emptyGrid = () => Array.from({ length: 7 }, () => Array(24).fill(0));

export function seed() {
  const now = Date.now(); const sod = startOfDay(now); const r = rng(20261);
  // n mốc thời gian trong hôm nay (không vượt quá hiện tại) và m mốc của 29 ngày trước; giờ hoạt động từ 6 giờ 30 đến 19 giờ
  const H = 3600000; const open = now - sod > 7.5 * H ? sod + 6.5 * H : sod;
  const times = (n, m) => [
    ...Array.from({ length: n }, () => open + (now - open) * r()),
    ...Array.from({ length: m }, () => sod - DAY * (1 + Math.floor(29 * r())) + (6.5 + 12.5 * r()) * H),
  ].map(Math.round).sort((a, b) => b - a);

  // AG-03 mất kết nối 40 phút trước, nên từ lúc đó không còn dữ liệu nào từ camera này
  const OFF = 'c3'; const lost = now - 40 * 60000; const live = (x) => x.cam !== OFF || x.t < lost;
  const cams = [
    { id: 'c3', code: 'angiang_cam_03', name: 'AG-03 Sân chính - Đám đông', mods: ['CROWD', 'FACE'], scene: 'yard', ip: '192.0.2.13', sub: '', lngLat: [105.4304, 10.3795] },
    { id: 'c2', code: 'angiang_cam_02', name: 'AG-02 Cổng xe - Biển số', mods: ['PLATE', 'FACE'], scene: 'gate', ip: '192.0.2.12', sub: '', lngLat: [105.4308, 10.3786] },
    { id: 'c1', code: 'angiang_cam_01', name: 'AG-01 Khu vực cửa ra vào', mods: ['FACE', 'ZONE'], scene: 'door', ip: '192.0.2.11', sub: 'rtsp://192.0.2.11:554/sub', lngLat: [105.4299, 10.3789] },
  ].map((c) => ({ ...c, zone: { c1: 'z1', c2: 'z2', c3: 'z3' }[c.id], status: c.id === OFF ? 'offline' : 'online', main: `rtsp://${c.ip}:554/main`, desc: '', rec: { on: false, mode: 'full', days: 5, grid: emptyGrid() }, ai: Object.fromEntries(c.mods.map((m) => [m, { from: '00:00', to: '24:00' }])) }));

  const depts = [
    { id: 'd1', code: 'AG_ANNINH', name: 'Phòng An ninh', desc: 'Trực cổng và tuần tra' },
    { id: 'd2', code: 'AG_VANHANH', name: 'Phòng Vận hành', desc: 'Vận hành hệ thống giám sát' },
    { id: 'd3', code: 'AG_BGD', name: 'Ban Giám đốc', desc: 'Điều hành chung' },
  ];
  const staff = ['Trần Văn Bảo', 'Lê Thị Mai', 'Phạm Quốc Huy', 'Võ Minh Tâm', 'Đặng Thu Hà', 'Bùi Gia Khang', 'Ngô Thanh Vy', 'Hồ Đức Long'];
  // chức vụ và cấp trên trực tiếp (boss) của từng người, theo thứ tự trong staff
  const RANK = [['Trưởng phòng Vận hành', 'e10'], ['Trưởng phòng An ninh', 'e10'], ['Tổ trưởng tuần tra', 'e2'], ['Nhân viên vận hành', 'e1'], ['Tổ trưởng trực cổng', 'e2'], ['Bảo vệ', 'e5'], ['Nhân viên vận hành', 'e1'], ['Bảo vệ', 'e3']].map(([title, boss]) => ({ title, boss }));
  const employees = staff.map((name, i) => ({ id: `e${i + 1}`, code: `AG-NV-${String(i + 1).padStart(3, '0')}`, name, dept: i % 3 ? 'd1' : 'd2', ...RANK[i], phone: '', email: '', addr: '', thr: 80, face: i !== 5 }));

  const known = employees.filter((e) => e.face);
  employees.push(...[['e9', 'Nguyễn Hữu Phước', 'Giám đốc', ''], ['e10', 'Trương Kim Loan', 'Phó Giám đốc', 'e9']].map(([id, name, title, boss], i) => ({ id, code: `AG-NV-${String(i + 9).padStart(3, '0')}`, name, dept: 'd3', title, boss, phone: '', email: '', addr: '', thr: 80, face: true })));
  const faces = times(46, 180).map((t, i) => {
    const stranger = r() < 0.16; const e = pick(r, known);
    return { id: `f${i}`, t, cam: 'c1', src: 'camera', kind: stranger ? 'stranger' : 'staff', emp: stranger ? null : e.id, score: stranger ? null : 80 + Math.round(r() * 1950) / 100 };
  });
  // cửa chính do phòng An ninh trực, người phòng khác chỉ thỉnh thoảng đi qua
  let pass = 0; const guard = { e1: 'e2', e4: 'e3', e7: 'e8' }; faces.forEach((f) => { if (guard[f.emp] && pass++ % 5) f.emp = guard[f.emp]; });
  const plateList = Array.from({ length: 30 }, (_, i) => {
    const bike = i % 2 === 1;
    return { plate: bike ? `67B1-${String(100 + i * 7).padStart(5, '0')}` : `67A-${String(200 + i * 9).padStart(5, '0')}`, type: bike ? 'Xe máy' : i % 14 === 0 ? 'Xe tải' : 'Ô tô', color: bike ? '' : pick(r, COLORS), pc: r() < 0.25 ? 'Vàng' : 'Trắng', seats: bike ? 2 : pick(r, [5, 7]) };
  });
  const plates = times(168, 420).map((t, i) => {
    const miss = r() < 0.04; const v = pick(r, plateList); const k = r();
    return { id: `p${i}`, t, cam: k < 0.72 ? 'c2' : k < 0.88 ? 'c3' : 'c1', dir: r() < 0.62 ? 'in' : 'out', ...v, plate: miss ? '' : v.plate };
  });
  /* Bộ sinh riêng cho phần thêm: chuyến đi của người và xe qua nhiều camera */
  let g = rng(778899); const between = (x, y) => x + (y - x) * g();
  const trips = (today, past, out) => [...Array.from({ length: today }, () => between(open, now)), ...Array.from({ length: past }, () => sod - DAY * (1 + Math.floor(29 * g())) + between(7, 18) * H)].forEach(out);
  const subjects = [
    ['s1', 'black', 'DT-001', 'Lý Văn Tám', 'Long Xuyên, An Giang', 75, 'Từng gây rối tại cổng'], ['s2', 'black', 'DT-002', 'Dương Quốc Thịnh', 'Châu Đốc, An Giang', 75, 'Vào khu vực không phép'],
    ['s3', 'vip', 'DT-003', 'Huỳnh Ngọc Ánh', 'Long Xuyên, An Giang', 85, 'Khách của ban lãnh đạo'], ['s4', 'contractor', 'DT-004', 'Cao Văn Lộc', 'Thoại Sơn, An Giang', 80, 'Đội bảo trì thang máy'],
    ['s5', 'contractor', 'DT-005', 'Mai Thanh Phúc', 'Thoại Sơn, An Giang', 80, 'Đội bảo trì thang máy'], ['s6', 'contractor', 'DT-006', 'Tô Minh Đức', 'Tân Châu, An Giang', 80, 'Đội vệ sinh kính'],
  ].map(([id, kind, code, name, addr, thr, note]) => ({ id, kind, code, name, addr, thr, note, reason: kind === 'black' ? note : '', face: true })); // reason: lý do vào danh sách đen
  const thrOf = (id) => subjects.find((x) => x.id === id)?.thr ?? 80; const kindBy = (id) => subjects.find((x) => x.id === id)?.kind ?? 'staff'; const PATH = [['c1', 'c3', 'c2'], ['c2', 'c3', 'c1'], ['c1', 'c3']];
  let fx = 0; const walk = (who, today, past) => trips(today, past, (t0) => { let t = t0; pick(g, PATH).forEach((cam) => { who.forEach((id, k) => { const at = Math.round(t + k * between(3000, 14000)); if (at <= now) faces.push({ id: `fx${fx++}`, t: at, cam, src: 'camera', ...(id.startsWith('NL') ? { kind: 'stranger', emp: null, sid: id, score: null } : { kind: kindBy(id), emp: id, score: Math.round((thrOf(id) + 2 + (97 - thrOf(id)) * g()) * 100) / 100 }) }); }); t += between(3, 11) * 60000; }); });
  walk(['s4', 's5'], 1, 7); walk(['s4', 's5', 's6'], 0, 3); walk(['s1', 's6'], 0, 4); walk(['s1', 's2'], 1, 3); walk(['e2', 'e5'], 1, 5); walk(['s3'], 1, 4); walk(['e3'], 0, 3);
  // người lạ đi cùng người khác; dùng bộ sinh riêng để dữ liệu còn lại không đổi
  const g0 = g; g = rng(424243); walk(['NL-01', 's4'], 1, 3); walk(['NL-02', 's1', 's2'], 1, 2); walk(['NL-03', 'NL-04'], 1, 2); walk(['e5', 'NL-05'], 0, 3); walk(['NL-06', 's3', 'e2'], 1, 1); g = g0;
  const MALE = ['e1', 'e3', 'e4', 'e6', 'e8', 's1', 's2', 's4', 's5', 's6']; const hash = (s) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  faces.forEach((f) => { const h = hash(f.emp ? `${f.emp}${startOfDay(f.t)}` : f.sid ?? f.id); const p = hash(f.emp ?? f.sid ?? f.id); Object.assign(f, { sex: f.emp ? (MALE.includes(f.emp) ? 'Nam' : 'Nữ') : h % 5 < 3 ? 'Nam' : 'Nữ', age: ['Thanh niên', 'Trung niên', 'Thanh niên', 'Cao tuổi'][p % 4], shirt: SHIRTS[h % SHIRTS.length], hat: h % 3 === 0 ? 'có' : 'không', glasses: p % 3 === 1 ? 'có' : 'không', mask: h % 7 === 0 ? 'có' : 'không' }); });
  faces.sort((a, b) => b.t - a.t);
  // mỗi khuôn mặt lạ có một mã (sid) để theo dõi khi chưa biết là ai
  let nl = 6; [...faces].reverse().forEach((f) => { if (!f.emp && !f.sid) f.sid = `NL-${String(++nl).padStart(2, '0')}`; });
  let px = 0; const drive = (ix, today, past) => trips(today, past, (t0) => { let t = t0; pick(g, PATH).forEach((cam) => { ix.forEach((i, k) => { const at = Math.round(t + k * between(4000, 20000)); if (at <= now) plates.push({ id: `px${px++}`, t: at, cam, dir: cam === 'c1' ? 'in' : 'out', ...plateList[i] }); }); t += between(2, 7) * 60000; }); });
  drive([0, 4], 1, 7); drive([0, 4, 8], 0, 3); drive([10, 14], 1, 5); drive([3, 9], 1, 4); plates.sort((a, b) => b.t - a.t);
  // đám đông: 5 vụ hôm nay, phần còn lại rải trong 14 tháng
  const crowds = [...Array.from({ length: 5 }, () => between(open, now)), ...Array.from({ length: 230 }, () => sod - DAY * (1 + Math.floor(425 * g() ** 1.25)) + between(6.5, 21) * H)].map(Math.round).sort((a, b) => b - a).map((t, i) => { const count = 10 + Math.floor(g() * g() * 34); return { id: `cr${i}`, t, cam: 'c3', cond: 'AG03_SAN', count, secs: Math.round(between(35, 900)), level: count >= 20 ? 'Cao' : 'Trung bình' }; });
  [faces, plates, crowds].forEach((l) => l.splice(0, l.length, ...l.filter(live)));
  const conds = [
    { id: 'dk1', mod: 'ZONE', cam: 'c1', name: 'AG01_CUA', pts: [[112, 24], [212, 24], [232, 160], [92, 160]], people: 1, hold: 3, gap: 60, from: '00:00', to: '23:59', sev: 'high', on: true },
    { id: 'dk2', mod: 'CROWD', cam: 'c3', name: 'AG03_SAN', pts: [[96, 84], [224, 84], [244, 150], [76, 150]], people: 10, hold: 30, gap: 300, from: '05:00', to: '23:00', sev: 'medium', on: true },
  ];
  const access = [{ id: 'q1', name: 'Cửa ra vào chính', cond: 'dk1', depts: ['d1'], kinds: ['vip'], people: ['s4', 's5'], from: '06:00', to: '22:00', days: [1, 2, 3, 4, 5, 6, 0], on: true }];
  // mỗi lượt qua cửa của người không được phép là một cảnh báo vùng cấm
  const people = [...employees, ...subjects];
  const zones = faces.filter((f) => f.cam === 'c1').map((f) => ({ id: `z${f.id}`, t: f.t, cam: 'c1', zone: 'AG01_CUA', obj: 'Người', emp: f.emp, why: dutyOf(access, people.find((p) => p.id === f.emp), new Date(f.t)) })).filter((z) => z.why);
  const events = [
    ...crowds.filter((c) => c.t >= sod - 29 * DAY).map((c) => ({ id: `EV-C${c.id.slice(2)}`, src: c.id, code: 'CROWD', t: c.t, cam: c.cam, sev: c.level === 'Cao' ? 'high' : 'medium', st: 'new', who: '' })),
    ...faces.map((f) => ({ id: `EV-F${f.id.slice(1)}`, src: f.id, code: 'FACE', t: f.t, cam: f.cam, sev: f.kind === 'black' ? 'high' : 'medium', st: 'new', who: '' })),
    ...zones.map((z) => ({ id: `EV-Z${z.id.slice(1)}`, src: z.id, code: 'ZONE', t: z.t, cam: z.cam, sev: 'high', st: 'new', who: '' })),
  ].sort((a, b) => b.t - a.t).map((e, i, all) => ({ ...e, no: 584600 - i, st: startOfDay(e.t) === sod ? 'new' : ['done', 'done', 'doing', 'sent'][(all.length - i) % 4], who: startOfDay(e.t) === sod ? '' : 'Quản trị An Giang' }));

  const lists = [
    ['67C-00001', 'white', 'Ô tô', 'Xe nội bộ', 1], ['67C-00002', 'white', 'Ô tô', 'Xe lãnh đạo', 1], ['67C-00003', 'white', 'Xe tải', 'Xe giao hàng', 1],
    ['67C-00007', 'white', 'Xe tải', 'Xe nhà thầu', 1], ['67C-00011', 'black', 'Ô tô', 'Vi phạm nội quy', 1], ['67B1-00012', 'black', 'Xe máy', 'Không khai báo khi vào', 1], ['67C-00015', 'white', 'Xe khách', 'Xe đưa đón nhân viên', 0],
  ].map(([plate, kind, type, reason, on], i) => ({ id: `l${i}`, plate, kind, type, reason, note: '', on: !!on, t: now - DAY * (i + 1) }));

  const sessions = Array.from({ length: 12 }, (_, i) => {
    const start = i ? sod + (now - sod) * (1 - i / 12) : now - 6 * 60000;
    return { id: `S${String(12 - i).padStart(4, '0')}`, user: 'Quản trị An Giang', login: 'angiang_admin', ip: '198.51.100.24', ua: i % 3 ? 'Google Chrome • Windows' : 'Google Chrome • macOS', start: Math.round(start), end: i < 2 ? null : Math.round(start + (now - sod) / 26) };
  });
  const RES = [['events', 'Sự kiện & Cảnh báo'], ['cameras', 'Thiết bị camera'], ['ai-services', 'Module AI']];
  const logs = sessions.flatMap((s, i) => [
    { id: `${s.id}-in`, session: s.id, t: s.start, group: 'auth', resource: 'Xác thực', text: 'Đăng nhập hệ thống thành công', method: 'POST', path: '/api/v1/auth/login' },
    ...Array.from({ length: 1 + (i % 4) }, (_, k) => { const [p, n] = RES[(i + k) % RES.length]; return { id: `${s.id}-${k}`, session: s.id, t: s.start + (k + 1) * 20000, group: 'data', resource: n, text: `Truy vấn dữ liệu ${n.toLowerCase()}`, method: 'GET', path: `/api/v1/${p}` }; }),
    ...(s.end ? [{ id: `${s.id}-out`, session: s.id, t: s.end, group: 'auth', resource: 'Xác thực', text: 'Đăng xuất', method: 'POST', path: '/api/v1/auth/logout' }] : []),
  ]).sort((a, b) => b.t - a.t);

  const role = (name, code, perms, mods, tabs, down) => ({ id: code, name, code, perms, mods, tabs, down, on: true, def: code === 'ORG_ADMIN' });
  return {
    org: { id: 'org', type: 'org', code: 'an-giang', name: 'An Giang', active: true, display: '' },
    nodes: [
      { id: 's1', type: 'site', parent: 'org', code: 'co-so-chinh', name: 'Cơ sở chính', active: true, def: true },
      { id: 'a1', type: 'area', parent: 's1', code: 'khu-cua-ra-vao', name: 'Khu cửa ra vào', active: true },
      { id: 'a2', type: 'area', parent: 's1', code: 'khu-cong-xe', name: 'Khu cổng xe', active: true },
      { id: 'a3', type: 'area', parent: 's1', code: 'khu-san-chinh', name: 'Khu sân chính', active: true },
      { id: 'z1', type: 'zone', parent: 'a1', code: 'sanh-chinh', name: 'Sảnh chính', active: true },
      { id: 'z2', type: 'zone', parent: 'a2', code: 'cong-chinh', name: 'Cổng chính', active: true },
      { id: 'z3', type: 'zone', parent: 'a3', code: 'san-truoc', name: 'Sân trước', active: true },
    ],
    cams, deleted: [], modOn: { FACE: true, PLATE: true, ZONE: true, CROWD: true },
    faces, zones, crowds, plates, events, lists, subjects, conds, access,
    // khối nối mối quan hệ: nodes là người đang đặt trên khối, links là mối quan hệ đã chọn
    boards: { person: { cur: { id: 1, nodes: [], links: [] }, charts: [] }, car: { cur: { id: 1, nodes: [], links: [] }, charts: [] } }, look: null,
    depts, employees, visitors: [],
    layouts: [], readIds: [],
    sessions, logs,
    users: [], sysDepts: [], keys: [], clients: [], rules: [],
    roles: [role('Area Admin', 'AREA_ADMIN', 20, 33, 130, true), role('Ban Lãnh Đạo', 'BOARD_DIRECTOR', 11, 26, 57, true), role('Bộ Phận An Ninh', 'SECURITY_DEPT', 11, 21, 49), role('Bộ Phận Môi Trường', 'ENVIRONMENT_DEPT', 9, 11, 19), role('Bộ Phận Vận Hành', 'OPERATIONS_DEPT', 17, 28, 71), role('Organization Admin', 'ORG_ADMIN', 24, 33, 137, true), role('Site Admin', 'SITE_ADMIN', 20, 33, 130, true), role('Zone Admin', 'ZONE_ADMIN', 11, 2, 7)],
  };
}

/** Tên cơ sở / khu vực / phân khu chứa một camera */
export function placeOf(db, cam) {
  const zone = db.nodes.find((n) => n.id === cam?.zone); const area = db.nodes.find((n) => n.id === zone?.parent); const site = db.nodes.find((n) => n.id === area?.parent);
  return { zone, area, site, text: [area?.name, zone?.name].filter(Boolean).join(' / ') || '—' };
}
export const camOf = (db, id) => db.cams.find((c) => c.id === id) ?? db.deleted.find((c) => c.id === id);
/** Tên camera không kèm mã ở đầu: "AG-01 Khu vực cửa ra vào" thành "Khu vực cửa ra vào" */
export const plainCam = (cam) => cam?.name.replace(/^[A-Z]+-\d+\s+/, '');
/** Người đã đăng ký: nhân viên hoặc đối tượng khác (VIP, nhà thầu, danh sách đen) */
export const empOf = (db, id) => (id ? db.employees.find((e) => e.id === id) ?? db.subjects.find((e) => e.id === id) : undefined);
export const kindOf = (p) => (p ? p.kind ?? 'staff' : 'stranger');
/** Tên loại để hiện ra màn hình, gồm cả loại người dùng tự điền */
export const kindName = (p) => (kindOf(p) === 'other' && p.kindText) || KINDS[kindOf(p)][0];
/** Mã của người trong một lượt nhận diện: người đã đăng ký, hoặc mã khuôn mặt lạ */
export const whoOf = (f) => f.emp ?? f.sid;
/** Lượt nhận diện của người hay của phương tiện */
export const isCar = (x) => 'plate' in x;
/** Khóa của đối tượng trong một lượt: mã người hoặc biển số */
export const subjectOf = (x) => (isCar(x) ? x.plate : whoOf(x));
/** Một lượt theo mã, tìm trong cả lượt người và lượt phương tiện */
export const seenOf = (db, id) => db.faces.find((x) => x.id === id) ?? db.plates.find((x) => x.id === id);
export const normPlate = (p) => (p ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');
const mm = (x) => { const [h, m] = x.split(':').map(Number); return h * 60 + m; };
/** Người này có được vào vùng lúc này không? Trả về null nếu được phép, ngược lại là mã lý do */
export function judge(rule, person, date) {
  if (kindOf(person) === 'stranger') return 'stranger'; if (kindOf(person) === 'black') return 'noduty'; const ok = rule.people.includes(person.id) || rule.kinds.includes(kindOf(person)) || (person.dept && rule.depts.includes(person.dept)); if (!ok) return 'noduty';
  const t = date.getHours() * 60 + date.getMinutes(), a = mm(rule.from), b = mm(rule.to); const over = a > b; const inside = over ? t >= a || t <= b : t >= a && t <= b;
  const day = over && t <= b ? (date.getDay() + 6) % 7 : date.getDay(); return inside && rule.days.includes(day) ? null : 'offhour';
}
/** Kết quả chung của mọi quy tắc đang bật trong một vùng. Chưa có quy tắc thì chỉ cảnh báo người lạ và danh sách đen */
export function dutyOf(rules, person, date) {
  if (kindOf(person) === 'stranger') return 'stranger'; if (kindOf(person) === 'black') return 'noduty';
  const why = rules.filter((r) => r.on).map((r) => judge(r, person, date)); return !why.length || why.includes(null) ? null : why.includes('offhour') ? 'offhour' : 'noduty';
}
export const peopleOf = (db) => [...db.employees, ...db.subjects];
/** Lựa chọn vị trí cho bộ lọc: cơ sở, khu vực, phân khu theo cấp */
export function placeOpts(db) {
  const go = (parent, lv) => db.nodes.filter((n) => n.parent === parent).flatMap((n) => [[n.id, n.name, undefined, { level: lv, type: n.type }], ...go(n.id, lv + 1)]);
  return [['', 'Tất cả vị trí'], ...go('org', 0)];
}
export function inPlace(db, camId, id) { if (!id) return true; const p = placeOf(db, camOf(db, camId)); return [p.site?.id, p.area?.id, p.zone?.id].includes(id); }

export const EMPTY_GRID = emptyGrid;
