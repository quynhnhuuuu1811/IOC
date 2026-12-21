import { useEffect, useRef, useState } from 'react';
import { matchPath, useLocation } from 'react-router-dom';
import clsx from 'clsx';
import { Menu, LayoutDashboard, CloudSun, Bell, ChevronDown, LogOut, Moon, Sun } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { useApi } from '@/lib/api';
import { useTheme } from '@/lib/theme';
import { ROUTE_TABLE } from '@/app/routes';
import { AI_LABELS } from '@/app/navigation';
import { useHeaderSlot } from './HeaderSlot';

/** Tiêu đề trang ở header, lấy từ bảng định tuyến (giống header-page-title của bản gốc) */
function usePageTitle(admin) {
  const { pathname } = useLocation();
  const table = admin ? ROUTE_TABLE.ADMIN : ROUTE_TABLE.ORG;
  const base = admin ? '/admin/' : '/';
  for (const r of table) {
    const m = matchPath({ path: base + r.path, end: true }, pathname);
    if (!m) continue;
    if (m.params.code) return AI_LABELS[m.params.code.toUpperCase()] ?? r.title;
    return r.title;
  }
  return '';
}

function useClickOutside(ref, onOut) {
  useEffect(() => {
    const h = (e) => { if (ref.current && !ref.current.contains(e.target)) onOut(); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [ref, onOut]);
}

function UserMenu() {
  const { user, logout } = useAuth();
  const { dark, toggle } = useTheme();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useClickOutside(ref, () => setOpen(false));
  const name = user?.display_name || user?.full_name || user?.keycloak_username || '—';
  return (
    <div className="relative" ref={ref}>
      <button type="button" data-testid="user-menu-btn" className="ioc-hbtn h-9 px-2 gap-2" aria-expanded={open} title={name} onClick={() => setOpen((o) => !o)}>
        <div className="w-6 h-6 flex-shrink-0 rounded-md bg-sky-100 dark:bg-ioc-accent-bg text-sky-600 dark:text-ioc-accent flex items-center justify-center font-bold text-xs border border-sky-200 dark:border-ioc-accent">
          {name.charAt(0).toUpperCase()}
        </div>
        <span className="text-xs font-semibold text-slate-700 dark:text-ioc-text max-w-[120px] overflow-hidden text-ellipsis whitespace-nowrap max-md:hidden">{name}</span>
        <ChevronDown size={14} className="text-slate-400 dark:text-ioc-dim" aria-hidden />
      </button>
      {open && (
        <div className="absolute right-0 top-[calc(100%+6px)] w-64 rounded-xl border border-slate-200 dark:border-ioc-border bg-white dark:bg-ioc-panel shadow-xl z-[160] p-2">
          <div className="px-2.5 py-2 border-b border-slate-100 dark:border-ioc-border mb-1.5">
            <div className="text-sm font-bold text-slate-900 dark:text-ioc-text truncate">{name}</div>
            <div className="text-[11px] text-slate-500 dark:text-ioc-dim truncate">{user?.keycloak_email}</div>
          </div>
          <div className="px-2.5 pb-2 flex flex-col gap-1.5">
            <span className="text-[11px] font-bold text-slate-500 dark:text-ioc-dim uppercase tracking-wider">Giao diện (Theme)</span>
            <div className="grid grid-cols-2 gap-2">
              {[['dark', 'Tối', Moon, 'text-amber-400'], ['light', 'Sáng', Sun, 'text-amber-500']].map(([k, label, Icon, ic]) => {
                const on = (k === 'dark') === dark;
                return (
                  <button key={k} type="button" onClick={() => !on && toggle()}
                    className={clsx('flex items-center justify-center gap-1.5 px-3 h-9 rounded-lg text-xs border transition-all cursor-pointer whitespace-nowrap',
                      on ? 'bg-sky-50 dark:bg-ioc-accent-bg text-sky-700 dark:text-ioc-accent border-sky-500 dark:border-ioc-accent font-bold shadow-xs'
                        : 'bg-slate-50 dark:bg-ioc-panel2 text-slate-700 dark:text-ioc-muted border-slate-200 dark:border-ioc-border hover:border-slate-300 font-semibold')}>
                    <Icon size={14} className={clsx(ic, 'shrink-0')} aria-hidden /><span>{label}</span>
                  </button>
                );
              })}
            </div>
          </div>
          <button type="button" onClick={logout}
            className="w-full flex items-center gap-2 px-2.5 h-9 rounded-lg text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950 cursor-pointer">
            <LogOut size={15} aria-hidden /> Đăng xuất
          </button>
        </div>
      )}
    </div>
  );
}

export function Topbar({ onMenu, admin = false }) {
  const { user, organizationId } = useAuth();
  const { pathname } = useLocation();
  const slot = useHeaderSlot();
  const title = usePageTitle(admin);
  const org = user?.organizations?.find((o) => o.id === organizationId);
  const isDashboard = pathname === '/dashboard';

  const weather = useApi(admin ? null : '/weather/current', {
    lat: 20.91, lon: 106.7, organization_id: 112, location_name: 'Chi nhánh HCM', short_name: 'Chi nhánh HCM',
  }, { staleTime: 10 * 60e3 }).data;
  const notif = useApi(admin ? null : '/notifications/count', { organization_id: 112 }, { staleTime: 60e3 }).data;
  const unread = notif?.unread ?? notif?.count ?? 0;

  return (
    <header className="fixed top-0 left-0 right-0 h-14 sm:h-16 bg-white dark:bg-ioc-panel border-b border-slate-200 dark:border-ioc-border flex items-center justify-between px-3 sm:px-4 z-[150]">
      <div className="items-center gap-3 shrink-0 min-w-0 flex mr-3">
        <button type="button" onClick={onMenu} data-testid="header-menu-toggle-btn" title="Thu gọn / Mở rộng thanh điều hướng"
          className="w-9 h-9 items-center justify-center rounded-lg border border-slate-200 dark:border-ioc-border bg-slate-50 dark:bg-ioc-panel2 text-slate-600 dark:text-ioc-muted hover:bg-slate-100 dark:hover:bg-ioc-panel hover:text-ioc-accent cursor-pointer shrink-0 transition-colors flex">
          <Menu size={20} aria-hidden />
        </button>
        {isDashboard ? (
          <div className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl border border-slate-200/90 dark:border-ioc-border bg-slate-50/90 dark:bg-ioc-panel2 shadow-2xs">
            <div className="w-8 h-8 rounded-lg bg-sky-600 dark:bg-sky-500 flex items-center justify-center text-white shrink-0 shadow-xs">
              <LayoutDashboard size={16} className="text-white" aria-hidden />
            </div>
            <div className="flex flex-col justify-center min-w-0 pr-1">
              <h2 className="font-bold text-xs sm:text-sm text-slate-900 dark:text-ioc-text tracking-tight m-0 leading-tight truncate max-w-[210px]">{org?.name ?? 'ATIN_HCM'}</h2>
              <div className="text-[10px] text-slate-400 dark:text-ioc-muted m-0 font-medium tracking-normal leading-none mt-1 flex items-center gap-1.5 truncate max-w-[210px]">
                <span className="truncate">Màn hình điều hành IOC &amp; Giám sát Toàn diện</span>
              </div>
            </div>
          </div>
        ) : (
          !slot?.used && title && (
            <h1 data-testid="header-page-title" className="text-sm sm:text-base font-semibold text-slate-800 dark:text-slate-100 m-0 max-w-[220px] sm:max-w-[320px] truncate select-none leading-tight">{title}</h1>
          )
        )}
      </div>

      <div ref={slot?.setNode} className={clsx('flex-1 min-w-0 max-w-full overflow-x-auto my-auto py-0.5 px-1 mr-2 items-center', slot?.used ? 'hidden lg:flex' : 'hidden')} />

      <div className="flex items-center gap-1.5 shrink-0">
        {!admin && (
          <div className="flex items-center gap-1.5 shrink-0 border-r border-slate-200 dark:border-ioc-border pr-2 sm:pr-2.5 mr-0.5">
            <button type="button" data-testid="header-weather-btn" className="ioc-hbtn h-9 px-2 sm:px-3 items-center gap-1.5 sm:gap-2 shrink-0"
              title={weather ? `Thời tiết ${weather.locationName}: ${weather.temp}°C` : 'Thời tiết'}>
              <CloudSun size={16} className="text-amber-500 shrink-0" aria-hidden />
              <span className="inline sm:hidden text-xs font-bold tabular-nums">{weather ? `${Math.round(weather.temp)}°` : '—'}</span>
              <span className="hidden sm:inline text-xs font-bold tabular-nums">{weather ? `${weather.temp}°C · ${weather.shortName ?? weather.locationName}` : '—'}</span>
            </button>
          </div>
        )}
        {!admin && (
          <div className="relative">
            <button type="button" className="ioc-hbtn h-9 w-9 p-0 justify-center relative" data-testid="header-notifications-btn" title={`Thông báo (${unread > 99 ? '99+' : unread})`}>
              <Bell size={20} className="shrink-0" aria-hidden />
              {unread > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 bg-ioc-danger text-white text-[10px] font-bold rounded-full flex items-center justify-center leading-none tabular-nums shadow-xs">
                  {unread > 99 ? '99+' : unread}
                </span>
              )}
            </button>
          </div>
        )}
        <UserMenu />
      </div>
    </header>
  );
}
