import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, LayoutGrid, LogOut } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { assetUrl } from '@/lib/api';
import { SECTORS } from './sectors';
import { useDemoState } from './demoState';
import { ALL_SECTORS, clearSector, sectorUrl } from './sectorChoice';
import { BTN, BTN_PLAIN, CARD, FOCUS } from './parts';

function Card({ to, icon: Icon, name, intro, facts }) {
  return (
    <Link to={to} className={`group flex h-full flex-col p-5 transition-colors hover:border-ioc-accent ${CARD} ${FOCUS}`}>
      <span className="flex items-start justify-between">
        <span className="grid h-12 w-12 place-items-center rounded-full bg-ioc-accent-bg text-ioc-accent"><Icon size={22} aria-hidden /></span>
        <ArrowRight size={20} className="text-ioc-muted transition-transform group-hover:translate-x-1 group-hover:text-ioc-accent motion-reduce:transform-none" aria-hidden />
      </span>
      <h2 className="m-0 mt-4 text-lg font-semibold text-ioc-text">{name}</h2>
      <p className="m-0 mt-1 text-base text-ioc-muted">{intro}</p>
      <p className="m-0 mt-auto pt-4 text-sm font-semibold text-ioc-text">{facts}</p>
    </Link>
  );
}

/** Bước giữa đăng nhập Demo (ATIN HCM) và dashboard: chọn lĩnh vực muốn xem. */
export default function SectorPickerPage() {
  const { logout } = useAuth();
  const state = useDemoState();
  useEffect(clearSector, []);
  const work = (id) => state[id].tasks.length;
  const total = SECTORS.reduce((n, x) => n + work(x.id), 0);
  return (
    <div className="min-h-screen bg-ioc-bg text-ioc-text">
      <header className="mx-auto flex max-w-[1280px] items-center justify-between gap-4 px-5 py-5 lg:px-8">
        <span className="rounded-lg dark:bg-white dark:px-2.5 dark:py-1.5"><img src={assetUrl('/branding/logo.png')} alt="ATIN" width="1188" height="465" className="h-9 w-auto" /></span>
        <button type="button" onClick={logout} className={`${BTN} ${BTN_PLAIN}`}><LogOut size={16} aria-hidden />Đổi vai trò</button>
      </header>
      <main className="mx-auto max-w-[1280px] px-5 pb-16 pt-6 lg:px-8 lg:pt-12">
        <h1 className="m-0 text-[28px] font-bold leading-tight tracking-tight">Chọn lĩnh vực</h1>
        <p className="m-0 mt-1.5 text-base text-ioc-muted">Demo ATIN HCM. Mỗi lĩnh vực có dashboard và giải pháp riêng.</p>
        <ul className="m-0 mt-7 grid list-none gap-4 p-0 sm:grid-cols-2 lg:grid-cols-4">
          {SECTORS.map((x) => (
            <li key={x.id}><Card to={sectorUrl(x.id)} icon={x.icon} name={x.name} intro={x.intro} facts={`${x.solutions.length} giải pháp, ${work(x.id)} việc cần xử lý`} /></li>
          ))}
          <li><Card to={sectorUrl(ALL_SECTORS)} icon={LayoutGrid} name="Tất cả lĩnh vực" intro="Số liệu chung và trạng thái camera" facts={`${SECTORS.length} lĩnh vực, ${total} việc cần xử lý`} /></li>
        </ul>
        <p className="m-0 mt-8 text-sm text-ioc-muted">Số liệu trong bản demo là dữ liệu mẫu.</p>
      </main>
    </div>
  );
}
