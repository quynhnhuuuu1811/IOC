// Trang Dịch vụ AI dành riêng cho lĩnh vực Giám sát sát hạch (sat-hach).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseAIModulePage from '@/features/ai-modules/AIModulePage';

export default function ExamAIModulePage(props) {
  return <BaseAIModulePage {...props} sectorId="sat-hach" />;
}
