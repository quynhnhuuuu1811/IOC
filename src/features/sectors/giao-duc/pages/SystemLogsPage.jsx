// Trang Nhật ký hệ thống dành riêng cho lĩnh vực Giáo dục (giao-duc).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseSystemLogsPage from '@/features/system-logs/SystemLogsPage';

export default function EducationSystemLogsPage(props) {
  return <BaseSystemLogsPage {...props} sectorId="giao-duc" />;
}
