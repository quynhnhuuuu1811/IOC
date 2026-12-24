// Trang Giám Sát Trực Tiếp dành riêng cho lĩnh vực Bán lẻ (ban-le).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseLiveMonitoringPage from '@/features/monitoring/LiveMonitoringPage';

export default function RetailMonitoringPage(props) {
  return <BaseLiveMonitoringPage {...props} sectorId="ban-le" />;
}
