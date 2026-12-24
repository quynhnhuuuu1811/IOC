// Trang Quản lý sự kiện dành riêng cho lĩnh vực An ninh đô thị (chinh-quyen).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseEventsPage from '@/features/events/EventsPage';

export default function UrbanEventsPage(props) {
  return <BaseEventsPage {...props} sectorId="chinh-quyen" />;
}
