import { SheetImport } from '../components/SheetImport';
import { importAreas, useExamData } from '../data/examStore';
import { downloadAreaTemplate, readAreas } from '../data/areaSheet';

const COLUMNS = [
  { title: 'Cơ sở', text: (r) => r.text.center },
  { title: 'Loại khu vực', text: (r) => r.text.kind },
  { title: 'Tên khu vực', text: (r) => r.text.name, strong: true },
  { title: 'Sức chứa', text: (r) => r.text.capacity },
  { title: 'Loại xe', text: (r) => r.text.vehicle },
];

/** Nhập nhiều phòng, sân, xe cùng lúc vào các cơ sở đã có */
export default function ImportAreas({ onClose, onDone }) {
  const db = useExamData();
  return (
    <SheetImport title="Import Excel" description="Thêm nhiều phòng, sân, xe cùng lúc vào các cơ sở đã có." noun="khu vực" idTitle="Tên khu vực" required="Cơ sở, Loại khu vực, Tên khu vực, Sức chứa" columns={COLUMNS}
      read={(file) => readAreas(file, db)} onTemplate={() => downloadAreaTemplate(db)} okText={() => 'Khu vực mới'} onClose={onClose}
      onSubmit={(good) => { importAreas(good.map((r) => r.area)); onDone(good.length); }} />
  );
}
