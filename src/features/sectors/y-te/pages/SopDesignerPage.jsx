// Trang Thiết kế quy trình dành riêng cho lĩnh vực Y tế (y-te).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseSopDesignerPage from '@/features/sop/SopDesignerPage';

export default function HealthcareSopDesignerPage(props) {
  return <BaseSopDesignerPage {...props} sectorId="y-te" />;
}
