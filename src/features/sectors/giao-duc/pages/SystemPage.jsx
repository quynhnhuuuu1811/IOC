// Trang Quản Trị Hệ Thống dành riêng cho lĩnh vực Giáo dục (giao-duc).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseSystemPage from '@/features/system/SystemPage';

export default function EducationSystemPage(props) {
  return <BaseSystemPage {...props} sectorId="giao-duc" />;
}
