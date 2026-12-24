// Trang Quản Trị Hệ Thống dành riêng cho lĩnh vực Bán lẻ (ban-le).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseSystemPage from '@/features/system/SystemPage';

export default function RetailSystemPage(props) {
  return <BaseSystemPage {...props} sectorId="ban-le" />;
}
