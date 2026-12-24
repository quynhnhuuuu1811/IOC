// Trang Sơ đồ mặt bằng dành riêng cho lĩnh vực Giao thông thông minh (giao-thong).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseFloorplanPage from '@/features/floorplan/FloorplanPage';

export default function TrafficFloorplanPage(props) {
  return <BaseFloorplanPage {...props} sectorId="giao-thong" />;
}
