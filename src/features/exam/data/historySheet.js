import { DEVICE_TYPES, STAGES } from './mockData';
import { fileName } from './sheetTable';
import { downloadWorkbook } from './xlsx';

/** Xuất đúng những lần nhận diện đang hiện sau khi lọc */
export function exportHistory(rows) {
  downloadWorkbook(fileName('Lich su nhan dien'), [{
    name: 'Lịch sử nhận diện',
    columns: ['STT', 'SBD', 'Thí sinh', 'CCCD', 'Kỳ thi', 'Phần thi', 'Cơ sở', 'Khu vực', 'Loại thiết bị', 'Thiết bị', 'Ngày giờ', 'Loại nhận diện', 'Ngưỡng điểm', 'Trạng thái'],
    rows: rows.map((r, i) => [i + 1, r.reg.sbd, r.person.name, r.person.cccd, r.exam.name, STAGES[r.turn.stage].name, r.center?.name ?? '', r.area?.name ?? '', DEVICE_TYPES[r.device] ?? 'Chưa có', r.turn.cameraId ?? 'Chưa có', r.when, r.kind, r.turn.score == null ? '' : r.turn.score / 100, r.state.label]),
  }]);
}

/** columns: tiêu đề cột; rows: các dòng số liệu theo khu vực đang hiện trên màn Báo cáo */
export const exportReport = (columns, rows) => downloadWorkbook(fileName('Bao cao nhan dien'), [{ name: 'Theo khu vực', columns, rows }]);
