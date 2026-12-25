import { Fragment, useMemo, useState } from 'react';
import { ArrowUpDown, Building2, ChevronDown, ChevronRight, ChevronUp, ChevronsUpDown, LayoutGrid, MapPin, Square, Wrench, XCircle } from 'lucide-react';
import clsx from 'clsx';
import { useApi, listOf } from '@/lib/api';
import { Panel, PanelHeader, SearchInput, StatusBadge } from '../components/ui';
import { useOrgs } from '../data';
import { includesText } from '../lib';
import { OrgConfigModal } from './OrgConfigModal';

const LEVEL = { 0: 'Corporation', 1: 'Branch', 2: 'Department' };
const COLS = [['id', 'ID'], ['code', 'Mã'], ['name', 'Tên đơn vị'], ['logo', 'Logo', false], ['branding', 'Tiêu đề hiển thị'], ['level', 'Cấp đơn vị'], ['status', 'Trạng thái']];
const codeCls = 'rounded border border-slate-200 bg-slate-100 px-1.5 py-0.5 font-mono text-2xs dark:border-slate-700 dark:bg-slate-800';

export default function OrganizationTab() {
  const orgs = useOrgs();
  const brandingQ = useApi('/organization-branding', { organization_ids: orgs.items.map((o) => o.id).join(',') || undefined }, { enabled: orgs.items.length > 0 });
  const branding = useMemo(() => Object.fromEntries(listOf(brandingQ.data).map((b) => [String(b.organization_id), b])), [brandingQ.data]);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('all');
  const [sort, setSort] = useState({ key: 'id', dir: 'asc' });
  const [expanded, setExpanded] = useState({});
  const [config, setConfig] = useState(null);

  const rows = useMemo(() => {
    const val = (o, k) => (k === 'branding' ? branding[String(o.id)]?.title ?? '' : o[k] ?? '');
    return orgs.items
      .filter((o) => includesText([o.name, o.code], q) && (status === 'all' || (status === 'active') === (o.status === 'active')))
      .sort((a, b) => {
        const x = val(a, sort.key); const y = val(b, sort.key);
        const c = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'vi');
        return sort.dir === 'asc' ? c : -c;
      });
  }, [orgs.items, q, status, sort, branding]);

  const toggleSort = (key) => setSort((s) => ({ key, dir: s.key === key && s.dir === 'asc' ? 'desc' : 'asc' }));
  const filtered = q || status !== 'all';

  return (
    <Panel className="sm:p-4">
      <PanelHeader icon={Building2} title="Quản lý Tổ chức" />
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-3 dark:border-slate-800">
        <div className="flex w-full max-w-xl flex-1 flex-wrap items-center gap-3 sm:w-auto">
          <SearchInput value={q} onChange={setQ} placeholder="Tìm kiếm tổ chức theo tên/mã..." />
          <div className="w-44 shrink-0">
            <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Trạng thái"
              className="h-9 w-full cursor-pointer rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-900 shadow-sm focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-slate-700 dark:bg-[#0f172a] dark:text-slate-100">
              <option value="all">Tất cả trạng thái</option>
              <option value="active">🟢 Đang hoạt động</option>
              <option value="inactive">🔴 Dừng hoạt động</option>
            </select>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <button type="button" onClick={() => toggleSort('id')} title="Sắp xếp theo ID"
            className={clsx('inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition-all',
              sort.key === 'id' ? 'border-blue-500/40 bg-blue-500/10 font-semibold text-blue-700 dark:text-blue-300' : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-[#0f172a] dark:text-slate-400')}>
            <ArrowUpDown size={14} /><span>Sắp xếp ID ({sort.key === 'id' ? (sort.dir === 'asc' ? 'Tăng dần' : 'Giảm dần') : 'Mặc định'})</span>
          </button>
          {filtered && (
            <button type="button" onClick={() => { setQ(''); setStatus('all'); }} title="Xóa tất cả bộ lọc"
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-700 dark:text-rose-300 transition-all hover:bg-rose-500/20">
              <XCircle size={14} /><span>Xóa bộ lọc</span>
            </button>
          )}
        </div>
      </div>

      {orgs.isLoading && <div className="animate-pulse py-6 text-center text-sm text-slate-500 dark:text-slate-400">Đang tải...</div>}
      {orgs.error && <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs font-semibold text-rose-700 dark:text-rose-300">Không tải được danh sách đơn vị</p>}
      {!orgs.isLoading && rows.length > 0 && (
        <div className="w-full min-w-0 max-w-full overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
          <table className="w-full min-w-[850px] border-collapse text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-900 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-100">
              <tr>
                {COLS.map(([k, label, sortable = true]) => (
                  <th key={k} onClick={sortable ? () => toggleSort(k) : undefined} className={clsx('px-4 py-3.5', sortable && 'cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800')}>
                    <div className="flex items-center gap-1.5">
                      <span>{label}</span>
                      {sortable && (sort.key === k
                        ? (sort.dir === 'asc' ? <ChevronUp size={14} className="text-blue-500" /> : <ChevronDown size={14} className="text-blue-500" />)
                        : <ChevronsUpDown size={13} className="text-slate-500 dark:text-slate-400 opacity-60" />)}
                    </div>
                  </th>
                ))}
                <th className="px-4 py-3.5 text-center">Hành động</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {rows.map((o) => {
                const b = branding[String(o.id)];
                const open = !!expanded[o.id];
                return (
                  <Fragment key={o.id}>
                    <tr className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50">
                      <td className="px-4 py-3.5 font-mono text-sm font-bold text-slate-900 dark:text-slate-100">
                        <div className="flex items-center gap-1.5">
                          <button type="button" onClick={() => setExpanded((e) => ({ ...e, [o.id]: !e[o.id] }))} title={open ? 'Thu gọn' : 'Mở rộng'}
                            className="cursor-pointer rounded p-0.5 transition-colors hover:bg-slate-100 dark:hover:bg-slate-800">
                            {open ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                          </button>
                          {o.id}
                        </div>
                      </td>
                      <td className="px-4 py-3.5"><code className="rounded border border-slate-200 bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold dark:border-slate-700 dark:bg-slate-800">{o.code}</code></td>
                      <td className="px-4 py-3.5 text-sm font-bold text-slate-900 dark:text-slate-100" title={o.name}>{o.name}</td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2">
                          <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-blue-500/20 bg-blue-500/10 text-xs font-bold text-blue-700 dark:text-blue-300">{o.name?.slice(0, 1) || 'C'}</span>
                          <span className="flex h-8 w-8 items-center justify-center rounded-full border border-purple-500/20 bg-purple-500/10 text-xs font-bold text-purple-700 dark:text-purple-300">{o.name?.slice(0, 1) || 'C'}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs font-medium text-slate-500 dark:text-slate-400" title={b?.title ?? ''}>{brandingQ.isLoading ? 'Đang tải...' : b?.title || '—'}</td>
                      <td className="px-4 py-3.5 text-sm">{LEVEL[o.level] ?? `Cấp ${o.level}`}</td>
                      <td className="px-4 py-3.5"><StatusBadge status={o.status} /></td>
                      <td className="px-4 py-3.5 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button type="button" onClick={() => setConfig(o)} title="Cấu hình Tổ chức" aria-label="Cấu hình Tổ chức"
                            className="rounded-lg bg-blue-500/10 p-1.5 text-blue-700 dark:text-blue-300 transition-colors hover:bg-blue-500/20"><Wrench size={15} /></button>
                        </div>
                      </td>
                    </tr>
                    {open && <HierarchyRows orgId={o.id} />}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {!orgs.isLoading && !orgs.error && rows.length === 0 && (
        <div className="flex flex-col items-center justify-center gap-4 p-8 text-center text-slate-500 dark:text-slate-400">
          <Building2 size={40} strokeWidth={1.2} />
          <p>{filtered ? 'Không có tổ chức phù hợp' : 'Chưa có tổ chức nào'}</p>
          {filtered && (
            <button type="button" onClick={() => { setQ(''); setStatus('all'); }}
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-900 transition-all hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100">
              <XCircle size={14} /><span>Xóa bộ lọc để xem lại tất cả</span>
            </button>
          )}
        </div>
      )}
      <OrgConfigModal org={config} branding={config ? branding[String(config.id)] : null} onClose={() => setConfig(null)} />
    </Panel>
  );
}

/** Dòng mở rộng: cơ sở → khu vực → phân vùng của tổ chức (cây phân cấp) */
function HierarchyRows({ orgId }) {
  const tree = useApi('/user-management/hierarchy/tree', { organization_id: orgId });
  if (tree.isLoading) return <tr><td colSpan={8} className="px-6 py-3 text-xs text-slate-500 dark:text-slate-400"><span className="animate-pulse">Đang tải...</span></td></tr>;
  const node = listOf(tree.data).find((n) => Number(n.organization_id ?? n.id) === Number(orgId)) ?? listOf(tree.data)[0];
  const sites = (node?.sites ?? []).filter((s) => !s.is_deleted && !s.deleted_at);
  if (!sites.length) return <tr><td colSpan={8} className="px-6 py-2 text-xs italic text-slate-500 dark:text-slate-400">Chưa có cơ sở nào</td></tr>;
  return sites.map((s, si) => (
    <Fragment key={`s-${s.id ?? s.site_id ?? si}`}>
      <tr className="bg-blue-500/5"><td colSpan={8} className="px-4 py-2">
        <div className="flex items-center gap-2 pl-6"><MapPin size={14} className="shrink-0 text-blue-500" /><span className="text-xs font-semibold text-slate-900 dark:text-slate-100">{s.name}</span>{s.code && <code className={codeCls}>{s.code}</code>}</div>
      </td></tr>
      {(s.areas ?? []).map((a, ai) => (
        <Fragment key={`a-${a.id ?? a.area_id ?? ai}`}>
          <tr className="bg-emerald-500/5"><td colSpan={8} className="px-4 py-1.5">
            <div className="flex items-center gap-2 pl-12"><LayoutGrid size={13} className="shrink-0 text-emerald-500" /><span className="text-xs font-medium text-slate-900 dark:text-slate-100">{a.name}</span>{a.code && <code className={codeCls}>{a.code}</code>}</div>
          </td></tr>
          {(a.zones ?? []).map((z, zi) => (
            <tr key={`z-${z.id ?? z.zone_id ?? zi}`} className="bg-amber-500/5"><td colSpan={8} className="px-4 py-1.5">
              <div className="flex items-center gap-2 pl-[72px]"><Square size={12} className="shrink-0 text-amber-500" /><span className="text-xs text-slate-500 dark:text-slate-400">{z.name}</span>{z.code && <code className={codeCls}>{z.code}</code>}</div>
            </td></tr>
          ))}
        </Fragment>
      ))}
    </Fragment>
  ));
}
