// Trang Dịch vụ AI dành riêng cho lĩnh vực Y tế (y-te).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BaseAIModulePage from '@/features/ai-modules/AIModulePage';

export default function HealthcareAIModulePage(props) {
  return <BaseAIModulePage {...props} sectorId="y-te" />;
}
