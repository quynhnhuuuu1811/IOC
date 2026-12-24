// Trang Quản lý camera dành riêng cho lĩnh vực An ninh đô thị (chinh-quyen).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseDevicesPage from '@/features/devices/DevicesPage';

export default function UrbanDevicesPage(props) {
  return <BaseDevicesPage {...props} sectorId="chinh-quyen" />;
}
