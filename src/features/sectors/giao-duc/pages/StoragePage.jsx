// Trang Quản lý lưu trữ dành riêng cho lĩnh vực Giáo dục (giao-duc).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseStoragePage from '@/features/storage/StoragePage';

export default function EducationStoragePage(props) {
  return <BaseStoragePage {...props} sectorId="giao-duc" />;
}
