// Trang Quản lý camera dành riêng cho lĩnh vực Y tế (y-te).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseDevicesPage from '@/features/devices/DevicesPage';

export default function HealthcareDevicesPage(props) {
  return <BaseDevicesPage {...props} sectorId="y-te" />;
}
