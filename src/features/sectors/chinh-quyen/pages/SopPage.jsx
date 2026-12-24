// Trang Quản Lý Quy Trình Xử Lý Sự Cố dành riêng cho lĩnh vực An ninh đô thị (chinh-quyen).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseSopPage from '@/features/sop/SopPage';

export default function UrbanSopPage(props) {
  return <BaseSopPage {...props} sectorId="chinh-quyen" />;
}
