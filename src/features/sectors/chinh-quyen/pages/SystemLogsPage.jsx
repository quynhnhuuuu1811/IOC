// Trang Nhật ký hệ thống dành riêng cho lĩnh vực An ninh đô thị (chinh-quyen).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseSystemLogsPage from '@/features/system-logs/SystemLogsPage';

export default function UrbanSystemLogsPage(props) {
  return <BaseSystemLogsPage {...props} sectorId="chinh-quyen" />;
}
