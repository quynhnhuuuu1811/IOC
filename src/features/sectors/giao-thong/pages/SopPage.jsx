// Trang Quản Lý Quy Trình Xử Lý Sự Cố dành riêng cho lĩnh vực Giao thông thông minh (giao-thong).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseSopPage from '@/features/sop/SopPage';

export default function TrafficSopPage(props) {
  return <BaseSopPage {...props} sectorId="giao-thong" />;
}
