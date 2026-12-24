// Trang Quản Trị Hệ Thống dành riêng cho lĩnh vực Y tế (y-te).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseSystemPage from '@/features/system/SystemPage';

export default function HealthcareSystemPage(props) {
  return <BaseSystemPage {...props} sectorId="y-te" />;
}
