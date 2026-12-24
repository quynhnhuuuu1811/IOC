// Trang Dịch vụ AI dành riêng cho lĩnh vực An ninh đô thị (chinh-quyen).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseAIModulePage from '@/features/ai-modules/AIModulePage';

export default function UrbanAIModulePage(props) {
  return <BaseAIModulePage {...props} sectorId="chinh-quyen" />;
}
