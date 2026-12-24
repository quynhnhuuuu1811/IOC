// Trang Giám Sát Trực Tiếp dành riêng cho lĩnh vực Y tế (y-te).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseLiveMonitoringPage from '@/features/monitoring/LiveMonitoringPage';

export default function HealthcareMonitoringPage(props) {
  return <BaseLiveMonitoringPage {...props} sectorId="y-te" />;
}
