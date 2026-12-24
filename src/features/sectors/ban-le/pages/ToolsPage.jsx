// Trang Công Cụ dành riêng cho lĩnh vực Bán lẻ (ban-le).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseToolsPage from '@/features/tools/ToolsPage';

export default function RetailToolsPage(props) {
  return <BaseToolsPage {...props} sectorId="ban-le" />;
}
