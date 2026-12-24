// Trang Quản lý lưu trữ dành riêng cho lĩnh vực Giao thông thông minh (giao-thong).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseStoragePage from '@/features/storage/StoragePage';

export default function TrafficStoragePage(props) {
  return <BaseStoragePage {...props} sectorId="giao-thong" />;
}
