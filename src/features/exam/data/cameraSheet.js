import { CAMERA_STATUS, CAMERA_TYPES, CAMERA_USES } from './mockData';
import { cameraErrors, hideLogin, onlyErrors } from './examStore';
import { downloadTemplate, fileName, findRepeats, fold, issuesOf, readTable, tidy } from './sheetTable';
import { downloadWorkbook } from './xlsx';

/** Danh sách camera dưới dạng Excel. Nhập chỉ thêm camera mới, không sửa camera đã có. */

const FIELDS = [
  { key: 'center', title: 'Cơ sở', names: ['co so', 'ten co so', 'dia diem trien khai'], sample: 'Cơ sở 1', note: 'Trùng tên cơ sở đã có' },
  { key: 'area', title: 'Khu vực', names: ['khu vuc', 'ten khu vuc'], sample: 'Phòng lý thuyết 01', note: 'Trùng tên khu vực đã có trong cơ sở' },
  { key: 'use', title: 'Chức năng', names: ['chuc nang', 'chuc nang camera'], sample: CAMERA_USES.nhan_dien, note: Object.values(CAMERA_USES).join(' hoặc ') },
  { key: 'id', title: 'Mã camera', names: ['ma camera'], sample: 'CAM-21', note: 'Không trùng camera đã có' },
  { key: 'name', title: 'Tên camera', names: ['ten camera'], sample: 'Cửa vào' },
  { key: 'type', title: 'Loại camera', names: ['loai camera'], sample: CAMERA_TYPES.ban_cau, note: Object.values(CAMERA_TYPES).join(', ') },
  { key: 'stream', title: 'Đường dẫn link', names: ['duong dan link', 'duong dan', 'link'], sample: 'rtsp://10.0.10.31:554/stream1', note: 'Luồng hình của camera, không trùng camera đã có' },
  { key: 'url', title: 'URL', names: ['url'], sample: 'http://10.0.10.31', note: 'Bắt đầu bằng http:// hoặc https://' },
  { key: 'server', title: 'Server', names: ['server', 'ten server'], sample: 'Server Cơ sở 1', note: 'Trùng tên server đã có' },
  { key: 'license', title: 'Giấy phép sản phẩm', names: ['giay phep san pham', 'giay phep'], sample: 'GSSH-2026-0021' },
].map((f) => ({ ...f, need: true }));

/** rows: các dòng đang hiện trên màn hình */
export const exportCameras = (rows) => downloadWorkbook(fileName('Danh sach camera'), [{
  name: 'Camera',
  columns: [...FIELDS.map((f) => f.title), 'Trạng thái'],
  rows: rows.map(({ camera: c, area, center, server }) => [center?.name ?? '', area?.name ?? '', CAMERA_USES[c.use], c.id, c.name, CAMERA_TYPES[c.type], hideLogin(c.stream), hideLogin(c.url), server?.name ?? '', c.license, CAMERA_STATUS[c.status]]),
}]);

export const downloadCameraTemplate = (db) => {
  const names = (list) => [...new Set(list.map((x) => x.name))];
  const lists = { center: names(db.centers), area: names(db.areas), use: Object.values(CAMERA_USES), type: Object.values(CAMERA_TYPES), server: names(db.servers) };
  downloadTemplate(fileName('Mau nhap camera'), 'Camera', FIELDS.map((f) => ({ ...f, list: lists[f.key] })));
};

const keyOf = (names, text) => Object.keys(names).find((k) => fold(names[k]) === fold(text)) ?? '';
/** Trả về { rows: [{ line, text, camera, issues }], issues } */
export async function readCameras(file, db) {
  const table = await readTable(file, FIELDS, 'camera');
  const repeated = findRepeats();
  return {
    ...table,
    rows: table.rows.map((row) => {
      const text = Object.fromEntries(FIELDS.map((f) => [f.key, tidy(row.cells[f.key])]));
      const center = db.centers.find((c) => fold(c.name) === fold(text.center));
      const area = center && db.areas.find((a) => a.centerId === center.id && fold(a.name) === fold(text.area));
      const camera = {
        id: text.id.toUpperCase(), name: text.name, areaId: area?.id ?? '', use: keyOf(CAMERA_USES, text.use), type: keyOf(CAMERA_TYPES, text.type),
        stream: text.stream, url: text.url, serverId: db.servers.find((s) => fold(s.name) === fold(text.server))?.id ?? '', license: text.license, status: 'online',
      };
      // Ô có chữ nhưng không khớp danh mục thì nói rõ là không khớp. Cơ sở đã sai thì chưa xét được khu vực.
      const unknown = {
        center: !center && `Cơ sở "${text.center}" chưa có trên hệ thống.`,
        area: center && !area && `${center.name} chưa có khu vực "${text.area}".`,
        use: !camera.use && `Chức năng "${text.use}" không có trong danh mục.`,
        type: !camera.type && `Loại camera "${text.type}" không có trong danh mục.`,
        server: !camera.serverId && `Server "${text.server}" chưa có trên hệ thống.`,
      };
      const twice = { id: repeated('id', camera.id, row.line), stream: repeated('stream', camera.stream, row.line) };
      const errors = { ...onlyErrors(twice), ...cameraErrors(db, { ...camera, centerId: center?.id }), ...unknown };
      return { line: row.line, text, camera, issues: issuesOf(FIELDS, row, text.id || text.name, errors) };
    }),
  };
}
