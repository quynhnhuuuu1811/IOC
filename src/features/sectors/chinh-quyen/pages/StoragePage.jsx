// Trang Quản lý lưu trữ dành riêng cho lĩnh vực An ninh đô thị (chinh-quyen).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseStoragePage from '@/features/storage/StoragePage';

export default function UrbanStoragePage(props) {
  return <BaseStoragePage {...props} sectorId="chinh-quyen" />;
}
