// Trang Báo cáo dành riêng cho lĩnh vực Giám sát sát hạch (sat-hach).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseReportsPage from '@/features/reports/ReportsPage';

export default function ExamReportsPage(props) {
  return <BaseReportsPage {...props} sectorId="sat-hach" />;
}
