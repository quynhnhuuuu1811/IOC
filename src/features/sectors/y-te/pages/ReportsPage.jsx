// Trang Báo cáo dành riêng cho lĩnh vực Y tế (y-te).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseReportsPage from '@/features/reports/ReportsPage';

export default function HealthcareReportsPage(props) {
  return <BaseReportsPage {...props} sectorId="y-te" />;
}
