// Trang Quản lý camera dành riêng cho lĩnh vực Bán lẻ (ban-le).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseDevicesPage from '@/features/devices/DevicesPage';

export default function RetailDevicesPage(props) {
  return <BaseDevicesPage {...props} sectorId="ban-le" />;
}
