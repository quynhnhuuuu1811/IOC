// Trang Quản Lý Quy Trình Xử Lý Sự Cố dành riêng cho lĩnh vực Y tế (y-te).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseSopPage from '@/features/sop/SopPage';

export default function HealthcareSopPage(props) {
  return <BaseSopPage {...props} sectorId="y-te" />;
}
