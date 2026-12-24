import { NavLink, useLocation } from 'react-router-dom';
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

/** HRM: mục có ?tab= chỉ sáng khi đúng nhóm tab (Chấm công / Lịch sử / Nhân viên). */
const HRM_ATT_TABS = new Set(['attendance', 'timesheet', 'leave-requests', 'holidays', 'attendance-config', 'statistics']);
const HRM_EMP_TABS = new Set(['employees', 'departments', 'registration-approval']);

function useHrmIsOn() {
  const { pathname, search } = useLocation();
  const curPath = pathname.replace(/\/+$/, '') || '/';
  const tab = new URLSearchParams(search).get('tab');
  const isFacePath = curPath === '/cham-cong' || curPath === '/ai-modules/face';
  return (to) => {
    const u = new URL(to, 'http://x');
    const targetPath = u.pathname.replace(/\/+$/, '') || '/';
    const targetTab = u.searchParams.get('tab');
    if (isFacePath && (targetPath === '/cham-cong' || targetPath === '/ai-modules/face')) {
      if (targetTab === 'attendance') return !tab || HRM_ATT_TABS.has(tab);
      if (targetTab === 'employees') return HRM_EMP_TABS.has(tab);
      return targetTab === tab;
    }
    return targetPath === curPath && (!targetTab || targetTab === tab);
  };
}

function Item({ it, onNavigate, isOn }) {
  const cls = isOn ? () => linkCls({ isActive: isOn(it.to) }) : linkCls;
  return (
    <li className="m-0 p-0">
      <NavLink to={it.to} title={it.label} onClick={onNavigate} className={cls} end={it.to === '/dashboard'}>
        {({ isActive: navActive }) => { const isActive = isOn ? isOn(it.to) : navActive; return (
          <>
            <span className={clsx('flex items-center justify-center flex-shrink-0', isActive ? 'text-brand-primary' : 'text-slate-500 dark:text-ioc-dim')}>
              <it.icon size={18} aria-hidden />
            </span>
            <span className="text-xs font-semibold whitespace-nowrap overflow-hidden text-ellipsis select-none">{it.label}</span>
          </>
        ); }}
      </NavLink>
    </li>
  );
}

/* ---------- Drawer HRM ở các trang thiết kế lại (.side của dashboard.html, PR #1) ---------- */
function SoftItem({ it, on, onNavigate }) {
  return (
    <li>
      <NavLink to={it.to} title={it.label} onClick={onNavigate} aria-current={on ? 'page' : undefined}
        className={clsx('flex items-center gap-[10px] min-h-[36px] px-[12px] py-[6px] rounded-[8px] no-underline text-[12px] leading-[20px] border-l-4',
          on ? 'bg-[rgba(2,132,199,.1)] text-[#0284c7] dark:text-[#38bdf8] font-bold border-[#0284c7] dark:border-[#38bdf8]'
            : 'border-transparent text-[#334155] dark:text-[#93a7cc] font-semibold hover:bg-[#f1f5f9] dark:hover:bg-[#0c1220] hover:text-[#0f172a] dark:hover:text-[#f8fafc]')}>
        <it.icon size={18} strokeWidth={2} className={clsx('shrink-0', on ? 'text-[#0284c7] dark:text-[#38bdf8]' : 'text-[#64748b] dark:text-[#7e90b4]')} aria-hidden />
        {it.label}
      </NavLink>
    </li>
  );
}

function SoftSidebar({ nav, open, onClose }) {
  const isOn = useHrmIsOn();
  const groups = nav.filter((g) => g.group !== 'footer');
  const footer = nav.find((g) => g.group === 'footer');
  return (
    <aside data-testid="app-sidebar" aria-label="Điều hướng" aria-hidden={!open}
      className={clsx('fixed left-0 top-0 bottom-0 w-[320px] max-w-[85vw] flex flex-col bg-white dark:bg-[#0f1626] border-r border-[#e2e8f0] dark:border-[#1b2740] text-[14px] leading-[20px] transition-transform duration-200 ease-out z-[200000]',
        open ? 'translate-x-0 shadow-[6px_0_30px_rgba(0,0,0,.35)]' : '-translate-x-full invisible')}>
      <div className="h-[64px] flex items-center justify-between px-[16px] border-b border-[#e2e8f0] dark:border-[#1b2740] shrink-0">
        <img src={assetUrl('/images/atin-time-logo.png')} alt="ATIN Time" className="h-[44px] w-auto max-w-[172px] object-contain dark:bg-white dark:rounded-[8px] dark:px-[6px] dark:py-[2px]" />
        <button type="button" onClick={onClose} title="Đóng menu"
          className="w-[32px] h-[32px] rounded-[8px] border border-[#e2e8f0] dark:border-[#1b2740] bg-[#f8fafc] dark:bg-[#0c1220] text-[#64748b] dark:text-[#7e90b4] flex items-center justify-center cursor-pointer hover:bg-[#fff1f2] hover:text-[#e11d48] hover:border-[#fecdd3]">
          <X size={16} aria-hidden />
        </button>
      </div>
      <nav className="flex-1 px-[8px] py-[12px] overflow-y-auto">
        {groups.map((g) => (
          <div key={g.group}>
            <h6 className="m-0 px-[12px] pt-[8px] pb-[2px] font-bold text-[#94a3b8] dark:text-[#7e90b4] tracking-[.1em] uppercase" style={{ fontSize: 9, lineHeight: '20px' }}>{g.group}</h6>
            <ul className="list-none m-0 mb-[10px] p-0 flex flex-col gap-[2px]">
              {g.items.map((it) => <SoftItem key={it.to} it={it} on={isOn(it.to)} onNavigate={onClose} />)}
            </ul>
          </div>
        ))}
      </nav>
      <div className="border-t border-[#e2e8f0] dark:border-[#1b2740] px-[8px] pt-[12px] pb-[16px]">
        {footer && (
          <ul className="list-none m-0 p-0 flex flex-col gap-[2px]">
            {footer.items.map((it) => <SoftItem key={it.to} it={it} on={isOn(it.to)} onNavigate={onClose} />)}
          </ul>
        )}
        <span className="inline-flex items-center gap-[6px] mx-[8px] mt-[8px] px-[10px] py-[4px] border border-[#e2e8f0] dark:border-[#1b2740] rounded-[8px] text-[12px] leading-[20px] font-semibold text-[#334155] dark:text-[#93a7cc]">
          <GitBranch size={13} aria-hidden />v2.0.6
        </span>
      </div>
    </aside>
  );
}

/** Drawer trái (menuLayoutMode = left_drawer của bản gốc): mở bằng nút ☰ ở header */
export function Sidebar({ nav, open, onClose, hrm = null }) {
  if (hrm === 'soft') return <SoftSidebar nav={nav} open={open} onClose={onClose} />;
  return <OrgSidebar nav={nav} open={open} onClose={onClose} hrm={hrm} />;
}

function OrgSidebar({ nav, open, onClose, hrm }) {
  const isOn = useHrmIsOn();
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
            <img src={assetUrl(hrm ? '/images/atin-time-logo.png' : '/branding/logo.png')} alt="" className="h-full w-auto object-contain" />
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
                  {items.map((it) => <Item key={it.to} it={it} onNavigate={onClose} isOn={hrm ? isOn : null} />)}
                </ul>
              </div>
            );
          })}
        </div>
      </nav>
      {footer && (
        <div className="py-2 px-2 border-t border-slate-200 dark:border-ioc-border flex flex-col gap-1.5">
          <ul className="flex flex-col gap-0.5 m-0 p-0 list-none">
            {footer.items.map((it) => <Item key={it.to} it={it} onNavigate={onClose} isOn={hrm ? isOn : null} />)}
          </ul>
          <div className="flex justify-start px-1.5">
            <span className="inline-flex items-center rounded-lg border border-slate-200/70 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 text-slate-500 dark:text-slate-400 font-mono text-[11px] font-medium select-none gap-1.5 px-2.5 py-1">
              <GitBranch size={12} className="shrink-0 opacity-70" aria-hidden />
              <span className="truncate">{hrm ? 'v2.0.6' : 'v2.0.8'}</span>
            </span>
          </div>
        </div>
      )}
    </aside>
  );
}
