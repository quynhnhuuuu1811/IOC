// Trang Cây tổ chức dành riêng cho lĩnh vực Bán lẻ (ban-le).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseHierarchyPage from '@/features/org/HierarchyPage';

export default function RetailHierarchyPage(props) {
  return <BaseHierarchyPage {...props} sectorId="ban-le" />;
}
