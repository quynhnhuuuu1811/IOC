import { useState } from 'react';
import clsx from 'clsx';
import {
  LifeBuoy, Phone, Mail, MessageCircle, Copy, Check, ClipboardList, Wifi, BarChart3, PlayCircle,
  ShieldCheck, HelpCircle, ChevronDown, ChevronUp, CircleHelp,
} from 'lucide-react';
import { useApi, listOf } from '@/lib/api';
import { useAuth } from '@/lib/auth';

// Văn bản lấy từ locales-vi-admin (khóa helpPage.*) của bản gốc.
const GUIDES = [
  { icon: Wifi, title: 'Kiểm tra thiết bị & kết nối mạng', desc: 'Kiểm tra trạng thái nguồn, kết nối mạng và thiết bị xử lý biên trước khi gửi báo lỗi mất tín hiệu.' },
  { icon: BarChart3, title: 'Phạm vi & Tải lại báo cáo', desc: 'Với các trang Báo cáo & Thống kê, hãy chọn đúng phạm vi đơn vị/khu vực và khoảng thời gian rồi bấm Làm mới.' },
  { icon: PlayCircle, title: 'Thông tin lỗi xem lại (Playback)', desc: 'Khi gặp sự cố phát lại video, vui lòng gửi kèm mã thiết bị, thời gian bắt đầu và kết thúc cụ thể.' },
  { icon: ShieldCheck, title: 'Phân quyền & Phạm vi truy cập', desc: 'Nếu không xem được tính năng hoặc thiết bị, hãy liên hệ Quản trị viên để kiểm tra vai trò và phạm vi phân quyền.' },
];

const FAQS = [
  { q: 'Làm sao khi thiết bị báo Mất kết nối?', a: '1. Kiểm tra nguồn điện và cáp mạng kết nối với thiết bị.\n2. Kiểm tra địa chỉ IP thiết bị có kết nối thông suốt trong mạng nội bộ hay không.\n3. Kiểm tra thông tin cổng kết nối và tài khoản xác thực đã khai báo trên hệ thống.' },
  { q: 'Làm sao để phân bổ thiết bị vào khu vực quản lý?', a: 'Vào mục Quản lý thiết bị hoặc Sơ đồ tổ chức -> Chọn khu vực/phân vùng mong muốn -> Chọn danh sách thiết bị cần gán và bấm Lưu thay đổi.' },
  { q: 'Dịch vụ phân tích thông minh (AI) không ghi nhận sự kiện?', a: '1. Kiểm tra tính năng AI tương ứng đã được bật cho thiết bị đó chưa.\n2. Kiểm tra giấy phép (License) của đơn vị còn hiệu lực sử dụng.\n3. Đảm bảo chất lượng luồng hình ảnh ổn định và không bị sụt khung hình.' },
];

const CHANNEL_TYPES = { zalo: 'Zalo', telegram: 'Telegram', phone: 'Điện thoại', email: 'Email', portal: 'Cổng web', ticket: 'Hệ thống Ticket', other: 'Khác' };

function channelHref(type, value) {
  const v = String(value || '').trim();
  if (!v) return null;
  if (/^https?:\/\//i.test(v)) return v;
  if (type === 'email' || (!type && v.includes('@') && !v.includes(' '))) return `mailto:${v}`;
  if (type === 'phone') { const n = v.replace(/[^+\d]/g, ''); return n ? `tel:${n}` : null; }
  if (type === 'telegram') { const n = v.replace(/^@/, ''); if (n && !n.includes(' ')) return `https://t.me/${n}`; }
  if (type === 'zalo' && /^[\d+\s()-]{7,}$/.test(v)) return `https://zalo.me/${v.replace(/\D/g, '')}`;
  return null;
}

export default function HelpPage() {
  const { organizationId } = useAuth();
  const branding = listOf(useApi('/organization-branding', { organization_ids: organizationId }, { enabled: !!organizationId }).data)[0] ?? {};
  const [copied, setCopied] = useState(null);
  const [open, setOpen] = useState(null);

  const hotline = branding.support_hotline?.trim() || 'Liên hệ Quản trị viên Hệ thống';
  const email = branding.support_email?.trim() || 'Liên hệ qua Email Quản trị Hệ thống';
  const phoneDigits = hotline.replace(/[^+\d]/g, '');
  const channels = (Array.isArray(branding.support_channels) ? branding.support_channels : [])
    .filter((c) => c && String(c.value || c.label || '').trim())
    .map((c, i) => {
      const type = String(c.type || 'other').toLowerCase();
      return { id: `ch-${i}`, type, typeLabel: CHANNEL_TYPES[type] ?? 'Khác', label: c.label?.trim() || CHANNEL_TYPES[type] || 'Khác', value: String(c.value || '').trim(), note: c.note?.trim(), href: channelHref(type, c.value) };
    });

  const copy = (id, text) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopied(id);
    setTimeout(() => setCopied((c) => (c === id ? null : c)), 2000);
  };

  const cards = [
    { id: 'hotline', icon: Phone, tone: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400', title: 'Hotline Kỹ thuật', value: hotline, href: phoneDigits.length >= 6 ? `tel:${phoneDigits}` : null, desc: 'Hỗ trợ xử lý sự cố vận hành hệ thống khẩn cấp 24/7.', copyTitle: 'Sao chép số hotline' },
    { id: 'email', icon: Mail, tone: 'bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-400', title: 'Email Hỗ trợ', value: email, href: email.includes('@') ? `mailto:${email}` : null, desc: 'Gửi mô tả lỗi, tài khoản, thời gian phát sinh và ảnh chụp màn hình.', copyTitle: 'Sao chép email' },
    { id: 'channel', icon: MessageCircle, tone: 'bg-purple-50 text-purple-700 dark:bg-purple-950/50 dark:text-purple-400', title: 'Kênh Hỗ trợ Vận hành', value: channels.length ? '' : 'Nhóm Hỗ trợ Vận hành Hệ thống', channels, desc: 'Theo dõi tiến độ xử lý sự cố và cập nhật phản hồi kỹ thuật.' },
  ];

  return (
    <div className="grid grid-cols-12 gap-4">
      <div className="card col-span-12 flex items-center gap-3 p-4">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-400"><LifeBuoy className="h-5 w-5" /></div>
        <div>
          <h1 className="text-lg font-bold text-ink">Trung tâm Trợ giúp & Hướng dẫn Vận hành</h1>
          <p className="text-xs text-ink-soft">Thông tin liên hệ kỹ thuật, kênh hỗ trợ khẩn cấp và hướng dẫn xử lý sự cố hệ thống.</p>
        </div>
      </div>

      {cards.map((c) => (
        <div key={c.id} className="card col-span-12 flex flex-col gap-3 p-4 transition-colors hover:border-brand md:col-span-4">
          <div className="flex items-start justify-between gap-3">
            <div className={clsx('flex h-9 w-9 items-center justify-center rounded-lg', c.tone)}><c.icon className="h-[18px] w-[18px]" /></div>
            {c.href && (
              <button type="button" onClick={() => copy(c.id, c.value)} title={c.copyTitle} className="inline-flex h-7 items-center gap-1 rounded-md px-2 text-2xs text-ink-soft hover:bg-bg-muted">
                {copied === c.id ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                {copied === c.id ? 'Đã sao chép!' : 'Sao chép'}
              </button>
            )}
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-xs font-bold uppercase tracking-wide text-ink-soft">{c.title}</span>
            {c.channels?.length ? (
              <div className="mt-1 flex flex-col gap-2">
                {c.channels.map((ch) => (
                  <div key={ch.id} className="flex items-center justify-between gap-2 rounded-lg border border-line bg-bg-muted p-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5"><span className="truncate text-2xs font-bold">{ch.label}</span><span className="rounded bg-purple-100 px-1.5 text-2xs font-semibold text-purple-700 dark:bg-purple-950/60 dark:text-purple-300">{ch.typeLabel}</span></div>
                      {ch.href ? <a href={ch.href} className="truncate text-xs font-semibold text-sky-700 dark:text-sky-400 hover:underline">{ch.value}</a> : <span className="truncate text-xs font-semibold">{ch.value}</span>}
                      {ch.note && <p className="truncate text-2xs text-ink-soft">{ch.note}</p>}
                    </div>
                    <button type="button" onClick={() => copy(ch.id, ch.value)} title="Sao chép" className="rounded-md p-1.5 text-ink-mute hover:bg-bg-card">{copied === ch.id ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}</button>
                  </div>
                ))}
              </div>
            ) : c.href ? (
              <a href={c.href} className="break-all text-base font-bold text-ink hover:text-sky-700 dark:hover:text-sky-400">{c.value}</a>
            ) : (
              <span className="break-all text-base font-bold text-ink">{c.value}</span>
            )}
            <p className="mt-1 text-xs leading-relaxed text-ink-soft">{c.desc}</p>
          </div>
        </div>
      ))}

      <section className="card col-span-12 flex flex-col gap-4 p-4">
        <SectionTitle icon={ClipboardList} tone="bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-400" title="Checklist gửi yêu cầu hỗ trợ" subtitle="Chuẩn bị đủ thông tin giúp đội ngũ kỹ thuật kiểm tra và khắc phục nhanh nhất." />
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {GUIDES.map((g) => (
            <div key={g.title} className="flex items-start gap-3 rounded-lg border border-line bg-bg-muted p-3 text-xs">
              <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-sky-500/10 text-sky-700 dark:text-sky-400"><g.icon className="h-3.5 w-3.5" /></div>
              <div><p className="font-bold text-ink">{g.title}</p><p className="leading-relaxed text-ink-soft">{g.desc}</p></div>
            </div>
          ))}
        </div>
      </section>

      <section className="card col-span-12 flex flex-col gap-3 p-4">
        <SectionTitle icon={HelpCircle} tone="bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400" title="Giải đáp Thắc mắc Thường gặp (FAQ)" subtitle="Các bước xử lý nhanh cho các sự cố phổ biến trong quá trình vận hành." />
        <div className="flex flex-col gap-2">
          {FAQS.map((f, i) => (
            <div key={f.q} className="overflow-hidden rounded-lg border border-line bg-bg-muted/50">
              <button type="button" aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)} className="flex w-full items-center justify-between gap-3 p-3 text-left text-xs font-bold text-ink hover:bg-bg-muted">
                <span className="flex items-center gap-2"><CircleHelp className="h-3.5 w-3.5 shrink-0 text-brand" />{f.q}</span>
                {open === i ? <ChevronUp className="h-4 w-4 text-ink-mute" /> : <ChevronDown className="h-4 w-4 text-ink-mute" />}
              </button>
              {open === i && <div className="whitespace-pre-line border-t border-line bg-bg-card p-3 text-xs leading-relaxed text-ink-soft">{f.a}</div>}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function SectionTitle({ icon: Icon, tone, title, subtitle }) {
  return (
    <div className="flex items-center gap-2.5 border-b border-line pb-3">
      <div className={clsx('flex h-8 w-8 items-center justify-center rounded-lg', tone)}><Icon className="h-4 w-4" /></div>
      <div><h2 className="text-base font-bold text-ink">{title}</h2><p className="mt-0.5 text-xs text-ink-soft">{subtitle}</p></div>
    </div>
  );
}
