// Trang Sơ đồ mặt bằng dành riêng cho lĩnh vực Nhà máy (nha-may).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseFloorplanPage from '@/features/floorplan/FloorplanPage';

export default function FactoryFloorplanPage(props) {
  return <BaseFloorplanPage {...props} sectorId="nha-may" />;
}
