// Trang Quản lý lưu trữ dành riêng cho lĩnh vực Bán lẻ (ban-le).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseStoragePage from '@/features/storage/StoragePage';

export default function RetailStoragePage(props) {
  return <BaseStoragePage {...props} sectorId="ban-le" />;
}
