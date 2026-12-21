import clsx from 'clsx';
import { Check, Circle } from 'lucide-react';
import { checkPassword } from '../lib';

/** Danh sách yêu cầu mật khẩu theo password_policy (PasswordRequirementsHint gốc) */
export function PasswordHint({ password = '', policy, className }) {
  const { checks, policy: p } = checkPassword(password, policy);
  const typed = password.length > 0;
  const items = [
    { key: 'length', ok: checks.length, label: `Tối thiểu ${p.min_length} ký tự` },
    p.require_lowercase && { key: 'lower', ok: checks.lower, label: 'Chữ thường (a-z)' },
    p.require_uppercase && { key: 'upper', ok: checks.upper, label: 'Chữ hoa (A-Z)' },
    p.require_digit && { key: 'digit', ok: checks.digit, label: 'Chữ số (0-9)' },
    p.require_special && { key: 'special', ok: checks.special, label: 'Ký tự đặc biệt (!@#$...)' },
  ].filter(Boolean);
  return (
    <div data-testid="password-requirements-hint" className={clsx('mt-1.5 grid grid-cols-1 gap-1 rounded-lg border border-slate-200/80 bg-slate-50/70 px-2.5 py-2 text-[11px] dark:border-slate-700/70 dark:bg-slate-900/40 sm:grid-cols-2', className)}>
      {items.map((it) => (
        <div key={it.key} className={clsx('flex items-center gap-1.5 font-medium transition-colors', it.ok ? 'text-emerald-600 dark:text-emerald-400' : typed ? 'text-slate-600 dark:text-slate-300' : 'text-slate-400 dark:text-slate-500')}>
          {it.ok ? <Check size={12} className="shrink-0 text-emerald-500" /> : <Circle size={8} className="shrink-0" />}
          <span>{it.label}</span>
        </div>
      ))}
    </div>
  );
}
