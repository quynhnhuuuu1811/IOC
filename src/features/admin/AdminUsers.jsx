// /admin/users — Quản lý Tài khoản & Phân quyền (chunk gốc AdminUsers).
import { useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Plus, RotateCcw, Pencil, KeyRound, Shield, Trash2 } from 'lucide-react';
import { api, useApi, listOf } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useFlash } from './components/AdminKit';
import { Panel, FilterField, LSearch, LSelect, LButton, ActionBtn, StatusPill, LTable, THead, Th, TBody, Tr, Td, MessageRow, Pager, LConfirm } from './components/AdminUsersUi';
import { UserFormModal, ResetPasswordModal, UserRolesModal } from './components/AdminUsersModals';

const uname = (u) => u.keycloak_username || u.username || '';
const isActive = (u) => !(u.status === 'inactive' || u.is_active === false);
const roleNames = (u) => {
  const rs = Array.isArray(u.roles) ? u.roles.map((x) => (typeof x === 'string' ? x : x?.role_name || x?.name || x?.role_code || x?.code || '')).filter(Boolean) : [];
  return rs.length ? [...new Set(rs)] : [u.role_name || u.role_code || u.role || (u.is_system_admin ? 'Super Admin' : 'Người dùng')];
};
const SORT = [
  { value: 'id_desc', label: 'ID Giảm dần (Mới nhất)' }, { value: 'id_asc', label: 'ID Tăng dần (Cũ nhất)' },
  { value: 'company_asc', label: 'Tổ chức A - Z' }, { value: 'name_asc', label: 'Tên A - Z' },
];

export default function AdminUsers() {
  const { user: me } = useAuth();
  const qc = useQueryClient();
  const [flash, flashNode] = useFlash();
  const [q, setQ] = useState('');
  const [org, setOrg] = useState('all');
  const [status, setStatus] = useState('all');
  const [sort, setSort] = useState('id_desc');
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(20);
  const [form, setForm] = useState(null); // { user } | null
  const [resetUser, setResetUser] = useState(null);
  const [permUser, setPermUser] = useState(null);
  const [del, setDel] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const orgsQ = useApi('/user-management/organizations', { page: 1, page_size: 100 });
  const companies = useMemo(() => listOf(orgsQ.data).map((o) => ({ id: o.id, name: o.name || o.company_name || `Organization ${o.id}`, code: o.code })), [orgsQ.data]);
  const orgName = useMemo(() => new Map(companies.map((c) => [String(c.id), c.name])), [companies]);

  const params = { page, page_size: size, search: q.trim() || undefined, organization_id: org !== 'all' ? org : undefined, status: status !== 'all' ? status : undefined };
  const list = useApi('/user-management/users', params, { placeholderData: (p) => p });
  const data = list.data;
  const total = Number(data?.total) || 0;

  const rows = useMemo(() => {
    const t = q.trim().toLowerCase();
    const company = (u) => u.company_name || u.organization_name || orgName.get(String(u.organization_id)) || '';
    return listOf(data).filter((u) => {
      if (t && ![uname(u), u.keycloak_email || u.email, u.full_name || u.display_name, company(u)].some((s) => String(s || '').toLowerCase().includes(t))) return false;
      if (org !== 'all' && String(u.organization_id ?? '') !== String(org)) return false;
      if (status !== 'all' && (status === 'active') !== isActive(u)) return false;
      return true;
    }).sort((a, b) => {
      if (sort === 'id_desc') return b.id - a.id;
      if (sort === 'id_asc') return a.id - b.id;
      if (sort === 'company_asc') return company(a).toLowerCase().localeCompare(company(b).toLowerCase());
      return (a.full_name || uname(a)).toLowerCase().localeCompare((b.full_name || uname(b)).toLowerCase());
    });
  }, [data, q, org, status, sort, orgName]);

  const refresh = () => qc.invalidateQueries({ predicate: (x) => String(x.queryKey[0]).startsWith('/user-management/users') });
  const done = (msg) => { flash(msg); setForm(null); setResetUser(null); setPermUser(null); refresh(); };
  const filtered = !!(q.trim() || org !== 'all' || status !== 'all' || sort !== 'id_desc');
  const reset = () => { setQ(''); setOrg('all'); setStatus('all'); setSort('id_desc'); setPage(1); };

  const doDelete = async () => {
    setDeleting(true);
    try { await api.del(`/user-management/users/${del.id}`); flash(`Đã xóa tài khoản [${uname(del)}] thành công!`); setDel(null); refresh(); }
    catch (e) { flash(e?.body?.detail || 'Lỗi xóa tài khoản', 'error'); } finally { setDeleting(false); }
  };

  return (
    <div className="grid w-full select-none grid-cols-12 gap-4 font-sans text-slate-900 dark:text-slate-100">
      <Panel className="col-span-12">
        <div className="relative z-20 grid grid-cols-1 gap-3 border-b border-slate-100 pb-3 dark:border-slate-800 sm:grid-cols-2 lg:grid-cols-4">
          <FilterField label="Tìm kiếm"><LSearch value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Tìm username, họ tên, email, doanh nghiệp hoặc vai trò..." /></FilterField>
          <FilterField label="Tổ chức">
            <LSelect value={org} onChange={(v) => { setOrg(v); setPage(1); }} options={[{ value: 'all', label: 'Tất cả Tổ chức' }, ...companies.map((c) => ({ value: String(c.id), label: c.name }))]} />
          </FilterField>
          <FilterField label="Trạng thái">
            <LSelect value={status} onChange={(v) => { setStatus(v); setPage(1); }} options={[{ value: 'all', label: 'Tất cả trạng thái' }, { value: 'active', label: 'Đang hoạt động' }, { value: 'inactive', label: 'Ngừng hoạt động' }]} />
          </FilterField>
          <FilterField label="Sắp xếp"><LSelect value={sort} onChange={setSort} options={SORT} /></FilterField>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Hiển thị {rows.length} / {total} tài khoản</span>
            {filtered && <LButton variant="secondary" icon={RotateCcw} onClick={reset} className="h-7 px-2.5">Đặt lại</LButton>}
          </div>
          <LButton icon={Plus} onClick={() => setForm({ user: null })} className="w-full shrink-0 sm:w-auto">Thêm Người Dùng Mới</LButton>
        </div>
        <LTable tableClassName="min-w-[900px]">
          <THead>
            <Th>ID</Th><Th>Tên đăng nhập</Th><Th>Email</Th><Th>Tên hiển thị</Th><Th>Tổ chức</Th><Th>Vai trò</Th><Th>Trạng thái</Th><Th align="center">Hành động</Th>
          </THead>
          <TBody>
            {list.isLoading ? <MessageRow colSpan={8}>Đang tải danh sách người dùng...</MessageRow>
              : list.error ? <MessageRow colSpan={8}>Lỗi tải danh sách người dùng</MessageRow>
              : !rows.length ? <MessageRow colSpan={8}>Không tìm thấy người dùng</MessageRow>
              : rows.map((u) => {
                const self = uname(u).toLowerCase() === 'superadmin' || (me?.id != null && me.id === u.id && uname(u) === me?.username);
                const names = roleNames(u);
                const shown = names.slice(0, 2);
                return (
                  <Tr key={u.id}>
                    <Td className="font-mono text-xs font-bold text-slate-500 dark:text-slate-400">#{u.id}</Td>
                    <Td className="text-xs font-bold text-slate-900 dark:text-white">{uname(u) || '—'}</Td>
                    <Td className="font-mono text-xs text-slate-600 dark:text-slate-300">{u.keycloak_email || u.email || '—'}</Td>
                    <Td className="text-xs font-semibold text-slate-900 dark:text-slate-100">{u.full_name || u.display_name || '—'}</Td>
                    <Td className="text-xs font-medium text-slate-600 dark:text-slate-300">
                      <div>{u.company_name || u.organization_name || orgName.get(String(u.organization_id)) || (Number(u.organization_id) === 0 || u.organization_id == null ? 'Toàn hệ thống' : `Tổ chức ${u.organization_id}`)}</div>
                      {(u.site_name || u.area_name || u.zone_name) && <div className="mt-0.5 text-2xs font-normal text-slate-500 dark:text-slate-400">{[u.site_name, u.area_name, u.zone_name].filter(Boolean).join(' › ')}</div>}
                    </Td>
                    <Td>
                      <div className="flex max-w-[260px] flex-wrap items-center gap-1 whitespace-normal">
                        {shown.map((n, i) => (
                          <span key={i} className="inline-flex items-center rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300"><span className="max-w-[150px] truncate">{n}</span></span>
                        ))}
                        {names.length > 2 && <span title={names.join(', ')} className="inline-flex items-center rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">+{names.length - 2}</span>}
                      </div>
                    </Td>
                    <Td><StatusPill active={isActive(u)} /></Td>
                    <Td align="center">
                      <div className="flex items-center justify-center gap-1">
                        <ActionBtn icon={Pencil} title={self ? 'Chỉnh sửa tài khoản của bạn' : 'Chỉnh sửa'} onClick={() => setForm({ user: u })} />
                        <ActionBtn icon={KeyRound} title={self ? 'Không thể tự đổi mật khẩu tài khoản đang đăng nhập ở đây' : 'Đặt lại mật khẩu'} disabled={self} onClick={() => setResetUser(u)} />
                        <ActionBtn icon={Shield} title="Quyền hạn" disabled={self} onClick={() => setPermUser(u)} />
                        <ActionBtn icon={Trash2} title="Xóa" disabled={self} onClick={() => setDel(u)} />
                      </div>
                    </Td>
                  </Tr>
                );
              })}
          </TBody>
        </LTable>
        <Pager page={page} pageSize={size} total={total} unit="tài khoản" onPage={setPage} onPageSize={(s) => { setSize(s); setPage(1); }} />
      </Panel>

      <UserFormModal open={!!form} user={form?.user} companies={companies} onClose={() => setForm(null)} onSuccess={done} />
      {resetUser && <ResetPasswordModal user={resetUser} onClose={() => setResetUser(null)} onSuccess={done} />}
      {permUser && <UserRolesModal user={permUser} companies={companies} onClose={() => setPermUser(null)} onSuccess={done} />}
      <LConfirm open={!!del} title="Xóa tài khoản người dùng" description={`Bạn có chắc chắn muốn xóa vĩnh viễn tài khoản [${del ? uname(del) : ''}] không?`}
        confirmLabel="Xóa tài khoản" loading={deleting} onConfirm={doDelete} onCancel={() => !deleting && setDel(null)} />
      {flashNode}
    </div>
  );
}
