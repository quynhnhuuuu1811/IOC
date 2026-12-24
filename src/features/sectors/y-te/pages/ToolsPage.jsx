// Trang Công Cụ dành riêng cho lĩnh vực Y tế (y-te).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseToolsPage from '@/features/tools/ToolsPage';

export default function HealthcareToolsPage(props) {
  return <BaseToolsPage {...props} sectorId="y-te" />;
}
