// Trang Giám Sát Trực Tiếp dành riêng cho lĩnh vực Nhà máy (nha-may).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseLiveMonitoringPage from '@/features/monitoring/LiveMonitoringPage';

export default function FactoryMonitoringPage(props) {
  return <BaseLiveMonitoringPage {...props} sectorId="nha-may" />;
}
