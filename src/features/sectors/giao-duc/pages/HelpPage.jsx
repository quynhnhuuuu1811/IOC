// Trang Trợ giúp dành riêng cho lĩnh vực Giáo dục (giao-duc).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseHelpPage from '@/features/help/HelpPage';

export default function EducationHelpPage(props) {
  return <BaseHelpPage {...props} sectorId="giao-duc" />;
}
