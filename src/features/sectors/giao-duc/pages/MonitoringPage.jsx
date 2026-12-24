// Trang Giám Sát Trực Tiếp dành riêng cho lĩnh vực Giáo dục (giao-duc).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseLiveMonitoringPage from '@/features/monitoring/LiveMonitoringPage';

export default function EducationMonitoringPage(props) {
  return <BaseLiveMonitoringPage {...props} sectorId="giao-duc" />;
}
