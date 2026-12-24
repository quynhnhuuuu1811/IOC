// Trang Cây tổ chức dành riêng cho lĩnh vực Giao thông thông minh (giao-thong).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseHierarchyPage from '@/features/org/HierarchyPage';

export default function TrafficHierarchyPage(props) {
  return <BaseHierarchyPage {...props} sectorId="giao-thong" />;
}
