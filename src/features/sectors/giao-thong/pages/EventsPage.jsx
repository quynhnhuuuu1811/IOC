// Trang Quản lý sự kiện dành riêng cho lĩnh vực Giao thông thông minh (giao-thong).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseEventsPage from '@/features/events/EventsPage';

export default function TrafficEventsPage(props) {
  return <BaseEventsPage {...props} sectorId="giao-thong" />;
}
