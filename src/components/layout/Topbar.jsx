import { useEffect, useMemo, useRef, useState } from 'react';
import { matchPath, useLocation } from 'react-router-dom';
import clsx from 'clsx';
import { Menu, LayoutDashboard, CloudSun, Bell, ChevronDown, LogOut, Moon, Sun, Mic, Building2, Search, Check } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { useApi, unwrap } from '@/lib/api';
import { useTheme } from '@/lib/theme';
import { ROUTE_TABLE } from '@/app/routes';
import { AI_LABELS, normalizeAiCode } from '@/app/navigation';
import { useHeaderSlot } from './HeaderSlot';
import { SectorSwitcher } from '@/features/dashboard/SectorSwitcher';
import { activeSectorFromLocation, stripSectorPrefix } from '@/features/dashboard/sectorChoice';
import { IS_DEMO } from '@/lib/session';

/** Tiêu đề trang ở header, lấy từ bảng định tuyến (giống header-page-title của bản gốc) */
function usePageTitle(admin) {
  const { pathname } = useLocation();
  const logicalPath = admin ? pathname : stripSectorPrefix(pathname);
  const table = admin ? ROUTE_TABLE.ADMIN : ROUTE_TABLE.ORG;
  const base = admin ? '/admin/' : '/';
  for (const r of table) {
    const m = matchPath({ path: base + r.path, end: true }, logicalPath);
    if (!m) continue;
    // Mã module chưa có trong menu: header bản gốc hiển thị chính mã module (vd. /ai-modules/stt → "STT").
    if (m.params.code) { const k = normalizeAiCode(decodeURIComponent(m.params.code)); return AI_LABELS[k] ?? (k || r.title); }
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

function UserMenu({ compact }) {
  const { user, logout } = useAuth();
  const { dark, toggle } = useTheme();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useClickOutside(ref, () => setOpen(false));
  const name = user?.display_name || user?.full_name || user?.keycloak_username || '—';
  return (
    <div className="relative" ref={ref}>
      <button type="button" id="user-menu-btn" data-testid="user-menu-btn" className="ioc-hbtn h-9 px-[0.8rem] gap-2" aria-expanded={open} title={name} onClick={() => setOpen((o) => !o)}>
        <div className="w-6 h-6 flex-shrink-0 rounded-md bg-sky-100 dark:bg-ioc-accent-bg text-sky-600 dark:text-ioc-accent flex items-center justify-center font-bold text-xs border border-sky-200 dark:border-ioc-accent/30">
          {name.charAt(0).toUpperCase()}
        </div>
        <span className={clsx('text-xs font-semibold text-slate-700 dark:text-ioc-text max-w-[120px] overflow-hidden text-ellipsis whitespace-nowrap', compact ? 'hidden xl:inline' : 'max-md:hidden')}>{name}</span>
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

const WEATHER_COND = {
  condClear: 'Nắng đẹp', condDefault: 'Nắng gián đoạn, có mây', condDrizzle: 'Mưa phun nhẹ', condFog: 'Sương mù', condHeavyRain: 'Mưa rào nặng hạt',
  condLightSun: 'Nắng nhẹ', condPartlyCloudy: 'Có mây, nắng nhẹ', condRain: 'Mưa rào', condSnow: 'Tuyết / Lạnh', condThunderstorm: 'Dông bão, có mưa',
};

function parseWeather(raw) {
  const w = unwrap(raw);
  if (!w || typeof w !== 'object' || Array.isArray(w)) return null;
  const temp = Number(w.temp);
  if (!Number.isFinite(temp)) return null;
  return { ...w, temp, cond: WEATHER_COND[String(w.conditionKey || '').split('.').pop()] ?? 'Đang tải...' };
}

/** Danh sách cơ sở (site) của tổ chức từ cây tổ chức — bản gốc: Header → hierarchy getTree → sites */
function useSites(orgId) {
  const q = useApi('/user-management/hierarchy/tree', orgId ? { organization_id: orgId } : undefined, { staleTime: 5 * 60e3 });
  return useMemo(() => {
    const roots = unwrap(q.data);
    const list = Array.isArray(roots) ? roots : roots?.tree ?? [];
    return list.flatMap((o) => (o.sites ?? []).map((s) => ({ ...s, id: s.site_id ?? s.id, organization_id: o.organization_id, organization_name: o.name })));
  }, [q.data]);
}
const sameSite = (a, key) => key != null && (String(a.id) === String(key) || String(a.code) === String(key));

/** Thẻ chọn Cơ sở / Site ở header trang Dashboard (dashboard_type xa_phuong / kcn…) */
function SiteSwitcher({ sites, orgName, compact, communeMode }) {
  const [sp, setSp] = useSearchParams();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const ref = useRef(null);
  useClickOutside(ref, () => setOpen(false));
  const key = sp.get('site');
  const cur = (key && sites.find((s) => sameSite(s, key))) || sites[0] || null;
  const subtitle = cur?.organization_name || orgName || 'Tổ chức / Doanh nghiệp';
  const title = 'Bấm để chọn Cơ sở / Site giám sát';
  const maxW = compact ? 'max-w-[115px] xl:max-w-[170px] 2xl:max-w-[210px]' : 'max-w-[210px]';
  const pick = (s) => {
    setOpen(false);
    setSp((prev) => { const n = new URLSearchParams(prev); n.set('site', String(s.id)); return n; }, { replace: true });
    window.dispatchEvent(new CustomEvent('vms:site-changed', { detail: { siteId: s.id, site: s } }));
  };
  const list = sites.filter((s) => !q || String(s.name || '').toLowerCase().includes(q.toLowerCase()) || String(s.code || '').toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="relative shrink-0" ref={ref}>
      <div className={clsx('hidden sm:flex items-center py-1.5 rounded-xl border border-slate-200/90 dark:border-ioc-border bg-slate-50/90 dark:bg-ioc-panel2 shadow-2xs', compact ? 'gap-2 px-2 xl:gap-2.5 xl:px-2.5' : 'gap-2.5 px-2.5')}>
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-sky-600 to-sky-800 flex items-center justify-center text-white font-extrabold text-xs shadow-xs shrink-0">
          <Building2 size={16} className="text-sky-100" aria-hidden />
        </div>
        <div className="shrink-0 flex flex-col justify-center min-w-0 pr-1">
          <button type="button" data-testid="header-site-dropdown-trigger" onClick={() => setOpen((o) => !o)} title={title}
            className="flex items-center gap-1.5 cursor-pointer text-left group/sitebtn outline-hidden bg-transparent border-0 p-0">
            <h2 className={clsx('font-bold text-xs sm:text-sm text-slate-900 dark:text-ioc-text tracking-tight m-0 leading-tight truncate group-hover/sitebtn:text-ioc-accent transition-colors', maxW)}>{cur?.name || 'Chưa có site'}</h2>
            <ChevronDown size={14} className={clsx('text-slate-400 dark:text-ioc-dim group-hover/sitebtn:text-ioc-accent transition-transform duration-200 shrink-0', open && 'rotate-180 text-ioc-accent')} aria-hidden />
          </button>
          <div className={clsx('text-xs text-slate-400 dark:text-ioc-muted m-0 font-normal tracking-normal leading-none mt-1 flex items-center gap-1.5 truncate', maxW)}>
            <span className="truncate" title={subtitle}>{subtitle}</span>
          </div>
        </div>
      </div>
      <button type="button" data-testid="header-site-mobile-trigger" onClick={() => setOpen((o) => !o)} title={title}
        className="flex sm:hidden items-center gap-1 px-2 py-1.5 rounded-lg border border-slate-200/90 dark:border-ioc-border bg-slate-50/90 dark:bg-ioc-panel2 text-slate-800 dark:text-ioc-text text-xs font-bold max-w-[125px] truncate outline-hidden cursor-pointer shadow-2xs">
        <Building2 size={13} className="text-sky-600 dark:text-ioc-accent shrink-0" aria-hidden />
        <span className="truncate">{cur?.name || 'Chưa có site'}</span>
        <ChevronDown size={12} className={clsx('text-slate-400 shrink-0 transition-transform', open && 'rotate-180 text-ioc-accent')} aria-hidden />
      </button>
      {open && (
        <div className="absolute top-full left-0 mt-1.5 w-72 sm:w-80 max-sm:fixed max-sm:top-14 max-sm:left-2 max-sm:right-2 max-sm:w-auto bg-white dark:bg-ioc-panel border border-slate-200 dark:border-ioc-border2 rounded-2xl shadow-xl z-[250] py-2 flex flex-col gap-1 backdrop-blur-md animate-in fade-in slide-in-from-top-2 duration-150">
          <div className="px-3 py-1.5 border-b border-slate-100 dark:border-ioc-border flex items-center justify-between">
            <span className="text-xs font-bold text-slate-800 dark:text-ioc-text uppercase tracking-wider flex items-center gap-1.5">
              <Building2 size={14} className="text-ioc-accent" aria-hidden />
              <span>{communeMode ? 'Chọn địa bàn Xã / Phường' : 'Chọn cơ sở / Site'}</span>
            </span>
          </div>
          {sites.length > 3 && (
            <div className="px-2.5 pt-1 pb-1">
              <div className="relative">
                <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-ioc-dim" aria-hidden />
                <input type="text" value={q} onChange={(e) => setQ(e.target.value)} autoFocus
                  placeholder={communeMode ? 'Tìm kiếm xã / phường...' : 'Tìm kiếm cơ sở / site...'}
                  className="w-full pl-8 pr-2.5 py-1 text-xs bg-slate-50 dark:bg-ioc-panel2 border border-slate-200 dark:border-ioc-border rounded-lg text-slate-800 dark:text-ioc-text placeholder:text-slate-400 dark:placeholder:text-ioc-dim focus:outline-hidden focus:border-ioc-accent" />
              </div>
            </div>
          )}
          <div className="max-h-60 overflow-y-auto px-1.5 space-y-1 py-1">
            {sites.length === 0 ? (
              <div className="p-3 text-center text-xs text-slate-400 dark:text-ioc-dim">Không có danh sách cơ sở</div>
            ) : list.map((s) => {
              const on = cur && sameSite(cur, s.id);
              return (
                <button key={s.id ?? s.code} type="button" onClick={() => pick(s)}
                  className={clsx('w-full flex items-center justify-between p-2 rounded-xl text-left transition-all cursor-pointer',
                    on ? 'border border-slate-200 dark:border-ioc-border text-sky-600 font-bold' : 'hover:bg-slate-50 dark:hover:bg-ioc-panel2 border border-transparent text-slate-700 dark:text-ioc-text')}>
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className={clsx('w-7 h-7 rounded-lg flex items-center justify-center text-xs shrink-0', on ? 'bg-sky-600 text-white shadow-xs' : 'bg-slate-100 dark:bg-ioc-panel2 text-slate-500 dark:text-ioc-dim')}>
                      <Building2 size={14} aria-hidden />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs truncate font-bold">{s.name || `Cơ sở ${s.code || s.id}`}</div>
                      <div className="text-[10px] text-slate-400 dark:text-ioc-muted truncate">{s.code ? `Mã: ${s.code}` : s.address || 'Cơ sở giám sát'}</div>
                    </div>
                  </div>
                  <div className="shrink-0 ml-2">
                    {on ? (
                      <div className="w-5 h-5 rounded-full bg-ioc-accent text-ioc-accent-ink flex items-center justify-center shadow-xs"><Check size={12} strokeWidth={3} aria-hidden /></div>
                    ) : <div className="w-4 h-4 rounded-full border border-slate-300 dark:border-ioc-border2" />}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

/** Kiểu dashboard có thẻ chọn site trên header (bản gốc: ne || Oe trong Header của MainLayout) */
const SITE_DASHBOARDS = new Set(['kcn_ioc', 'kcn_stats', 'platform_stats', 'kcn', 'kcnhungphu', 'platform', 'ioc', 'industrial', 'smart_city', 'xa_phuong', 'xaphuong', 'commune', 'public_security', 'urban_security']);
const COMMUNE_DASHBOARDS = new Set(['xa_phuong', 'xaphuong', 'commune', 'public_security', 'urban_security']);

/**
 * Header theo MainLayout bản gốc. menuLayoutMode = left_docked: header bắt đầu sau menu trái
 * (headerLeftClass), nút ☰ chỉ hiện dưới lg; Dashboard hiện thẻ chọn Cơ sở thay cho tiêu đề.
 */
export function Topbar({ onMenu, admin = false, menuLayoutMode = 'left_drawer', sidebarCollapsed = false, headerLeftClass = 'left-0', dashboardType }) {
  const { user, organizationId } = useAuth();
  const { pathname, search } = useLocation();
  const logicalPath = admin ? pathname : stripSectorPrefix(pathname);
  const activeSector = activeSectorFromLocation(pathname, search);
  const slot = useHeaderSlot();
  const title = usePageTitle(admin);
  const docked = menuLayoutMode === 'left_docked';
  const compact = docked && !sidebarCollapsed;
  const org = user?.organizations?.find((o) => Number(o.id) === Number(organizationId));
  const isDashboard = ['/', '/dashboard', '/org', '/org/dashboard'].includes(logicalPath.replace(/\/+$/, '') || '/') || logicalPath.startsWith('/org/dashboard');
  const siteCard = isDashboard && SITE_DASHBOARDS.has(dashboardType);
  // Dashboard sát hạch của bản gốc không có chip thời tiết
  const examDash = IS_DEMO && isDashboard && activeSector === 'sat-hach';
  const hasTabs = !!slot?.used;
  const sites = useSites(admin ? null : organizationId);
  const site = sites[0];

  const weather = parseWeather(useApi(admin ? null : '/weather/current', {
    lat: site?.latitude != null ? Number(Number(site.latitude).toFixed(2)) : 20.91,
    lon: site?.longitude != null ? Number(Number(site.longitude).toFixed(2)) : 106.7,
    organization_id: organizationId ?? 112, location_name: site?.name ?? 'Chi nhánh HCM', short_name: site?.name ?? 'Chi nhánh HCM',
  }, { staleTime: 10 * 60e3 }).data);
  const locName = weather?.locationName || site?.name || org?.name || 'Chưa có site';
  const shortName = weather?.shortName || site?.name || org?.name || 'Chưa có site';
  const notif = useApi(admin ? null : '/notifications/count', { organization_id: organizationId ?? 112 }, { staleTime: 60e3 }).data;
  const unread = notif?.unread ?? notif?.count ?? 0;

  useEffect(() => {
    document.body.classList.toggle('has-mobile-header-tabs', hasTabs);
    return () => document.body.classList.remove('has-mobile-header-tabs');
  }, [hasTabs]);

  // Bản gốc (Rr): ở chế độ docked, khối trái ẩn trên lg khi không có gì để hiện (trang có thanh tab trên header)
  const leftEmpty = docked && !(siteCard || (!hasTabs && (isDashboard || title)));

  return (
    <header className={clsx('fixed top-0 right-0 h-14 sm:h-16 bg-white dark:bg-ioc-panel border-b border-slate-200 dark:border-ioc-border flex items-center justify-between px-3 sm:px-4 z-[150] transition-[left] duration-200 ease-out', headerLeftClass)}>
      <div className={clsx('items-center gap-3 shrink-0 min-w-0', leftEmpty ? 'flex lg:hidden mr-3 lg:mr-0' : ['flex', compact ? 'mr-2 xl:mr-3' : 'mr-3'])}>
        <button type="button" onClick={onMenu} data-testid="header-menu-toggle-btn" title="Thu gọn / Mở rộng thanh điều hướng"
          className={clsx('w-9 h-9 items-center justify-center rounded-lg border border-slate-200 dark:border-ioc-border bg-slate-50 dark:bg-ioc-panel2 text-slate-600 dark:text-ioc-muted hover:bg-slate-100 dark:hover:bg-ioc-panel hover:text-ioc-accent cursor-pointer shrink-0 transition-colors', docked ? 'flex lg:hidden' : 'flex')}>
          <Menu size={20} aria-hidden />
        </button>
        {siteCard && IS_DEMO ? <SectorSwitcher /> : siteCard ? (
          <SiteSwitcher sites={sites} orgName={org?.name} compact={compact} communeMode={COMMUNE_DASHBOARDS.has(dashboardType)} />
        ) : hasTabs ? null : isDashboard ? (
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
        ) : title ? (
          <h1 data-testid="header-page-title" className="text-sm sm:text-base font-semibold text-slate-800 dark:text-slate-100 m-0 max-w-[220px] sm:max-w-[320px] truncate select-none leading-tight">{title}</h1>
        ) : null}
      </div>

      {/* Chỗ đặt thanh tab của trang: giữa header trên lg; dưới lg thành hàng tab cố định ngay dưới header (header-mobile-tabs) */}
      <div ref={slot?.setNode} data-testid={hasTabs ? 'header-tabs-slot' : undefined}
        className={clsx(!hasTabs ? 'hidden' : [
          'fixed top-14 sm:top-16 left-0 right-0 h-10 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-ioc-border z-[145] px-2 flex items-center overflow-x-auto scrollbar-none shadow-xs overscroll-contain',
          'lg:static lg:h-auto lg:bg-transparent lg:dark:bg-transparent lg:backdrop-blur-none lg:border-0 lg:shadow-none lg:z-auto lg:flex-1 lg:min-w-0 lg:max-w-full lg:my-auto lg:py-0.5 lg:px-1 lg:mr-2',
        ])} />

      <div className="flex items-center gap-1.5 shrink-0">
        {!admin && !examDash && (
          <div className="flex items-center gap-1.5 shrink-0 border-r border-slate-200 dark:border-ioc-border pr-2 sm:pr-2.5 mr-0.5">
            <button type="button" data-testid="header-weather-btn" className="ioc-hbtn h-9 px-2 sm:px-3 items-center gap-1.5 sm:gap-2 shrink-0"
              onClick={() => window.dispatchEvent(new CustomEvent('vms:toggle-kcn-weather'))}
              title={`Thời tiết ${locName}: ${weather?.temp ?? '—'}°C · ${weather?.cond ?? 'Đang tải...'} (Bấm để xem chi tiết)`}>
              <CloudSun size={16} className="text-amber-500 shrink-0" aria-hidden />
              <span className="inline sm:hidden text-xs font-bold tabular-nums">{weather ? `${Math.round(weather.temp)}°` : '—'}</span>
              {compact ? (
                <>
                  <span className="hidden sm:inline 2xl:hidden text-xs font-bold tabular-nums">{weather ? `${Math.round(weather.temp)}°C` : '—'}</span>
                  <span className="hidden 2xl:inline text-xs font-bold tabular-nums">{weather ? `${weather.temp}°C · ${shortName}` : 'Đang tải...'}</span>
                </>
              ) : (
                <span className="hidden sm:inline text-xs font-bold tabular-nums">{weather ? `${weather.temp}°C · ${shortName}` : 'Đang tải...'}</span>
              )}
            </button>
          </div>
        )}
        {!admin && (
          <div className="relative">
            <button type="button" data-testid="header-speaker-ptt-btn" aria-expanded="false" title="Đàm thoại & Loa thông báo IP"
              className="ioc-hbtn h-9 w-9 p-0 justify-center relative">
              <Mic size={19} className="shrink-0" aria-hidden />
            </button>
          </div>
        )}
        {!admin && (
          <div className="relative">
            <button type="button" className="ioc-hbtn h-9 w-9 p-0 justify-center relative" aria-expanded="false" data-testid="header-notifications-btn" title={`Thông báo (${unread > 99 ? '99+' : unread})`}>
              <Bell size={20} className="shrink-0" aria-hidden />
              {unread > 0 && (
                <span data-testid="bell-unread-badge" className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 bg-ioc-danger text-white text-[10px] font-bold rounded-full flex items-center justify-center leading-none tabular-nums shadow-xs">
                  {unread > 99 ? '99+' : unread}
                </span>
              )}
            </button>
          </div>
        )}
        <UserMenu compact={compact} />
      </div>
    </header>
  );
}
