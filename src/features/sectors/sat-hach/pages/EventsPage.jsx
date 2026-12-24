// Trang Quản lý sự kiện dành riêng cho lĩnh vực Giám sát sát hạch (sat-hach).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseEventsPage from '@/features/events/EventsPage';

export default function ExamEventsPage(props) {
  return <BaseEventsPage {...props} sectorId="sat-hach" />;
}
