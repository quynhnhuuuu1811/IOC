// Trang Công Cụ dành riêng cho lĩnh vực Giáo dục (giao-duc).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseToolsPage from '@/features/tools/ToolsPage';

export default function EducationToolsPage(props) {
  return <BaseToolsPage {...props} sectorId="giao-duc" />;
}
