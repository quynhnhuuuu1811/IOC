import { CAMERA_STATUS, FACE_USES, ON_OFF, TERMINAL_DEFAULTS } from './mockData';
import { macOf, onlyErrors, terminalErrors } from './examStore';
import { downloadTemplate, fileName, findRepeats, fold, issuesOf, readTable, tidy } from './sheetTable';
import { downloadWorkbook } from './xlsx';

/** Danh sách Face Terminal dưới dạng Excel. Nhập chỉ thêm thiết bị mới, mã do hệ thống cấp; logo thêm trong form. */

const SWITCHES = Object.values(ON_OFF);
const onOff = (key, title) => ({ key, title, names: [fold(title)], sample: ON_OFF.off, list: SWITCHES, note: 'Bật hoặc Tắt' });
const FIELDS = [
  { key: 'center', title: 'Cơ sở', names: ['co so', 'ten co so', 'dia diem trien khai'], sample: 'Cơ sở 1', note: 'Trùng tên cơ sở đã có', need: true },
  { key: 'area', title: 'Khu vực', names: ['khu vuc', 'ten khu vuc'], sample: 'Phòng lý thuyết 01', note: 'Trùng tên khu vực đã có trong cơ sở', need: true },
  { key: 'name', title: 'Tên thiết bị', names: ['ten thiet bi'], sample: 'Face Terminal lối vào', need: true },
  { key: 'use', title: 'Chức năng thiết bị', names: ['chuc nang thiet bi', 'chuc nang'], sample: FACE_USES.nhan_dien, list: Object.values(FACE_USES), note: Object.values(FACE_USES).join(' hoặc '), need: true },
  { key: 'imei', title: 'Số IMEI', names: ['so imei', 'imei'], sample: '860000000000021', note: 'Không trùng thiết bị đã có', length: 15, need: true },
  { key: 'mac', title: 'Địa chỉ MAC', names: ['dia chi mac', 'mac'], sample: '02:1A:2B:3C:4D:5E', note: 'Không trùng thiết bị đã có', need: true },
  { key: 'host', title: 'Địa chỉ máy chủ', names: ['dia chi may chu', 'may chu'], sample: 'http://10.0.10.5:8080', need: true },
  { key: 'note', title: 'Mô tả', names: ['mo ta'], sample: 'Gắn tại lối vào khu vực', need: true },
  { key: 'threshold', title: 'Ngưỡng điểm nhận diện', names: ['nguong diem nhan dien', 'nguong diem'], sample: '0.8', note: 'Từ 0 đến 1, bỏ trống là 0.8' },
  { key: 'distance', title: 'Khoảng cách nhận diện (cm)', names: ['khoang cach nhan dien cm', 'khoang cach nhan dien'], sample: '80', note: 'Bỏ trống là 80' },
  { key: 'interval', title: 'Thời gian giữa 2 lần nhận diện (mili giây)', names: ['thoi gian giua 2 lan nhan dien mili giay', 'thoi gian giua 2 lan nhan dien'], sample: '2000', note: 'Bỏ trống là 2000' },
  onOff('startTimer', 'Bật/Tắt thời gian khởi động'),
  onOff('screensaver', 'Chế độ bảo vệ màn hình'),
  onOff('antiSpoof', 'Kiểm tra giả mạo'),
  onOff('autoStart', 'Tự động bật chương trình'),
  onOff('light', 'Sử dụng đèn'),
];
const FLAGS = ['antiSpoof', 'autoStart', 'light'];
const word = (value) => ON_OFF[value === true ? 'on' : value || 'off'];

/** rows: các dòng đang hiện trên màn hình */
export const exportTerminals = (rows) => downloadWorkbook(fileName('Danh sach face terminal'), [{
  name: 'Face Terminal',
  columns: ['Mã thiết bị', ...FIELDS.map((f) => f.title), 'Trạng thái'],
  rows: rows.map(({ device: d, area, center, use }) => [d.id, center?.name ?? '', area?.name ?? '', d.name, use, d.imei, d.mac, d.host, d.note, d.threshold, d.distance, d.interval,
    word(d.startTimer), word(d.screensaver), ...FLAGS.map((key) => word(d[key])), CAMERA_STATUS[d.status]]),
}]);

export const downloadTerminalTemplate = (db) => {
  const lists = { center: db.centers.map((c) => c.name), area: [...new Set(db.areas.map((a) => a.name))] };
  downloadTemplate(fileName('Mau nhap face terminal'), 'Face Terminal', FIELDS.map((f) => ({ ...f, list: lists[f.key] ?? f.list })));
};

const keyOf = (names, text) => Object.keys(names).find((k) => fold(names[k]) === fold(text)) ?? '';
/** Trả về { rows: [{ line, text, terminal, issues }], issues } */
export async function readTerminals(file, db) {
  const table = await readTable(file, FIELDS, 'Face Terminal');
  const repeated = findRepeats();
  return {
    ...table,
    rows: table.rows.map((row) => {
      const text = Object.fromEntries(FIELDS.map((f) => [f.key, tidy(row.cells[f.key])]));
      const center = db.centers.find((c) => fold(c.name) === fold(text.center));
      const area = center && db.areas.find((a) => a.centerId === center.id && fold(a.name) === fold(text.area));
      const number = (key) => (text[key] ? Number(text[key].replace(',', '.')) : TERMINAL_DEFAULTS[key]);
      const state = (key) => (text[key] ? keyOf(ON_OFF, text[key]) : 'off');
      const terminal = {
        ...TERMINAL_DEFAULTS, areaId: area?.id ?? '', name: text.name, use: keyOf(FACE_USES, text.use), imei: text.imei, mac: macOf(text.mac), host: text.host, note: text.note,
        threshold: number('threshold'), distance: number('distance'), interval: number('interval'), startTimer: state('startTimer'), screensaver: state('screensaver'),
        ...Object.fromEntries(FLAGS.map((key) => [key, state(key) === 'on'])), status: 'online',
      };
      // Ô có chữ nhưng không khớp danh mục thì nói rõ là không khớp. Cơ sở đã sai thì chưa xét được khu vực.
      const unknown = {
        center: !center && `Cơ sở "${text.center}" chưa có trên hệ thống.`,
        area: center && !area && `${center.name} chưa có khu vực "${text.area}".`,
        use: !terminal.use && `Chức năng "${text.use}" không có trong danh mục.`,
        ...Object.fromEntries(['startTimer', 'screensaver', ...FLAGS].map((key) => [key, !state(key) && 'Chỉ nhận Bật hoặc Tắt.'])),
      };
      const twice = { imei: repeated('imei', terminal.imei, row.line), mac: repeated('mac', terminal.mac, row.line) };
      const errors = { ...onlyErrors(twice), ...terminalErrors(db, { ...terminal, centerId: center?.id }), ...onlyErrors(unknown) };
      return { line: row.line, text, terminal, issues: issuesOf(FIELDS, row, text.imei || text.name, errors) };
    }),
  };
}
