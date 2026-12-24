// Trang Thiết kế quy trình dành riêng cho lĩnh vực Nhà máy (nha-may).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseSopDesignerPage from '@/features/sop/SopDesignerPage';

export default function FactorySopDesignerPage(props) {
  return <BaseSopDesignerPage {...props} sectorId="nha-may" />;
}
