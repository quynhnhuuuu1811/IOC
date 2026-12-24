// Trang Nhật ký hệ thống dành riêng cho lĩnh vực Bán lẻ (ban-le).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseSystemLogsPage from '@/features/system-logs/SystemLogsPage';

export default function RetailSystemLogsPage(props) {
  return <BaseSystemLogsPage {...props} sectorId="ban-le" />;
}
