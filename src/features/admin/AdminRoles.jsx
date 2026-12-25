// /admin/roles — Vai trò & Phân quyền (chunk gốc AdminRoles + RolesTab).
import { useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Building2, Lock, Download, Plus, Shield, Eye, Layers, Pencil, Trash2, Copy, Settings2, RotateCcw, Sparkles } from 'lucide-react';
import { api, useApi, listOf } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useFlash } from './components/AdminKit';
import { isPlatformAdmin, LButton, ActionBtn, LTable, THead, Th, TBody, Tr, Td, MessageRow, LConfirm } from './components/AdminUsersUi';
import { RoleFormModal, CloneRoleModal, InitRolesModal } from './components/AdminRolesModals';

// Tài nguyên bị ẩn theo tính năng của tổ chức (giống bản gốc khi chưa bật tính năng tương ứng).
const HIDDEN = new Set(['ip_speakers', 'edge_nodes', 'floorplans']);
const permCount = (r) => Object.entries(r.permissions || {}).filter(([k, v]) => k !== 'sub_tabs' && !k.endsWith('_tabs') && Array.isArray(v) && v.length && !HIDDEN.has(k)).length;
const subTabs = (r) => Object.entries(r.permissions?.sub_tabs || {}).filter(([k, v]) => Array.isArray(v) && v.length && !HIDDEN.has(k));

function StatusChip({ status }) {
  const on = String(status || 'active').toLowerCase() === 'active';
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-bold ${on ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' : 'border-rose-500/30 bg-rose-500/15 text-rose-700 dark:text-rose-300'}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${on ? 'animate-pulse bg-emerald-600 dark:bg-emerald-400' : 'bg-rose-600 dark:bg-rose-400'}`} />{on ? 'Hoạt động' : 'Không hoạt động'}
    </span>
  );
}

export default function AdminRoles() {
  const { user: me } = useAuth();
  const platform = isPlatformAdmin(me);
  const qc = useQueryClient();
  const [flash, flashNode] = useFlash();
  const [orgId, setOrgId] = useState(null);
  const [sort, setSort] = useState({ field: 'name', dir: 'asc' });
  const [form, setForm] = useState(null); // { role, readOnly }
  const [clone, setClone] = useState(null);
  const [init, setInit] = useState(false);
  const [del, setDel] = useState(null);
  const [busy, setBusy] = useState(false);

  const selected = orgId ?? (platform ? '' : String(me?.organization_id ?? ''));
  const orgsQ = useApi('/user-management/organizations', { page: 1, page_size: 100, include_deleted: false });
  const orgs = listOf(orgsQ.data);
  const orgName = useMemo(() => Object.fromEntries(orgs.map((o) => [o.id, o.name])), [orgs]);
  const rolesQ = useApi('/user-management/roles', { page: 1, page_size: 100, include_deleted: false, organization_id: selected || undefined });

  const roles = useMemo(() => {
    const list = listOf(rolesQ.data).filter((r) => !selected || r.organization_id == null || String(r.organization_id) === String(selected));
    const val = (r) => String(r[sort.field] ?? '').toLowerCase();
    return list.sort((a, b) => val(a).localeCompare(val(b)) * (sort.dir === 'asc' ? 1 : -1));
  }, [rolesQ.data, selected, sort]);

  const onSort = (field) => setSort((s) => ({ field, dir: s.field === field && s.dir === 'asc' ? 'desc' : 'asc' }));
  const refresh = () => qc.invalidateQueries({ predicate: (x) => String(x.queryKey[0]).startsWith('/user-management/roles') });
  const done = (msg) => { flash(msg); setForm(null); setClone(null); setInit(false); refresh(); };

  const customize = async (r) => {
    if (!selected) return flash('Vui lòng chọn Doanh nghiệp trước khi tùy biến vai trò', 'error');
    try {
      const res = await api.post(`/user-management/roles/${r.id}/customize-for-org?organization_id=${selected}`, {});
      flash('Đã tạo bản sao vai trò riêng cho Doanh nghiệp, hãy cấu hình quyền hạn'); refresh();
      const nr = res?.data ?? res; if (nr?.id) setForm({ role: { ...r, ...nr } });
    } catch (e) { flash(e?.body?.detail || 'Tùy biến vai trò thất bại', 'error'); }
  };
  const doDelete = async () => {
    setBusy(true);
    try { await api.del(`/user-management/roles/${del.id}`); flash(del.isResetDefault ? 'Đã khôi phục vai trò về mẫu hệ thống ban đầu' : 'Đã xóa vai trò thành công'); setDel(null); refresh(); }
    catch (e) { flash(e?.body?.detail || 'Xóa vai trò thất bại', 'error'); } finally { setBusy(false); }
  };
  const exportCsv = () => {
    if (!roles.length) return flash('Không có dữ liệu vai trò để xuất Excel.', 'error');
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const lines = [['Tên vai trò', 'Mã vai trò', 'Phạm vi', 'Trạng thái', 'Chi tiết Tab & Phân hệ'].map(esc).join(',')];
    for (const r of roles) lines.push([r.name, r.code, r.organization_id ? orgName[r.organization_id] ?? r.organization_id : 'Toàn hệ thống', r.status, subTabs(r).map(([k, v]) => `${k}: ${v.join(', ')}`).join(' | ')].map(esc).join(','));
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\ufeff' + lines.join('\n')], { type: 'text/csv;charset=utf-8' }));
    a.download = 'vai-tro.csv'; a.click(); URL.revokeObjectURL(a.href);
    flash('Đã xuất file Excel danh sách vai trò thành công.');
  };

  return (
    <div className="flex w-full select-none flex-col gap-4 font-sans text-slate-900 dark:text-slate-100">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm dark:border-slate-800 dark:bg-[#0f172a]">
        <div className="flex flex-wrap items-center gap-2">
          <Building2 size={16} className="text-slate-500 dark:text-slate-400" />
          <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">Doanh nghiệp:</span>
          <select value={selected} onChange={(e) => setOrgId(e.target.value)} aria-label="Doanh nghiệp"
            className="h-8 min-w-[240px] cursor-pointer rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-800 dark:bg-slate-900 dark:text-white">
            {platform && <option value="">Tất cả Doanh nghiệp</option>}
            {orgs.map((o) => <option key={o.id} value={o.id}>{o.name || `Doanh nghiệp #${o.id}`} {o.code ? `(${o.code})` : ''}</option>)}
          </select>
          {!platform && (
            <span title="Quản trị viên Doanh nghiệp chỉ xem vai trò trong đơn vị của mình" className="inline-flex items-center gap-1 rounded border border-amber-200/60 bg-amber-50 px-2 py-0.5 text-2xs font-semibold text-amber-700 dark:border-amber-800/40 dark:bg-amber-950/40 dark:text-amber-400">
              <Lock size={11} />Đơn vị trực thuộc
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {platform && <LButton variant="secondary" icon={Sparkles} onClick={() => setInit(true)} className="h-8 border-indigo-200/80 bg-indigo-50 px-2.5 text-indigo-700 hover:bg-indigo-100 dark:border-indigo-800/80 dark:bg-indigo-950/50 dark:text-indigo-300">Khởi tạo từ mẫu</LButton>}
          <LButton variant="secondary" icon={Download} onClick={exportCsv} className="h-8 px-2.5">Xuất Excel</LButton>
          <LButton icon={Plus} onClick={() => setForm({ role: null })} className="h-8">Thêm vai trò</LButton>
          {platform && selected && <button type="button" onClick={() => setOrgId('')} className="text-xs font-semibold text-rose-700 dark:text-rose-300 hover:text-rose-700">Xóa bộ lọc</button>}
        </div>
      </div>

      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-[#0f172a]">
        <LTable tableClassName="!min-w-0 [&_td]:!px-2.5 [&_th]:!px-2.5">
          <THead>
            <Th sortable dir={sort.field === 'name' ? sort.dir : null} onSort={() => onSort('name')}>Vai trò</Th>
            <Th sortable dir={sort.field === 'code' ? sort.dir : null} onSort={() => onSort('code')}>Mã</Th>
            <Th>Phạm vi Doanh nghiệp</Th>
            <Th>Quyền hạn</Th>
            <Th align="center" sortable dir={sort.field === 'status' ? sort.dir : null} onSort={() => onSort('status')}>Trạng thái</Th>
            <Th align="right">Hành động</Th>
          </THead>
          <TBody>
            {rolesQ.isLoading ? <MessageRow colSpan={6}>Đang tải...</MessageRow>
              : rolesQ.error ? <MessageRow colSpan={6}>Không tải được danh sách vai trò</MessageRow>
              : !roles.length ? <MessageRow colSpan={6}>Chưa có dữ liệu vai trò</MessageRow>
              : roles.map((r) => {
                const sys = r.code === 'SUPER_ADMIN' || r.grant_level === 0;
                const pc = permCount(r);
                const st = subTabs(r);
                const total = st.reduce((s, [, v]) => s + v.length, 0);
                const line = [pc && `Mục quyền: ${pc}`, st.length && `Tab con: ${st.length} phân hệ`].filter(Boolean).join(' · ') || 'Không có quyền';
                return (
                  <Tr key={r.id ?? r.code}>
                    <Td>
                      <div className="flex min-w-0 max-w-[200px] items-center gap-2">
                        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-blue-500/20 bg-blue-500/10 text-blue-700 dark:text-blue-400"><Shield size={14} /></div>
                        <span className="truncate font-bold text-slate-900 dark:text-slate-100" title={r.name}>{r.name}</span>
                      </div>
                    </Td>
                    <Td><code title={r.code} className="inline-block max-w-[165px] truncate rounded border border-slate-200 bg-slate-100 px-2 py-0.5 align-middle font-mono text-2xs text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">{r.code}</code></Td>
                    <Td>
                      {sys ? (
                        <span className="inline-flex items-center gap-1 rounded-md border border-amber-200/60 bg-amber-50 px-2 py-0.5 text-2xs font-bold text-amber-700 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300"><Shield size={11} className="text-amber-500" />Toàn hệ thống</span>
                      ) : r.organization_id ? (
                        <div className="flex flex-col gap-0.5">
                          <span className="inline-flex max-w-[180px] items-center gap-1 rounded-md border border-violet-200/60 bg-violet-50 px-2 py-0.5 text-2xs font-semibold text-violet-700 dark:border-violet-800 dark:bg-violet-950/60 dark:text-violet-300"><Building2 size={11} className="shrink-0 text-violet-500" /><span className="truncate">{orgName[r.organization_id] || `Doanh nghiệp #${r.organization_id}`}</span></span>
                          {platform && !selected && <span className="ml-0.5 text-2xs font-medium text-violet-700 dark:text-violet-400">Tùy biến riêng của Doanh nghiệp</span>}
                        </div>
                      ) : (
                        <div className="flex flex-col gap-0.5">
                          <span className="inline-flex max-w-[165px] items-center gap-1 rounded-md border border-amber-200/60 bg-amber-50 px-2 py-0.5 text-2xs font-semibold text-amber-700 dark:border-amber-800/40 dark:bg-amber-950/40 dark:text-amber-300"><Sparkles size={11} className="shrink-0 text-amber-500" /><span className="truncate">Mẫu hệ thống (Template)</span></span>
                          <span className="ml-0.5 text-2xs text-slate-500 dark:text-slate-400">Mẫu nhân bản sang Doanh nghiệp (Không gán trực tiếp)</span>
                        </div>
                      )}
                    </Td>
                    <Td>
                      <div className="flex flex-col items-start gap-1">
                        <button type="button" onClick={() => setForm({ role: r, readOnly: true })} title={`Xem quyền vai trò: ${r.name}`}
                          className="inline-flex min-h-8 items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-left hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800">
                          <span className="text-2xs leading-4">{line}{r.can_manage_subordinates ? ' · Cấp dưới' : ''}</span>
                          <Eye size={14} className="shrink-0 text-slate-500 dark:text-slate-400" />
                        </button>
                        {total > 0 && (
                          <span title={st.map(([k, v]) => `${k}: ${v.join(', ')}`).join('\n')} className="inline-flex items-center gap-0.5 rounded border border-indigo-200/60 bg-indigo-50 px-1.5 py-px text-2xs font-medium text-indigo-700 dark:border-indigo-800/50 dark:bg-indigo-950/40 dark:text-indigo-400">
                            <Layers size={10} />Sub-tabs: {total}
                          </span>
                        )}
                      </div>
                    </Td>
                    <Td align="center"><StatusChip status={r.status} /></Td>
                    <Td align="right">
                      <div className="flex items-center justify-end gap-1.5">
                        <ActionBtn icon={Pencil} title={sys ? 'Xem / Sửa quyền hệ thống' : 'Sửa quyền hạn'} onClick={() => setForm({ role: r })} className="h-7 w-7" />
                        {platform && r.organization_id && <ActionBtn icon={Copy} title="Nhân bản vai trò sang Doanh nghiệp" onClick={() => setClone(r)} className="h-7 w-7 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50" />}
                        {platform && !r.organization_id && !sys && selected && <ActionBtn icon={Settings2} title="Nhân bản và tùy biến quyền riêng cho Doanh nghiệp này" onClick={() => customize(r)} className="h-7 w-7 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50" />}
                        {platform && r.organization_id && r.template_id && <ActionBtn icon={RotateCcw} title="Khôi phục về mẫu hệ thống chung" onClick={() => setDel({ ...r, isResetDefault: true })} className="h-7 w-7 text-amber-700 dark:text-amber-300" />}
                        {!sys && <ActionBtn icon={Trash2} title="Xóa" onClick={() => setDel(r)} className="h-7 w-7" />}
                      </div>
                    </Td>
                  </Tr>
                );
              })}
          </TBody>
        </LTable>
      </div>

      <RoleFormModal open={!!form} role={form?.role} readOnly={form?.readOnly} orgId={selected} organizations={orgs} onClose={() => setForm(null)} onSuccess={done} />
      {clone && <CloneRoleModal role={clone} organizations={orgs} defaultOrgId={selected} onClose={() => setClone(null)} onSuccess={done} />}
      <InitRolesModal open={init} organizations={orgs} defaultOrgId={selected} onClose={() => setInit(false)} onSuccess={done} />
      <LConfirm open={!!del} tone={del?.isResetDefault ? 'warning' : 'danger'}
        title={del?.isResetDefault ? 'Khôi phục về mẫu hệ thống' : 'Xác nhận xóa'}
        description={del?.isResetDefault ? `Bạn có chắc chắn muốn khôi phục vai trò [${del?.name}] về mẫu hệ thống chung? Toàn bộ tùy biến quyền hạn riêng của Doanh nghiệp này sẽ được hoàn tác.` : 'Bạn có chắc chắn muốn xóa vai trò này?'}
        confirmLabel={del?.isResetDefault ? 'Khôi phục mặc định' : 'Xóa'} loading={busy} onConfirm={doDelete} onCancel={() => !busy && setDel(null)} />
      {flashNode}
    </div>
  );
}
