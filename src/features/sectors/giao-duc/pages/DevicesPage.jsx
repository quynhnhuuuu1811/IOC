// Trang Quản lý camera dành riêng cho lĩnh vực Giáo dục (giao-duc).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseDevicesPage from '@/features/devices/DevicesPage';

export default function EducationDevicesPage(props) {
  return <BaseDevicesPage {...props} sectorId="giao-duc" />;
}
