// Các khối của màn Phân quyền Tổ chức (/admin/features): Module AI, Tính năng hệ thống, Trang & Tab.
import { useMemo, useState } from 'react';
import clsx from 'clsx';
import { Brain, CheckCircle2, Cpu, LayoutGrid, Layers, ShieldCheck, XCircle } from 'lucide-react';
import { fmtDate } from '@/lib/format';
import { Pager, SearchBox } from './AdminDevicesUi';
import { Toggle } from './AdminKit';
import { FEATURE_LABELS, PAGE_SECTIONS } from './AdminFeaturesCatalog';

const SectionHead = ({ icon: Icon, color, title, on, total, badge, onAll }) => (
  <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2 dark:border-slate-800">
    <h2 className="m-0 flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
      <Icon className={clsx('h-4 w-4', color)} />{title}
      <span className={clsx('ml-1 rounded-full px-2 py-0.5 text-xs font-bold', badge)}>{on}/{total}</span>
    </h2>
    <div className="flex items-center gap-2 text-xs font-semibold">
      <button type="button" className={clsx('cursor-pointer hover:underline', color)} onClick={() => onAll(true)}>Bật tất cả</button>
      <span className="text-slate-300 dark:text-slate-700">|</span>
      <button type="button" className="cursor-pointer text-slate-500 dark:text-slate-400 hover:underline" onClick={() => onAll(false)}>Tắt tất cả</button>
    </div>
  </div>
);

const DOMAINS = [
  { id: 'all', label: 'Tất cả bài toán AI' },
  { id: 'retail', label: 'Bán lẻ & chuỗi' },
  { id: 'security', label: 'An ninh & an toàn chung' },
  { id: 'traffic', label: 'Giao thông & biển số' },
  { id: 'environment', label: 'Môi trường' },
];
const RETAIL_PARENTS = new Set(['CUSTOMER', 'STAFF', 'STORE_STATUS', 'RETAIL_SECURITY']);
export const domainOf = (m) => {
  const c = String(m.code).toUpperCase();
  if (c.startsWith('RETAIL') || RETAIL_PARENTS.has(c) || m.default_config?.business_domain === 'retail') return 'retail';
  if (['PLATE', 'SIDEWALK_ENCROACHMENT'].includes(c)) return 'traffic';
  if (['FIRE', 'WATER_LEVEL_DETECTION'].includes(c)) return 'environment';
  return 'security';
};

export function AiModulesSection({ modules, enabled, setEnabled, master, setMaster, licensed }) {
  const [domain, setDomain] = useState('all');
  const [q, setQ] = useState('');
  const [state, setState] = useState('all');
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(12);
  const on = modules.filter((m) => enabled[m.id]).length;
  const list = useMemo(() => modules.filter((m) => (domain === 'all' || domainOf(m) === domain)
    && (state === 'all' || (state === 'enabled' ? enabled[m.id] : !enabled[m.id]))
    && (!q.trim() || `${m.name} ${m.code} ${m.description}`.toLowerCase().includes(q.trim().toLowerCase()))), [modules, domain, state, q, enabled]);
  const rows = list.slice((page - 1) * size, page * size);
  const setAll = (v) => setEnabled(Object.fromEntries(modules.map((m) => [m.id, v])));

  const desc = master
    ? (on ? `Đang bật nhóm AI với ${on} mô-đun AI được chọn bên dưới.` : 'Đã bật công tắc tổng AI — hãy chọn ít nhất 1 mô-đun AI bên dưới để kích hoạt.')
    : (on ? `Đang tạm tắt toàn bộ chức năng AI với tổ chức (${on} mô-đun AI đã chọn bên dưới vẫn được giữ nguyên cấu hình).` : 'Tổ chức đang dùng chế độ VMS thuần (chưa bật AI). Bật công tắc này hoặc chọn bất kỳ mô-đun AI nào bên dưới để kích hoạt.');
  return (
    <section>
      <SectionHead icon={Brain} color="text-blue-700 dark:text-blue-400" badge="bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300" title="Module AI Được Cấp Quyền" on={on} total={modules.length} onAll={setAll} />
      <div className={clsx('mt-3 flex items-center justify-between gap-3 rounded-xl border p-3', master ? 'border-blue-200 bg-blue-50/60 dark:border-blue-900 dark:bg-blue-950/30' : on ? 'border-amber-300 bg-amber-50/50' : 'border-slate-200 bg-slate-50/80 dark:border-slate-800 dark:bg-slate-900/40')}>
        <div className="flex min-w-0 items-start gap-3">
          <span className={clsx('flex h-9 w-9 shrink-0 items-center justify-center rounded-lg', master ? 'bg-blue-600 text-white' : 'bg-slate-200 text-slate-600 dark:text-slate-300 dark:bg-slate-800')}><Cpu className="h-[18px] w-[18px]" /></span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2"><span className="text-xs font-bold text-slate-900 dark:text-white">Kích hoạt nhóm chức năng AI cho tổ chức</span>
              <span className={clsx('rounded-full border px-2 py-0.5 text-2xs font-bold', master ? 'border-blue-300 bg-blue-100 text-blue-700' : 'border-slate-300 bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300')}>{master ? 'Đang bật' : 'Đã tắt'}</span></div>
            <p className="mt-0.5 text-2xs text-slate-500 dark:text-slate-400">{desc}</p>
          </div>
        </div>
        <Toggle checked={master} onChange={setMaster} label="Kích hoạt nhóm chức năng AI" />
      </div>
      <div className="mt-3 flex flex-col gap-2 rounded-xl border border-slate-200/80 bg-slate-50/80 p-2 dark:border-slate-800 dark:bg-slate-900/40">
        <div className="flex flex-wrap gap-1.5" role="toolbar" aria-label="Bộ lọc bài toán AI">
          {DOMAINS.map((d) => (
            <button key={d.id} type="button" onClick={() => { setDomain(d.id); setPage(1); }}
              className={clsx('cursor-pointer whitespace-nowrap rounded-lg border px-2.5 py-1 text-xs font-bold transition-all', domain === d.id ? 'border-blue-600 bg-blue-600 text-white' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300')}>{d.label}</button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <SearchBox value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Tìm module AI, bài toán con..." className="w-52 sm:w-48" />
          <select aria-label="Lọc trạng thái" value={state} onChange={(e) => { setState(e.target.value); setPage(1); }} className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium dark:border-slate-700 dark:bg-slate-900">
            <option value="all">Tất cả</option><option value="enabled">Đã chọn</option><option value="disabled">Chưa chọn</option>
          </select>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {!rows.length && <p className="col-span-full rounded-xl border border-dashed border-slate-200 p-8 text-center text-xs text-slate-500 dark:text-slate-400 dark:border-slate-700">Không có mô-đun AI nào trong danh mục này.</p>}
        {rows.map((m) => {
          const ck = !!enabled[m.id];
          const lic = licensed(m.code);
          return (
            <div key={m.id} onClick={() => setEnabled({ ...enabled, [m.id]: !ck })}
              className={clsx('flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 transition-all', ck ? 'border-blue-400 bg-blue-50/50 ring-1 ring-blue-400/20 dark:border-blue-700 dark:bg-blue-950/30' : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-[#0f172a]')}>
              <input type="checkbox" checked={ck} readOnly className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300" aria-label={m.name} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-bold text-slate-900 dark:text-white">{m.name}</span>
                  {domainOf(m) === 'retail' && <span className="rounded border border-emerald-200 bg-emerald-50 px-1 py-px text-2xs font-bold text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">Retail AI</span>}
                  {m.default_config?.status_label && <span className="rounded border border-sky-200 bg-sky-50 px-1 py-px text-2xs font-bold text-sky-700 dark:border-sky-800 dark:bg-sky-950/50 dark:text-sky-300">{m.default_config.status_label}</span>}
                  {lic && <span className="rounded border border-purple-200 bg-purple-50 px-1 py-px text-2xs font-bold text-purple-700 dark:border-purple-800 dark:bg-purple-950/50 dark:text-purple-300" title={lic.permanent ? 'Không thời hạn' : `Hạn dùng: ${fmtDate(lic.validTo)}`}>Đã cấp bản quyền</span>}
                </div>
                <p className="mt-1 line-clamp-2 text-2xs leading-relaxed text-slate-500 dark:text-slate-400">{m.description}</p>
                <p className="mt-1 font-mono text-2xs uppercase text-slate-500 dark:text-slate-400">{m.code}</p>
              </div>
              {ck ? <CheckCircle2 className="h-4 w-4 shrink-0 text-blue-600" /> : <XCircle className="h-4 w-4 shrink-0 text-slate-300 dark:text-slate-400" />}
            </div>
          );
        })}
      </div>
      <div className="mt-3"><Pager page={page} pageSize={size} total={list.length} unit="Mô-đun AI" sizes={[12, 24, 36, 48]} onPage={setPage} onPageSize={(s) => { setSize(s); setPage(1); }} /></div>
    </section>
  );
}

const HIDDEN_FEATURES = new Set(['ai-modules', 'monitoring-ai-events', 'kcn-hierarchy', 'hierarchy', 'kcn-floorplan', 'floorplan', 'sop']);
export const SYSTEM_FEATURES = Object.keys(FEATURE_LABELS).filter((k) => !HIDDEN_FEATURES.has(k));

export function SystemFeaturesSection({ features, setFeatures }) {
  const on = SYSTEM_FEATURES.filter((k) => features[k] !== false).length;
  return (
    <section>
      <SectionHead icon={ShieldCheck} color="text-emerald-700 dark:text-emerald-400" badge="bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300" title="Tính Năng Nghiệp Vụ Hệ Thống VMS" on={on} total={SYSTEM_FEATURES.length}
        onAll={(v) => setFeatures({ ...features, ...Object.fromEntries(SYSTEM_FEATURES.map((k) => [k, v])) })} />
      <div className="mt-3 grid grid-cols-12 gap-3">
        {SYSTEM_FEATURES.map((k) => {
          const ck = features[k] !== false;
          return (
            <div key={k} onClick={() => setFeatures({ ...features, [k]: !ck })}
              className={clsx('col-span-12 flex cursor-pointer items-center justify-between gap-2 rounded-xl border p-3 transition-all sm:col-span-6 lg:col-span-4', ck ? 'border-slate-300 bg-white font-semibold text-slate-900 shadow-sm dark:border-slate-700 dark:bg-[#0f172a] dark:text-white' : 'border-slate-200 bg-slate-50/50 text-slate-500 dark:text-slate-400 dark:border-slate-800 dark:bg-slate-900/60')}>
              <span className="min-w-0"><span className="block truncate text-xs">{FEATURE_LABELS[k]}</span><span className="block font-mono text-2xs text-slate-500 dark:text-slate-400">{k}</span></span>
              <Toggle checked={ck} onChange={(v) => setFeatures({ ...features, [k]: v })} label={FEATURE_LABELS[k]} />
            </div>
          );
        })}
      </div>
    </section>
  );
}

const SYSTEM_SECTIONS = new Set(['dashboard', 'storage', 'tools', 'system', 'kcn', 'kcn_stats', 'kcn_map', 'xa_phuong', 'retail', 'vp_bank', 'traffic', 'npcetc', 'general', 'retail_analytics', 'kcn_incidents']);
export const ALL_TABS = PAGE_SECTIONS.flatMap((s) => s.tabs.map((t) => t.key));

export function PagesSection({ tabs, setTabs, moduleActive }) {
  const [cat, setCat] = useState('all');
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(new Set(['dashboard']));
  const on = ALL_TABS.filter((k) => tabs[k] !== false).length;
  const aiSecs = PAGE_SECTIONS.filter((s) => !SYSTEM_SECTIONS.has(s.id));
  const sysSecs = PAGE_SECTIONS.filter((s) => SYSTEM_SECTIONS.has(s.id));
  const secs = (cat === 'ai' ? aiSecs : cat === 'system' ? sysSecs : PAGE_SECTIONS).map((s) => ({
    ...s, tabs: q.trim() ? s.tabs.filter((t) => `${t.label} ${t.key} ${s.name}`.toLowerCase().includes(q.trim().toLowerCase())) : s.tabs,
  })).filter((s) => s.tabs.length);
  const catBtn = (id, label, count, Icon) => (
    <button type="button" onClick={() => setCat(id)} className={clsx('flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-1 text-xs font-bold transition-all', cat === id ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300')}>
      {Icon && <Icon className="h-3.5 w-3.5" />}{label}<span className={clsx('rounded-full px-1.5 text-2xs', cat === id ? 'bg-white/20' : 'bg-slate-100 text-slate-600 dark:text-slate-300 dark:bg-slate-800')}>{count}</span>
    </button>
  );
  return (
    <section>
      <SectionHead icon={LayoutGrid} color="text-indigo-700 dark:text-indigo-400" badge="bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300" title="Phân quyền Trang & Tab hiển thị cho Người dùng" on={on} total={ALL_TABS.length}
        onAll={(v) => setTabs({ ...tabs, ...Object.fromEntries(ALL_TABS.map((k) => [k, v])) })} />
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/80 p-2 dark:border-slate-800 dark:bg-slate-900/40">
        <div className="flex flex-wrap items-center gap-1.5" role="toolbar" aria-label="Bộ lọc phân loại trang">
          {catBtn('all', 'Tất cả trang', PAGE_SECTIONS.length)}{catBtn('ai', 'Trang Phân hệ AI', aiSecs.length, Cpu)}{catBtn('system', 'Trang Nền tảng & Chuyên đề', sysSecs.length, Layers)}
        </div>
        <SearchBox value={q} onChange={setQ} placeholder="Tìm trang, tab, chuyên đề..." className="w-52 sm:w-60" />
      </div>
      <div className="mt-3 flex flex-col gap-3">
        {!secs.length && <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-xs text-slate-500 dark:text-slate-400">Không tìm thấy tab chức năng phù hợp với từ khóa "{q}".</div>}
        {secs.map((s) => {
          const active = moduleActive(s.id);
          const cnt = s.tabs.filter((t) => tabs[t.key] !== false).length;
          const isOpen = open.has(s.id) || !!q.trim();
          return (
            <div key={s.id} className={clsx('rounded-xl border p-3', active === false ? 'border-dashed border-amber-300 bg-amber-50/20' : 'border-slate-200 bg-slate-50/40 dark:border-slate-800 dark:bg-slate-900/30')}>
              <button type="button" onClick={() => setOpen((p) => { const n = new Set(p); n.has(s.id) ? n.delete(s.id) : n.add(s.id); return n; })} className="flex w-full items-center justify-between gap-2 text-left">
                <span className="flex flex-wrap items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">{s.name}
                  {active !== null && <span className={clsx('rounded px-1.5 py-0.5 text-2xs font-bold', active ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-100 text-amber-700')}>{active ? 'Đã kích hoạt AI' : 'Chưa kích hoạt AI'}</span>}
                </span>
                <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-2xs font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">{cnt}/{s.tabs.length}</span>
              </button>
              {isOpen && (
                <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {s.tabs.map((t) => {
                    const ck = tabs[t.key] !== false;
                    return (
                      <div key={t.key} onClick={() => setTabs({ ...tabs, [t.key]: !ck })}
                        className={clsx('flex cursor-pointer items-center justify-between gap-2 rounded-lg border px-2.5 py-2', ck ? 'border-indigo-200 bg-white dark:border-indigo-900 dark:bg-[#0f172a]' : 'border-slate-200 bg-slate-50 text-slate-500 dark:text-slate-400 dark:border-slate-800 dark:bg-slate-900')}>
                        <span className="min-w-0"><span className="block truncate text-xs font-semibold text-slate-900 dark:text-slate-100">{t.label}</span><span className="block truncate font-mono text-2xs text-slate-500 dark:text-slate-400">{t.key}</span></span>
                        <Toggle checked={ck} onChange={(v) => setTabs({ ...tabs, [t.key]: v })} label={t.label} />
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
