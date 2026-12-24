// Trang Quản Trị Hệ Thống dành riêng cho lĩnh vực Nhà máy (nha-may).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseSystemPage from '@/features/system/SystemPage';

export default function FactorySystemPage(props) {
  return <BaseSystemPage {...props} sectorId="nha-may" />;
}
