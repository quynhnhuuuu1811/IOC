// Tab "Vai trò & Phân quyền" (bản gốc: RolesTab chunk — isSuperAdmin=false, permissionsInDialog=true).
import { useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Building2, Download, Eye, Layers, Lock, Pencil, Plus, Shield, Trash2 } from 'lucide-react';
import { api } from '@/lib/api';
import { Button, ConfirmDialog, StatusBadge, Th, toast } from '../components/ui';
import { P, errMsg, useOrgId, useOrgs, useRoles } from '../data';
import { scopeLabel } from '../lib';
import { parsePermissions, subTabGroups, subTabsBadge, roleName, resourceLabel, actionLabel } from './roles/roleMeta';
import RolePermissionsDialog from './roles/RolePermissionsDialog';
import RoleFormModal from './roles/RoleFormModal';

const invalidateRoles = (qc) => qc.invalidateQueries({ predicate: (q) => String(q.queryKey[0]).startsWith(P.roles) });

/** Xuất Excel (bảng HTML .xls — mở được bằng Excel) */
function exportRoles(rows, orgName) {
  const esc = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const head = ['Tên vai trò', 'Mã vai trò', 'Phạm vi Doanh nghiệp', 'Phạm vi', 'Trạng thái', 'Quyền hạn', 'Chi tiết Tab & Phân hệ AI'];
  const body = rows.map((r) => [
    roleName(r), r.code, r.organization_id ? orgName(r.organization_id) : 'Toàn hệ thống', scopeLabel(r.scope),
    r.status === 'inactive' ? 'Tạm tắt' : 'Đang hoạt động',
    parsePermissions(r.permissions).map((p) => (p.isLegacy ? p.label : `${resourceLabel(p.resource)}: ${p.actions.map(actionLabel).join(', ')}`)).join(' | '),
    subTabGroups(r).map((g) => `${g.pageLabel}: ${g.tabLabels.join(', ')}`).join(' | '),
  ]);
  const html = `<html><head><meta charset="utf-8"></head><body><table border="1"><tr><th colspan="${head.length}">BÁO CÁO DANH SÁCH VAI TRÒ & PHÂN QUYỀN</th></tr><tr><td>Tổng số vai trò</td><td>${rows.length}</td></tr>`
    + `<tr>${head.map((h) => `<th>${esc(h)}</th>`).join('')}</tr>${body.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</table></body></html>`;
  const url = URL.createObjectURL(new Blob([`\uFEFF${html}`], { type: 'application/vnd.ms-excel' }));
  const a = document.createElement('a');
  a.href = url; a.download = `Danh_Sach_Vai_Tro_${new Date().toISOString().split('T')[0]}.xls`;
  document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
}

export default function RolesTab() {
  const qc = useQueryClient();
  const orgId = useOrgId();
  const orgs = useOrgs();
  const roles = useRoles(orgId);
  const [sortField, setSortField] = useState('name');
  const [sortDir, setSortDir] = useState('asc');
  const [viewing, setViewing] = useState(null);
  const [editing, setEditing] = useState(undefined); // undefined: đóng, null: thêm mới, object: sửa
  const [del, setDel] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const organizations = orgs.items.filter((o) => String(o.id) === String(orgId));
  const orgName = (id) => orgs.items.find((o) => String(o.id) === String(id))?.name || `Doanh nghiệp #${id}`;

  const rows = useMemo(() => {
    const d = sortDir === 'asc' ? 1 : -1;
    return roles.items.filter((r) => r.code !== 'SUPER_ADMIN' && r.grant_level !== 0 && !!r.organization_id).sort((a, b) => (
      sortField === 'name' ? d * (a.name || '').localeCompare(b.name || '')
        : sortField === 'code' ? d * (a.code || '').localeCompare(b.code || '')
          : d * (a.status || 'active').localeCompare(b.status || 'active')));
  }, [roles.items, sortField, sortDir]);

  const sort = (f) => { setSortDir((p) => (sortField === f && p === 'asc' ? 'desc' : 'asc')); setSortField(f); };

  const exportExcel = () => {
    if (!rows.length) { toast('Không có dữ liệu vai trò để xuất Excel.', 'warning'); return; }
    exportRoles(rows, orgName);
    toast('Đã xuất file Excel danh sách vai trò thành công.');
  };

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await api.del(`${P.roles}/${del.id}`);
      toast('Đã xóa vai trò thành công'); setDel(null); invalidateRoles(qc);
    } catch (e) { toast(errMsg(e, 'Xóa vai trò thất bại'), 'error'); } finally { setDeleting(false); }
  };

  return (
    <div className="grid grid-cols-12 gap-4 w-full text-slate-800 dark:text-[#e8eefb] font-sans select-none pb-28 sm:pb-32">
      <div className="col-span-12 flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-slate-800 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 border border-blue-200/60 dark:border-blue-800 flex items-center justify-center shrink-0">
            <Shield className="w-5 h-5" />
          </div>
          <div><h1 className="text-lg font-bold text-slate-900 dark:text-white m-0 flex items-center gap-2">Vai trò & Phân quyền</h1></div>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button variant="secondary" className="h-8 px-3 text-xs flex items-center gap-1" onClick={exportExcel}><Download size={14} /><span>Xuất Excel</span></Button>
          <Button className="h-8 px-3 text-xs" onClick={() => setEditing(null)}><Plus size={14} /><span>Thêm vai trò</span></Button>
        </div>
      </div>

      <div className="col-span-12 flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-slate-800 shadow-2xs">
        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <Building2 className="w-4 h-4 text-blue-500 shrink-0" />
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 shrink-0">Doanh nghiệp:</span>
            <select value={String(orgId)} disabled title="Quản trị viên Doanh nghiệp chỉ xem vai trò trong đơn vị của mình"
              className="h-8 w-full sm:w-auto sm:min-w-[240px] px-2.5 py-1 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200 focus:outline-none font-medium opacity-85 cursor-not-allowed bg-slate-100 dark:bg-slate-800/60">
              {organizations.map((o) => <option key={o.id} value={String(o.id)}>{o.name || o.code || `Doanh nghiệp #${o.id}`} {o.code ? `(${o.code})` : ''}</option>)}
            </select>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border border-amber-200/60 dark:border-amber-800/40">
              <Lock size={11} /><span>Đơn vị trực thuộc</span>
            </span>
          </div>
        </div>
      </div>

      <div className="col-span-12 flex flex-col gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-3.5 shadow-xs">
        {roles.isLoading && (
          <div className="flex flex-col gap-2">{[0, 1, 2, 3, 4].map((i) => <div key={i} className="h-10 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800" />)}</div>
        )}
        {roles.error && <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-xl text-red-600 dark:text-red-400 text-xs font-semibold">{errMsg(roles.error, 'Không thể tải danh sách vai trò')}</div>}
        {!roles.isLoading && !roles.error && (
          <div className="w-full min-w-0 max-w-full overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-[#0f172a] [&_th]:!px-2.5 [&_td]:!px-2.5">
            <table className="w-full min-w-0 border-collapse whitespace-nowrap text-left text-sm text-slate-800 dark:text-slate-100">
              <thead className="bg-slate-100/90 dark:bg-[#1e293b]">
                <tr>
                  <Th sortable sortDirection={sortField === 'name' ? sortDir : null} onSort={() => sort('name')}>Vai trò</Th>
                  <Th sortable sortDirection={sortField === 'code' ? sortDir : null} onSort={() => sort('code')}>Mã</Th>
                  <Th>Phạm vi Doanh nghiệp</Th>
                  <Th>Quyền hạn</Th>
                  <Th align="center" sortable sortDirection={sortField === 'status' ? sortDir : null} onSort={() => sort('status')}>Trạng thái</Th>
                  <Th align="right">Hành động</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800">
                {rows.length === 0 ? (
                  <tr><td colSpan={6} className="px-4 py-6 text-center text-sm text-slate-500 dark:text-slate-400">Chưa có dữ liệu vai trò</td></tr>
                ) : rows.map((r) => <RoleRow key={r.id ?? r.code} role={r} orgName={orgName} onView={() => setViewing(r)} onEdit={() => setEditing(r)} onDelete={() => setDel(r)} />)}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {viewing && <RolePermissionsDialog role={viewing} onClose={() => setViewing(null)} />}
      <RoleFormModal open={editing !== undefined} role={editing} organizations={organizations} orgId={orgId}
        onClose={() => setEditing(undefined)} onSaved={() => { setEditing(undefined); invalidateRoles(qc); }} />
      <ConfirmDialog open={!!del} title="Xác nhận xóa vai trò" loading={deleting} confirmLabel="Xóa vai trò"
        description={del ? `Bạn có chắc chắn muốn xóa vai trò "${del.name}" (${del.code})? Hành động này không thể hoàn tác.` : ''}
        onConfirm={confirmDelete} onClose={() => setDel(null)} />
    </div>
  );
}

const TD = 'whitespace-nowrap px-4 py-3.5 text-sm font-normal text-slate-800 dark:text-slate-100';

function RoleRow({ role: r, orgName, onView, onEdit, onDelete }) {
  const name = roleName(r);
  const perms = parsePermissions(r.permissions);
  const groups = subTabGroups(r);
  const all = perms.some((p) => p.resource === '*' && p.actions.includes('*'));
  const permLine = perms.length > 0 && `Mục quyền: ${perms.length}`;
  const tabLine = groups.length > 0 && `Tab con: ${groups.length} phân hệ`;
  const sub = r.can_manage_subordinates && 'Cấp dưới';
  const lines = (all ? [['Tất cả quyền', sub].filter(Boolean).join(' · '), tabLine] : [[permLine, tabLine].filter(Boolean).join(' · '), sub]).filter(Boolean);
  if (lines.length === 0) lines.push('Không có quyền');
  const badge = subTabsBadge(r);
  return (
    <tr className="border-b border-slate-200/80 transition-colors hover:bg-slate-100/70 dark:border-slate-800 dark:hover:bg-[#1e293b]">
      <td className={TD}>
        <div className="flex items-center gap-2 min-w-0 max-w-[200px]">
          <div className="w-7 h-7 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 flex items-center justify-center shrink-0"><Shield size={14} /></div>
          <span className="font-bold text-slate-900 dark:text-slate-100 truncate" title={name}>{name}</span>
        </div>
      </td>
      <td className={TD}>
        <code className="inline-block max-w-[165px] truncate align-middle px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-mono text-[11px] text-slate-700 dark:text-slate-300" title={r.code}>{r.code}</code>
      </td>
      <td className={TD}>
        <div className="flex flex-col gap-1 items-start">
          <div className="flex flex-col gap-0.5">
            <span className="inline-flex items-center gap-1 max-w-[180px] px-2 py-0.5 rounded-md text-[11px] font-semibold bg-violet-50 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300 border border-violet-200/60 dark:border-violet-800" title={orgName(r.organization_id)}>
              <Building2 size={11} className="shrink-0 text-violet-500" /><span className="truncate">{orgName(r.organization_id)}</span>
            </span>
          </div>
        </div>
      </td>
      <td className={TD}>
        <div className="flex flex-col items-start gap-1">
          <Button variant="outline" size="sm" className="!h-auto min-h-8 !gap-2 py-1 px-2.5 text-left !font-normal" aria-haspopup="dialog"
            aria-label={['Xem quyền hạn', name, ...lines].join(' · ')} title="Xem quyền hạn" onClick={onView}>
            <span className="text-[11px] leading-4">{lines.map((l, i) => <span key={i} className="block whitespace-nowrap">{l}</span>)}</span>
            <Eye size={14} className="shrink-0 text-slate-500 dark:text-slate-400" aria-hidden="true" />
          </Button>
          {badge && (
            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded text-[10px] font-medium bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-400 border border-indigo-200/60 dark:border-indigo-800/50" title={badge.title}>
              <Layers size={10} /><span>Sub-tabs: {badge.total}</span>
            </span>
          )}
        </div>
      </td>
      <td className={`${TD} text-center`}><StatusBadge status={r.status || 'active'} /></td>
      <td className={`${TD} text-right`}>
        <div className="flex items-center justify-end gap-1.5">
          <Button variant="ghost" size="xs" iconOnly className="!w-7 !h-7 !p-0" onClick={onEdit} title={r.code === 'ORG_ADMIN' ? 'Xem quyền hạn' : 'Sửa'}>
            <Pencil size={14} className="text-slate-600 dark:text-slate-300" />
          </Button>
          {!!r.organization_id && r.code !== 'ORG_ADMIN' && (
            <Button variant="ghost" size="xs" iconOnly className="!w-7 !h-7 !p-0 text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/40" onClick={onDelete} title="Xóa">
              <Trash2 size={14} />
            </Button>
          )}
        </div>
      </td>
    </tr>
  );
}
