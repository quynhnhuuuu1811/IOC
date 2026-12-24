// Trang Báo cáo dành riêng cho lĩnh vực Giao thông thông minh (giao-thong).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseReportsPage from '@/features/reports/ReportsPage';

export default function TrafficReportsPage(props) {
  return <BaseReportsPage {...props} sectorId="giao-thong" />;
}
