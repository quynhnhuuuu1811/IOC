import { useMemo, useState } from 'react';
import { Brain, Lock, Pencil, Plus, Shield, Trash2, User } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { Button, ConfirmDialog, Panel, PanelHeader, ResetFilterButton, SearchInput, Select, StatusBadge, Table, TableMessage, TablePagination, TBody, Td, Th, THead, toast, Tr } from '../components/ui';
import { P, errMsg, useOrgId, useRoles, useUsers } from '../data';
import { includesText, STATUS_OPTIONS } from '../lib';
import { UserModal } from './UserModal';
import { AssignRolesModal, ResetPasswordModal, UserAiModulesModal } from './UserExtraModals';

const STATUS_FILTER = [{ value: 'all', label: 'Tất cả trạng thái' }, ...STATUS_OPTIONS];
const timeFmt = (v) => { if (!v) return '—'; const d = new Date(v); return Number.isNaN(d.getTime()) ? '—' : d.toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' }); };

/** Tên vai trò của người dùng (roles[] trong bản ghi; người mới tạo dùng role_id) */
export const userRoleNames = (u, roles) => {
  const fromRecord = (u.roles ?? []).filter((r) => !r.is_deleted).map((r) => r.role_name || r.role_code).filter(Boolean);
  if (fromRecord.length) return fromRecord;
  const r = roles.find((x) => String(x.id) === String(u.role_id));
  return r ? [r.name] : [];
};

export default function UsersTab() {
  const orgId = useOrgId();
  const { user: me } = useAuth();
  const users = useUsers(orgId);
  const roles = useRoles(orgId);
  const qc = useQueryClient();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [modal, setModal] = useState(null); // { kind, user }
  const [deleting, setDeleting] = useState(false);
  const refresh = () => qc.invalidateQueries({ predicate: (x) => String(x.queryKey[0]).startsWith(P.users) });

  // Bản gốc ẩn chính tài khoản đang đăng nhập khỏi danh sách quản lý
  const rows = useMemo(() => users.items.filter((u) => String(u.id) !== String(me?.id)
    && (status === 'all' || (status === 'active') === (u.status === 'active'))
    && includesText([u.keycloak_username, u.keycloak_email, u.full_name, u.employee_code], q)), [users.items, me?.id, status, q]);
  const pages = Math.max(1, Math.ceil(rows.length / limit));
  const cur = Math.min(page, pages);
  const pageRows = rows.slice((cur - 1) * limit, cur * limit);
  const close = () => setModal(null);

  const confirmDelete = async () => {
    setDeleting(true);
    try { await api.del(`${P.users}/${modal.user.id}`); toast('Xóa người dùng thành công'); close(); refresh(); }
    catch (e) { toast(errMsg(e, 'Xóa người dùng thất bại'), 'error'); } finally { setDeleting(false); }
  };

  const act = 'text-slate-600 dark:text-slate-400';
  return (
    <Panel className="max-w-full">
      <PanelHeader icon={User} title="Quản lý Người dùng"
        actions={<Button className="w-full justify-center sm:w-auto" onClick={() => setModal({ kind: 'edit', user: null })}><Plus size={16} /><span>Thêm người dùng</span></Button>} />
      <div className="relative z-20 flex min-w-0 flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3 dark:border-slate-800">
        <div className="flex w-full min-w-0 flex-1 flex-wrap items-center gap-3 sm:w-auto">
          <SearchInput value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Tìm người dùng theo tên/mã..." />
          <div className="w-full shrink-0 sm:w-48"><Select value={status} onChange={(v) => { setStatus(v); setPage(1); }} options={STATUS_FILTER} title="Trạng thái" /></div>
          {(q || status !== 'all') && <ResetFilterButton onClick={() => { setQ(''); setStatus('all'); setPage(1); }} />}
        </div>
      </div>
      {users.error && <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs font-semibold text-red-600 dark:text-red-400">Lỗi tải danh sách người dùng từ IAM</div>}
      <Table>
        <THead>
          <Th>Tên đăng nhập</Th><Th>Email</Th><Th>Họ tên</Th><Th>Vai trò & Phân quyền</Th>
          <Th align="center">Trạng thái</Th><Th>Đăng nhập gần nhất</Th><Th align="center">Thao tác</Th>
        </THead>
        <TBody>
          {users.isLoading ? <TableMessage colSpan={7}>Đang tải vai trò người dùng...</TableMessage>
            : rows.length === 0 ? <TableMessage colSpan={7}>Chưa có người dùng nào</TableMessage>
              : pageRows.map((u) => {
                const names = userRoleNames(u, roles.items);
                const pending = u.preferences?.needs_role_assignment;
                return (
                  <Tr key={u.id}>
                    <Td><code className="rounded border border-slate-200 bg-slate-100 px-2 py-0.5 font-mono text-xs font-bold text-blue-600 dark:border-slate-700 dark:bg-slate-800 dark:text-blue-400">{u.keycloak_username}</code></Td>
                    <Td className="max-w-[200px] truncate text-slate-600 dark:text-slate-300">{u.keycloak_email || '—'}</Td>
                    <Td className="whitespace-nowrap font-bold text-slate-900 dark:text-slate-100"><span className="block max-w-[140px] truncate font-normal">{u.full_name || '—'}</span></Td>
                    <Td>
                      <div className="flex max-w-[260px] flex-wrap items-center gap-1 whitespace-normal">
                        {pending && <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/80 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300">Chờ phân quyền nghiệp vụ</span>}
                        {names.length ? names.map((n) => (
                          <span key={n} className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700 dark:border-blue-800 dark:bg-blue-900/40 dark:text-blue-300"><Shield size={11} />{n}</span>
                        )) : <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">Chưa phân bổ</span>}
                      </div>
                    </Td>
                    <Td align="center"><StatusBadge status={u.status} /></Td>
                    <Td className="whitespace-nowrap font-mono text-xs text-slate-500">{timeFmt(u.last_login_at)}</Td>
                    <Td align="center">
                      <div className="flex items-center justify-center gap-1">
                        <Button variant="ghost" size="sm" iconOnly title="AI Modules được gán" aria-label="AI Modules được gán" onClick={() => setModal({ kind: 'ai', user: u })} className={`${act} hover:text-violet-600 dark:hover:text-violet-400`}><Brain size={15} /></Button>
                        <Button variant="ghost" size="sm" iconOnly title="Sửa" aria-label="Sửa" onClick={() => setModal({ kind: 'edit', user: u })} className={`${act} hover:text-blue-600 dark:hover:text-blue-400`}><Pencil size={15} /></Button>
                        <Button variant="ghost" size="sm" iconOnly title="Đặt lại mật khẩu" aria-label="Đặt lại mật khẩu" onClick={() => setModal({ kind: 'reset', user: u })} className={`${act} hover:text-amber-600 dark:hover:text-amber-400`}><Lock size={15} /></Button>
                        <Button variant="ghost" size="sm" iconOnly title="Gán Quyền Chức Năng" aria-label="Gán Quyền Chức Năng" onClick={() => setModal({ kind: 'roles', user: u })} className={`${act} hover:text-purple-600 dark:hover:text-purple-400`}><Shield size={15} /></Button>
                        <Button variant="ghost" size="sm" iconOnly title="Xóa" aria-label="Xóa" onClick={() => setModal({ kind: 'delete', user: u })} className={`${act} hover:text-red-600 dark:hover:text-red-400`}><Trash2 size={15} /></Button>
                      </div>
                    </Td>
                  </Tr>
                );
              })}
        </TBody>
      </Table>
      {!users.isLoading && rows.length > limit && <TablePagination page={cur} limit={limit} total={rows.length} onPageChange={setPage} onLimitChange={(n) => { setLimit(n); setPage(1); }} unit="người dùng" />}

      <UserModal open={modal?.kind === 'edit'} user={modal?.user} roles={roles.items} orgId={orgId} onClose={close} onSaved={() => { close(); refresh(); }} />
      <ResetPasswordModal open={modal?.kind === 'reset'} user={modal?.user} onClose={close} />
      <AssignRolesModal open={modal?.kind === 'roles'} user={modal?.user} roles={roles.items} orgId={orgId} onClose={close} onSaved={refresh} />
      <UserAiModulesModal open={modal?.kind === 'ai'} user={modal?.user} orgId={orgId} onClose={close} />
      <ConfirmDialog open={modal?.kind === 'delete'} loading={deleting} onConfirm={confirmDelete} onClose={close}
        description={`Bạn có chắc chắn muốn xóa người dùng "${modal?.user?.keycloak_username ?? ''}"? Thao tác này không thể hoàn tác.`} />
    </Panel>
  );
}
