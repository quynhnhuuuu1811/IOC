// Trang Quản lý lưu trữ dành riêng cho lĩnh vực Nhà máy (nha-may).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseStoragePage from '@/features/storage/StoragePage';

export default function FactoryStoragePage(props) {
  return <BaseStoragePage {...props} sectorId="nha-may" />;
}
