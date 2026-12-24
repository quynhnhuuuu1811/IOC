import { HeaderTabs } from './HeaderSlot';

/**
 * Thanh tab của trang đặt trên header (MainLayout bản gốc: nav + button.header-tab.ioc-tab).
 * tabs: [{ id, label, icon }]. Khi có thanh tab, header ẩn tiêu đề trang.
 */
export function PageHeaderTabs({ tabs, value, onChange, label }) {
  return (
    <HeaderTabs>
      <nav aria-label={label} className="relative flex items-center justify-start gap-1 min-h-[36px] p-[2px] bg-slate-100/60 dark:bg-ioc-panel2 border border-slate-200/50 dark:border-ioc-border rounded-xl min-w-max">
        {tabs.map(({ id, label: text, icon: Icon }) => {
          const on = id === value;
          return (
            <span key={id} className="inline-flex items-center">
              <button
                type="button"
                data-tab-id={id}
                aria-pressed={on}
                onClick={() => onChange(id)}
                className={`relative z-[1] min-h-[30px] px-2.5 py-1.5 text-sm leading-5 rounded-lg border cursor-pointer whitespace-nowrap transition-all duration-150 inline-flex items-center gap-1.5 select-none ${
                  on
                    ? 'font-bold bg-white dark:bg-ioc-panel bg-[linear-gradient(var(--ioc-accent-bg),var(--ioc-accent-bg))] border-ioc-accent shadow-sm text-[#2563eb] dark:text-sky-400'
                    : 'font-semibold border-transparent text-slate-500 dark:text-ioc-muted hover:bg-white dark:hover:bg-ioc-panel2 hover:text-slate-900 dark:hover:text-ioc-text hover:border-slate-200/90 hover:shadow-2xs'
                }`}
              >
                {Icon && <Icon size={14} className={`shrink-0 transition-colors ${on ? 'text-blue-600 dark:text-sky-400' : 'text-slate-400 dark:text-ioc-muted'}`} />}
                <span>{text}</span>
              </button>
            </span>
          );
        })}
      </nav>
    </HeaderTabs>
  );
}
