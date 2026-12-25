import clsx from 'clsx';
import { useSearchParams } from 'react-router-dom';

/** Tab đồng bộ với tham số ?tab= trên URL (giống bản gốc). */
export function useTab(tabs, param = 'tab') {
  const [sp, setSp] = useSearchParams();
  const current = tabs.some((t) => t.key === sp.get(param)) ? sp.get(param) : tabs[0]?.key;
  const set = (key) => setSp((prev) => { const n = new URLSearchParams(prev); n.set(param, key); return n; }, { replace: true });
  return [current, set];
}

export function Tabs({ tabs, value, onChange, className }) {
  return (
    <div role="tablist" className={clsx('mb-4 flex gap-1 overflow-x-auto border-b border-line', className)}>
      {tabs.map((t) => (
        <button key={t.key} role="tab" type="button" aria-selected={value === t.key} onClick={() => onChange(t.key)}
          className={clsx('-mb-px flex items-center gap-2 whitespace-nowrap border-b-2 px-3 py-2 text-sm font-medium transition-colors',
            value === t.key ? 'border-brand text-sky-700 dark:text-sky-400' : 'border-transparent text-ink-soft hover:text-ink')}>
          {t.icon && <t.icon className="h-4 w-4" aria-hidden />}{t.label}
        </button>
      ))}
    </div>
  );
}

/** Tabs + nội dung theo URL. tabs: [{ key, label, icon?, element }] */
export function TabPages({ tabs }) {
  const [tab, setTab] = useTab(tabs);
  const active = tabs.find((t) => t.key === tab);
  return (<><Tabs tabs={tabs} value={tab} onChange={setTab} />{active?.element}</>);
}
