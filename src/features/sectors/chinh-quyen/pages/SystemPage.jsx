// Trang Quản Trị Hệ Thống dành riêng cho lĩnh vực An ninh đô thị (chinh-quyen).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseSystemPage from '@/features/system/SystemPage';

export default function UrbanSystemPage(props) {
  return <BaseSystemPage {...props} sectorId="chinh-quyen" />;
}
