import clsx from 'clsx';
import { HelpCircle, Phone, Mail, MessageCircle, BookOpen, Camera, RotateCcw, Film, ShieldCheck, LifeBuoy, ChevronDown, CheckCircle2 } from 'lucide-react';
import { Card, Tile, T1, T2, T3, BOX, LINE, TONE } from '../ui';

const FAQ = [
  ['Làm sao khi thiết bị báo Mất kết nối?', ['Kiểm tra nguồn điện và cáp mạng nối với thiết bị.', 'Kiểm tra địa chỉ IP của thiết bị có thông trong mạng nội bộ hay không.', 'Kiểm tra cổng kết nối và tài khoản xác thực đã khai báo trên hệ thống.']],
  ['Làm sao để phân bổ thiết bị vào khu vực quản lý?', ['Vào Quản lý thiết bị, bấm Sửa ở thiết bị cần chuyển.', 'Chọn khu vực, phân khu mong muốn rồi bấm Lưu.']],
  ['Dịch vụ phân tích thông minh (AI) không ghi nhận sự kiện?', ['Kiểm tra tính năng AI tương ứng đã bật cho thiết bị đó chưa.', 'Kiểm tra giấy phép (license) của đơn vị còn hiệu lực.', 'Đảm bảo luồng hình ảnh ổn định, không bị sụt khung hình.']],
];
export default function Help() {
  const Li = ({ I, h, s }) => <li className={clsx(BOX, 'flex gap-3 p-3.5')}><I size={18} className={clsx('mt-0.5 shrink-0', TONE.sky.text)} aria-hidden /><div><b className={clsx('text-sm', T1)}>{h}</b><p className={clsx('text-sm', T2)}>{s}</p></div></li>;
  return (
    <div className="space-y-4 pb-16">
      <Card body="flex items-center gap-3 p-4"><Tile icon={HelpCircle} className="!h-11 !w-11" size={22} /><h2 className={clsx('text-lg font-bold', T1)}>Trung tâm trợ giúp và hướng dẫn vận hành</h2></Card>
      <div className="grid gap-4 md:grid-cols-3">{[[Phone, 'sky', 'Hotline kỹ thuật', 'Liên hệ quản trị viên hệ thống', 'Hỗ trợ xử lý sự cố vận hành khẩn cấp 24/7.'], [Mail, 'sky', 'Email hỗ trợ', 'Liên hệ qua email quản trị hệ thống', 'Gửi mô tả lỗi, tài khoản, thời gian phát sinh và ảnh chụp màn hình.'], [MessageCircle, 'sky', 'Kênh hỗ trợ vận hành', 'Nhóm hỗ trợ vận hành hệ thống', 'Theo dõi tiến độ xử lý sự cố và cập nhật phản hồi kỹ thuật.']].map(([I, t, l, h, s]) => <Card key={l}><Tile icon={I} tone={t} /><p className={clsx('mt-3 text-xs font-semibold', T3)}>{l}</p><h3 className={clsx('text-base font-bold', T1)}>{h}</h3><p className={clsx('mt-1 text-sm', T2)}>{s}</p></Card>)}</div>
      <Card title="Checklist gửi yêu cầu hỗ trợ" sub="Chuẩn bị đủ thông tin giúp đội ngũ kỹ thuật kiểm tra và khắc phục nhanh nhất." icon={BookOpen}><ul className="grid gap-3 md:grid-cols-2"><Li I={Camera} h="Kiểm tra thiết bị và kết nối mạng" s="Kiểm tra nguồn, kết nối mạng và thiết bị xử lý biên trước khi báo lỗi mất tín hiệu." /><Li I={RotateCcw} h="Phạm vi và tải lại báo cáo" s="Với trang Báo cáo và Thống kê, chọn đúng phạm vi đơn vị, khu vực và khoảng thời gian rồi bấm Làm mới." /><Li I={Film} h="Thông tin lỗi xem lại" s="Khi gặp sự cố phát lại video, gửi kèm mã thiết bị, thời gian bắt đầu và kết thúc cụ thể." /><Li I={ShieldCheck} h="Phân quyền và phạm vi truy cập" s="Nếu không xem được tính năng hoặc thiết bị, liên hệ quản trị viên để kiểm tra vai trò và phạm vi." /></ul></Card>
      <Card title="Giải đáp thắc mắc thường gặp (FAQ)" sub="Các bước xử lý nhanh cho sự cố phổ biến trong vận hành." icon={LifeBuoy}><div className="space-y-2">{FAQ.map(([q, a]) => <details key={q} className={clsx(BOX, 'group')}><summary className={clsx('flex cursor-pointer list-none items-center gap-2.5 p-3 text-sm font-semibold [&::-webkit-details-marker]:hidden', T1)}><CheckCircle2 size={16} className={TONE.sky.text} aria-hidden />{q}<ChevronDown size={16} className={clsx('ml-auto transition-transform group-open:rotate-180', T3)} aria-hidden /></summary><ol className={clsx('list-decimal space-y-1 border-t py-3 pl-9 pr-3 text-sm', LINE, T2)}>{a.map((x) => <li key={x}>{x}</li>)}</ol></details>)}</div></Card>
    </div>
  );
}
