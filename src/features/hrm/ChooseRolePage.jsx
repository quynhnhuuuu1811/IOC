// /chon-vai-tro — Chọn vai trò cho phân hệ Quản lý nhân sự (chuyển từ public/chon-vai-tro.html sang React + Tailwind).
import { Link } from 'react-router-dom';
import { ShieldCheck, Building2, Users, User, ArrowRight, ArrowLeft } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { HRM_ROLES } from '@/lib/hrmRoles';
import { assetUrl } from '@/lib/api';

const FEATURES = ['Dashboard', 'Quản lý nhân sự', 'Chấm công', 'Duyệt đơn', 'Thiết bị điểm danh'];
const STYLE = {
  admin: { icon: ShieldCheck, cls: 'bg-[#0749a2] text-white' },
  leader: { icon: Building2, cls: 'bg-[#fff0da] text-[#b85300]' },
  hr: { icon: Users, cls: 'bg-[#dcf5e8] text-[#0b7a4b]' },
  staff: { icon: User, cls: 'bg-[#eef2f7] text-[#475569]' },
};

export default function ChooseRolePage() {
  const { selectHrmRole } = useAuth();
  const roles = Object.values(HRM_ROLES);
  const leaders = roles.filter((r) => r.group === 'Lãnh đạo');

  const renderCard = (r) => {
    const st = STYLE[r.key] || STYLE.staff;
    const Icon = st.icon;
    return (
      <button key={r.key} type="button" onClick={() => selectHrmRole(r.key)}
        className="flex w-full cursor-pointer items-center gap-4 rounded-2xl border border-[#d5dfef] bg-white px-4 py-4 text-left shadow-[0_3px_8px_#233d6708] transition hover:border-[#4882cc] hover:shadow-[0_6px_18px_#153f7914] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-[#2873d1]">
        <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${st.cls}`}><Icon size={22} aria-hidden /></span>
        <span className="min-w-0 flex-1">
          <strong className="block text-[17px] leading-snug text-[#132441]">{r.title}</strong>
          <small className="block text-xs leading-relaxed text-[#4b607e]">{r.desc}</small>
          <span className="mt-1 block text-xs text-[#6b7f9c]">Phạm vi: <b className="font-semibold text-[#33496b]">{r.scopeName}</b> · {r.user}</span>
        </span>
        <ArrowRight className="h-5 w-5 shrink-0 text-[#0649a1]" aria-hidden />
      </button>
    );
  };

  return (
    <main className="grid min-h-screen bg-[#f2f6fc] text-[#132441] lg:grid-cols-[53.5%_1fr]">
      <header className="relative hidden content-center bg-cover px-[5vw] py-[6vw] lg:grid"
        style={{ backgroundImage: `linear-gradient(90deg,#eff5fdf7,#eff5fdce 60%,#eff5fd75),url('${assetUrl('/images/login-bg.jpg')}')`, backgroundPosition: '62% center' }}>
        <img src={assetUrl('/branding/logo.png')} alt="ATIN" width="1188" height="465" className="h-auto w-[min(66%,320px)]" />
        <h1 className="mb-4 mt-10 text-[clamp(32px,3.25vw,52px)] font-bold leading-[1.16] tracking-[-0.035em]">Quản lý<br />nhân sự</h1>
        <p className="max-w-[500px] leading-relaxed text-[#4b607e]">Mỗi vai trò chỉ thấy menu, chức năng và dữ liệu trong phạm vi được cấp.</p>
        <ul className="mt-7 flex flex-wrap gap-x-6 gap-y-3 border-t border-[#17335b30] pt-5 text-sm font-medium">
          {FEATURES.map((f) => <li key={f} className="flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-[#ef8c1a]" />{f}</li>)}
        </ul>
      </header>

      <section className="grid place-items-center px-5 py-10 lg:px-[7%]">
        <div className="w-full max-w-[440px]">
          <img src={assetUrl('/branding/logo.png')} alt="ATIN" className="mb-8 w-[170px] lg:hidden" />
          <Link to="/login" className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#0649a1] hover:underline">
            <ArrowLeft size={15} />Quay lại trang đầu
          </Link>
          <h2 className="mb-1 text-[28px] font-bold tracking-tight">Chọn vai trò</h2>
          <p className="mb-6 text-sm text-[#4b607e]">Vào hệ thống với giao diện và quyền của vai trò.</p>

          <div className="space-y-3">
            {renderCard(HRM_ROLES.admin)}

            <div className="rounded-2xl border border-[#d5dfef] bg-white p-4 shadow-[0_3px_8px_#233d6708]" role="group" aria-label="Lãnh đạo">
              <div className="flex items-center gap-3.5">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#fff0da] text-[#b85300]"><Building2 size={22} aria-hidden /></span>
                <div className="min-w-0">
                  <strong className="block text-[17px] leading-snug text-[#132441]">Lãnh đạo</strong>
                  <small className="block text-xs leading-relaxed text-[#4b607e]">Giám đốc, trưởng phòng bộ phận · xem số liệu và duyệt đơn trong đơn vị phụ trách</small>
                </div>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2.5">
                {leaders.map((r) => (
                  <button key={r.key} type="button" onClick={() => selectHrmRole(r.key)}
                    className="cursor-pointer rounded-xl border border-[#d5dfef] bg-white px-3.5 py-3 text-left transition hover:border-[#4882cc] hover:bg-[#f8fbff]">
                    <strong className="block text-[15px] text-[#132441]">{r.title}</strong>
                    <span className="mt-0.5 block text-xs text-[#6b7f9c]">Phạm vi: <b className="font-semibold text-[#33496b]">{r.scopeName}</b><br />{r.user}</span>
                  </button>
                ))}
              </div>
            </div>

            {renderCard(HRM_ROLES.hr)}
            {renderCard(HRM_ROLES.staff)}
          </div>

          <p className="mt-5 text-xs leading-relaxed text-[#6b7f9c]">
            Bản demo mô phỏng 4 nhóm vai trò. Trong hệ thống thật, vai trò được cấp theo tài khoản, không tự chọn tại màn hình này.
          </p>
        </div>
      </section>
    </main>
  );
}
