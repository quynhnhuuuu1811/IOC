// Trang Quản lý thiết bị IoT dành riêng cho lĩnh vực Bán lẻ (ban-le).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseIotDevicesPage from '@/features/iot/IotDevicesPage';

export default function RetailIotDevicesPage(props) {
  return <BaseIotDevicesPage {...props} sectorId="ban-le" />;
}
