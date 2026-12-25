import { Suspense, useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import clsx from 'clsx';
import {
  Activity, Building2, Network, Camera, Server, KeyRound, SlidersVertical, Menu as MenuIcon, Key, Users, Shield,
  Settings, FileText, Gauge, GitBranch, UserCircle, LayoutGrid, LayoutDashboard, Globe, Moon, Sun, ChevronDown,
  PanelLeftClose, PanelLeftOpen, LogOut, X,
} from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { useTheme } from '@/lib/theme';
import { PageLoader } from '@/components/ui/Spinner';
import { ErrorBoundary } from './ErrorBoundary';
import { HeaderSlotProvider, HeaderTabs, useHeaderSlot } from './HeaderSlot';

/** Menu và tiêu đề theo AdminLayout + locales-vi-admin của bản gốc. */
export const ADMIN_MENU = [
  { title: 'QUẢN TRỊ TỔ CHỨC', items: [
    { to: '/admin/overview', label: 'Tổng quan Hệ thống', icon: Activity },
    { to: '/admin/organizations', label: 'Quản lý Tổ chức', icon: Building2 },
    { to: '/admin/hierarchy', label: 'Cây tổ chức', icon: Network },
    { to: '/admin/devices', label: 'Hạ tầng Camera & Thiết bị', icon: Camera },
    { to: '/admin/edge-nodes', label: 'Quản lý thiết bị biên', icon: Server },
    { to: '/admin/faceid-api-keys', label: 'API Key FaceID', icon: KeyRound },
  ] },
  { title: 'PHÂN QUYỀN & BẢN QUYỀN', items: [
    { to: '/admin/features', label: 'Phân quyền Tổ chức', icon: SlidersVertical },
    { to: '/admin/menus', label: 'Quản lý Menu', icon: MenuIcon },
    { to: '/admin/licenses', label: 'Trung tâm License Keys', icon: Key },
  ] },
  { title: 'TÀI KHOẢN & PHÂN QUYỀN', items: [
    { to: '/admin/users', label: 'Người dùng hệ thống', icon: Users },
    { to: '/admin/roles', label: 'Quản lý Vai trò', icon: Shield },
  ] },
  { title: 'CẤU HÌNH & HỆ THỐNG', items: [
    { to: '/admin/system-config', label: 'Cấu hình hệ thống', icon: Settings },
    { to: '/admin/system-logs', label: 'Nhật ký hệ thống', icon: FileText },
    { to: '/admin/performance', label: 'Hiệu năng hệ thống', icon: Gauge },
    { to: '/admin/changelog', label: 'Phiên bản & Changelog', icon: GitBranch },
  ] },
];

/** Tiêu đề header mà từng trang gốc đặt (đọc từ bản gốc đang chạy). */
const PAGE_HEADER = [
  ['/admin/overview', 'Trung tâm Giám sát Số liệu Hệ thống', Activity],
  ['/admin/performance', 'Hiệu năng hệ thống', Gauge],
  ['/admin/organizations', 'Quản lý Tổ chức', Building2],
  ['/admin/hierarchy', 'Cây tổ chức', Network],
  ['/admin/devices', 'Quản lý Camera Tổ chức', Camera],
  ['/admin/edge-nodes', 'Quản lý thiết bị biên', Server],
  ['/admin/faceid-api-keys', 'Quản lý API Key FaceID', KeyRound],
  ['/admin/features', 'Cấu hình Quyền hạn & Tính năng Tổ chức', SlidersVertical],
  ['/admin/menus', 'Quản Lý Menu Doanh Nghiệp', MenuIcon],
  ['/admin/licenses', 'Quản Trị Bản Quyền (License Management)', Key],
  ['/admin/users', 'Quản lý Tài khoản & Phân quyền', Users],
  ['/admin/roles', 'Vai trò & Phân quyền', Shield],
  ['/admin/system-config', 'Cấu hình hệ thống', Settings],
  ['/admin/system-logs', 'Nhật ký Hệ thống & Traffic API', FileText],
  ['/admin/changelog', 'Quản lý Phiên bản & Changelog', GitBranch],
  ['/admin/profile', 'Cài đặt Tài khoản Super Admin', UserCircle],
];
const headerFor = (pathname) => {
  const hit = PAGE_HEADER.find(([p]) => pathname.startsWith(p));
  return hit ? { title: hit[1], icon: hit[2] } : { title: 'Quản trị Hệ thống Toàn diện', icon: LayoutGrid };
};

const APP_VERSION = 'v2.0.8';
const COLLAPSE_KEY = 'vms_admin_sidebar_collapsed';

function SidebarBody({ collapsed, onNavigate, onToggle, mobile }) {
  const mini = collapsed && !mobile;
  return (
    <div className="flex h-full select-none flex-col">
      <div className="flex min-h-0 flex-1 flex-col">
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-slate-100 px-4 dark:border-slate-800 sm:h-16">
          <div className={clsx('flex h-full max-h-11 min-w-0 items-center overflow-hidden', mini && 'justify-center')}>
            {!mini && <span className="truncate text-sm font-bold tracking-tight text-slate-600 dark:text-slate-100">Hệ thống giám sát camera</span>}
          </div>
          {mobile && (
            <button type="button" onClick={onNavigate} className="rounded-lg p-1.5 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 md:hidden" title="Đóng menu"><X size={20} /></button>
          )}
        </div>
        <nav className="flex-1 overflow-y-auto p-3">
          {ADMIN_MENU.map((g) => (
            <div key={g.title} className="mb-4 flex flex-col gap-1 last:mb-0">
              {!mini && <div className="select-none px-3 pb-1 text-2xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">{g.title}</div>}
              <ul className="m-0 flex list-none flex-col gap-1 p-0">
                {g.items.map((it) => (
                  <li key={it.to} className="m-0 p-0">
                    <NavLink to={it.to} title={it.label} onClick={onNavigate}
                      className={({ isActive }) => clsx('relative flex items-center rounded-xl py-2 text-xs transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2',
                        mini ? 'justify-center px-2' : 'gap-3 px-3',
                        isActive ? 'bg-blue-50 font-bold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                          : 'font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/80 dark:hover:text-white')}>
                      {({ isActive }) => (
                        <>
                          {isActive && <span className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-blue-600 dark:bg-blue-400" />}
                          <it.icon size={20} className={clsx('shrink-0', isActive ? 'text-blue-700 dark:text-blue-400' : 'text-slate-500 dark:text-slate-400')} />
                          {!mini && <span className="truncate">{it.label}</span>}
                        </>
                      )}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>
      <footer className="flex flex-col gap-2 border-t border-slate-200 p-2 dark:border-slate-800">
        <div className={clsx('flex', mini ? 'justify-center' : 'justify-start px-1')}>
          <NavLink to="/admin/changelog" onClick={onNavigate} title={`Phiên bản ${APP_VERSION}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2 py-1 text-2xs font-semibold text-slate-500 hover:border-blue-300 hover:text-blue-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
            <GitBranch size={12} className="shrink-0" />{!mini && <span>{APP_VERSION}</span>}
          </NavLink>
        </div>
        {!mobile && (
          <button type="button" onClick={onToggle}
            className={clsx('hidden h-9 w-full items-center rounded-lg border border-slate-200 bg-white px-2 text-slate-600 shadow-xs transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 md:inline-flex',
              collapsed ? 'justify-center' : 'justify-start gap-3')}>
            {collapsed ? <PanelLeftOpen size={20} /> : <PanelLeftClose size={20} />}
            {!collapsed && <span className="text-xs font-semibold">Thu gọn menu</span>}
          </button>
        )}
      </footer>
    </div>
  );
}

function AdminHeader({ onMenu }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const slot = useHeaderSlot();
  const { user, logout } = useAuth();
  const { dark, toggle } = useTheme();
  const [userOpen, setUserOpen] = useState(false);
  const [lang, setLang] = useState('vi');
  const h = headerFor(pathname);
  const hasTabs = slot.used > 0;
  const name = user?.display_name || user?.username || user?.keycloak_username || 'Quản trị viên';
  return (
    <header className="relative z-[150] flex h-14 shrink-0 items-center justify-between border-b border-slate-200 bg-white/80 px-4 shadow-xs backdrop-blur-md dark:border-slate-800 dark:bg-[#0f172a]/80 sm:h-16 sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button type="button" onClick={onMenu} title="Mở menu quản trị" aria-label="Mở menu quản trị"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-100 text-slate-900 shadow-xs transition-transform hover:bg-slate-200 active:scale-95 md:hidden">
          <MenuIcon size={24} className="stroke-[2.5]" />
        </button>
        <div className="flex min-w-0 flex-wrap items-center gap-3">
          {!hasTabs && (
            <div className="flex shrink-0 items-center gap-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-blue-100 bg-blue-50 text-blue-700 dark:border-blue-800/50 dark:bg-blue-900/30 dark:text-blue-400"><h.icon size={18} /></div>
              <h1 className="m-0 text-base font-bold leading-tight text-slate-900 dark:text-white sm:text-lg">{h.title}</h1>
            </div>
          )}
          <div ref={slot.setNode} className={clsx(!hasTabs && 'hidden')} />
        </div>
      </div>
      <div className="flex items-center gap-2.5">
        <button type="button" onClick={() => navigate('/dashboard')} title="Bảng điều khiển Vận hành (Dashboard)"
          className="flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-100 px-3 text-xs font-semibold text-slate-600 shadow-2xs hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700">
          <LayoutDashboard size={16} className="shrink-0 text-blue-600 dark:text-blue-400" />
          <span className="hidden sm:inline">Bảng điều khiển Vận hành</span><span className="sm:hidden">Dashboard</span>
        </button>
        <button type="button" onClick={() => setLang((l) => (l === 'vi' ? 'en' : 'vi'))} title="Chuyển ngôn ngữ" aria-label="Chuyển ngôn ngữ"
          className="flex h-9 items-center justify-center gap-1 rounded-xl border border-slate-200 bg-slate-100 px-2.5 text-2xs font-semibold text-slate-600 shadow-2xs transition-all duration-150 hover:text-blue-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:text-blue-400">
          <Globe size={18} /><span className="text-2xs font-bold uppercase tracking-wider">{lang}</span>
        </button>
        <button type="button" onClick={toggle} title="Đổi giao diện sáng/tối" aria-label="Đổi giao diện sáng/tối"
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-slate-100 text-slate-600 shadow-2xs transition-all duration-150 hover:border-blue-400 hover:bg-blue-50/50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700">
          {dark ? <Sun size={18} className="text-amber-400" /> : <Moon size={18} className="text-slate-600 dark:text-slate-300" />}
        </button>
        <div className="relative">
          <button type="button" onClick={() => setUserOpen((o) => !o)} aria-expanded={userOpen}
            className="flex h-10 items-center gap-2 rounded-lg px-2 text-slate-600 hover:bg-slate-100 dark:text-slate-100 dark:hover:bg-slate-800">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-xs font-bold text-white">{name[0].toUpperCase()}</span>
            <span className="hidden min-w-0 text-left sm:flex sm:flex-col">
              <span className="truncate text-xs font-bold leading-none text-slate-900 dark:text-white">{name}</span>
              <span className="mt-1 text-2xs font-semibold leading-none text-slate-500 dark:text-slate-400">Siêu quản trị viên</span>
            </span>
            <ChevronDown size={14} className={clsx('shrink-0 transition-transform', userOpen && 'rotate-180')} />
          </button>
          {userOpen && (
            <>
              <div className="fixed inset-0 z-[500]" onClick={() => setUserOpen(false)} />
              <div className="absolute right-0 top-12 z-[501] w-64 rounded-xl border border-slate-200 bg-white p-2 shadow-xl dark:border-slate-800 dark:bg-[#0f172a]">
                <button type="button" onClick={() => { setUserOpen(false); navigate('/admin/profile'); }}
                  className="flex h-8 w-full items-center gap-2 rounded-lg px-3 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:text-slate-100 dark:hover:bg-slate-800">
                  <UserCircle size={16} /> Hồ sơ Super Admin
                </button>
                <div className="my-1.5 h-px bg-slate-100 dark:bg-slate-800" />
                <button type="button" onClick={() => { setUserOpen(false); logout(); }}
                  className="mt-1 flex h-8 w-full items-center gap-2 rounded-lg px-3 text-xs font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-950/40">
                  <LogOut size={16} /> Đăng xuất
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

/** Khung trang Superadmin theo AdminLayout bản gốc: sidebar cố định w-64 (thu gọn w-16), header h-14/sm:h-16. */
export function AdminLayout() {
  const { pathname } = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(COLLAPSE_KEY) === 'true');
  useEffect(() => setMobileOpen(false), [pathname]);
  const toggle = () => setCollapsed((c) => { localStorage.setItem(COLLAPSE_KEY, String(!c)); return !c; });

  return (
    <HeaderSlotProvider>
      <div data-page="admin" className="flex h-screen w-screen overflow-hidden bg-slate-50 font-sans text-slate-900 dark:bg-[#070b14] dark:text-slate-100">
        <aside className={clsx('hidden shrink-0 flex-col justify-between border-r border-slate-200 bg-white shadow-sm transition-[width] duration-200 dark:border-slate-800 dark:bg-[#0f172a] md:flex', collapsed ? 'w-16' : 'w-64')}>
          <SidebarBody collapsed={collapsed} onToggle={toggle} />
        </aside>
        {mobileOpen && (
          <div className="fixed inset-0 z-[200000] flex md:hidden">
            <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
            <aside className="relative z-10 flex h-full w-64 max-w-[82vw] flex-col justify-between border-r border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-[#0f172a]">
              <SidebarBody mobile onNavigate={() => setMobileOpen(false)} />
            </aside>
          </div>
        )}
        <div className="flex h-full min-w-0 flex-1 flex-col overflow-hidden bg-slate-50 dark:bg-[#070b14]">
          <AdminHeader onMenu={() => setMobileOpen(true)} />
          <main className="min-h-0 flex-1 overflow-y-auto bg-slate-50 p-4 text-slate-900 dark:bg-[#070b14] dark:text-slate-100 sm:p-6">
            <ErrorBoundary key={pathname}>
              <Suspense fallback={<PageLoader />}><Outlet /></Suspense>
            </ErrorBoundary>
          </main>
        </div>
      </div>
    </HeaderSlotProvider>
  );
}

/**
 * Thanh tab đặt trên header Admin (thay chỗ tiêu đề), như useAdminHeader({ tabs }) của bản gốc.
 * tabs: [{ key, label, icon?, badge?, title? }]
 */
export function AdminHeaderTabs({ tabs, value, onChange }) {
  return (
    <HeaderTabs>
      <nav aria-label="Admin Page Tabs" role="tablist" className="flex items-center rounded-xl border border-slate-200/60 bg-slate-100 p-0.5 text-xs dark:border-slate-700/60 dark:bg-slate-800/80">
        {tabs.map((t) => {
          const on = t.key === value;
          return (
            <button key={t.key} type="button" role="tab" aria-selected={on} title={t.title} onClick={() => onChange(t.key)}
              className={clsx('flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1 font-semibold transition-all',
                on ? 'bg-white font-bold text-blue-700 shadow-2xs dark:bg-slate-900 dark:text-blue-400' : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white')}>
              {t.icon && <t.icon size={13} className={on ? 'text-blue-700 dark:text-blue-400' : 'text-slate-500 dark:text-slate-400'} />}
              <span>{t.label}</span>
              {t.badge !== undefined && (
                <span className={clsx('rounded-full px-1.5 text-2xs font-bold', on ? 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300' : 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300')}>{t.badge}</span>
              )}
            </button>
          );
        })}
      </nav>
    </HeaderTabs>
  );
}
