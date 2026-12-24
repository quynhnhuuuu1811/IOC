// Trang Thiết kế quy trình dành riêng cho lĩnh vực Bán lẻ (ban-le).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseSopDesignerPage from '@/features/sop/SopDesignerPage';

export default function RetailSopDesignerPage(props) {
  return <BaseSopDesignerPage {...props} sectorId="ban-le" />;
}
