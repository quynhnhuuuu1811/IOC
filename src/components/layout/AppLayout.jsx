import { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import clsx from 'clsx';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { ChatbotWidget } from './ChatbotWidget';
import { HeaderSlotProvider } from './HeaderSlot';
import { PageLoader } from '@/components/ui/Spinner';
import { ErrorBoundary } from './ErrorBoundary';
import { menuForSector, useOrgBusiness, useOrgMenu } from '@/app/navigation';
import { findSector } from '@/features/dashboard/sectors';
import { activeSectorFromLocation, saveSector, stripSectorPrefix } from '@/features/dashboard/sectorChoice';

const COLLAPSE_KEY = 'vms_left_sidebar_collapsed';

/** Biến màu thương hiệu bản gốc gắn vào <html style> (branding mặc định #0284c7) */
const BRAND_VARS = {
  '--brand-primary': '#0284c7', '--brand-primary-hover': '#0065a8', '--brand-primary-active': '#004c8f', '--brand-primary-text': '#ffffff',
  '--brand-primary-bg': 'rgba(2, 132, 199, 0.16)', '--brand-primary-border': 'rgba(2, 132, 199, 0.35)',
  '--color-primary': '#0284c7', '--color-primary-hover': '#0065a8', '--color-primary-active': '#004c8f', '--color-primary-dark': '#004c8f',
  '--color-primary-light': 'rgba(2, 132, 199, 0.16)', '--color-primary-light-hover': '#0065a8', '--color-primary-text': '#ffffff',
  '--btn-brand-primary': '#0284c7', '--btn-brand-primary-hover': '#0065a8', '--btn-brand-primary-text': '#ffffff',
  '--ioc-brand-1': '#0284c7', '--ioc-brand-hover': '#0065a8',
};

/**
 * Khung trang theo MainLayout bản gốc, điều khiển bởi cấu hình tổ chức (layout_config):
 * - left_docked: menu trái cố định 220px (thu gọn 64px, nhớ ở localStorage vms_left_sidebar_collapsed),
 *   header + nội dung lùi vào lg:ml-[220px]; dưới lg menu thành drawer mở bằng ☰
 * - left_drawer: menu là drawer mở bằng ☰
 * <html> nhận data-menu-layout-mode / data-sidebar-collapsed / data-enterprise-theme như bản gốc.
 * /monitoring (và /org/floorplan trên lg) chiếm đúng chiều cao màn hình, không cuộn trang.
 */
export function AppLayout({ admin = false }) {
  const biz = useOrgBusiness();
  const orgMenu = useOrgMenu(biz);
  // Khi cấu hình chưa tải xong dùng chế độ đã nhớ (bản gốc đọc cache company_business / vms_menu_layout_mode)
  const mode = biz.loading ? (localStorage.getItem('vms_menu_layout_mode') || 'left_drawer') : biz.menuLayoutMode;
  useEffect(() => { if (!biz.loading) localStorage.setItem('vms_menu_layout_mode', biz.menuLayoutMode); }, [biz.loading, biz.menuLayoutMode]);
  const docked = mode === 'left_docked';
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(COLLAPSE_KEY) === 'true');
  const { pathname, search } = useLocation();
  // Lĩnh vực demo: ưu tiên tiền tố đường dẫn /<sectorId>/..., tiếp theo ?linhvuc=, cuối cùng sessionStorage
  const sectorId = activeSectorFromLocation(pathname, search);
  useEffect(() => { if (sectorId) saveSector(sectorId); }, [sectorId]);
  const menu = useMemo(() => menuForSector(orgMenu, findSector(sectorId)), [orgMenu, sectorId]);

  const toggleCollapse = useCallback(() => {
    setCollapsed((c) => {
      const v = !c;
      localStorage.setItem(COLLAPSE_KEY, String(v));
      window.dispatchEvent(new CustomEvent('vms:sidebar-collapsed-changed', { detail: { collapsed: v } }));
      setTimeout(() => window.dispatchEvent(new Event('resize')), 200);
      return v;
    });
  }, []);
  const onMenu = useCallback(() => {
    if (docked && window.innerWidth >= 1024) toggleCollapse();
    else setMobileOpen((o) => !o);
  }, [docked, toggleCollapse]);

  useEffect(() => setMobileOpen(false), [pathname]);
  useEffect(() => {
    const onResize = () => { if (window.innerWidth >= 1024) setMobileOpen(false); };
    const onKey = (e) => e.key === 'Escape' && setMobileOpen(false);
    window.addEventListener('resize', onResize);
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('resize', onResize); window.removeEventListener('keydown', onKey); };
  }, []);

  useEffect(() => {
    const h = document.documentElement;
    h.dataset.menuLayoutMode = mode;
    h.dataset.sidebarCollapsed = String(!!(docked && collapsed));
    window.dispatchEvent(new CustomEvent('vms:layout-state-changed', { detail: { menuLayoutMode: mode, sidebarCollapsed: !!(docked && collapsed) } }));
  }, [mode, docked, collapsed]);
  useEffect(() => {
    const h = document.documentElement;
    if (biz.themeKey) h.dataset.enterpriseTheme = biz.themeKey; else delete h.dataset.enterpriseTheme;
  }, [biz.themeKey]);
  useEffect(() => {
    const h = document.documentElement;
    for (const [k, v] of Object.entries(BRAND_VARS)) h.style.setProperty(k, v);
    return () => {
      for (const k of Object.keys(BRAND_VARS)) h.style.removeProperty(k);
      delete h.dataset.menuLayoutMode; delete h.dataset.sidebarCollapsed; delete h.dataset.enterpriseTheme;
    };
  }, []);

  const logicalPath = stripSectorPrefix(pathname);
  const monitoring = logicalPath === '/monitoring' || logicalPath.startsWith('/monitoring/');
  const fullHeight = monitoring || logicalPath.startsWith('/org/floorplan');
  const aiDetail = /^\/ai-modules\/[^/]+/.test(logicalPath);
  const shift = docked
    ? collapsed ? 'w-full max-w-full ml-0 lg:ml-16 lg:w-[calc(100%-4rem)] lg:max-w-[calc(100%-4rem)]' : 'w-full max-w-full ml-0 lg:ml-[220px] lg:w-[calc(100%-220px)] lg:max-w-[calc(100%-220px)]'
    : 'w-full max-w-full ml-0';
  const headerLeft = docked ? (collapsed ? 'left-0 lg:left-16' : 'left-0 lg:left-[220px]') : 'left-0';
  const lockMon = monitoring && 'h-screen max-h-screen overflow-hidden';
  const lockLg = fullHeight && 'lg:h-screen lg:max-h-screen lg:overflow-hidden';

  return (
    <HeaderSlotProvider>
      <div className={clsx('min-h-screen flex w-full max-w-full overflow-x-hidden bg-slate-50 dark:bg-ioc-bg', lockMon, lockLg)}>
        <div className={clsx('fixed inset-0 bg-black/60 z-[199999] transition-all duration-200 ease-in-out', docked && 'lg:hidden', mobileOpen ? 'opacity-100 visible' : 'opacity-0 invisible')}
          onClick={() => setMobileOpen(false)} aria-hidden />
        <Sidebar menu={menu} loading={biz.loading && !menu.groups.length} mode={mode} collapsed={docked ? collapsed : false}
          mobileOpen={mobileOpen} onMobileClose={() => setMobileOpen(false)} onToggleCollapse={toggleCollapse} />
        <div data-testid="main-content-wrapper" className={clsx('flex-1 flex flex-col min-h-screen min-w-0 box-border transition-all duration-200 ease-out', shift, lockMon, lockLg)}>
          <Topbar admin={admin} onMenu={onMenu} menuLayoutMode={mode} sidebarCollapsed={docked ? collapsed : false} headerLeftClass={headerLeft}
            dashboardType={biz.layoutConfig.dashboard_type} />
          <main className={clsx(
            'flex-1 flex flex-col min-h-0 min-w-0 overflow-x-hidden',
            monitoring && 'overflow-hidden h-[100dvh] max-h-[100dvh]',
            fullHeight ? 'lg:overflow-hidden lg:h-[100dvh] lg:max-h-[100dvh]' : 'overflow-y-auto',
            'w-full max-w-full box-border [&>*]:min-w-0 [&>*]:max-w-full [&>*]:p-4 max-md:[&>*]:p-2',
            aiDetail && 'page-content--ai-detail',
            'pt-14 sm:pt-16',
            // body.has-mobile-header-tabs (do Topbar gắn khi trang có thanh tab): chừa chỗ cho hàng tab dưới header
            'max-lg:[.has-mobile-header-tabs_&]:pt-[calc(3.5rem+40px)] sm:max-lg:[.has-mobile-header-tabs_&]:pt-[calc(4rem+40px)]',
          )}>
            <div className={clsx(
              'app-page-container flex-1 flex flex-col w-full max-w-full min-w-0 min-h-full',
              monitoring && 'h-full max-h-full overflow-hidden [&>*]:min-h-0 [&>*]:h-full [&>*]:max-h-full',
              fullHeight ? 'lg:pb-4 max-md:pb-2 pb-4 lg:h-full lg:max-h-full lg:overflow-hidden lg:[&>*]:min-h-0 lg:[&>*]:h-full lg:[&>*]:max-h-full' : 'pb-8',
            )}>
              <ErrorBoundary key={`${sectorId || 'org'}:${pathname}`}>
                <Suspense fallback={<PageLoader />}><Outlet /></Suspense>
              </ErrorBoundary>
            </div>
          </main>
        </div>
        {!admin && <ChatbotWidget />}
      </div>
    </HeaderSlotProvider>
  );
}
