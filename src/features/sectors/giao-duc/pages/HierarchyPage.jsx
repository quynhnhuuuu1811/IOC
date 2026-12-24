// Trang Cây tổ chức dành riêng cho lĩnh vực Giáo dục (giao-duc).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseHierarchyPage from '@/features/org/HierarchyPage';

export default function EducationHierarchyPage(props) {
  return <BaseHierarchyPage {...props} sectorId="giao-duc" />;
}
