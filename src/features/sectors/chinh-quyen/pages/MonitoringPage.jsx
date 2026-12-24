// Trang Giám Sát Trực Tiếp dành riêng cho lĩnh vực An ninh đô thị (chinh-quyen).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseLiveMonitoringPage from '@/features/monitoring/LiveMonitoringPage';

export default function UrbanMonitoringPage(props) {
  return <BaseLiveMonitoringPage {...props} sectorId="chinh-quyen" />;
}
