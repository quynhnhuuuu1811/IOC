// Trang Quản lý camera dành riêng cho lĩnh vực Giao thông thông minh (giao-thong).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseDevicesPage from '@/features/devices/DevicesPage';

export default function TrafficDevicesPage(props) {
  return <BaseDevicesPage {...props} sectorId="giao-thong" />;
}
