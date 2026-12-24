// Trang Quản lý lưu trữ dành riêng cho lĩnh vực Giám sát sát hạch (sat-hach).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseStoragePage from '@/features/storage/StoragePage';

export default function ExamStoragePage(props) {
  return <BaseStoragePage {...props} sectorId="sat-hach" />;
}
