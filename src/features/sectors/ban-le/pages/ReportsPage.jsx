// Trang Báo cáo dành riêng cho lĩnh vực Bán lẻ (ban-le).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseReportsPage from '@/features/reports/ReportsPage';

export default function RetailReportsPage(props) {
  return <BaseReportsPage {...props} sectorId="ban-le" />;
}
