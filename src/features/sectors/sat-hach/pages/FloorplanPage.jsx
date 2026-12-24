// Trang Sơ đồ mặt bằng dành riêng cho lĩnh vực Giám sát sát hạch (sat-hach).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseFloorplanPage from '@/features/floorplan/FloorplanPage';

export default function ExamFloorplanPage(props) {
  return <BaseFloorplanPage {...props} sectorId="sat-hach" />;
}
