// Trang Giám Sát Trực Tiếp dành riêng cho lĩnh vực Giám sát sát hạch (sat-hach).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseLiveMonitoringPage from '@/features/monitoring/LiveMonitoringPage';

export default function ExamMonitoringPage(props) {
  return <BaseLiveMonitoringPage {...props} sectorId="sat-hach" />;
}
