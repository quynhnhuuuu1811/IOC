// Trang Cây tổ chức dành riêng cho lĩnh vực An ninh đô thị (chinh-quyen).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseHierarchyPage from '@/features/org/HierarchyPage';

export default function UrbanHierarchyPage(props) {
  return <BaseHierarchyPage {...props} sectorId="chinh-quyen" />;
}
