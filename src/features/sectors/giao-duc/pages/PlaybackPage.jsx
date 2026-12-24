// Trang Phát lại dành riêng cho lĩnh vực Giáo dục (giao-duc).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BasePlaybackPage from '@/features/playback/PlaybackPage';

export default function EducationPlaybackPage(props) {
  return <BasePlaybackPage {...props} sectorId="giao-duc" />;
}
