// Trang Lịch sử thiết bị IoT dành riêng cho lĩnh vực Giáo dục (giao-duc).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseIotHistoryPage from '@/features/iot/IotHistoryPage';

export default function EducationIotHistoryPage(props) {
  return <BaseIotHistoryPage {...props} sectorId="giao-duc" />;
}
