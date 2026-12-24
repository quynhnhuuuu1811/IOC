// Trang Lịch sử thiết bị IoT dành riêng cho lĩnh vực Nhà máy (nha-may).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseIotHistoryPage from '@/features/iot/IotHistoryPage';

export default function FactoryIotHistoryPage(props) {
  return <BaseIotHistoryPage {...props} sectorId="nha-may" />;
}
