// Trang Quản Trị Hệ Thống dành riêng cho lĩnh vực Giám sát sát hạch (sat-hach).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseSystemPage from '@/features/system/SystemPage';

export default function ExamSystemPage(props) {
  return <BaseSystemPage {...props} sectorId="sat-hach" />;
}
