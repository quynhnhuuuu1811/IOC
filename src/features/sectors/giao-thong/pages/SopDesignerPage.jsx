// Trang Thiết kế quy trình dành riêng cho lĩnh vực Giao thông thông minh (giao-thong).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseSopDesignerPage from '@/features/sop/SopDesignerPage';

export default function TrafficSopDesignerPage(props) {
  return <BaseSopDesignerPage {...props} sectorId="giao-thong" />;
}
