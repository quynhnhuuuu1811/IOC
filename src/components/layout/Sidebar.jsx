import { NavLink, useLocation } from 'react-router-dom';
import clsx from 'clsx';
import { X, GitBranch, ChevronsLeft, ChevronsRight } from 'lucide-react';

/**
 * Menu trái theo Sidebar-*.js bản gốc. menuLayoutMode:
 * - left_docked: cố định bên trái (lg:w-[220px], thu gọn lg:w-16 chỉ còn biểu tượng), dưới lg thành drawer
 * - left_drawer: drawer mở bằng nút ☰ ở header
 * Mục đang chọn tô theo --brand-primary (#0284c7 = sky-600, như html style của bản gốc); lớp
 * bg-brand-primary/10 của bản gốc không sinh CSS nên mục đang chọn không có nền.
 */
function isActive(pathname, path) {
  const p = path.split('?')[0];
  return pathname === p || pathname.startsWith(p + '/');
}

function Item({ it, collapsed, onNavigate }) {
  const { pathname } = useLocation();
  const on = isActive(pathname, it.path);
  const Icon = it.icon;
  return (
    <li className="m-0 p-0">
      <NavLink
        to={it.path}
        title={it.label}
        onClick={onNavigate}
        className={clsx(
          'flex items-center rounded-lg no-underline relative transition-all duration-150 cursor-pointer min-h-[36px]',
          collapsed ? 'justify-center p-2' : 'px-3 py-1.5 gap-2.5',
          on
            ? 'text-sky-600 font-bold border-l-4 border-sky-600 shadow-2xs'
            : 'text-slate-700 dark:text-ioc-muted hover:bg-slate-100 dark:hover:bg-ioc-panel2 hover:text-slate-900 dark:hover:text-ioc-text font-medium',
        )}
      >
        <span className={clsx('flex items-center justify-center flex-shrink-0', on ? 'text-sky-600' : 'text-slate-500 dark:text-ioc-dim')}>
          <Icon size={18} aria-hidden />
        </span>
        {!collapsed && <span className="text-xs font-semibold whitespace-nowrap overflow-hidden text-ellipsis select-none">{it.label}</span>}
      </NavLink>
    </li>
  );
}

const btnBase = 'w-8 h-8 rounded-lg items-center justify-center cursor-pointer transition-all flex-shrink-0 border border-slate-200 dark:border-ioc-border bg-slate-50 dark:bg-ioc-panel2';
const closeCls = 'text-slate-500 dark:text-ioc-dim hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950 dark:hover:text-rose-400 hover:border-rose-200';

export function Sidebar({ menu, loading = false, mode = 'left_drawer', collapsed = false, mobileOpen = false, onMobileClose, onToggleCollapse }) {
  const docked = mode === 'left_docked';
  const k = docked ? !!collapsed && !mobileOpen : false; // chỉ thu gọn khi docked và không mở dạng drawer
  const close = () => { if (!docked || mobileOpen) onMobileClose?.(); };
  return (
    <aside
      data-testid="app-sidebar"
      data-mode={mode}
      className={clsx(
        'fixed left-0 top-0 bottom-0 flex flex-col pb-safe bg-white dark:bg-ioc-panel border-r border-slate-200 dark:border-ioc-border text-slate-800 dark:text-ioc-text transition-all duration-200 ease-out will-change-transform',
        docked
          ? [collapsed ? 'lg:w-16' : 'lg:w-[220px]', 'w-[280px] sm:w-[320px] max-w-[85vw] max-lg:z-[200000] lg:z-[140]',
            mobileOpen ? 'translate-x-0 shadow-[6px_0_30px_rgba(0,0,0,0.35)]' : 'max-lg:-translate-x-full lg:translate-x-0 shadow-none']
          : ['z-[200000] w-[280px] sm:w-[320px] max-w-[85vw]', mobileOpen ? 'translate-x-0 shadow-[6px_0_30px_rgba(0,0,0,0.35)]' : '-translate-x-full shadow-none'],
      )}
    >
      <div className={clsx('flex items-center h-14 sm:h-16 border-b border-slate-100 dark:border-ioc-border relative shrink-0', k ? 'justify-center px-2' : 'justify-between px-4')}>
        {!k && (
          <div className="flex items-center gap-2 h-full min-w-0">
            {/* Tổ chức không cấu hình logo (branding.logo_url rỗng) → khung logo trống như bản gốc */}
            <div data-testid="sidebar-brand-logo-container" className="flex items-center justify-start flex-shrink-0 overflow-hidden h-11 w-auto max-w-[172px]" />
          </div>
        )}
        {docked ? (
          <div className="flex items-center gap-1.5">
            <button type="button" data-testid="sidebar-toggle-btn" onClick={onToggleCollapse}
              title={k ? 'Mở rộng menu' : 'Thu gọn menu'}
              className={clsx('hidden lg:flex', btnBase, 'text-slate-600 dark:text-ioc-dim hover:text-ioc-accent hover:border-ioc-accent hover:bg-slate-100 dark:hover:bg-ioc-panel')}>
              {k ? <ChevronsRight size={18} aria-hidden /> : <ChevronsLeft size={18} aria-hidden />}
            </button>
            <button type="button" onClick={onMobileClose} title="Đóng menu" className={clsx('flex lg:hidden', btnBase, closeCls)}>
              <X size={18} aria-hidden />
            </button>
          </div>
        ) : (
          <button type="button" onClick={onMobileClose} title="Đóng menu" className={clsx('flex', btnBase, closeCls)}>
            <X size={18} aria-hidden />
          </button>
        )}
      </div>

      {loading ? (
        <div className="flex-1 py-3 px-2 flex flex-col gap-2.5 animate-pulse overflow-hidden">
          {[1, 2, 3].map((a) => (
            <div key={a} className="flex flex-col gap-1.5">
              {!k && <div className="h-2.5 w-20 bg-slate-200 dark:bg-ioc-panel2 rounded mx-3 my-1" />}
              {[1, 2, 3].map((d) => (
                <div key={d} className={clsx('flex items-center rounded-lg h-8 bg-slate-100/70 dark:bg-ioc-panel2/60', k ? 'justify-center mx-1' : 'px-3 gap-2.5')}>
                  <div className="w-4 h-4 rounded bg-slate-200 dark:bg-ioc-panel2 shrink-0" />
                  {!k && <div className="h-3 bg-slate-200 dark:bg-ioc-panel2 rounded w-24" />}
                </div>
              ))}
            </div>
          ))}
        </div>
      ) : (
        <nav className="flex-1 py-3 px-2 overflow-y-auto scrollbar-thin" aria-label="Điều hướng chính">
          <div className="flex flex-col gap-2.5">
            {menu.groups.map((g, n) => (
              <div key={g.id} className="flex flex-col gap-0.5">
                {k
                  ? n > 0 && <div className="border-t border-slate-200 dark:border-ioc-border my-1.5 mx-2" />
                  : <div className="text-[9px] font-bold text-slate-400 dark:text-ioc-dim px-3 pt-2 pb-0.5 tracking-widest select-none uppercase">{g.label}</div>}
                <ul className="flex flex-col gap-0.5 m-0 p-0 list-none">
                  {g.items.map((it) => <Item key={it.id} it={it} collapsed={k} onNavigate={close} />)}
                </ul>
              </div>
            ))}
          </div>
        </nav>
      )}

      <div className="py-2 px-2 border-t border-slate-200 dark:border-ioc-border flex flex-col gap-1.5">
        {menu.footer.length > 0 && (
          <ul className="flex flex-col gap-0.5 m-0 p-0 list-none">
            {menu.footer.map((it) => <Item key={it.id} it={it} collapsed={k} onNavigate={close} />)}
          </ul>
        )}
        <div className={clsx('flex', k ? 'justify-center' : 'justify-start px-1.5')}>
          <span data-testid="system-version-badge-static"
            className={clsx('inline-flex items-center rounded-lg border border-slate-200/70 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 text-slate-500 dark:text-slate-400 font-mono text-[11px] font-medium select-none',
              k ? 'justify-center px-1.5 py-1 w-full' : 'gap-1.5 px-2.5 py-1')}>
            <GitBranch size={12} className="shrink-0 opacity-70" aria-hidden />
            <span className="truncate">v2.0.8</span>
          </span>
        </div>
      </div>
    </aside>
  );
}
