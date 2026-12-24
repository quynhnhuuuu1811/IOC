// Trang Thiết kế quy trình dành riêng cho lĩnh vực Giáo dục (giao-duc).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseSopDesignerPage from '@/features/sop/SopDesignerPage';

export default function EducationSopDesignerPage(props) {
  return <BaseSopDesignerPage {...props} sectorId="giao-duc" />;
}
