// Trang Trợ giúp dành riêng cho lĩnh vực Nhà máy (nha-may).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseHelpPage from '@/features/help/HelpPage';

export default function FactoryHelpPage(props) {
  return <BaseHelpPage {...props} sectorId="nha-may" />;
}
