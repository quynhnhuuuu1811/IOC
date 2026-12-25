// Modal của màn Người dùng hệ thống: thêm/sửa tài khoản, đặt lại mật khẩu, phân quyền vai trò.
import { useEffect, useState } from 'react';
import { UserPlus, UserCog, KeyRound, ShieldCheck, Building2, Check } from 'lucide-react';
import clsx from 'clsx';
import { api, useApi, listOf } from '@/lib/api';
import { LModal, LButton, LInput, LSelect, FormRow } from './AdminUsersUi';

const errMsg = (e, fb) => e?.body?.detail || e?.body?.message || e?.message || fb;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function useOrgRoles(orgId) {
  const q = useApi(orgId ? '/user-management/roles' : null, { page: 1, page_size: 500, include_deleted: false, organization_id: orgId });
  return { roles: listOf(q.data), loading: q.isLoading };
}

/** Thêm / sửa người dùng (POST /users, PATCH /users/:id). */
export function UserFormModal({ open, user, companies, onClose, onSuccess }) {
  const editing = !!user;
  const [f, setF] = useState({});
  const [errs, setErrs] = useState({});
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!open) return;
    setErrs({}); setErr('');
    setF({
      username: user?.keycloak_username || user?.username || '', email: user?.keycloak_email || user?.email || '', password: '',
      full_name: user?.full_name || '', phone: user?.phone || '', employee_code: user?.employee_code || '', date_of_birth: user?.date_of_birth || '',
      organization_id: user?.organization_id != null ? String(user.organization_id) : String(companies[0]?.id ?? ''),
      role_id: String(user?.roles?.[0]?.role_id ?? ''), status: user?.status || 'active',
    });
  }, [open, user, companies]);
  const set = (k) => (v) => setF((p) => ({ ...p, [k]: v?.target ? v.target.value : v }));
  const { roles, loading } = useOrgRoles(f.organization_id);

  const submit = async () => {
    const e = {};
    if (editing && !f.username.trim()) e.username = 'Tài khoản là bắt buộc';
    if (/\s/.test(f.username)) e.username = 'Tên đăng nhập không được chứa khoảng trắng';
    if (!f.email.trim()) e.email = 'Email là bắt buộc'; else if (!EMAIL.test(f.email)) e.email = 'Định dạng email không hợp lệ';
    if (!editing && !f.password) e.password = 'Bắt buộc';
    if (f.organization_id === '') e.organization_id = 'Tổ chức là bắt buộc';
    if (!editing && !f.role_id) e.role_id = 'Vui lòng chọn vai trò';
    setErrs(e);
    if (Object.keys(e).length) return;
    setBusy(true); setErr('');
    try {
      const body = {
        keycloak_username: f.username.trim() || f.email.trim(), keycloak_email: f.email.trim(), full_name: f.full_name || null,
        phone: f.phone || null, employee_code: f.employee_code || null, date_of_birth: f.date_of_birth || null,
        organization_id: f.organization_id === '' ? null : Number(f.organization_id), status: f.status,
      };
      let id = user?.id;
      if (editing) await api.patch(`/user-management/users/${user.id}`, body);
      else { const r = await api.post('/user-management/users', { ...body, password: f.password }); id = r?.data?.id ?? r?.id; }
      if (f.role_id && id) {
        await api.put(`/user-management/users/${id}/roles`, { items: [{ role_id: Number(f.role_id), scope_type: 'organization', scope_id: Number(f.organization_id) || null, organization_id: Number(f.organization_id) || null }] });
      }
      onSuccess(editing ? 'Cập nhật người dùng thành công!' : 'Tạo tài khoản người dùng thành công!');
    } catch (ex) { setErr(errMsg(ex, editing ? 'Cập nhật người dùng thất bại.' : 'Tạo người dùng thất bại.')); } finally { setBusy(false); }
  };

  return (
    <LModal open={open} onClose={busy ? undefined : onClose} size="lg" icon={editing ? UserCog : UserPlus}
      title={editing ? 'Chỉnh sửa người dùng' : 'Thêm người dùng'} description={editing ? 'Cập nhật thông tin tài khoản trong hệ thống' : 'Tạo tài khoản mới trong hệ thống'}
      footer={<><LButton variant="ghost" onClick={onClose} disabled={busy}>Hủy</LButton><LButton loading={busy} onClick={submit}>{editing ? 'Cập nhật người dùng' : 'Tạo người dùng'}</LButton></>}>
      <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); submit(); }}>
        {err && <p className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-400">{err}</p>}
        <div className="grid gap-4 sm:grid-cols-2">
          <FormRow label="Tên đăng nhập" required={editing} error={errs.username} hint={editing ? 'Tên đăng nhập dùng để định danh tài khoản trong hệ thống' : 'Để trống hệ thống sẽ tự động lấy theo Email'}>
            <LInput value={f.username ?? ''} onChange={set('username')} disabled={editing} invalid={!!errs.username} placeholder={editing ? 'Nhập tên đăng nhập' : 'Nhập tên đăng nhập (tùy chọn)'} />
          </FormRow>
          <FormRow label="Email" required error={errs.email}>
            <LInput type="email" value={f.email ?? ''} onChange={set('email')} invalid={!!errs.email} placeholder="Nhập email (vd: name@company.com)" />
          </FormRow>
          {!editing && (
            <FormRow label="Mật khẩu" required error={errs.password}>
              <LInput type="password" value={f.password ?? ''} onChange={set('password')} invalid={!!errs.password} autoComplete="new-password" />
            </FormRow>
          )}
          <FormRow label="Họ tên"><LInput value={f.full_name ?? ''} onChange={set('full_name')} placeholder="Nhập họ và tên" /></FormRow>
          <FormRow label="Số điện thoại"><LInput value={f.phone ?? ''} onChange={set('phone')} /></FormRow>
          <FormRow label="Mã nhân viên"><LInput value={f.employee_code ?? ''} onChange={set('employee_code')} /></FormRow>
          <FormRow label="Ngày sinh"><LInput type="date" value={f.date_of_birth ?? ''} onChange={set('date_of_birth')} /></FormRow>
          <FormRow label="Trạng thái">
            <LSelect value={f.status} onChange={set('status')} options={[{ value: 'active', label: 'Đang hoạt động' }, { value: 'inactive', label: 'Ngừng hoạt động' }]} />
          </FormRow>
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900/60">
          <p className="mb-3 flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-300"><Building2 size={14} className="text-blue-500" />Vị trí Phân cấp &amp; Phân vùng Quản lý</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormRow label="Tổ chức" required error={errs.organization_id}>
              <LSelect value={f.organization_id} onChange={(v) => setF((p) => ({ ...p, organization_id: v, role_id: '' }))}
                options={[{ value: '', label: 'Chọn tổ chức' }, ...companies.map((c) => ({ value: String(c.id), label: c.name }))]} />
            </FormRow>
            <FormRow label="Chọn vai trò" required={!editing} error={errs.role_id}>
              <LSelect value={f.role_id} onChange={set('role_id')} disabled={!f.organization_id}
                options={[{ value: '', label: !f.organization_id ? 'Vui lòng chọn đơn vị trước' : loading ? 'Đang tải vai trò...' : roles.length ? 'Chọn vai trò người dùng...' : 'Không có vai trò' },
                  ...roles.map((r) => ({ value: String(r.id), label: r.name || r.code }))]} />
            </FormRow>
          </div>
        </div>
      </form>
    </LModal>
  );
}

/** Đặt lại mật khẩu (POST /users/:id/reset-password). */
export function ResetPasswordModal({ user, onClose, onSuccess }) {
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const name = user?.keycloak_username || user?.username;
  const submit = async () => {
    if (!pw) { setErr('Bắt buộc'); return; }
    setBusy(true);
    try { await api.post(`/user-management/users/${user.id}/reset-password`, { new_password: pw }); onSuccess('Đặt lại mật khẩu thành công!'); }
    catch (e) { setErr(errMsg(e, 'Không thể đặt lại mật khẩu')); } finally { setBusy(false); }
  };
  return (
    <LModal open={!!user} onClose={onClose} size="sm" icon={KeyRound} iconClass="bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400"
      title="Đặt lại mật khẩu" description={`Admin đặt mật khẩu mới cho user: ${name}`}
      footer={<><LButton variant="ghost" onClick={onClose}>Hủy</LButton><LButton loading={busy} onClick={submit}>Đặt lại mật khẩu</LButton></>}>
      <FormRow label="Mật khẩu mới" required error={err}>
        <LInput type="password" value={pw} onChange={(e) => { setPw(e.target.value); setErr(''); }} invalid={!!err} autoComplete="new-password" />
      </FormRow>
    </LModal>
  );
}

/** Phân quyền người dùng: chọn nhiều vai trò (PUT /users/:id/roles). */
export function UserRolesModal({ user, companies, onClose, onSuccess }) {
  const orgId = user?.organization_id;
  const { roles, loading } = useOrgRoles(orgId);
  const [sel, setSel] = useState([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  useEffect(() => { setSel((user?.roles ?? []).map((r) => r.role_id).filter(Boolean)); setErr(''); }, [user]);
  const toggle = (id) => setSel((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  const org = companies.find((c) => String(c.id) === String(orgId));
  const save = async () => {
    if (!orgId) { setErr('Tài khoản chưa được gán Tổ chức, không thể gán vai trò phạm vi Tổ chức'); return; }
    setBusy(true);
    try {
      await api.put(`/user-management/users/${user.id}/roles`, { items: sel.map((id) => ({ role_id: id, scope_type: 'organization', scope_id: Number(orgId), organization_id: Number(orgId) })) });
      onSuccess('Đã cập nhật phân quyền người dùng thành công!');
    } catch (e) { setErr(errMsg(e, 'Lỗi cập nhật phân quyền người dùng')); } finally { setBusy(false); }
  };
  return (
    <LModal open={!!user} onClose={onClose} size="md" icon={ShieldCheck} title="Phân quyền Người dùng"
      description={`${user?.keycloak_username || user?.username || ''} · ${org?.name ?? 'Hệ thống'}`}
      footer={<><LButton variant="ghost" onClick={onClose}>Hủy</LButton><LButton loading={busy} onClick={save}>Lưu Phân Quyền</LButton></>}>
      <div className="flex flex-col gap-3">
        {err && <p className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-400">{err}</p>}
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold text-slate-600 dark:text-slate-300">Vai trò</span>
          <span className="font-semibold text-blue-700 dark:text-blue-400">Đã chọn: {sel.length} vai trò</span>
        </div>
        {loading && <p className="py-6 text-center text-sm italic text-slate-500 dark:text-slate-400">Đang tải vai trò...</p>}
        {!loading && !roles.length && <p className="py-6 text-center text-sm italic text-slate-500 dark:text-slate-400">Không có vai trò</p>}
        <div className="flex flex-col gap-2">
          {roles.map((r) => {
            const on = sel.includes(r.id);
            return (
              <button key={r.id} type="button" onClick={() => toggle(r.id)}
                className={clsx('flex items-center gap-3 rounded-xl border p-3 text-left transition-colors', on ? 'border-blue-300 bg-blue-50 dark:border-blue-800 dark:bg-blue-950/40' : 'border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-900')}>
                <span className={clsx('grid h-5 w-5 shrink-0 place-items-center rounded border', on ? 'border-blue-600 bg-blue-600 text-white' : 'border-slate-300 dark:border-slate-600')}>{on && <Check size={13} />}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-bold text-slate-900 dark:text-white">{r.name}</span>
                  <code className="text-2xs text-slate-500 dark:text-slate-400">{r.code}</code>
                </span>
                <span className="text-2xs text-slate-500 dark:text-slate-400">{r.scope}</span>
              </button>
            );
          })}
        </div>
        <p className="text-2xs text-slate-500 dark:text-slate-400">Chỉ định phạm vi áp dụng cho các vai trò đã chọn: {org?.name ?? 'Hệ thống'}</p>
      </div>
    </LModal>
  );
}
