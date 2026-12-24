// Trang Quản lý thiết bị IoT dành riêng cho lĩnh vực Nhà máy (nha-may).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseIotDevicesPage from '@/features/iot/IotDevicesPage';

export default function FactoryIotDevicesPage(props) {
  return <BaseIotDevicesPage {...props} sectorId="nha-may" />;
}
