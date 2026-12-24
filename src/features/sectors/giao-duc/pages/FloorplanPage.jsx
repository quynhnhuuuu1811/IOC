// Trang Sơ đồ mặt bằng dành riêng cho lĩnh vực Giáo dục (giao-duc).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseFloorplanPage from '@/features/floorplan/FloorplanPage';

export default function EducationFloorplanPage(props) {
  return <BaseFloorplanPage {...props} sectorId="giao-duc" />;
}
