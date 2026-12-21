// Modal thêm / sửa người dùng trong Quản trị hệ thống.
import { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { api } from '@/lib/api';
import { Button, Dialog, FormAlert, FormField, Input, Select, toast } from '../components/ui';
import { PasswordHint } from '../components/PasswordHint';
import { P, errMsg } from '../data';
import { STATUS_OPTIONS } from '../lib';

export function UserModal({ open, user, roles, orgId, onClose, onSaved }) {
  const editing = !!user?.id;
  const [form, setForm] = useState({
    keycloak_username: '', keycloak_email: '', full_name: '', employee_code: '',
    phone: '', password: '', role_id: '', status: 'active',
  });
  const [err, setErr] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErr('');
    setForm({
      keycloak_username: user?.keycloak_username || '',
      keycloak_email: user?.keycloak_email || '',
      full_name: user?.full_name || '',
      employee_code: user?.employee_code || '',
      phone: user?.phone || '',
      password: '',
      role_id: String(user?.role_id ?? user?.roles?.[0]?.role_id ?? ''),
      status: user?.status || 'active',
    });
  }, [open, user]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e?.target ? e.target.value : e }));

  const submit = async () => {
    if (!form.keycloak_username.trim()) return setErr('Vui lòng nhập tên đăng nhập.');
    if (!editing && !form.password.trim()) return setErr('Vui lòng nhập mật khẩu ban đầu.');
    setErr(''); setSaving(true);
    try {
      const payload = {
        organization_id: orgId,
        keycloak_username: form.keycloak_username.trim(),
        keycloak_email: form.keycloak_email.trim() || undefined,
        full_name: form.full_name.trim() || undefined,
        employee_code: form.employee_code.trim() || undefined,
        phone: form.phone.trim() || undefined,
        status: form.status,
        role_id: form.role_id ? Number(form.role_id) : undefined,
        ...(!editing ? { password: form.password } : {}),
      };
      if (editing) await api.patch(`${P.users}/${user.id}`, payload);
      else await api.post(P.users, payload);
      toast(editing ? 'Cập nhật người dùng thành công' : 'Tạo người dùng mới thành công');
      onSaved();
    } catch (e) { setErr(errMsg(e, 'Không thể lưu thông tin người dùng')); } finally { setSaving(false); }
  };

  return (
    <Dialog open={open} onClose={onClose} title={editing ? `Chỉnh sửa: ${user.keycloak_username}` : 'Thêm người dùng mới'}
      footer={<><Button variant="secondary" onClick={onClose}>Hủy</Button><Button loading={saving} onClick={submit}><Save size={15} /><span>{editing ? 'Lưu thay đổi' : 'Tạo người dùng'}</span></Button></>}>
      <div className="space-y-3">
        {err && <FormAlert message={err} />}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <FormField label="Tên đăng nhập" required><Input value={form.keycloak_username} onChange={set('keycloak_username')} disabled={editing} placeholder="vd: nguyenvana" /></FormField>
          <FormField label="Họ và tên"><Input value={form.full_name} onChange={set('full_name')} placeholder="Nguyễn Văn A" /></FormField>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <FormField label="Email"><Input type="email" value={form.keycloak_email} onChange={set('keycloak_email')} placeholder="user@company.vn" /></FormField>
          <FormField label="Mã nhân viên"><Input value={form.employee_code} onChange={set('employee_code')} placeholder="NV001" /></FormField>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <FormField label="Vai trò">
            <Select value={form.role_id} onChange={set('role_id')} options={[{ value: '', label: '-- Chọn vai trò --' }, ...roles.map((r) => ({ value: String(r.id), label: r.name }))]} />
          </FormField>
          <FormField label="Trạng thái">
            <Select value={form.status} onChange={set('status')} options={STATUS_OPTIONS} />
          </FormField>
        </div>
        {!editing && (
          <div className="space-y-2">
            <FormField label="Mật khẩu" required><Input type="password" value={form.password} onChange={set('password')} placeholder="Nhập mật khẩu mạnh..." /></FormField>
            <PasswordHint password={form.password} />
          </div>
        )}
      </div>
    </Dialog>
  );
}
