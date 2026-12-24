// Trang Dịch vụ AI dành riêng cho lĩnh vực Giao thông thông minh (giao-thong).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseAIModulePage from '@/features/ai-modules/AIModulePage';

export default function TrafficAIModulePage(props) {
  return <BaseAIModulePage {...props} sectorId="giao-thong" />;
}
