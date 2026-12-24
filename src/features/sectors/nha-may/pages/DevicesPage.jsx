// Trang Quản lý camera dành riêng cho lĩnh vực Nhà máy (nha-may).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseDevicesPage from '@/features/devices/DevicesPage';

export default function FactoryDevicesPage(props) {
  return <BaseDevicesPage {...props} sectorId="nha-may" />;
}
