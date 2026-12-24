// Trang Quản lý sự kiện dành riêng cho lĩnh vực Bán lẻ (ban-le).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseEventsPage from '@/features/events/EventsPage';

export default function RetailEventsPage(props) {
  return <BaseEventsPage {...props} sectorId="ban-le" />;
}
