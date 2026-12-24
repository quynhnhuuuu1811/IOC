// Trang Trợ giúp dành riêng cho lĩnh vực An ninh đô thị (chinh-quyen).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseHelpPage from '@/features/help/HelpPage';

export default function UrbanHelpPage(props) {
  return <BaseHelpPage {...props} sectorId="chinh-quyen" />;
}
