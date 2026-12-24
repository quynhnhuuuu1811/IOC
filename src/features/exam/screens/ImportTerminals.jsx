import { SheetImport } from '../components/SheetImport';
import { importTerminals, useExamData } from '../data/examStore';
import { downloadTerminalTemplate, readTerminals } from '../data/terminalSheet';

const COLUMNS = [
  { title: 'Số IMEI', text: (r) => r.text.imei, strong: true },
  { title: 'Tên thiết bị', text: (r) => r.text.name },
  { title: 'Cơ sở', text: (r) => r.text.center },
  { title: 'Khu vực', text: (r) => r.text.area },
  { title: 'Chức năng', text: (r) => r.text.use },
];

/** Nhập nhiều Face Terminal cùng lúc */
export default function ImportTerminals({ onClose, onDone }) {
  const db = useExamData();
  return (
    <SheetImport title="Import Excel" description="Thêm nhiều Face Terminal cùng lúc. Mã thiết bị do hệ thống cấp, logo thêm sau trong form." noun="Face Terminal" idTitle="Số IMEI"
      required="Cơ sở, Khu vực, Tên thiết bị, Chức năng thiết bị, Số IMEI, Địa chỉ MAC, Địa chỉ máy chủ, Mô tả" columns={COLUMNS}
      read={(file) => readTerminals(file, db)} onTemplate={() => downloadTerminalTemplate(db)} okText={() => 'Thiết bị mới'} onClose={onClose}
      onSubmit={(good) => { importTerminals(good.map((r) => r.terminal)); onDone(good.length); }} />
  );
}
