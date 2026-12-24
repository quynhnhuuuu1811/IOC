// Hộp xác minh mật khẩu trước khi hiện mã License đầy đủ (bản gốc: LicensePanel → De).
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, Eye, EyeOff, Loader2, Lock, Shield, X } from 'lucide-react';
import { api } from '@/lib/api';

export default function LicenseRevealModal({ show, onClose, onVerified, username }) {
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => { if (show) { setPw(''); setErr(''); setBusy(false); setVisible(false); } }, [show]);

  const submit = async (e) => {
    e.preventDefault();
    if (!pw.trim()) return;
    setBusy(true); setErr('');
    try { await api.post('/auth/login', { username, password: pw }); onVerified(); } catch { setErr('Mật khẩu không đúng. Vui lòng thử lại.'); } finally { setBusy(false); }
  };

  if (!show || typeof document === 'undefined') return null;
  return createPortal(
    <div className="modal-backdrop-smooth fixed inset-0 z-[210000] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose}>
      <div className="modal-dialog-smooth relative w-full max-w-md bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl p-4 sm:p-6 flex flex-col gap-4" onClick={(e) => e.stopPropagation()}>
        <button type="button" aria-label="Đóng" onClick={onClose} className="absolute top-4 right-4 p-1.5 rounded-full text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"><X size={18} /></button>
        <div className="flex flex-col items-center text-center gap-2">
          <div className="w-12 h-12 rounded-2xl text-blue-500 border border-[#dde5f1] dark:border-slate-700 flex items-center justify-center"><Lock size={22} /></div>
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 m-0">Xác minh danh tính</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 m-0">Nhập mật khẩu của bạn để xem mã license đầy đủ</p>
        </div>
        <form className="flex flex-col gap-4" onSubmit={submit}>
          {err && (
            <div className="flex items-center gap-2 p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-500 text-xs font-medium">
              <AlertTriangle size={15} className="flex-shrink-0" /><span>{err}</span>
            </div>
          )}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-slate-900 dark:text-slate-100">Mật khẩu</label>
            <div className="relative flex items-center">
              <Lock size={16} className="absolute left-3 text-slate-500 pointer-events-none" />
              <input type={visible ? 'text' : 'password'} value={pw} onChange={(e) => setPw(e.target.value)} placeholder="Nhập mật khẩu của bạn" autoFocus autoComplete="current-password" disabled={busy}
                className="w-full pl-9 pr-9 py-2 text-xs sm:text-sm bg-white dark:bg-[#0f172a] text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all" />
              <button type="button" tabIndex={-1} onClick={() => setVisible((v) => !v)} className="absolute right-3 p-1 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 transition-colors cursor-pointer">
                {visible ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>
          <button type="submit" disabled={busy || !pw.trim()} className="w-full py-2.5 px-4 text-xs sm:text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50">
            {busy ? <><Loader2 size={16} className="animate-spin" /><span>Đang xác minh...</span></> : <><Shield size={16} /><span>Xác minh</span></>}
          </button>
        </form>
      </div>
    </div>,
    document.body,
  );
}
