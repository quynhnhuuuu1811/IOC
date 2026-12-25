import { useEffect, useState } from 'react';
import clsx from 'clsx';
import { User, UserCheck, Mail, KeyRound, Save, CheckCircle2 } from 'lucide-react';
import { useApi, useApiMutation } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { objOf, useFlash } from './components/AdminKit';

const MAX_PW = 128;
const RULES = [
  [(p) => p.length >= 12, 'Tối thiểu 12 ký tự'],
  [(p) => /[A-Z]/.test(p), 'Có chữ hoa'],
  [(p) => /[a-z]/.test(p), 'Có chữ thường'],
  [(p) => /\d/.test(p), 'Có chữ số'],
  [(p) => /[^A-Za-z0-9]/.test(p), 'Có ký tự đặc biệt'],
];

function IconInput({ icon: Icon, className, ...rest }) {
  return (
    <div className="relative">
      <Icon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500 dark:text-slate-400" aria-hidden />
      <input {...rest} className={clsx('h-[30px] w-full rounded-md border border-slate-200 bg-white pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none disabled:bg-slate-50 disabled:text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:disabled:bg-slate-800/60', className)} />
    </div>
  );
}
const Label = ({ children, className, label }) => (
  <div className={clsx('flex flex-col gap-1.5', className)}><span className="text-xs font-semibold text-slate-600 dark:text-slate-300">{label}</span>{children}</div>
);

function Strength({ password }) {
  const ok = RULES.map(([fn]) => fn(password));
  const score = ok.filter(Boolean).length;
  const color = score >= 5 ? 'bg-emerald-500' : score >= 3 ? 'bg-amber-500' : 'bg-rose-500';
  return (
    <div className="mt-2 flex flex-col gap-1.5">
      <div className="flex gap-1">{RULES.map((_, i) => <span key={i} className={clsx('h-1 flex-1 rounded-full', i < score ? color : 'bg-slate-200 dark:bg-slate-700')} />)}</div>
      <div className="flex flex-wrap gap-x-3 gap-y-1 text-2xs">
        {RULES.map(([, label], i) => <span key={label} className={ok[i] ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400'}>{ok[i] ? '✓' : '•'} {label}</span>)}
      </div>
    </div>
  );
}

export default function AdminProfile() {
  const me = useApi('/admin/auth/me');
  const profile = objOf(me.data);
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [notice, setNotice] = useState('');
  const [flash, flashNode] = useFlash();
  const save = useApiMutation('PUT', '/admin/auth/profile', { invalidate: ['/admin/auth/me'] });

  useEffect(() => {
    if (!me.data) return;
    setDisplayName(profile.display_name || profile.full_name || '');
    setEmail(profile.email || profile.keycloak_email || '');
  }, [me.data]); // eslint-disable-line react-hooks/exhaustive-deps

  const onSubmit = (e) => {
    e.preventDefault();
    const name = displayName.trim(); const mail = email.trim();
    if (name.length > 255) return flash('Tên hiển thị không được vượt quá 255 ký tự', 'error');
    if (mail && (mail.length > 255 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail))) return flash('Địa chỉ Email không đúng định dạng', 'error');
    if (password && RULES.some(([fn]) => !fn(password))) return flash('Mật khẩu chưa đáp ứng chính sách: tối thiểu 12 ký tự gồm chữ hoa, chữ thường, số và ký tự đặc biệt', 'error');
    setNotice('');
    save.mutate({ display_name: name || undefined, email: mail || undefined, new_password: password || undefined }, {
      onSuccess: (res) => { const m = res?.message || 'Đã cập nhật thông tin tài khoản thành công!'; setNotice(m); flash(m); setPassword(''); },
      onError: (err) => flash(err?.body?.detail || err?.message || 'Lỗi cập nhật thông tin tài khoản', 'error'),
    });
    return undefined;
  };

  const initial = (String(profile.username || profile.display_name || 'A').trim()[0] || 'A').toUpperCase();
  return (
    <div className="grid w-full grid-cols-12 gap-4 text-slate-900 dark:text-slate-100">
      {notice && (
        <div className="col-span-12 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs font-semibold text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
          <CheckCircle2 className="h-4 w-4" />{notice}
        </div>
      )}
      <div className="col-span-12 flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-[#0f172a]">
        <div className="flex items-center gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
          <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-brand text-lg font-bold text-white shadow-sm">{initial}</div>
          <div>
            <h2 className="m-0 text-base font-bold text-slate-900 dark:text-white">{profile.display_name || profile.username || 'Quản trị viên Hệ thống (sys_admin_account)'}</h2>
            <span className="mt-0.5 block text-xs font-bold text-sky-700 dark:text-sky-400">Quản trị viên Hệ thống (sys_admin_account)</span>
          </div>
        </div>
        <form onSubmit={onSubmit} className="flex flex-col gap-4">
          <div className="grid grid-cols-12 gap-4">
            <Label className="col-span-12 md:col-span-6" label="Tên đăng nhập"><IconInput icon={User} type="text" disabled value={profile.username || ''} /></Label>
            <Label className="col-span-12 md:col-span-6" label="Tên hiển thị"><IconInput icon={UserCheck} type="text" placeholder="Nhập tên hiển thị..." value={displayName} onChange={(e) => setDisplayName(e.target.value)} /></Label>
          </div>
          <Label label="Email liên hệ"><IconInput icon={Mail} type="email" placeholder="admin@vms.system..." value={email} onChange={(e) => setEmail(e.target.value)} /></Label>
          <Label label="Mật khẩu mới (để trống nếu giữ nguyên)" className="border-t border-slate-100 pt-3 dark:border-slate-800">
            <IconInput icon={KeyRound} type="password" placeholder="Tối thiểu 12 ký tự (hoa, thường, số, ký tự đặc biệt)" maxLength={MAX_PW} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
            {password && <Strength password={password} />}
          </Label>
          <div className="flex justify-end border-t border-slate-100 pt-3 dark:border-slate-800">
            <Button type="submit" icon={Save} loading={save.isPending} disabled={me.isLoading} className="h-8 px-4 text-xs">
              {save.isPending ? 'Đang lưu...' : 'Lưu cập nhật'}
            </Button>
          </div>
        </form>
      </div>
      {flashNode}
    </div>
  );
}
