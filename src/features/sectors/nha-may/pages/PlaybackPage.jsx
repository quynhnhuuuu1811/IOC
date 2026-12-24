// Trang Phát lại dành riêng cho lĩnh vực Nhà máy (nha-may).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BasePlaybackPage from '@/features/playback/PlaybackPage';

export default function FactoryPlaybackPage(props) {
  return <BasePlaybackPage {...props} sectorId="nha-may" />;
}
