// Trang Cây tổ chức dành riêng cho lĩnh vực Y tế (y-te).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseHierarchyPage from '@/features/org/HierarchyPage';

export default function HealthcareHierarchyPage(props) {
  return <BaseHierarchyPage {...props} sectorId="y-te" />;
}
