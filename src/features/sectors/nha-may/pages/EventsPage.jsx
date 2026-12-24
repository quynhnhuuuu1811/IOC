// Trang Quản lý sự kiện dành riêng cho lĩnh vực Nhà máy (nha-may).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseEventsPage from '@/features/events/EventsPage';

export default function FactoryEventsPage(props) {
  return <BaseEventsPage {...props} sectorId="nha-may" />;
}
