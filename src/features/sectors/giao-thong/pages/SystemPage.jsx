// Trang Quản Trị Hệ Thống dành riêng cho lĩnh vực Giao thông thông minh (giao-thong).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseSystemPage from '@/features/system/SystemPage';

export default function TrafficSystemPage(props) {
  return <BaseSystemPage {...props} sectorId="giao-thong" />;
}
