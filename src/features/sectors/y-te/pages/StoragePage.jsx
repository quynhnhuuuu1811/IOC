// Trang Quản lý lưu trữ dành riêng cho lĩnh vực Y tế (y-te).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseStoragePage from '@/features/storage/StoragePage';

export default function HealthcareStoragePage(props) {
  return <BaseStoragePage {...props} sectorId="y-te" />;
}
