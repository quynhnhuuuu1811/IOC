// Trang Báo cáo dành riêng cho lĩnh vực Nhà máy (nha-may).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseReportsPage from '@/features/reports/ReportsPage';

export default function FactoryReportsPage(props) {
  return <BaseReportsPage {...props} sectorId="nha-may" />;
}
