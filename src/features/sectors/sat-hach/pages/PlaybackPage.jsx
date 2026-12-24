// Trang Phát lại dành riêng cho lĩnh vực Giám sát sát hạch (sat-hach).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BasePlaybackPage from '@/features/playback/PlaybackPage';

export default function ExamPlaybackPage(props) {
  return <BasePlaybackPage {...props} sectorId="sat-hach" />;
}
