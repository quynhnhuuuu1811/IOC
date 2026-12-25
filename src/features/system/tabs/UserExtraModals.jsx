// Các modal phụ cho quản lý người dùng: Đặt lại mật khẩu, Gán vai trò, Gán AI Modules.
import { useEffect, useState } from 'react';
import { Lock, Shield, Brain, Save } from 'lucide-react';
import { api, useApi, listOf } from '@/lib/api';
import { Button, Dialog, FormAlert, FormField, Input, toast } from '../components/ui';
import { PasswordHint } from '../components/PasswordHint';
import { P, errMsg } from '../data';

export function ResetPasswordModal({ open, user, onClose }) {
  const [pw, setPw] = useState('');
  const [confirm, setConfirm] = useState('');
  const [err, setErr] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => { if (open) { setPw(''); setConfirm(''); setErr(''); } }, [open]);

  const submit = async () => {
    if (!pw.trim()) return setErr('Vui lòng nhập mật khẩu mới.');
    if (pw !== confirm) return setErr('Mật khẩu xác nhận không khớp.');
    setErr(''); setSaving(true);
    try {
      await api.post(`${P.users}/${user.id}/reset-password`, { password: pw });
      toast(`Đã đặt lại mật khẩu cho "${user.keycloak_username}"`);
      onClose();
    } catch (e) { setErr(errMsg(e, 'Không thể đặt lại mật khẩu')); } finally { setSaving(false); }
  };

  return (
    <Dialog open={open} onClose={onClose} title={`Đặt lại mật khẩu: ${user?.keycloak_username || ''}`}
      footer={<><Button variant="secondary" onClick={onClose}>Hủy</Button><Button loading={saving} onClick={submit}><Lock size={14} /><span>Đặt lại mật khẩu</span></Button></>}>
      <div className="space-y-3">
        {err && <FormAlert message={err} />}
        <FormField label="Mật khẩu mới" required><Input type="password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="Nhập mật khẩu mới..." /></FormField>
        <FormField label="Xác nhận mật khẩu" required><Input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="Nhập lại mật khẩu..." /></FormField>
        <PasswordHint password={pw} />
      </div>
    </Dialog>
  );
}

export function AssignRolesModal({ open, user, roles, orgId, onClose, onSaved }) {
  const [selected, setSelected] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open || !user) return;
    const ids = (user.roles || []).map((r) => String(r.role_id ?? r.id));
    setSelected(ids.length ? ids : user.role_id ? [String(user.role_id)] : []);
  }, [open, user]);

  const toggle = (id) => setSelected((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  const submit = async () => {
    setSaving(true);
    try {
      await api.put(`${P.users}/${user.id}/roles`, { organization_id: orgId, role_ids: selected.map(Number) });
      toast('Đã cập nhật vai trò người dùng');
      onSaved?.();
      onClose();
    } catch (e) { toast(errMsg(e, 'Lỗi cập nhật vai trò'), 'error'); } finally { setSaving(false); }
  };

  return (
    <Dialog open={open} onClose={onClose} title={`Gán vai trò: ${user?.keycloak_username || ''}`}
      footer={<><Button variant="secondary" onClick={onClose}>Hủy</Button><Button loading={saving} onClick={submit}><Shield size={14} /><span>Lưu vai trò</span></Button></>}>
      <div className="space-y-2">
        {roles.length === 0 ? <p className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">Chưa có vai trò nào trong tổ chức.</p> : roles.map((r) => {
          const id = String(r.id);
          const on = selected.includes(id);
          return (
            <label key={id} className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-slate-200 px-3 py-2.5 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800/60">
              <div className="min-w-0">
                <div className="text-sm font-semibold text-slate-900 dark:text-white">{r.name}</div>
                {r.description && <div className="truncate text-xs text-slate-500 dark:text-slate-400">{r.description}</div>}
              </div>
              <input type="checkbox" checked={on} onChange={() => toggle(id)} className="h-4 w-4 accent-blue-600" />
            </label>
          );
        })}
      </div>
    </Dialog>
  );
}

export function UserAiModulesModal({ open, user, orgId, onClose }) {
  const modsQ = useApi(open ? '/ai-modules' : null, { limit: 200 });
  const modules = listOf(modsQ.data).filter((m) => !m.parent_id && m.module_type !== 'IOT');
  const [selected, setSelected] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open || !user) return;
    setSelected((user.ai_module_codes || user.allowed_ai_modules || []).map(String));
  }, [open, user]);

  const toggle = (code) => setSelected((p) => (p.includes(code) ? p.filter((x) => x !== code) : [...p, code]));

  const submit = async () => {
    setSaving(true);
    try {
      await api.put(`${P.users}/${user.id}/ai-modules`, { organization_id: orgId, module_codes: selected });
      toast('Đã lưu phân quyền AI Modules');
      onClose();
    } catch (e) { toast(errMsg(e, 'Lỗi lưu AI Modules'), 'error'); } finally { setSaving(false); }
  };

  return (
    <Dialog open={open} onClose={onClose} title={`AI Modules được gán: ${user?.keycloak_username || ''}`}
      footer={<><Button variant="secondary" onClick={onClose}>Hủy</Button><Button loading={saving} onClick={submit}><Save size={14} /><span>Lưu thay đổi</span></Button></>}>
      <div className="grid max-h-80 grid-cols-1 gap-2 overflow-y-auto sm:grid-cols-2">
        {modules.map((m) => {
          const on = selected.includes(m.code);
          return (
            <label key={m.id || m.code} className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 px-3 py-2 text-xs hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800/60">
              <input type="checkbox" checked={on} onChange={() => toggle(m.code)} className="h-4 w-4 accent-blue-600" />
              <span className="flex min-w-0 items-center gap-1.5 font-semibold text-slate-900 dark:text-slate-100"><Brain size={13} className="shrink-0 text-violet-500" /><span className="truncate">{m.name}</span></span>
            </label>
          );
        })}
      </div>
    </Dialog>
  );
}
