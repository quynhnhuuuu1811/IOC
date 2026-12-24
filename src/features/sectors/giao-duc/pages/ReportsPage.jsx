// Trang Báo cáo dành riêng cho lĩnh vực Giáo dục (giao-duc).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseReportsPage from '@/features/reports/ReportsPage';

export default function EducationReportsPage(props) {
  return <BaseReportsPage {...props} sectorId="giao-duc" />;
}
