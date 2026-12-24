// Trang Quản lý thiết bị IoT dành riêng cho lĩnh vực Y tế (y-te).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseIotDevicesPage from '@/features/iot/IotDevicesPage';

export default function HealthcareIotDevicesPage(props) {
  return <BaseIotDevicesPage {...props} sectorId="y-te" />;
}
