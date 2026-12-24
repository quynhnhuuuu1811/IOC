// Trang Phát lại dành riêng cho lĩnh vực Giao thông thông minh (giao-thong).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BasePlaybackPage from '@/features/playback/PlaybackPage';

export default function TrafficPlaybackPage(props) {
  return <BasePlaybackPage {...props} sectorId="giao-thong" />;
}
