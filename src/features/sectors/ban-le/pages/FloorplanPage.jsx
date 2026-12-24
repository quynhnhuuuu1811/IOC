// Trang Sơ đồ mặt bằng dành riêng cho lĩnh vực Bán lẻ (ban-le).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseFloorplanPage from '@/features/floorplan/FloorplanPage';

export default function RetailFloorplanPage(props) {
  return <BaseFloorplanPage {...props} sectorId="ban-le" />;
}
