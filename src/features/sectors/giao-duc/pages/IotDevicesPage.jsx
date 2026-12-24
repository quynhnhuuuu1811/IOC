// Trang Quản lý thiết bị IoT dành riêng cho lĩnh vực Giáo dục (giao-duc).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseIotDevicesPage from '@/features/iot/IotDevicesPage';

export default function EducationIotDevicesPage(props) {
  return <BaseIotDevicesPage {...props} sectorId="giao-duc" />;
}
