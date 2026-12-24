// Trang Phát lại dành riêng cho lĩnh vực An ninh đô thị (chinh-quyen).
// Tùy biến trực tiếp tại file này để không ảnh hưởng tới các lĩnh vực khác.
import BasePlaybackPage from '@/features/playback/PlaybackPage';

export default function UrbanPlaybackPage(props) {
  return <BasePlaybackPage {...props} sectorId="chinh-quyen" />;
}
