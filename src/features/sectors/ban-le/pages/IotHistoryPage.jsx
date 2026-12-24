// Trang Lịch sử thiết bị IoT dành riêng cho lĩnh vực Bán lẻ (ban-le).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseIotHistoryPage from '@/features/iot/IotHistoryPage';

export default function RetailIotHistoryPage(props) {
  return <BaseIotHistoryPage {...props} sectorId="ban-le" />;
}
