// Trang Cây tổ chức dành riêng cho lĩnh vực Giám sát sát hạch (sat-hach).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseHierarchyPage from '@/features/org/HierarchyPage';

export default function ExamHierarchyPage(props) {
  return <BaseHierarchyPage {...props} sectorId="sat-hach" />;
}
