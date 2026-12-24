// Trang Trợ giúp dành riêng cho lĩnh vực Bán lẻ (ban-le).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseHelpPage from '@/features/help/HelpPage';

export default function RetailHelpPage(props) {
  return <BaseHelpPage {...props} sectorId="ban-le" />;
}
