// Trang Cây tổ chức dành riêng cho lĩnh vực Nhà máy (nha-may).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseHierarchyPage from '@/features/org/HierarchyPage';

export default function FactoryHierarchyPage(props) {
  return <BaseHierarchyPage {...props} sectorId="nha-may" />;
}
