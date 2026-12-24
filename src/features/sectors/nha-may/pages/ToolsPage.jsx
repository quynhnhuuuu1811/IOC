// Trang Công Cụ dành riêng cho lĩnh vực Nhà máy (nha-may).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseToolsPage from '@/features/tools/ToolsPage';

export default function FactoryToolsPage(props) {
  return <BaseToolsPage {...props} sectorId="nha-may" />;
}
