// Trang Lịch sử thiết bị IoT dành riêng cho lĩnh vực An ninh đô thị (chinh-quyen).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseIotHistoryPage from '@/features/iot/IotHistoryPage';

export default function UrbanIotHistoryPage(props) {
  return <BaseIotHistoryPage {...props} sectorId="chinh-quyen" />;
}
