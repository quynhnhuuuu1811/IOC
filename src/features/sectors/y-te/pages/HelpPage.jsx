// Trang Trợ giúp dành riêng cho lĩnh vực Y tế (y-te).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseHelpPage from '@/features/help/HelpPage';

export default function HealthcareHelpPage(props) {
  return <BaseHelpPage {...props} sectorId="y-te" />;
}
