// Trang Nhật ký hệ thống dành riêng cho lĩnh vực Nhà máy (nha-may).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseSystemLogsPage from '@/features/system-logs/SystemLogsPage';

export default function FactorySystemLogsPage(props) {
  return <BaseSystemLogsPage {...props} sectorId="nha-may" />;
}
