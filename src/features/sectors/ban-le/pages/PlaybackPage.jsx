// Trang Phát lại dành riêng cho lĩnh vực Bán lẻ (ban-le).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BasePlaybackPage from '@/features/playback/PlaybackPage';

export default function RetailPlaybackPage(props) {
  return <BasePlaybackPage {...props} sectorId="ban-le" />;
}
