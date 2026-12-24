// Trang Lịch sử thiết bị IoT dành riêng cho lĩnh vực Giao thông thông minh (giao-thong).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseIotHistoryPage from '@/features/iot/IotHistoryPage';

export default function TrafficIotHistoryPage(props) {
  return <BaseIotHistoryPage {...props} sectorId="giao-thong" />;
}
