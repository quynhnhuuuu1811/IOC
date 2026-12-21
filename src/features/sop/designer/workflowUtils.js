// Tiện ích cho trình thiết kế SOP: danh mục trạng thái, quy trình mới, chuyển đổi sang @xyflow/react, kiểm tra trước khi ban hành.
import catalog from './nodeCatalog.json';

export { catalog };

/** Chuỗi trạng thái hồ sơ (danhMuc gốc). */
export const STATUSES = [
  { id: 'ts1', ten: 'Mới tiếp nhận', gd: 'mo' }, { id: 'ts2', ten: 'Đã tiếp nhận', gd: 'lam' }, { id: 'ts3', ten: 'Đang xác minh', gd: 'lam' },
  { id: 'ts4', ten: 'Đang xử lý hiện trường', gd: 'lam' }, { id: 'ts5', ten: 'Chờ phê duyệt', gd: 'cho' }, { id: 'ts6', ten: 'Hoàn thành', gd: 'xong', ketThuc: true },
  { id: 'ts7', ten: 'Báo nhầm', gd: 'huy', ketThuc: true }, { id: 'ts8', ten: 'Điều động lực lượng', gd: 'lam' }, { id: 'ts9', ten: 'Khống chế hiện trường', gd: 'lam' },
  { id: 'ts10', ten: 'Lập biên bản', gd: 'lam' }, { id: 'ts11', ten: 'Chờ nộp phạt', gd: 'cho' }, { id: 'ts12', ten: 'Khắc phục sự cố', gd: 'lam' },
  { id: 'ts13', ten: 'Đo lại / kiểm chứng', gd: 'cho' }, { id: 'ts14', ten: 'Chờ khắc phục', gd: 'cho' }, { id: 'ts15', ten: 'Chờ vật tư', gd: 'cho' },
];
export const statusName = (id) => STATUSES.find((s) => s.id === id)?.ten;

export const INCIDENT_GROUPS = [
  ['PCCC', 'PCCC & Cháy nổ'], ['SECURITY', 'An ninh trật tự'], ['ANOMALY', 'An ninh & Hành vi bất thường'], ['TRAFFIC', 'Giao thông & Barrier'],
  ['ENVIRONMENT', 'Môi trường & Xả thải'], ['TECHNICAL', 'Hạ tầng kỹ thuật'], ['GENERAL', 'Quy trình chung'],
];

/** Nhóm khối trên thanh công cụ (16 khối như bản gốc). */
export const PALETTE = [
  { nhom: 'Luồng', types: ['start', 'timer', 'branch', 'end'] },
  { nhom: 'Người làm', types: ['nguoi', 'dieu_phoi'] },
  { nhom: 'Thông báo', types: ['telegram', 'zalo', 'app', 'manhinh', 'loa'] },
  { nhom: 'Thiết bị', types: ['barrier', 'api', 'thiet_bi', 'ptz'] },
  { nhom: 'Dữ liệu', types: ['baocao'] },
];

export function newWorkflow(orgId) {
  return {
    id: null, ma: `SOP-NEW-${Math.floor(100 + Math.random() * 900)}`, ten: 'Quy trình vận hành mới', nhomSuCo: 'PCCC', incident_group: 'PCCC',
    trigger_event_types: [], trangThai: 'draft', status: 'draft', ver: 1, sla: '10 phút xử lý',
    ghiChu: 'Biên soạn quy trình phản ứng nhanh mới cho sự cố phát sinh tại KCN.', organization_id: orgId, chuoiTS: ['ts1', 'ts2', 'ts6'],
    nodes: [
      { id: 'n_start', type: 'start', x: 60, y: 200, ten: 'Bắt đầu', ps: { nguon: 'AI_CAMERA', loaiSuKien: '', mucUuTien: 'P2', tuDongKichHoat: true }, datTS: null },
      { id: 'n_action', type: 'nguoi', x: 320, y: 200, ten: 'Tiếp nhận & Xác minh', ps: { kieuGiao: 'GROUP', nhomGiao: [], slaPhut: 5, viec: 'Kiểm tra camera hiện trường', quaHan: 'ESCALATE', mucBao: 'NORMAL' }, datTS: 'ts2' },
      { id: 'n_end', type: 'end', x: 600, y: 200, ten: 'Kết thúc', ps: { dongHoSo: true }, datTS: 'ts6' },
    ],
    edges: [{ id: 'e1', source: 'n_start', target: 'n_action', sourceHandle: 'o' }, { id: 'e2', source: 'n_action', target: 'n_end', sourceHandle: 'o' }],
  };
}

/** Giá trị mặc định cho khối mới thêm từ thanh công cụ. */
export function defaultPs(type) {
  const ps = {};
  for (const p of catalog[type]?.ps ?? []) if (p.mac !== undefined && p.mac !== null && p.mac !== '') ps[p.ma] = structuredClone(p.mac);
  return ps;
}

export const toRfNodes = (nodes) => nodes.map((n) => ({ id: n.id, type: 'step', position: { x: n.x ?? 0, y: n.y ?? 0 }, data: { ...n } }));
export const toRfEdges = (edges) => edges.map((e) => ({
  id: e.id, source: e.source ?? e.from, target: e.target ?? e.to, sourceHandle: e.sourceHandle ?? e.port ?? 'o', targetHandle: 'i',
  type: 'smoothstep', markerEnd: { type: 'arrowclosed', color: '#94a3b8' }, style: { stroke: '#94a3b8', strokeWidth: 1.5 },
}));
export const fromRf = (nodes, edges) => ({
  nodes: nodes.map(({ position, data }) => ({ ...data, x: Math.round(position.x), y: Math.round(position.y) })),
  edges: edges.map((e) => ({ id: e.id, from: e.source, to: e.target, source: e.source, target: e.target, port: e.sourceHandle ?? 'o', sourceHandle: e.sourceHandle ?? 'o' })),
});

const has = (v) => (Array.isArray(v) ? v.length > 0 : v !== undefined && v !== null && v !== '');

/** Dòng mô tả ngắn dưới tiêu đề khối (theo hàm tóm tắt của bản gốc). */
export function summarize(type, ps = {}) {
  const cfg = (v) => (String(v).includes('CUSTOM') ? 'Cấu hình riêng' : 'Hệ thống');
  const anh = ps.dinhKemAnh !== false && ps.include_snapshot !== false ? ' · Kèm ảnh' : '';
  switch (type) {
    case 'start': return ps.nguon || 'Kích hoạt tiếp nhận';
    case 'nguoi': {
      const who = ps.kieuGiao === 'PERSON' ? (has(ps.nguoiGiao) ? `${ps.nguoiGiao.length} người cụ thể` : '⚠ chưa chọn người')
        : ps.kieuGiao === 'ASSIGNEE' ? 'người phụ trách hồ sơ' : 'nhóm phụ trách hồ sơ';
      const bao = ps.mucBao === 'URGENT' ? 'báo khẩn' : ps.mucBao === 'NONE' ? 'không báo' : 'báo thường';
      return `${who} · ${bao}`;
    }
    case 'telegram': return `Telegram Bot · ${cfg(ps.nguonCauHinh)}${anh}`;
    case 'zalo': return `Zalo Bot · ${cfg(ps.nguonCauHinh)}${anh}`;
    case 'dieu_phoi': return `${ps.lucLuong || 'Lực lượng ứng trực'}`;
    case 'thiet_bi': return `${ps.loaiTB || 'Thiết bị IoT'} · ${ps.lenh || 'Điều khiển'}: ${ps.thietBi || ''}`;
    case 'ptz': return `${ps.cameraPtz || 'Camera PTZ'} · ${ps.hanhDong || 'Bám tọa độ'}`;
    case 'branch': return `${(ps.nhanh || []).length} nhánh · ${ps.tuDong ? 'hệ thống tự chọn' : 'người trực chọn'}`;
    case 'baocao': {
      const m = ps.mau || ps.mauBaoCao;
      if (!m) return '⚠ chưa chọn mẫu';
      return `${m}${ps.dinhDang ? ` (${ps.dinhDang})` : ''} · ${ps.guiEmailBaoCao ? 'Email BQL' : 'Kho MinIO'}`;
    }
    case 'timer': return `${ps.phut ?? 5} phút · ${ps.kieuCho || 'Đếm lùi'}`;
    case 'end': case 'ketthuc': return `${ps.dongHoSo ? 'Đóng hồ sơ' : 'Giữ hồ sơ'} · ${ps.ketQuaXuLy ?? ''}`;
    case 'loa': return `Phát loa IP · ${ps.vung || 'Toàn khu'}`;
    case 'app': return 'Thông báo đẩy App Mobile';
    case 'manhinh': return 'Màn hình IOC';
    case 'barrier': return `${ps.hanhDong || ps.lenh || 'Mở / đóng barrier'}`;
    case 'api': return `${ps.method || 'POST'} ${ps.url || ''}`.trim();
    default: return catalog[type]?.ten ?? type;
  }
}

/** Cổng ra của khối: rẽ nhánh theo danh sách nhánh, kết thúc không có, còn lại một cổng "o". */
export function outPorts(type, ps = {}) {
  const c = catalog[type];
  if (!c || c.ra === 0) return [];
  if (c.ra === 'nhanh') return (ps.nhanh || []).map((n) => ({ id: n.ma, label: n.nhan, color: n.mau }));
  return [{ id: 'o' }];
}

/** Kiểm tra trước khi ban hành; trả về danh sách lỗi (chuỗi). */
export function validate(meta, nodes, edges) {
  const issues = [];
  if (!has(meta.trigger_event_types)) issues.push('Chưa khai báo mã sự kiện kích hoạt (Tab Thông tin)');
  const starts = nodes.filter((n) => n.data.type === 'start');
  if (starts.length !== 1) issues.push('Quy trình phải có đúng 1 khối Bắt đầu');
  if (!nodes.some((n) => ['end', 'ketthuc'].includes(n.data.type))) issues.push('Thiếu khối Kết thúc');
  for (const n of nodes) {
    const c = catalog[n.data.type];
    if (c?.vao && !edges.some((e) => e.target === n.id)) issues.push(`Khối "${n.data.ten}" chưa có đường vào`);
    for (const p of outPorts(n.data.type, n.data.ps)) {
      if (!edges.some((e) => e.source === n.id && (e.sourceHandle ?? 'o') === p.id)) issues.push(`Khối "${n.data.ten}" chưa nối cổng ra${p.label ? ` "${p.label}"` : ''}`);
    }
  }
  return issues;
}
