// Trang Báo cáo dành riêng cho lĩnh vực An ninh đô thị (chinh-quyen).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseReportsPage from '@/features/reports/ReportsPage';

export default function UrbanReportsPage(props) {
  return <BaseReportsPage {...props} sectorId="chinh-quyen" />;
}
