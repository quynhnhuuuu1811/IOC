import { useEffect, useRef, useState } from 'react';
import { matchPath, useLocation, useNavigate } from 'react-router-dom';
import clsx from 'clsx';
import { Menu, LayoutDashboard, CloudSun, Bell, ChevronDown, LogOut, Moon, Sun, Users, ScanFace } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { useApi, unwrap } from '@/lib/api';
import { useTheme } from '@/lib/theme';
import { ROUTE_TABLE } from '@/app/routes';
import { AI_LABELS } from '@/app/navigation';
import { useHeaderSlot } from './HeaderSlot';
import { hrmInitial } from '@/lib/hrmRoles';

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
  const { user, isHrm, hrmProfile, logout } = useAuth();
  const navigate = useNavigate();
  const { dark, toggle } = useTheme();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useClickOutside(ref, () => setOpen(false));
  const name = user?.display_name || user?.full_name || user?.keycloak_username || '—';
  const sub = isHrm && hrmProfile ? `${hrmProfile.title} · ${hrmProfile.scopeName}` : user?.keycloak_email;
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
            <div className="text-[11px] text-slate-500 dark:text-ioc-dim truncate">{sub}</div>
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
          {isHrm && (
            <button type="button" onClick={() => { setOpen(false); navigate('/chon-vai-tro'); }}
              className="w-full flex items-center gap-2 px-2.5 h-9 rounded-lg text-xs font-semibold text-slate-700 dark:text-ioc-text hover:bg-slate-100 dark:hover:bg-ioc-panel2 cursor-pointer">
              <Users size={15} aria-hidden /> Đổi vai trò HRM
            </button>
          )}
          <button type="button" onClick={logout}
            className="w-full flex items-center gap-2 px-2.5 h-9 rounded-lg text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950 cursor-pointer">
            <LogOut size={15} aria-hidden /> Đăng xuất
          </button>
        </div>
      )}
    </div>
  );
}

/* ---------- Khung HRM ở các trang thiết kế lại (header của dashboard.html / can-xu-ly.html / ca-nhan.html, PR #1) ---------- */
const HB = 'h-[36px] inline-flex items-center rounded-[8px] border border-[#b7c6de] dark:border-[#2b3c63] bg-[#f4f7fc] dark:bg-[#0c1220] text-[#4a5d80] dark:text-[#93a7cc] hover:bg-[#e9eff8] dark:hover:bg-[#131d33] cursor-pointer text-[12px] font-bold leading-[20px]';
const MI = 'w-full flex items-center gap-[10px] px-[10px] py-[9px] border-0 bg-transparent rounded-[8px] text-[12px] leading-[20px] font-semibold text-[#334155] dark:text-[#cbd5e1] hover:bg-[#f4f7fc] dark:hover:bg-[#0c1220] cursor-pointer text-left no-underline';

function HrmUserMenu() {
  const { hrmProfile, logout } = useAuth();
  const navigate = useNavigate();
  const { dark, toggle } = useTheme();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useClickOutside(ref, () => setOpen(false));
  useEffect(() => {
    if (!open) return undefined;
    const k = (e) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [open]);
  const R = hrmProfile ?? {};
  const name = R.user ?? '—';
  return (
    <div className="relative" ref={ref}>
      <button type="button" data-testid="user-menu-btn" className={clsx(HB, 'gap-[8px] px-[8px]')} title={`${name} · ${R.title ?? ''}`}
        aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <span className="w-[24px] h-[24px] rounded-[6px] flex items-center justify-center font-bold text-[12px] bg-[#e0f2fe] text-[#0284c7] border border-[#bae6fd] dark:bg-[rgba(56,189,248,.12)] dark:text-[#38bdf8] dark:border-[rgba(56,189,248,.3)]">{hrmInitial(name)}</span>
        <span className="text-[12px] font-semibold text-[#334155] dark:text-[#cbd5e1] max-w-[120px] truncate max-md:hidden">{name}</span>
        <ChevronDown size={14} aria-hidden />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-[44px] w-[240px] p-[6px] rounded-[12px] border border-[#dde5f1] dark:border-[#1b2740] bg-white dark:bg-[#0f1626] shadow-[0_10px_15px_-3px_rgba(0,0,0,.1),0_4px_6px_-4px_rgba(0,0,0,.1)] z-[160]">
          <div className="px-[10px] pt-[8px] pb-[10px] border-b border-[#dde5f1] dark:border-[#1b2740] mb-[4px]">
            <b className="block text-[13px] leading-[20px] text-[#0f172a] dark:text-[#f8fafc]">{name}</b>
            <span className="text-[11px] leading-[16px] text-[#64748b] dark:text-[#7e90b4]">{R.title} · {R.scopeName}</span>
          </div>
          <button type="button" role="menuitemcheckbox" aria-checked={dark} className={MI} onClick={toggle}>
            <Moon size={15} className="text-[#64748b] dark:text-[#7e90b4] shrink-0" aria-hidden />Giao diện tối
            <span aria-hidden className={clsx('ml-auto relative w-[30px] h-[18px] rounded-full transition-colors', dark ? 'bg-[#0270ad]' : 'bg-[#b7c6de]')}>
              <span className={clsx('absolute top-[2px] left-[2px] w-[14px] h-[14px] rounded-full bg-white transition-transform', dark && 'translate-x-[12px]')} />
            </span>
          </button>
          <button type="button" role="menuitem" className={MI} onClick={() => { setOpen(false); navigate('/chon-vai-tro'); }}>
            <Users size={15} className="text-[#64748b] dark:text-[#7e90b4] shrink-0" aria-hidden />Đổi vai trò
          </button>
          <button type="button" role="menuitem" className={MI} onClick={logout}>
            <LogOut size={15} className="text-[#64748b] dark:text-[#7e90b4] shrink-0" aria-hidden />Đăng xuất
          </button>
        </div>
      )}
    </div>
  );
}

function parseWeather(raw) {
  const w = unwrap(raw);
  if (!w || typeof w !== 'object' || Array.isArray(w)) return null;
  const temp = Number(w.temp);
  const loc = w.shortName || w.locationName;
  if (!Number.isFinite(temp) || !loc) return null;
  return { ...w, temp, loc };
}

function HrmNotificationMenu() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useClickOutside(ref, () => setOpen(false));
  const notifQ = useApi('/notifications', {}, { staleTime: 15_000 });
  const items = notifQ.data?.items || notifQ.data?.data || [];
  const count = items.length;
  return (
    <div className="relative" ref={ref}>
      <button type="button" data-testid="header-notifications-btn" className={clsx(HB, 'relative w-[36px] justify-center')}
        title="Thông báo nhắc duyệt & chốt công" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <Bell size={18} aria-hidden />
        {count > 0 && (
          <span className="absolute -right-[4px] -top-[4px] flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-[#e11d48] px-[4px] text-[10px] font-bold leading-none text-white">
            {count > 9 ? '9+' : count}
          </span>
        )}
      </button>
      {open && (
        <div role="dialog" aria-label="Thông báo"
          className="absolute right-0 top-[44px] z-[160] w-[340px] max-w-[calc(100vw-24px)] rounded-[14px] border border-[#dde5f1] bg-white p-[10px] shadow-[0_18px_38px_-14px_rgba(15,23,42,.28)] dark:border-[#1b2740] dark:bg-[#0f1626]">
          <div className="mb-[8px] flex items-center justify-between border-b border-[#eef2f8] px-[4px] pb-[8px] dark:border-[#162138]">
            <b className="text-[13px] text-[#0f172a] dark:text-[#f8fafc]">Thông báo nghiệp vụ ({count})</b>
            <span className="text-[11px] font-medium text-[#64748b]">Nhắc duyệt &amp; Chốt công</span>
          </div>
          <div className="flex max-h-[300px] flex-col gap-[6px] overflow-y-auto">
            {items.length ? items.map((n) => (
              <button key={n.id} type="button" onClick={() => { setOpen(false); if (n.link) navigate(n.link); }}
                className={clsx(
                  'w-full cursor-pointer rounded-[10px] border p-[9px] text-left transition-colors',
                  n.level === 'danger'
                    ? 'border-[#fecdd3] bg-[#fff1f2]/80 hover:bg-[#ffe4e6]/70 dark:border-rose-500/30 dark:bg-rose-500/10'
                    : 'border-[#fde68a] bg-[#fffbeb]/80 hover:bg-[#fef3c7]/70 dark:border-amber-500/30 dark:bg-amber-500/10',
                )}>
                <div className="text-[12.5px] font-bold text-[#0f172a] dark:text-[#f8fafc]">{n.title}</div>
                <div className="mt-[2px] text-[11.5px] leading-[1.45] text-[#475569] dark:text-[#cbd5e1]">{n.message}</div>
              </button>
            )) : (
              <div className="py-[18px] text-center text-[12px] text-[#64748b]">Không có thông báo mới</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function HrmSoftTopbar({ onMenu }) {
  const { user, organizationId } = useAuth();
  const org = user?.organizations?.find((o) => o.id === organizationId);
  const weather = parseWeather(useApi('/weather/current', {
    lat: 20.91, lon: 106.7, organization_id: 112, location_name: 'Chi nhánh HCM', short_name: 'Chi nhánh HCM',
  }, { staleTime: 10 * 60e3 }).data);
  return (
    <header className="fixed top-0 left-0 right-0 h-[64px] bg-white dark:bg-[#0f1626] border-b border-[#e2e8f0] dark:border-[#1b2740] flex items-center justify-between px-[16px] z-[150] text-[14px] leading-[20px]">
      <div className="flex items-center gap-[12px] min-w-0 mr-[12px]">
        <button type="button" onClick={onMenu} data-testid="header-menu-toggle-btn" title="Thu gọn / Mở rộng thanh điều hướng" aria-label="Mở menu"
          className="w-[36px] h-[36px] flex items-center justify-center rounded-[8px] border border-[#e2e8f0] dark:border-[#1b2740] bg-[#f8fafc] dark:bg-[#0c1220] text-[#475569] dark:text-[#93a7cc] hover:bg-[#f1f5f9] dark:hover:bg-[#131d33] hover:text-[#0284c7] dark:hover:text-[#38bdf8] cursor-pointer shrink-0">
          <Menu size={20} aria-hidden />
        </button>
        <div className="flex items-center gap-[10px] px-[10px] py-[6px] rounded-[12px] border border-[rgba(226,232,240,.9)] dark:border-[#1b2740] bg-[rgba(248,250,252,.9)] dark:bg-[#0c1220] min-w-0">
          <div className="w-[32px] h-[32px] rounded-[8px] bg-[#0284c7] dark:bg-[#0ea5e9] text-white flex items-center justify-center shrink-0">
            <ScanFace size={18} aria-hidden />
          </div>
          <div className="min-w-0 pr-[4px]">
            <h2 className="m-0 text-[14px] leading-[1.25] font-bold tracking-[-.01em] text-[#0f172a] dark:text-[#e8eefb] max-w-[210px] truncate">{org?.name ?? 'Công ty Demo'}</h2>
            <div className="mt-[4px] leading-none font-medium text-[#94a3b8] dark:text-[#93a7cc] max-w-[210px] truncate" style={{ fontSize: 10 }}>Hệ thống trực tuyến - Giám sát và quản lý camera thông minh</div>
          </div>
        </div>
      </div>
      <div className="flex items-center gap-[6px]">
        <div className="flex items-center border-r border-[#e2e8f0] dark:border-[#1b2740] pr-[10px] mr-[2px]">
          <button type="button" data-testid="header-weather-btn" className={clsx(HB, 'gap-[8px] px-[12px]')}
            title={weather ? `Thời tiết ${weather.locationName || weather.loc}: ${weather.temp}°C` : 'Thời tiết TP. Hồ Chí Minh'}>
            <CloudSun size={18} className="text-[#f59e0b] shrink-0" aria-hidden />
            <span className="tabular-nums">{weather ? `${weather.temp}°C · ${weather.loc}` : '30.5°C · TP. HCM'}</span>
          </button>
        </div>
        <HrmNotificationMenu />
        <HrmUserMenu />
      </div>
    </header>
  );
}

export function Topbar({ onMenu, admin = false, hrmSoft = false }) {
  if (hrmSoft) return <HrmSoftTopbar onMenu={onMenu} />;
  return <OrgTopbar onMenu={onMenu} admin={admin} />;
}

function OrgTopbar({ onMenu, admin }) {
  const { user, organizationId, isHrm } = useAuth();
  const { pathname } = useLocation();
  const slot = useHeaderSlot();
  const title = usePageTitle(admin);
  const org = user?.organizations?.find((o) => o.id === organizationId);
  const isDashboard = pathname === '/dashboard';

  const weather = parseWeather(useApi(admin || isHrm ? null : '/weather/current', {
    lat: 20.91, lon: 106.7, organization_id: 112, location_name: 'Chi nhánh HCM', short_name: 'Chi nhánh HCM',
  }, { staleTime: 10 * 60e3 }).data);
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
        {!admin && !isHrm && (
          <div className="flex items-center gap-1.5 shrink-0 border-r border-slate-200 dark:border-ioc-border pr-2 sm:pr-2.5 mr-0.5">
            <button type="button" data-testid="header-weather-btn" className="ioc-hbtn h-9 px-2 sm:px-3 items-center gap-1.5 sm:gap-2 shrink-0"
              title={weather ? `Thời tiết ${weather.locationName || weather.loc}: ${weather.temp}°C` : 'Thời tiết'}>
              <CloudSun size={16} className="text-amber-500 shrink-0" aria-hidden />
              <span className="inline sm:hidden text-xs font-bold tabular-nums">{weather ? `${Math.round(weather.temp)}°` : '—'}</span>
              <span className="hidden sm:inline text-xs font-bold tabular-nums">{weather ? `${weather.temp}°C · ${weather.loc}` : '—'}</span>
            </button>
          </div>
        )}
        {!admin && (isHrm ? <HrmNotificationMenu /> : (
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
        ))}
        <UserMenu />
      </div>
    </header>
  );
}
