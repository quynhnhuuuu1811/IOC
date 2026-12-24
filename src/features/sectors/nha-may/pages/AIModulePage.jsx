// Trang Dịch vụ AI dành riêng cho lĩnh vực Nhà máy (nha-may).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseAIModulePage from '@/features/ai-modules/AIModulePage';

export default function FactoryAIModulePage(props) {
  return <BaseAIModulePage {...props} sectorId="nha-may" />;
}
