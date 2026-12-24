// Trang Nhật ký hệ thống dành riêng cho lĩnh vực Giám sát sát hạch (sat-hach).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseSystemLogsPage from '@/features/system-logs/SystemLogsPage';

export default function ExamSystemLogsPage(props) {
  return <BaseSystemLogsPage {...props} sectorId="sat-hach" />;
}
