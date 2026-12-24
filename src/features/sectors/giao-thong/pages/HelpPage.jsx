// Trang Trợ giúp dành riêng cho lĩnh vực Giao thông thông minh (giao-thong).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseHelpPage from '@/features/help/HelpPage';

export default function TrafficHelpPage(props) {
  return <BaseHelpPage {...props} sectorId="giao-thong" />;
}
