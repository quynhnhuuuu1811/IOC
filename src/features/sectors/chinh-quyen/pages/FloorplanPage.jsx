// Trang Sơ đồ mặt bằng dành riêng cho lĩnh vực An ninh đô thị (chinh-quyen).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseFloorplanPage from '@/features/floorplan/FloorplanPage';

export default function UrbanFloorplanPage(props) {
  return <BaseFloorplanPage {...props} sectorId="chinh-quyen" />;
}
