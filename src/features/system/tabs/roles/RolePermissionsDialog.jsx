// Hộp thoại "Xem quyền hạn · <vai trò>" (bản gốc: RolesTab, permissionsInDialog).
import { useState } from 'react';
import clsx from 'clsx';
import { Shield, Search, X, ChevronDown, Users, Map as MapIcon, Cpu, Workflow, LayoutGrid, Layers } from 'lucide-react';
import { Button, Dialog } from '../../components/ui';
import { parsePermissions, subTabGroups, subTabsBadge, resourceLabel, actionLabel, chipTone, fold, roleName } from './roleMeta';

const CAP = 'inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded text-[10px] font-medium border';

/** Hàng huy hiệu năng lực (bản gốc De) */
export function RoleCapabilities({ role }) {
  const p = role.permissions || {};
  const badge = subTabsBadge(role);
  const dashTabs = Array.isArray(p.dashboard_tabs) ? p.dashboard_tabs : null;
  const dashAll = !dashTabs || dashTabs.length === 0 || dashTabs.includes('*') || dashTabs.length >= 6;
  return (
    <div className="flex items-center gap-1 flex-wrap mt-0.5">
      {!!role.can_manage_subordinates && (
        <span className={clsx(CAP, 'bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border-blue-200/50 dark:border-blue-800/40')} title="Quản lý cấp dưới"><Users size={10} /><span>Cấp dưới</span></span>
      )}
      {!!(p.floorplans || p.floorplan) && (
        <span className={clsx(CAP, 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 border-indigo-200/50 dark:border-indigo-800/40')} title="Bản đồ mặt bằng"><MapIcon size={10} /><span>Vẽ mặt bằng</span></span>
      )}
      {!!(p.ai_configurations || p.ai) && (
        <span className={clsx(CAP, 'bg-cyan-50 dark:bg-cyan-950/40 text-cyan-600 dark:text-cyan-400 border-cyan-200/50 dark:border-cyan-800/40')} title="Hệ thống AI (Cấu hình AI)"><Cpu size={10} /><span>Xem AI</span></span>
      )}
      {!!(p.sops || p.sop) && (
        <span className={clsx(CAP, 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border-emerald-200/50 dark:border-emerald-800/40')} title="Quy trình SOP"><Workflow size={10} /><span>Quy trình SOP</span></span>
      )}
      {!!(p.dashboard || p['*']) && (
        <span className={clsx(CAP, 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border-amber-200/50 dark:border-amber-800/40')}
          title={dashAll ? 'Dashboard Tabs: Toàn bộ 6 chuyên đề' : `Dashboard Tabs: ${dashTabs.join(', ')}`}>
          <LayoutGrid size={10} /><span>Tabs: {dashAll ? 'Tất cả (6)' : `${dashTabs.length}/6`}</span>
        </span>
      )}
      {badge && (
        <span className={clsx(CAP, 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-400 border-indigo-200/50 dark:border-indigo-800/40')} title={badge.title}>
          <Layers size={10} /><span>Sub-tabs: {badge.total}</span>
        </span>
      )}
    </div>
  );
}

/** Khối thu gọn có bảng (bản gốc Qe) */
function Section({ title, rows, defaultOpen = false, forceOpen = false }) {
  const [open, setOpen] = useState(defaultOpen);
  const isOpen = forceOpen || open;
  return (
    <details open={isOpen} className="group rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden">
      <summary onClick={(e) => { e.preventDefault(); setOpen((v) => !v); }}
        className="flex cursor-pointer list-none items-center gap-2 bg-slate-50 px-3 py-2.5 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500 dark:bg-slate-900 [&::-webkit-details-marker]:hidden">
        <ChevronDown aria-hidden="true" size={15} className="shrink-0 text-slate-500 transition-transform group-open:rotate-180" />
        <span className="min-w-0 flex-1 break-words">{title}</span>
        <span className="shrink-0 rounded-full bg-slate-200/70 dark:bg-slate-800 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300">{rows.length}</span>
      </summary>
      <div className="max-h-[38vh] overflow-y-auto border-t border-slate-200 dark:border-slate-700">
        <table aria-label={title} className="w-full border-collapse text-left text-xs [&_td]:!whitespace-normal [&_th]:!whitespace-normal">
          <thead className="sticky top-0 z-10 bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700">
            <tr>
              <th scope="col" className="w-2/5 px-3 py-2 font-semibold text-slate-600 dark:text-slate-300 [overflow-wrap:anywhere]">Tài nguyên</th>
              <th scope="col" className="px-3 py-2 font-semibold text-slate-600 dark:text-slate-300 [overflow-wrap:anywhere]">Quyền hạn</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {rows.map(({ key, resource, code, permissions, chips }) => (
              <tr key={key} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                <th scope="row" className="px-3 py-2 font-medium align-top text-slate-800 dark:text-slate-100 [overflow-wrap:anywhere]">
                  <span>{resource}</span>
                  {code && code !== '*' && code !== resource && <span className="block font-mono text-[10px] font-normal text-slate-400 dark:text-slate-500 mt-0.5">{code}</span>}
                </th>
                <td className="px-3 py-2 align-top text-slate-600 [overflow-wrap:anywhere] dark:text-slate-300">
                  {chips?.length ? (
                    <div className="flex flex-wrap gap-1">
                      {chips.map((c, i) => <span key={i} className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] border ${chipTone(c.tone)}`}>{c.label}</span>)}
                    </div>
                  ) : permissions}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

export const scopeDescription = (r) => (r.code === 'SUPER_ADMIN' || r.grant_level === 0 ? 'Mặc định toàn hệ thống (Không chia theo DN)'
  : r.organization_id ? 'Tùy biến riêng của Doanh nghiệp' : 'Mẫu nhân bản sang DN (Không gán trực tiếp)');

export default function RolePermissionsDialog({ role, onClose }) {
  const [q, setQ] = useState('');
  const perms = parsePermissions(role.permissions);
  const groups = subTabGroups(role);
  const s = fold(q);
  const permRows = perms.map((p) => {
    const chips = p.isLegacy ? [{ label: 'Có', tone: 'read' }] : p.actions.map((a) => ({ label: actionLabel(a), tone: a }));
    return { key: p.key, resource: p.isLegacy ? p.label : resourceLabel(p.resource), code: p.isLegacy ? '' : p.resource, permissions: chips.map((c) => c.label).join(', '), chips };
  }).filter((r) => !s || fold(`${r.resource} ${r.code} ${r.permissions}`).includes(s));
  const subRows = groups.map((g) => ({
    key: g.pageKey, resource: g.pageLabel, code: g.pageKey, permissions: g.tabLabels.join(', '),
    chips: g.tabLabels.map((l) => ({ label: l, tone: g.isAiModule ? 'subtab-ai' : 'subtab' })),
  })).filter((r) => !s || fold(`${r.resource} ${r.code} ${r.permissions}`).includes(s));
  const any = perms.length > 0 || groups.length > 0;

  return (
    <Dialog open onClose={onClose} size="lg" title={`Xem quyền hạn · ${roleName(role)}`}
      description={[role.code, scopeDescription(role)].filter(Boolean).join(' · ')}
      icon={<Shield size={20} />}
      footer={<Button variant="secondary" onClick={onClose}>Đóng</Button>}>
      <RoleCapabilities role={role} />
      {any && (
        <div className="relative mt-3">
          <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <input type="text" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm tài nguyên, quyền hạn hoặc tab con..."
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 pl-9 pr-8 py-2 text-xs text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-blue-500" />
          {q && (
            <button type="button" aria-label="Xóa" onClick={() => setQ('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"><X size={14} /></button>
          )}
        </div>
      )}
      <div className="mt-3 space-y-2.5">
        {permRows.length > 0 && <Section key={`perm-${role.id}`} title="Bảng phân quyền tài nguyên" defaultOpen forceOpen={!!s} rows={permRows} />}
        {subRows.length > 0 && <Section key={`sub-${role.id}`} title="Phân quyền các Tab & Phân hệ con (Sub-tab Permissions)" defaultOpen={permRows.length === 0} forceOpen={!!s} rows={subRows} />}
        {!any && <p className="text-sm text-slate-500 dark:text-slate-400">Không có quyền</p>}
        {any && permRows.length === 0 && subRows.length === 0 && <p className="py-4 text-center text-xs text-slate-500 dark:text-slate-400">Không tìm thấy quyền phù hợp</p>}
      </div>
    </Dialog>
  );
}
