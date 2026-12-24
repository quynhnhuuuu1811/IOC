// Trang Trợ giúp dành riêng cho lĩnh vực Giám sát sát hạch (sat-hach).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseHelpPage from '@/features/help/HelpPage';

export default function ExamHelpPage(props) {
  return <BaseHelpPage {...props} sectorId="sat-hach" />;
}
