import { Navigate } from 'react-router-dom';
import { ShieldCheck, LayoutGrid, Users, ClipboardCheck, ArrowRight, MapPinned } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { ROLES } from '@/lib/session';
import { assetUrl } from '@/lib/api';

const OPTIONS = [
  { key: 'superadmin', role: 'superadmin', label: ROLES.superadmin.label, desc: ROLES.superadmin.desc, icon: ShieldCheck, tone: 'bg-[#0749a2] text-white' },
  { key: 'demo', role: 'demo', label: ROLES.demo.label, desc: ROLES.demo.desc, icon: LayoutGrid, tone: 'bg-[#fff0da] text-amber-700' },
  { key: 'hrm', role: 'hrm', label: ROLES.hrm.label, desc: ROLES.hrm.desc, icon: Users, tone: 'bg-[#e0f2fe] text-sky-700' },
  { key: 'exam', role: 'demo', target: '/sat-hach/theo-doi', label: 'Quản lý sát hạch', desc: 'Demo · Thí sinh và hậu kiểm', icon: ClipboardCheck, tone: 'bg-[#dcf5e8] text-[#0b7a4b]' },
  { key: 'angiang', role: 'angiang', label: ROLES.angiang.label, desc: ROLES.angiang.desc, icon: MapPinned, tone: 'bg-[#ede9fe] text-violet-700' },
];
const FEATURES = ['Dashboard IOC', 'Quản lý nhân sự', 'Quản lý sát hạch', 'Camera AI', 'IoT môi trường', 'Quy trình xử lý (SOP)'];

export default function LoginPage() {
  const { role, home, login } = useAuth();
  if (role && role !== 'hrm') return <Navigate to={home} replace />;
  return (
    <main className="grid min-h-screen bg-[#f2f6fc] text-slate-900 lg:grid-cols-[53.5%_1fr]">
      <header className="relative hidden content-center bg-cover px-[5vw] py-[6vw] lg:grid"
        style={{ backgroundImage: `linear-gradient(90deg,#eff5fdf7,#eff5fdce 60%,#eff5fd75),url('${assetUrl('/images/login-bg.jpg')}')`, backgroundPosition: '62% center' }}>
        <img src={assetUrl('/branding/logo.png')} alt="ATIN" width="1188" height="465" className="h-auto w-[min(66%,320px)]" />
        <h1 className="mb-4 mt-10 text-[clamp(32px,3.25vw,52px)] font-bold leading-[1.16] tracking-[-0.035em]">Trung tâm Điều hành<br />Thông minh (IOC)</h1>
        <p className="max-w-[500px] leading-relaxed text-slate-600">Giám sát, phân tích và điều phối hoạt động của khu công nghiệp theo thời gian thực.</p>
        <ul className="mt-7 flex flex-wrap gap-x-6 gap-y-3 border-t border-[#17335b30] pt-5 text-sm font-medium">
          {FEATURES.map((f) => <li key={f} className="flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-[#ef8c1a]" />{f}</li>)}
        </ul>
      </header>
      <section className="grid place-items-center px-5 py-12 lg:px-[7%]">
        <div className="w-full max-w-[428px]">
          <img src={assetUrl('/branding/logo.png')} alt="ATIN" className="mb-10 w-[170px] lg:hidden" />
          <h2 className="mb-1 text-display font-bold tracking-tight">Đăng nhập hệ thống</h2>
          <p className="mb-7 text-slate-600">Chọn vai trò để tiếp tục.</p>
          <div className="space-y-4">
            {OPTIONS.map(({ key, role: r, target, label, desc, icon: Icon, tone }) => (
              <button key={key} type="button" onClick={() => login(r, target)}
                className="flex w-full items-center gap-4 rounded-2xl border border-[#d5dfef] bg-white p-5 text-left shadow-[0_3px_8px_#233d6708] transition hover:border-[#4882cc] hover:shadow-[0_6px_18px_#153f7914] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-[#2873d1]">
                <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-[13px] ${tone}`}><Icon className="h-6 w-6" aria-hidden /></span>
                <span className="flex-1"><strong className="block text-lg">{label}</strong><small className="block text-sm text-slate-600">{desc}</small></span>
                <ArrowRight className="h-6 w-6 text-sky-700" aria-hidden />
              </button>
            ))}
          </div>
          <p className="mt-8 text-xs text-slate-600">Bản mô phỏng chạy trên dữ liệu đã ghi; không cần tài khoản hay mật khẩu.</p>
        </div>
      </section>
    </main>
  );
}
