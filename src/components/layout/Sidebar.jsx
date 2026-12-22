import { NavLink } from 'react-router-dom';
import clsx from 'clsx';
import { X, GitBranch } from 'lucide-react';
import { useApi, listOf, assetUrl } from '@/lib/api';
import { AI_MENU } from '@/app/navigation';

/** Mục "Dịch Vụ": thứ tự + nhãn như bản gốc (bản gốc dùng nhãn i18n, không dùng tên API), chỉ hiện module tổ chức đang bật */
function useAiItems(enabled) {
  const q = useApi(enabled ? '/ai-modules' : null, { include_categories: true, limit: 500, organization_id: 112 }, { staleTime: 5 * 60e3 });
  const mods = listOf(q.data);
  const byCode = Object.fromEntries(mods.map((m) => [m.code?.toUpperCase(), m]));
  return AI_MENU
    .filter(([code]) => !mods.length || (byCode[code] && byCode[code].company_is_enabled !== false))
    .map(([code, label, icon]) => ({ to: `/ai-modules/${code.toLowerCase()}`, label, icon }));
}

const linkCls = ({ isActive }) => clsx(
  'flex items-center rounded-lg no-underline relative transition-all duration-150 cursor-pointer min-h-[36px] px-3 py-1.5 gap-2.5',
  isActive
    ? 'bg-brand-primary/10 dark:bg-brand-primary/15 text-brand-primary font-bold border-l-4 border-brand-primary shadow-2xs'
    : 'text-slate-700 dark:text-ioc-muted hover:bg-slate-100 dark:hover:bg-ioc-panel2 hover:text-slate-900 dark:hover:text-ioc-text font-medium',
);

function Item({ it, onNavigate }) {
  return (
    <li className="m-0 p-0">
      <NavLink to={it.to} title={it.label} onClick={onNavigate} className={linkCls} end={it.to === '/dashboard'}>
        {({ isActive }) => (
          <>
            <span className={clsx('flex items-center justify-center flex-shrink-0', isActive ? 'text-brand-primary' : 'text-slate-500 dark:text-ioc-dim')}>
              <it.icon size={18} aria-hidden />
            </span>
            <span className="text-xs font-semibold whitespace-nowrap overflow-hidden text-ellipsis select-none">{it.label}</span>
          </>
        )}
      </NavLink>
    </li>
  );
}

/** Drawer trái (menuLayoutMode = left_drawer của bản gốc): mở bằng nút ☰ ở header */
export function Sidebar({ nav, open, onClose }) {
  const aiItems = useAiItems(nav.some((g) => g.ai));
  const groups = nav.filter((g) => g.group !== 'footer');
  const footer = nav.find((g) => g.group === 'footer');
  return (
    <aside
      data-testid="app-sidebar"
      aria-hidden={!open}
      className={clsx(
        'fixed left-0 top-0 bottom-0 flex flex-col bg-white dark:bg-ioc-panel border-r border-slate-200 dark:border-ioc-border text-slate-800 dark:text-ioc-text transition-all duration-200 ease-out will-change-transform z-[200000] w-[280px] sm:w-[320px] max-w-[85vw]',
        open ? 'translate-x-0 shadow-[6px_0_30px_rgba(0,0,0,0.35)]' : '-translate-x-full invisible',
      )}
    >
      <div className="flex items-center justify-between px-4 h-14 sm:h-16 border-b border-slate-100 dark:border-ioc-border relative shrink-0">
        <div className="flex items-center gap-2 h-full min-w-0">
          <div className="flex items-center justify-start flex-shrink-0 overflow-hidden h-11 w-auto max-w-[172px]">
            <img src={assetUrl('/branding/logo.png')} alt="" className="h-full w-auto object-contain" />
          </div>
        </div>
        <button type="button" onClick={onClose} title="Đóng menu"
          className="flex w-8 h-8 rounded-lg items-center justify-center cursor-pointer transition-all flex-shrink-0 border border-slate-200 dark:border-ioc-border bg-slate-50 dark:bg-ioc-panel2 text-slate-500 dark:text-ioc-dim hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950 dark:hover:text-rose-400 hover:border-rose-200">
          <X size={18} aria-hidden />
        </button>
      </div>
      <nav className="flex-1 py-3 px-2 overflow-y-auto" aria-label="Điều hướng chính">
        <div className="flex flex-col gap-2.5">
          {groups.map((g) => {
            const items = g.ai ? aiItems : g.items;
            if (!items.length) return null;
            return (
              <div key={g.group} className="flex flex-col gap-0.5">
                <div className="text-[9px] font-bold text-slate-400 dark:text-ioc-dim px-3 pt-2 pb-0.5 tracking-widest select-none uppercase">{g.group}</div>
                <ul className="flex flex-col gap-0.5 m-0 p-0 list-none">
                  {items.map((it) => <Item key={it.to} it={it} onNavigate={onClose} />)}
                </ul>
              </div>
            );
          })}
        </div>
      </nav>
      {footer && (
        <div className="py-2 px-2 border-t border-slate-200 dark:border-ioc-border flex flex-col gap-1.5">
          <ul className="flex flex-col gap-0.5 m-0 p-0 list-none">
            {footer.items.map((it) => <Item key={it.to} it={it} onNavigate={onClose} />)}
          </ul>
          <div className="flex justify-start px-1.5">
            <span className="inline-flex items-center rounded-lg border border-slate-200/70 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 text-slate-500 dark:text-slate-400 font-mono text-[11px] font-medium select-none gap-1.5 px-2.5 py-1">
              <GitBranch size={12} className="shrink-0 opacity-70" aria-hidden />
              <span className="truncate">v2.0.8</span>
            </span>
          </div>
        </div>
      )}
    </aside>
  );
}
