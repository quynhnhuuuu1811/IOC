// Trang Công Cụ dành riêng cho lĩnh vực An ninh đô thị (chinh-quyen).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseToolsPage from '@/features/tools/ToolsPage';

export default function UrbanToolsPage(props) {
  return <BaseToolsPage {...props} sectorId="chinh-quyen" />;
}
