// Trang Thiết kế quy trình dành riêng cho lĩnh vực An ninh đô thị (chinh-quyen).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseSopDesignerPage from '@/features/sop/SopDesignerPage';

export default function UrbanSopDesignerPage(props) {
  return <BaseSopDesignerPage {...props} sectorId="chinh-quyen" />;
}
