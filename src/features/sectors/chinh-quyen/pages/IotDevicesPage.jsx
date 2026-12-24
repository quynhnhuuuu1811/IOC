// Trang Quản lý thiết bị IoT dành riêng cho lĩnh vực An ninh đô thị (chinh-quyen).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseIotDevicesPage from '@/features/iot/IotDevicesPage';

export default function UrbanIotDevicesPage(props) {
  return <BaseIotDevicesPage {...props} sectorId="chinh-quyen" />;
}
