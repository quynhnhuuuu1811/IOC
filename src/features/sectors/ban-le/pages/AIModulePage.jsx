// Trang Dịch vụ AI dành riêng cho lĩnh vực Bán lẻ (ban-le).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseAIModulePage from '@/features/ai-modules/AIModulePage';

export default function RetailAIModulePage(props) {
  return <BaseAIModulePage {...props} sectorId="ban-le" />;
}
