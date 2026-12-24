// Trang Quản lý camera dành riêng cho lĩnh vực Giám sát sát hạch (sat-hach).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseDevicesPage from '@/features/devices/DevicesPage';

export default function ExamDevicesPage(props) {
  return <BaseDevicesPage {...props} sectorId="sat-hach" />;
}
