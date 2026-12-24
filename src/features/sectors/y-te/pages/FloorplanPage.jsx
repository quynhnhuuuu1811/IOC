// Trang Sơ đồ mặt bằng dành riêng cho lĩnh vực Y tế (y-te).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseFloorplanPage from '@/features/floorplan/FloorplanPage';

export default function HealthcareFloorplanPage(props) {
  return <BaseFloorplanPage {...props} sectorId="y-te" />;
}
