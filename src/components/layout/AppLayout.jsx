import { Suspense, useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import clsx from 'clsx';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { HeaderSlotProvider } from './HeaderSlot';
import { PageLoader } from '@/components/ui/Spinner';
import { ErrorBoundary } from './ErrorBoundary';

/**
 * Khung trang theo MainLayout bản gốc: header cố định (h-14 / sm:h-16), menu là drawer trái
 * mở bằng nút ☰, nền mờ bg-black/60. Con trực tiếp của <main> được đệm p-4 (max-md:p-2).
 */
export function AppLayout({ nav, admin = false }) {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <HeaderSlotProvider>
      <div className="min-h-full bg-slate-50 dark:bg-ioc-bg text-slate-800 dark:text-ioc-text">
        <div className={clsx('fixed inset-0 bg-black/60 z-[199999] transition-all duration-200 ease-in-out', open ? 'opacity-100 visible' : 'opacity-0 invisible')}
          onClick={() => setOpen(false)} aria-hidden />
        <Sidebar nav={nav} open={open} onClose={() => setOpen(false)} />
        <Topbar admin={admin} onMenu={() => setOpen((o) => !o)} />
        <main data-testid="main-content-wrapper"
          className="flex-1 min-w-0 overflow-x-hidden w-full max-w-full box-border [&>*]:min-w-0 [&>*]:max-w-full [&>*]:p-4 max-md:[&>*]:p-2 pt-14 sm:pt-16">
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
