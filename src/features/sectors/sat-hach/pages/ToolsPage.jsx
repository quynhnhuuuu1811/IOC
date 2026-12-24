// Trang Công Cụ dành riêng cho lĩnh vực Giám sát sát hạch (sat-hach).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseToolsPage from '@/features/tools/ToolsPage';

export default function ExamToolsPage(props) {
  return <BaseToolsPage {...props} sectorId="sat-hach" />;
}
