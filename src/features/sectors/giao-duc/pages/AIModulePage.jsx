// Trang Dịch vụ AI dành riêng cho lĩnh vực Giáo dục (giao-duc).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseAIModulePage from '@/features/ai-modules/AIModulePage';

export default function EducationAIModulePage(props) {
  return <BaseAIModulePage {...props} sectorId="giao-duc" />;
}
