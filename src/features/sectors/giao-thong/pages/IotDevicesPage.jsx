// Trang Quản lý thiết bị IoT dành riêng cho lĩnh vực Giao thông thông minh (giao-thong).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseIotDevicesPage from '@/features/iot/IotDevicesPage';

export default function TrafficIotDevicesPage(props) {
  return <BaseIotDevicesPage {...props} sectorId="giao-thong" />;
}
