// Trang Quản lý sự kiện dành riêng cho lĩnh vực Giáo dục (giao-duc).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseEventsPage from '@/features/events/EventsPage';

export default function EducationEventsPage(props) {
  return <BaseEventsPage {...props} sectorId="giao-duc" />;
}
