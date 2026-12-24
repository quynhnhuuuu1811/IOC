// Trang Giám Sát Trực Tiếp dành riêng cho lĩnh vực Giao thông thông minh (giao-thong).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseLiveMonitoringPage from '@/features/monitoring/LiveMonitoringPage';

export default function TrafficMonitoringPage(props) {
  return <BaseLiveMonitoringPage {...props} sectorId="giao-thong" />;
}
