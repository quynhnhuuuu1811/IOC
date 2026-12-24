import { SheetImport } from '../components/SheetImport';
import { importCameras, useExamData } from '../data/examStore';
import { downloadCameraTemplate, readCameras } from '../data/cameraSheet';

const COLUMNS = [
  { title: 'Mã camera', text: (r) => r.text.id, strong: true },
  { title: 'Tên camera', text: (r) => r.text.name },
  { title: 'Cơ sở', text: (r) => r.text.center },
  { title: 'Khu vực', text: (r) => r.text.area },
  { title: 'Chức năng', text: (r) => r.text.use },
];

/** Nhập nhiều camera cùng lúc */
export default function ImportCameras({ onClose, onDone }) {
  const db = useExamData();
  return (
    <SheetImport title="Import Excel" description="Thêm nhiều camera cùng lúc, đủ các trường như form thêm mới." noun="camera" idTitle="Mã camera"
      required="Cơ sở, Khu vực, Chức năng, Mã camera, Tên camera, Loại camera, Đường dẫn link, URL, Server, Giấy phép sản phẩm" columns={COLUMNS}
      read={(file) => readCameras(file, db)} onTemplate={() => downloadCameraTemplate(db)} okText={() => 'Camera mới'} onClose={onClose}
      onSubmit={(good) => { importCameras(good.map((r) => r.camera)); onDone(good.length); }} />
  );
}
