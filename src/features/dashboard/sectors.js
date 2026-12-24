// Dữ liệu mẫu của trang demo theo lĩnh vực (docs/Yeu_cau_trang_demo_AIOC.docx, mục 4, 5, 7).
// Mọi đơn vị, con số ở đây là giả định. Thời điểm sự kiện tính lùi từ lúc mở trang (`ago`, phút).
import {
  Building2, CalendarX, Car, CarFront, Clock, DoorOpen, Factory, FileWarning, GraduationCap, HardHat, HeartPulse, IdCard, PackageOpen,
  Scale, ShoppingBag, ShoppingCart, TrafficCone, UserCheck, Users, Waves,
} from 'lucide-react';

/** ready: có màn hình · device: có màn hình, chờ nối thiết bị · build: chưa có màn hình */
export const SOLUTION_STATUS = { ready: 'Xem được', device: 'Chờ thiết bị', build: 'Đang phát triển' };

const FACE = '/ai-modules/face?tab=';
const PLATE = '/ai-modules/plate?tab=';
const ai = (code) => `/ai-modules/${code}`;
const s = (name, desc, status, to) => ({ name, desc, status, to });
/** extra: icon · cur/prev để tính tăng giảm · better: 'up' | 'down' · bar: phần trăm cho thanh tiến độ */
const kpi = (label, value, note, extra) => ({ label, value, note, ...extra });

/** Bốn camera chuẩn của một trung tâm sát hạch; `over` ghi đè trạng thái theo thứ tự. */
const exam = (place, over = {}) => [['Cổng vào thi', 'gate'], ['Phòng thi lý thuyết', 'counter'], ['Phòng mô phỏng', 'counter'], ['Sân sa hình', 'yard']]
  .map(([name, scene], i) => [place, name, scene, ...(over[i] ?? [])]);

export const SECTORS = [
  {
    id: 'giao-duc', name: 'Giáo dục', place: 'Trường Demo', intro: 'Điểm danh, đón trẻ, an toàn trong trường', icon: GraduationCap, view: 'plan',
    headline: { value: '96%', label: 'học sinh đã điểm danh' },
    kpis: [kpi('Học sinh có mặt', '1.152', 'Hôm qua 1.160', { of: '1.200', icon: UserCheck, cur: 1152, prev: 1160, better: 'up', bar: 96 }), kpi('Vắng chưa rõ lý do', '9', '39 em khác đã xin phép', { icon: CalendarX, cur: 9, prev: 12, better: 'down' }), kpi('Khách trong trường', '6', '14 lượt từ sáng', { icon: IdCard })],
    solutions: [
      s('Điểm danh FaceID', 'Điểm danh theo lớp, báo vắng cho giáo viên chủ nhiệm', 'ready', `${FACE}attendance`),
      s('Khách và phụ huynh đón trẻ', 'Đối chiếu CCCD và khuôn mặt người đón', 'device', `${FACE}visitors`),
      s('An toàn học đường', 'Đánh nhau, leo trèo, hút thuốc, hung khí', 'ready', ai('fight_detection')),
      s('Giám sát cổng trường', 'Tụ tập đông người, phương tiện dừng đỗ', 'ready', ai('crowd_detection')),
      s('Loa thông báo toàn trường', 'Thông báo theo cụm lớp, báo động khẩn', 'device', '/system?tab=alerts'),
    ],
    places: [
      { id: 'cong', name: 'Cổng trường', x: 2, y: 62, w: 26, h: 34 }, { id: 'san', name: 'Sân trường', x: 31, y: 40, w: 38, h: 56, open: true },
      { id: 'nha-a', name: 'Dãy A', x: 2, y: 4, w: 67, h: 32 }, { id: 'nha-b', name: 'Dãy B', x: 72, y: 4, w: 26, h: 54 }, { id: 'bao-ve', name: 'Nhà để xe', x: 72, y: 62, w: 26, h: 34 },
    ],
    cameras: [['cong', 'Cổng trường', 'gate'], ['san', 'Sân trường', 'yard'], ['nha-a', 'Hành lang dãy A', 'hall'], ['bao-ve', 'Nhà để xe', 'yard', 'offline'], ['nha-b', 'Hành lang dãy B', 'hall'], ['cong', 'Lối đi bộ', 'yard']],
    tasks: [
      { id: 'gd1', title: 'Ô tô dừng đón trẻ sai chỗ', place: 'cong', ago: 6, level: 'medium', owner: '' },
      { id: 'gd2', title: 'Học sinh trèo lan can', place: 'nha-a', ago: 31, level: 'high', owner: 'Giám thị' },
    ],
    scenario: {
      title: 'Người lạ đến đón trẻ', place: 'cong', announce: 'Mời bảo vệ kiểm tra người đón trẻ tại cổng trường.',
      task: 'Người đón trẻ không khớp hồ sơ',
      steps: [['Quét CCCD', 'Người đón quét thẻ tại cổng'], ['Đối chiếu FaceID', 'Khuôn mặt không khớp hồ sơ'], ['Loa gọi bảo vệ', 'Phát tại cổng trường'], ['Giáo viên xác nhận', 'Gọi phụ huynh, giữ trẻ lại'], ['Lưu biên bản', 'Kèm ảnh và thời điểm']],
    },
    week: [14, 6, 9, 21, null], // cảnh báo 7 ngày, theo thứ tự solutions
    hourly: [12, 420, 640, 58, 22, 18, 35, 30, 26, 480, 610, 44],
    hourlyLabel: 'Lượt ra vào cổng',
  },
  {
    id: 'y-te', name: 'Y tế', place: 'Bệnh viện Demo', intro: 'Đón tiếp, an toàn người bệnh, kho thuốc', icon: HeartPulse, view: 'plan',
    headline: { value: '12 phút', label: 'thời gian chờ khám trung vị' },
    kpis: [kpi('Lượt đón tiếp', '342', 'Hôm qua 318 cùng giờ', { icon: Users, cur: 342, prev: 318, better: 'up' }), kpi('Thời gian chờ trung vị', '12 phút', 'Hôm qua 15 phút', { icon: Clock, cur: 12, prev: 15, better: 'down' }), kpi('Người nhà trong khoa', '57', 'Giới hạn 80 người', { icon: DoorOpen, bar: 71 })],
    solutions: [
      s('Đón tiếp bằng CCCD', 'Quét thẻ, điền thông tin, cấp số thứ tự', 'build'),
      s('Người nhà và khu hạn chế', 'Kiểm soát vào khoa hồi sức, phòng mổ', 'ready', ai('zone')),
      s('An toàn người bệnh', 'Té ngã, hành vi tự gây hại', 'ready', ai('fall_detection')),
      s('Quản lý hàng chờ', 'Đếm người, thời gian chờ, gọi loa', 'build'),
      s('An ninh khoa cấp cứu', 'Ẩu đả, hung khí, gọi bảo vệ', 'ready', ai('fight_detection')),
      s('Kho thuốc và môi trường', 'Nhiệt độ, độ ẩm, cảnh báo vượt ngưỡng', 'device', '/iot-devices'),
    ],
    places: [
      { id: 'tiep-don', name: 'Sảnh tiếp đón', x: 2, y: 54, w: 34, h: 42 }, { id: 'kham', name: 'Khu khám', x: 39, y: 62, w: 34, h: 34 }, { id: 'cap-cuu', name: 'Cấp cứu', x: 76, y: 62, w: 22, h: 34 },
      { id: 'hanh-lang', name: 'Hành lang tầng 2', x: 39, y: 40, w: 59, h: 18, open: true }, { id: 'hoi-suc', name: 'Hồi sức', x: 39, y: 4, w: 34, h: 32 }, { id: 'kho', name: 'Kho thuốc', x: 76, y: 4, w: 22, h: 32 }, { id: 'noi-tru', name: 'Khu nội trú', x: 2, y: 4, w: 34, h: 46 },
    ],
    cameras: [['hanh-lang', 'Hành lang tầng 2', 'hall'], ['tiep-don', 'Sảnh tiếp đón', 'counter'], ['cap-cuu', 'Cửa cấp cứu', 'gate'], ['hoi-suc', 'Cửa hồi sức', 'hall'], ['kho', 'Kho thuốc', 'store', 'off'], ['noi-tru', 'Khu nội trú', 'hall']],
    tasks: [
      { id: 'yt1', title: 'Kho thuốc 27,4°C, vượt ngưỡng 25°C', place: 'kho', ago: 9, level: 'high', owner: '' },
      { id: 'yt2', title: 'Khu khám quá 40 người chờ', place: 'kham', ago: 22, level: 'medium', owner: 'Điều phối khu khám' },
    ],
    scenario: {
      title: 'Người bệnh té ngã', place: 'hanh-lang', announce: 'Mời điều dưỡng đến ngay hành lang tầng hai.',
      task: 'Người bệnh té ngã',
      steps: [['Tiếp đón CCCD', 'Quét thẻ, nhận số thứ tự'], ['AI phát hiện té ngã', 'Camera hành lang tầng 2'], ['Loa gọi điều dưỡng', 'Phát tại quầy trực tầng 2'], ['Điều dưỡng có mặt', 'Xử lý theo quy trình SOP'], ['Lưu báo cáo', 'Ghi thời gian phản ứng']],
    },
    week: [null, 17, 5, null, 3, 8], // cảnh báo 7 ngày, theo thứ tự solutions
    hourly: [18, 64, 71, 58, 40, 12, 9, 26, 31, 13, 0, 0], hourlyLabel: 'Lượt đón tiếp',
  },
  {
    id: 'giao-thong', name: 'Giao thông thông minh', place: 'Khu vực Bình Thạnh, TP.HCM', intro: 'Lưu lượng, vi phạm, danh sách theo dõi', icon: TrafficCone, view: 'map', layout: 'traffic',
    headline: { value: '18.420', label: 'lượt xe hôm nay' },
    kpis: [kpi('Lượt xe', '18.420', 'Hôm qua 17.950 cùng giờ', { icon: Car, cur: 18420, prev: 17950 }), kpi('Vi phạm', '63', '51 hồ sơ đủ hình ảnh', { icon: FileWarning, bar: 81 }), kpi('Điểm ùn tắc hoặc ngập', '1', 'Trên 5 điểm giám sát', { icon: Waves, bar: 20 })],
    solutions: [
      s('Nhận diện phương tiện', 'Biển số, thống kê, tìm hành trình', 'ready', `${PLATE}history`),
      s('Vi phạm giao thông', 'Hồ sơ vi phạm kèm hình ảnh', 'ready', `${PLATE}violations`),
      s('Danh sách theo dõi', 'Cảnh báo khi xe trong danh sách xuất hiện', 'ready', `${PLATE}blacklist`),
      s('Lấn chiếm lòng lề đường', 'Phát hiện và nhắc nhở qua loa', 'device', ai('sidewalk_encroachment')),
      s('Ngập úng', 'Mực nước từ camera và cảm biến', 'device', ai('water_level_detection')),
      s('Bãi xe và barie', 'Đọc biển số, mở barie, đối soát ra vào', 'build'),
    ],
    places: [
      { id: 'hang-xanh', name: 'Ngã tư Hàng Xanh', lng: 106.7113, lat: 10.8016 }, { id: 'cau-sg', name: 'Cầu Sài Gòn', lng: 106.727, lat: 10.7989 },
      { id: 'nhc', name: 'Nguyễn Hữu Cảnh', lng: 106.718, lat: 10.7925 }, { id: 'dbp', name: 'Điện Biên Phủ', lng: 106.7035, lat: 10.7955 }, { id: 'bach-dang', name: 'Bạch Đằng', lng: 106.7045, lat: 10.8032 },
    ],
    cameras: [['hang-xanh', 'Ngã tư Hàng Xanh', 'road'], ['cau-sg', 'Cầu Sài Gòn', 'road'], ['nhc', 'Nguyễn Hữu Cảnh', 'road'], ['dbp', 'Điện Biên Phủ', 'road'], ['bach-dang', 'Bạch Đằng', 'road', 'offline'], ['hang-xanh', 'Hàng Xanh, hướng cầu', 'road']],
    tasks: [
      { id: 'gt1', title: 'Ngập 18 cm, xe máy khó qua', place: 'nhc', ago: 12, level: 'high', owner: '' },
      { id: 'gt2', title: 'Xe tải dừng trên làn khẩn cấp', place: 'cau-sg', ago: 27, level: 'medium', owner: 'Tổ tuần tra 2' },
      { id: 'gt3', title: 'Hàng quán lấn lòng đường', place: 'bach-dang', ago: 38, level: 'medium', owner: '' },
    ],
    scenario: {
      title: 'Xe trong danh sách theo dõi', place: 'hang-xanh', announce: 'Tổ tuần tra chú ý, xe trong danh sách theo dõi vừa qua ngã tư Hàng Xanh.',
      task: 'Xe trong danh sách theo dõi xuất hiện',
      steps: [['Camera đọc biển số', 'Ngã tư Hàng Xanh'], ['AI đối chiếu', 'Khớp danh sách theo dõi'], ['Báo tổ tuần tra', 'Phát qua loa trực ban'], ['Trực ban tiếp nhận', 'Tra hành trình của xe'], ['Xuất hồ sơ', 'Kèm ảnh và thời điểm']],
    },
    week: [null, 402, 11, 38, 6, null], // cảnh báo 7 ngày, theo thứ tự solutions
    hourly: [620, 2480, 2910, 1840, 1520, 1390, 1310, 1420, 1650, 2140, 1140, 0], hourlyLabel: 'Lượt xe',
  },
  {
    id: 'nha-may', name: 'Nhà máy', place: 'Nhà máy Demo', intro: 'Chấm công, đồ bảo hộ, khách và nhà thầu', icon: Factory, view: 'plan',
    headline: { value: '96%', label: 'tuân thủ đồ bảo hộ' },
    kpis: [kpi('Nhân sự có mặt', '412', 'Hôm qua 418', { of: '430', icon: UserCheck, cur: 412, prev: 418, better: 'up', bar: 96 }), kpi('Tuân thủ đồ bảo hộ', '96%', 'Mục tiêu 98%', { icon: HardHat, bar: 96 }), kpi('Khách và nhà thầu trong xưởng', '18', '3 người quá giờ đăng ký', { icon: IdCard })],
    solutions: [
      s('Chấm công FaceID', 'Ca làm, đi muộn, bảng công', 'ready', `${FACE}attendance`),
      s('Khách và nhà thầu', 'Quét CCCD, cấp thẻ, theo dõi người còn trong xưởng', 'device', `${FACE}visitors`),
      s('Đồ bảo hộ lao động', 'Thiếu mũ, áo, găng tay', 'ready', ai('ppe')),
      s('Vùng nguy hiểm', 'Vào vùng cấm, đưa tay vào máy', 'device', ai('zone')),
      s('Cháy khói', 'Phát hiện sớm, phát còi, chạy quy trình PCCC', 'device', ai('fire')),
      s('Môi trường và năng lượng', 'Nước thải, bụi, tiếng ồn, điện năng', 'device', '/iot-history'),
      s('Xe ra vào cổng', 'Đọc biển số, đối chiếu xe đăng ký', 'device', `${PLATE}history`),
    ],
    places: [
      { id: 'cong', name: 'Cổng chính', x: 2, y: 66, w: 22, h: 30 }, { id: 'van-phong', name: 'Văn phòng', x: 2, y: 4, w: 22, h: 58 }, { id: 'xuong', name: 'Xưởng sản xuất', x: 27, y: 4, w: 44, h: 62 },
      { id: 'san', name: 'Sân bốc dỡ', x: 27, y: 70, w: 44, h: 26, open: true }, { id: 'kho-a', name: 'Kho A', x: 74, y: 4, w: 24, h: 48 }, { id: 'nuoc', name: 'Trạm xử lý nước', x: 74, y: 56, w: 24, h: 40 },
    ],
    cameras: [['kho-a', 'Kho A', 'store'], ['cong', 'Cổng chính', 'gate'], ['xuong', 'Xưởng sản xuất', 'store'], ['nuoc', 'Trạm xử lý nước', 'yard'], ['van-phong', 'Sảnh văn phòng', 'counter', 'off'], ['san', 'Sân bốc dỡ', 'yard']],
    tasks: [
      { id: 'nm1', title: 'Hai công nhân thiếu mũ bảo hộ', place: 'xuong', ago: 8, level: 'medium', owner: '' },
      { id: 'nm2', title: 'Độ pH nước thải 9,4, vượt ngưỡng 9', place: 'nuoc', ago: 25, level: 'high', owner: 'Tổ môi trường' },
      { id: 'nm3', title: 'Ba khách quá giờ đăng ký', place: 'van-phong', ago: 41, level: 'medium', owner: '' },
    ],
    scenario: {
      title: 'Nhà thầu vào vùng cấm', place: 'kho-a', announce: 'Yêu cầu rời khỏi Kho A ngay. Đây là khu vực cấm.',
      task: 'Xâm nhập vùng cấm',
      steps: [['Quét CCCD tại cổng', 'Nhà thầu nhận thẻ khách'], ['AI phát hiện', 'Có người trong Kho A'], ['Loa cảnh báo', 'Phát tại Kho A'], ['Bảo vệ xử lý', 'Theo quy trình SOP'], ['Lập báo cáo', 'Biên bản tự động']],
    },
    week: [12, 7, 34, 19, 2, 9, 5], // cảnh báo 7 ngày, theo thứ tự solutions
    hourly: [186, 171, 24, 18, 15, 62, 58, 21, 17, 96, 141, 12], hourlyLabel: 'Lượt qua cổng',
  },
  {
    id: 'chinh-quyen', name: 'An ninh đô thị', place: 'Phường Demo, TP.HCM', intro: 'Trật tự đô thị, đám đông, loa phường', icon: Building2, view: 'map', layout: 'urban',
    headline: { value: '138', label: 'lượt tiếp dân hôm nay' },
    kpis: [kpi('Lượt tiếp dân', '138', 'Hôm qua 126 cùng giờ', { icon: Users, cur: 138, prev: 126, better: 'up' }), kpi('Thời gian chờ trung vị', '9 phút', 'Hôm qua 11 phút', { icon: Clock, cur: 9, prev: 11, better: 'down' }), kpi('Vụ việc trật tự đô thị', '7', '5 vụ đã xử lý', { icon: Scale, bar: 71 })],
    solutions: [
      s('Tiếp dân bằng CCCD', 'Quét thẻ, chọn thủ tục, phân quầy', 'build'),
      s('An ninh trật tự', 'Tụ tập, ẩu đả, hung khí', 'ready', ai('crowd_detection')),
      s('Trật tự đô thị', 'Lấn chiếm vỉa hè, vứt rác', 'ready', ai('sidewalk_encroachment')),
      s('Loa phường', 'Phát theo khu, hẹn giờ, nói trực tiếp', 'device', '/system?tab=alerts'),
      s('Phân tích hội thoại tiếp dân', 'Chuyển giọng nói thành văn bản', 'ready', ai('speech_to_text')),
    ],
    places: [
      { id: 'ubnd', name: 'Trụ sở phường', lng: 106.6995, lat: 10.7782 }, { id: 'cho', name: 'Khu chợ', lng: 106.698, lat: 10.7725 },
      { id: 'cong-vien', name: 'Công viên', lng: 106.6925, lat: 10.7765 }, { id: 'pho-di-bo', name: 'Phố đi bộ', lng: 106.7038, lat: 10.7742 },
    ],
    cameras: [['cho', 'Khu chợ', 'road'], ['ubnd', 'Quầy tiếp dân', 'counter'], ['cong-vien', 'Công viên', 'yard'], ['pho-di-bo', 'Phố đi bộ', 'yard'], ['ubnd', 'Cổng trụ sở', 'gate'], ['cho', 'Lối vào chợ', 'yard'], ['pho-di-bo', 'Ngã tư phố đi bộ', 'road'], ['cong-vien', 'Cổng công viên', 'gate', 'offline']],
    tasks: [
      { id: 'cq1', topic: 'violations', title: 'Đổ rác sai nơi quy định', place: 'cong-vien', ago: 15, level: 'medium', owner: '' },
      { id: 'cq2', topic: 'crowds', title: 'Tụ tập trên 50 người', place: 'pho-di-bo', ago: 34, level: 'high', owner: 'Công an phường' },
    ],
    scenario: {
      title: 'Lấn chiếm vỉa hè', place: 'cho', topic: 'violations', announce: 'Đề nghị các hộ kinh doanh khu chợ không để hàng hoá lấn chiếm vỉa hè.',
      task: 'Hàng hoá lấn chiếm vỉa hè',
      steps: [['Camera ghi nhận', 'Vỉa hè khu chợ'], ['AI phát hiện lấn chiếm', 'Quá thời gian cho phép'], ['Loa phường nhắc nhở', 'Phát tại khu chợ'], ['Tạo vụ việc', 'Giao đội trật tự đô thị'], ['Đóng vụ việc', 'Kèm ảnh trước và sau']],
    },
    week: [null, 8, 41, null, null], // cảnh báo 7 ngày, theo thứ tự solutions
    hourly: [4, 26, 31, 24, 9, 3, 14, 17, 8, 2, 0, 0], hourlyLabel: 'Lượt tiếp dân',
  },
  {
    id: 'ban-le', name: 'Bán lẻ', place: 'Siêu thị Demo', intro: 'Lưu lượng khách, hàng chờ, kệ hàng', icon: ShoppingBag, view: 'plan',
    headline: { value: '642', label: 'khách vào cửa hàng hôm nay' },
    kpis: [kpi('Khách vào cửa hàng', '642', 'Hôm qua 601 cùng giờ', { icon: ShoppingCart, cur: 642, prev: 601, better: 'up' }), kpi('Thời gian chờ thu ngân', '3 phút', 'Mục tiêu dưới 5 phút', { icon: Clock, bar: 60 }), kpi('Kệ trống', '4', 'Trên 120 kệ', { icon: PackageOpen })],
    solutions: [
      s('Lưu lượng khách', 'Khách vào ra, khung giờ đông', 'ready', ai('footfall')),
      s('Hàng chờ quầy thu ngân', 'Báo mở thêm quầy khi chờ lâu', 'build'),
      s('Kệ hàng và trưng bày', 'Kệ trống, sai trưng bày', 'build'),
      s('An ninh cửa hàng', 'Đe doạ tại quầy, thất thoát', 'build'),
    ],
    places: [
      { id: 'cua', name: 'Cửa vào', x: 2, y: 66, w: 24, h: 30 }, { id: 'thu-ngan', name: 'Quầy thu ngân', x: 29, y: 70, w: 42, h: 26 }, { id: 'tuoi', name: 'Hàng tươi sống', x: 2, y: 4, w: 24, h: 58 },
      { id: 'ke', name: 'Khu kệ hàng', x: 29, y: 4, w: 42, h: 62, open: true }, { id: 'kho', name: 'Kho hàng', x: 74, y: 4, w: 24, h: 92 },
    ],
    cameras: [['thu-ngan', 'Quầy thu ngân', 'counter'], ['cua', 'Cửa vào', 'gate'], ['ke', 'Khu kệ hàng', 'store'], ['kho', 'Kho hàng', 'store', 'offline'], ['tuoi', 'Hàng tươi sống', 'counter'], ['thu-ngan', 'Lối ra quầy', 'gate']],
    tasks: [
      { id: 'bl1', title: 'Kệ nước giải khát trống 3 ô', place: 'ke', ago: 11, level: 'medium', owner: '' },
    ],
    scenario: {
      title: 'Hàng chờ vượt ngưỡng', place: 'thu-ngan', announce: 'Mời nhân viên thu ngân mở thêm quầy số ba.',
      task: 'Hơn 8 khách chờ mỗi quầy',
      steps: [['Camera đếm khách', 'Khu quầy thu ngân'], ['AI báo hàng chờ dài', 'Chờ hơn 5 phút'], ['Loa gọi nhân viên', 'Phát tại khu nội bộ'], ['Mở thêm quầy', 'Trưởng ca xác nhận'], ['Ghi nhận kết quả', 'So thời gian chờ trước và sau']],
    },
    week: [13, null, null, null], // cảnh báo 7 ngày, theo thứ tự solutions
    hourly: [0, 22, 48, 61, 74, 52, 40, 45, 68, 97, 88, 47], hourlyLabel: 'Khách vào cửa hàng',
  },
  {
    id: 'sat-hach', name: 'Giám sát sát hạch', place: 'Trung tâm sát hạch lái xe', intro: 'Trung tâm thi, camera, đối chiếu thí sinh', icon: CarFront, view: 'map', layout: 'exam',
    // Menu trái khi xem lĩnh vực này: chỉ các dịch vụ AI trên, bỏ mục thiết bị IoT và Quy trình SOP
    menu: { ai: ['FACE', 'PLATE', 'ZONE', 'FIRE'], hide: ['/iot-devices', '/iot-history', '/org/sop'] },
    kpis: [kpi('Thí sinh qua cổng', '486', 'Hôm qua 462', { icon: Users, cur: 486, prev: 462, better: 'up' })],
    solutions: [
      s('Chống thi hộ', 'Đối chiếu khuôn mặt thí sinh với hồ sơ tại cổng, phòng thi và trên xe', 'ready', `${FACE}attendance`),
      s('Đúng xe sát hạch', 'Đọc biển số xe vào ra sân, cảnh báo xe ngoài danh sách hoặc ngoài giờ thi', 'ready', `${PLATE}history`),
      s('Không ai can thiệp bài thi', 'Người vào sân sa hình khi đang thi, người lạ vào phòng thi, phòng máy chủ', 'ready', ai('zone')),
      s('An toàn cháy nổ', 'Cảnh báo sớm cháy khói tại phòng máy chủ, nhà xe, kho xăng dầu', 'device', ai('fire')),
      s('Loa gọi thí sinh', 'Gọi theo phòng, theo sân', 'device', '/system?tab=alerts'),
    ],
    regions: [{ id: 'tt', name: 'Khu vực Trung tâm' }, { id: 'kv1', name: 'Khu vực I' }, { id: 'kv2', name: 'Khu vực II' }],
    places: [
      { id: 'thu-duc', region: 'tt', name: 'Trung tâm Thủ Đức', short: 'Thủ Đức', address: 'Thủ Đức, TP.HCM', lng: 106.7537, lat: 10.8494 }, { id: 'cu-chi', region: 'tt', name: 'Trung tâm Củ Chi', short: 'Củ Chi', address: 'Củ Chi, TP.HCM', lng: 106.4933, lat: 10.9734 },
      { id: 'binh-chanh', region: 'tt', name: 'Trung tâm Bình Chánh', short: 'Bình Chánh', address: 'Bình Chánh, TP.HCM', lng: 106.5939, lat: 10.6873 }, { id: 'nha-be', region: 'tt', name: 'Trung tâm Nhà Bè', short: 'Nhà Bè', address: 'Nhà Bè, TP.HCM', lng: 106.735, lat: 10.68 }, { id: 'hoc-mon', region: 'tt', name: 'Trung tâm Hóc Môn', short: 'Hóc Môn', address: 'Hóc Môn, TP.HCM', lng: 106.5923, lat: 10.8864 },
      { id: 'thu-dau-mot', region: 'kv1', name: 'Trung tâm Thủ Dầu Một', short: 'Thủ Dầu Một', address: 'Thủ Dầu Một, TP.HCM', lng: 106.651, lat: 10.987 },
      { id: 'ben-cat', region: 'kv1', name: 'Trung tâm Bến Cát', short: 'Bến Cát', address: 'Bến Cát, TP.HCM', lng: 106.592, lat: 11.153 },
      { id: 'tan-uyen', region: 'kv1', name: 'Trung tâm Tân Uyên', short: 'Tân Uyên', address: 'Tân Uyên, TP.HCM', lng: 106.766, lat: 11.066 },
      { id: 'dau-tieng', region: 'kv1', name: 'Trung tâm Dầu Tiếng', short: 'Dầu Tiếng', address: 'Dầu Tiếng, TP.HCM', lng: 106.365, lat: 11.284 },
      { id: 'vung-tau', region: 'kv2', name: 'Trung tâm Vũng Tàu', short: 'Vũng Tàu', address: 'Vũng Tàu, TP.HCM', lng: 107.112, lat: 10.385 },
      { id: 'chau-duc', region: 'kv2', name: 'Trung tâm Châu Đức', short: 'Châu Đức', address: 'Châu Đức, TP.HCM', lng: 107.246, lat: 10.648 },
      { id: 'xuyen-moc', region: 'kv2', name: 'Trung tâm Xuyên Mộc', short: 'Xuyên Mộc', address: 'Xuyên Mộc, TP.HCM', lng: 107.402, lat: 10.535 },
    ],
    // [nơi đặt, tên, hình, trạng thái, số phút kể từ khi đổi trạng thái]
    cameras: [
      ...exam('thu-duc'), ...exam('cu-chi'), ...exam('binh-chanh', { 2: ['off', 95] }),
      ...exam('nha-be', { 0: ['off', 1500], 1: ['off', 1500], 2: ['off', 1500], 3: ['off', 1500] }),
      ...exam('hoc-mon', { 0: ['offline', 13000], 1: ['offline', 13000], 2: ['offline', 13000], 3: ['offline', 13000] }),
      ...exam('thu-dau-mot'), ...exam('ben-cat', { 1: ['off', 4300] }), ...exam('tan-uyen'),
      ...exam('dau-tieng', { 0: ['off', 8600], 1: ['off', 8600], 2: ['off', 8600], 3: ['off', 8600] }),
      ...exam('vung-tau'), ...exam('chau-duc', { 3: ['off', 310] }), ...exam('xuyen-moc'),
    ],
    tasks: [
      { id: 'sh1', title: 'Mất kết nối toàn bộ camera', place: 'hoc-mon', ago: 48, level: 'high', owner: 'Tổ kỹ thuật' },
      { id: 'sh2', title: 'Người lạ đứng trong sân sa hình', place: 'cu-chi', ago: 7, level: 'high', owner: '' },
      { id: 'sh3', title: 'Camera phòng mô phỏng mất hình', place: 'binh-chanh', ago: 95, level: 'medium', owner: '' },
    ],
    scenario: {
      title: 'Thí sinh không khớp hồ sơ', place: 'thu-duc', announce: 'Mời giám thị đến cổng vào thi để kiểm tra hồ sơ thí sinh.',
      task: 'Khuôn mặt không khớp hồ sơ dự thi',
      steps: [['Quét CCCD', 'Thí sinh đến cổng vào thi'], ['Đối chiếu FaceID', 'Khuôn mặt không khớp hồ sơ'], ['Loa gọi giám thị', 'Phát tại cổng vào thi'], ['Hội đồng xác nhận', 'Kiểm tra giấy tờ gốc'], ['Lập biên bản', 'Kèm ảnh và thời điểm']],
    },
    week: [9, 6, 14, 1, null], // cảnh báo 7 ngày, theo thứ tự solutions
    hourly: [12, 148, 96, 34, 18, 9, 22, 88, 41, 14, 4, 0], hourlyLabel: 'Thí sinh qua cổng',
  },
];

export const HOURS = ['06', '07', '08', '09', '10', '11', '12', '13', '14', '15', '16', '17'].map((h) => `${h}:00`);
export const INTEGRATIONS = [
  ['Camera AI', `${SECTORS.reduce((n, x) => n + x.cameras.length, 0)} camera mẫu`], ['FaceID', 'Khuôn mặt mẫu'], ['Đầu đọc CCCD', 'Thẻ mẫu'], ['Loa thông báo', 'Phát qua loa máy tính'], ['Cảm biến IoT', 'Giá trị mẫu'],
];
export const findSector = (id) => SECTORS.find((x) => x.id === id) ?? null;
export const placeName = (sector, id) => sector.places.find((p) => p.id === id)?.name ?? '';
export const cameraOf = (sector, [place, name, scene], i) => ({ key: `${sector.id}-${i}`, code: `CAM-${String(SECTORS.indexOf(sector) * 10 + i + 1).padStart(3, '0')}`, place, name, scene, sector });
export const camerasOf = (sector) => sector.cameras.map((c, i) => cameraOf(sector, c, i));

const sum = (a) => a.reduce((x, y) => x + (y ?? 0), 0);
/** Chia số nguyên `total` theo trọng số, tổng luôn khớp. */
export function spread(total, weights) {
  const w = sum(weights) || 1;
  const raw = weights.map((x) => (total * x) / w);
  const out = raw.map(Math.floor);
  const order = raw.map((x, i) => [x - out[i], i]).sort((a, b) => b[0] - a[0]);
  order.slice(0, total - sum(out)).forEach(([, i]) => { out[i] += 1; });
  return out;
}
const SHIFT = [0.9, 1.06, 0.97, 1.12, 0.88, 1.1, 0.94, 1.08, 0.86, 1.05, 0.96, 1.02];
/** Đường "hôm qua" của số liệu theo giờ, khớp tổng với chỉ số so sánh (nếu có). */
export function hourlyCompare(sector) {
  const base = sector.hourly.map((v, i) => v * SHIFT[i]);
  const prev = spread(Math.round(sector.kpis[0].prev && sector.kpis[0].cur === sum(sector.hourly) ? sector.kpis[0].prev : sum(base)), base);
  return HOURS.map((h, i) => ({ h, today: sector.hourly[i], prev: prev[i] }));
}
const DAY = [15, 13, 14, 16, 15, 12, 15];
/** Cảnh báo 7 ngày gần nhất của nhóm lĩnh vực: tổng và số còn mở. */
export function alertsByDay(sectors) {
  const totals = sectors.map((x) => spread(sum(x.week), DAY));
  return DAY.map((_, i) => {
    const d = new Date(Date.now() - (6 - i) * 864e5);
    const total = sum(totals.map((t) => t[i]));
    const open = Math.round(total * [0.03, 0.05, 0.04, 0.08, 0.07, 0.12, 0.22][i]);
    return { day: i === 6 ? 'Hôm nay' : `${d.getDate()}/${d.getMonth() + 1}`, open, closed: total - open, total };
  });
}
/** Cảnh báo hôm nay theo giờ, so với hôm qua. */
export function alertsByHour(sectors) {
  const day = sectors.map((x) => spread(sum(x.week), DAY));
  const today = sectors.map((x, k) => spread(day[k][6], x.hourly.map((v) => Math.sqrt(v))));
  const prev = sectors.map((x, k) => spread(day[k][5], x.hourly.map((v, i) => Math.sqrt(v) * SHIFT[i])));
  return HOURS.map((h, i) => ({ h, today: sum(today.map((t) => t[i])), prev: sum(prev.map((t) => t[i])) }));
}

const STAGE = {
  hall: '<path d="M0 0H640V360H0z" fill="#59616b"/><path d="M0 360 230 190H410L640 360z" fill="#7b838c"/><path d="M230 70H410V190H230z" fill="#444b54"/><path d="M0 0 230 70V190L0 360z" fill="#666e78"/><path d="M640 0 410 70V190L640 360z" fill="#6d757f"/><path d="M60 100l70 14v148l-70 48zM170 122l34 7v82l-34 26zM580 100l-70 14v148l70 48z" fill="#4b525b"/><path d="M285 100h70v90h-70z" fill="#a9b0b7"/>',
  gate: '<path d="M0 0H640V150H0z" fill="#8d959d"/><path d="M0 150H640V360H0z" fill="#666d75"/><path d="M0 90H170V230H0zM470 90H640V230H470z" fill="#4f565f"/><path d="M170 70h22v170h-22zM448 70h22v170h-22z" fill="#3c424a"/><path d="M190 196h262v9H190z" fill="#c9ced3"/><path d="M500 120h60v50h-60z" fill="#9aa2aa"/><path d="M150 360 250 205H390L490 360z" fill="#747b83"/>',
  yard: '<path d="M0 0H640V130H0z" fill="#98a0a8"/><path d="M0 130H640V360H0z" fill="#747c84"/><path d="M0 60H260V170H0z" fill="#565d66"/><path d="M430 85H640V175H430z" fill="#5f666f"/><path d="M20 85h34v26H20zM75 85h34v26H75zM130 85h34v26h-34zM185 85h34v26h-34z" fill="#8c949c"/><path d="M0 330 300 180 640 300" fill="none" stroke="#8b939b" stroke-width="5"/>',
  store: '<path d="M0 0H640V360H0z" fill="#4e555e"/><path d="M0 360 240 170H400L640 360z" fill="#7a828a"/><path d="M0 30 225 95V185L0 330zM640 30 415 95V185L640 330z" fill="#646c75"/><path d="M0 120 225 124M0 215 225 154M640 120 415 124M640 215 415 154" stroke="#3b4149" stroke-width="7"/><path d="M30 70l50 12v38H30zM110 92l45 10v22h-45zM590 70l-50 12v38h50zM500 96l-45 8v20h45zM30 150l60-3v42l-60 14z" fill="#8f979f"/>',
  counter: '<path d="M0 0H640V210H0z" fill="#6a727b"/><path d="M0 210H640V360H0z" fill="#858d95"/><path d="M60 170H580V240H60z" fill="#474e57"/><path d="M60 160H580V174H60z" fill="#a4abb2"/><path d="M120 125h52v36h-52zM295 125h52v36h-52zM470 125h52v36h-52z" fill="#343a42"/><path d="M100 40H540V80H100z" fill="#555c65"/>',
  road: '<path d="M0 0H640V120H0z" fill="#9aa2aa"/><path d="M0 60H150V130H0zM170 80H260V130H170zM430 50H640V130H430z" fill="#6b737c"/><path d="M0 120H640V360H0z" fill="#767e86"/><path d="M90 360 280 120H360L550 360z" fill="#535a63"/><path d="M320 130V165M320 190V235M320 265V350" stroke="#c3c8cd" stroke-width="6"/><path d="M362 200h62l12 44h-80zM232 150h36l-4 24h-42z" fill="#a5acb3"/><path d="M356 244h80v12h-80z" fill="#343a42"/>',
};
const PERSON = '<g fill="#2b3037"><circle cx="330" cy="196" r="13"/><path d="M314 213h32l6 50h-10l-3 45h-9l-4-40-5 40h-9l-2-45h-9z"/></g>';

/** Module AI đang triển khai cho khối sát hạch: [mã, tên, mô tả, đường dẫn, bật sẵn] */
export const EXAM_MODULES = [
  ['face', 'Nhận diện khuôn mặt', 'Chống thi hộ: đối chiếu thí sinh với ảnh hồ sơ và CCCD', ai('face'), true],
  ['plate', 'Hệ thống giám sát phương tiện', 'Đúng xe sát hạch: đọc biển số, cảnh báo xe lạ trong sân', ai('plate'), true],
  ['zone', 'Giám sát vùng cấm', 'Người vào sân sa hình, phòng thi, phòng máy chủ khi đang thi', ai('zone'), true],
  ['fire', 'Cảnh báo cháy khói', 'Cháy khói tại phòng máy chủ, nhà xe, kho xăng dầu', ai('fire'), true],
];

/** Hình minh hoạ khung camera (chưa có luồng video thật). `alert`: vẽ khung phát hiện. */
export function cameraScene(scene, alert) {
  const box = scene === 'road' ? [344, 188, 104, 76] : [298, 172, 66, 144];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360">${STAGE[scene] ?? STAGE.yard}${alert && scene !== 'road' ? PERSON : ''}${alert ? `<rect x="${box[0]}" y="${box[1]}" width="${box[2]}" height="${box[3]}" fill="none" stroke="#ef4444" stroke-width="5"/>` : ''}</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
