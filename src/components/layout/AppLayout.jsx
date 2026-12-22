import { Suspense, useEffect, useLayoutEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import clsx from 'clsx';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { HeaderSlotProvider } from './HeaderSlot';
import { PageLoader } from '@/components/ui/Spinner';
import { ErrorBoundary } from './ErrorBoundary';
import { useAuth } from '@/lib/auth';
import { isHrmSoftPath } from '@/lib/hrmRoles';

/**
 * HRM (bản gốc PR #1): các trang thiết kế lại dùng cỡ chữ gốc 14px, không có data-font-scale (CSS px);
 * các trang của app AIOC gốc chạy với tài khoản HRM ở data-font-scale="base" (16px).
 * Tài khoản demo giữ nguyên data-font-scale="sm" (14px) của index.html.
 */
function useHrmFontScale(isHrm, soft) {
  useLayoutEffect(() => {
    if (!isHrm) return undefined;
    const de = document.documentElement;
    const prev = de.getAttribute('data-font-scale');
    if (soft) { de.removeAttribute('data-font-scale'); de.style.fontSize = ''; }
    else { de.setAttribute('data-font-scale', 'base'); de.style.fontSize = '16px'; }
    return () => {
      if (prev == null) de.removeAttribute('data-font-scale'); else de.setAttribute('data-font-scale', prev);
      de.style.fontSize = '';
    };
  }, [isHrm, soft]);
}

/** Nền trang HRM (theme.css: body = 2 vệt sáng xanh + --page #eef2f8) */
const HRM_SOFT_BG = 'bg-[#eef2f8] bg-[radial-gradient(900px_500px_at_100%_0%,rgba(56,189,248,.10),transparent_70%),radial-gradient(700px_500px_at_0%_100%,rgba(2,132,199,.05),transparent_70%)] bg-fixed text-[#17233c] dark:bg-[#0a0f1a] dark:bg-none dark:text-[#e8eefb]';

/**
 * Khung trang theo MainLayout bản gốc: header cố định (h-14 / sm:h-16), menu là drawer trái
 * mở bằng nút ☰, nền mờ bg-black/60. Con trực tiếp của <main> được đệm p-4 (max-md:p-2).
 */
export function AppLayout({ nav, admin = false }) {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const { isHrm } = useAuth();
  const soft = isHrm && !admin && isHrmSoftPath(pathname);
  useHrmFontScale(isHrm && !admin, soft);
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <HeaderSlotProvider>
      <div className={clsx('min-h-full', soft ? HRM_SOFT_BG : 'bg-slate-50 dark:bg-ioc-bg text-slate-800 dark:text-ioc-text')}>
        <div className={clsx('fixed inset-0 z-[199999]', soft ? 'bg-[rgba(15,23,42,.45)] dark:bg-black/60' : 'bg-black/60', ' transition-all duration-200 ease-in-out', open ? 'opacity-100 visible' : 'opacity-0 invisible')}
          onClick={() => setOpen(false)} aria-hidden />
        <Sidebar nav={nav} open={open} onClose={() => setOpen(false)} hrm={isHrm && !admin ? (soft ? 'soft' : 'built') : null} />
        <Topbar admin={admin} hrmSoft={soft} onMenu={() => setOpen((o) => !o)} />
        <main data-testid="main-content-wrapper"
          className={clsx('flex-1 min-w-0 overflow-x-hidden w-full max-w-full box-border [&>*]:min-w-0 [&>*]:max-w-full [&>*]:p-4 max-md:[&>*]:p-2', soft ? 'pt-[64px]' : 'pt-14 sm:pt-16')}>
          <div className="app-page-container flex-1 flex flex-col w-full max-w-full min-w-0 min-h-full pb-8">
            <ErrorBoundary key={pathname}>
              <Suspense fallback={<PageLoader />}><Outlet /></Suspense>
            </ErrorBoundary>
          </div>
        </main>
      </div>
    </HeaderSlotProvider>
  );
}
