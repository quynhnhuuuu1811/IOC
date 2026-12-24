// Trang Nhật ký hệ thống dành riêng cho lĩnh vực Y tế (y-te).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseSystemLogsPage from '@/features/system-logs/SystemLogsPage';

export default function HealthcareSystemLogsPage(props) {
  return <BaseSystemLogsPage {...props} sectorId="y-te" />;
}
