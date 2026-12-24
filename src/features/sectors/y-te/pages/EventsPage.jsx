// Trang Quản lý sự kiện dành riêng cho lĩnh vực Y tế (y-te).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseEventsPage from '@/features/events/EventsPage';

export default function HealthcareEventsPage(props) {
  return <BaseEventsPage {...props} sectorId="y-te" />;
}
