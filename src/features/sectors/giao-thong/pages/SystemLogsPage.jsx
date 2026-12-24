// Trang Nhật ký hệ thống dành riêng cho lĩnh vực Giao thông thông minh (giao-thong).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseSystemLogsPage from '@/features/system-logs/SystemLogsPage';

export default function TrafficSystemLogsPage(props) {
  return <BaseSystemLogsPage {...props} sectorId="giao-thong" />;
}
