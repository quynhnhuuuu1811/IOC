// Trang Lịch sử thiết bị IoT dành riêng cho lĩnh vực Y tế (y-te).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseIotHistoryPage from '@/features/iot/IotHistoryPage';

export default function HealthcareIotHistoryPage(props) {
  return <BaseIotHistoryPage {...props} sectorId="y-te" />;
}
