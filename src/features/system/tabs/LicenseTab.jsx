// Tab "Bản quyền & Giấy phép" của /system (bản gốc: LicensePanel).
// Thẻ tổng hạn mức, form kích hoạt License, tab con AI Module / Ghi hình, lưới thẻ license.
import { useCallback, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, Calendar, Camera, Check, CheckCircle2, Clock, Copy, Eye, EyeOff, HardDrive, Hash, Layers, Loader2, Shield, XCircle } from 'lucide-react';
import { api, useApi } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { toast } from '../components/ui';
import LicenseRevealModal from './license/LicenseRevealModal';
import { BrainIcon as Brain, KeyIcon as Key } from './license/icons';

const TABS = [
  { id: 'AI_MODULE', label: 'AI Module', icon: Brain },
  { id: 'RECORDING', label: 'Ghi hình', icon: HardDrive },
];

const CARD = 'bg-white dark:bg-[#0f172a] border-[#dde5f1] dark:border-slate-800';
const TERTIARY = 'bg-[#f4f7fc] dark:bg-slate-900/60 border border-[#dde5f1] dark:border-slate-800';
const TXT1 = 'text-slate-900 dark:text-slate-100';
const TXT2 = 'text-slate-500 dark:text-slate-400';

const STATUS = {
  ACTIVE: { cls: 'text-[#0f8540] border-[#dde5f1] dark:border-slate-700', icon: CheckCircle2, label: 'Hoạt động' },
  TRIAL: { cls: 'text-blue-500 border-[#dde5f1] dark:border-slate-700', icon: Clock, label: 'Dùng thử' },
  PAUSED: { cls: 'bg-amber-500/10 text-amber-500 border-amber-500/20', icon: AlertTriangle, label: 'Tạm dừng' },
  EXPIRED: { cls: 'bg-rose-500/10 text-rose-500 border-rose-500/20', icon: XCircle, label: 'Hết hạn' },
  REVOKED: { cls: 'bg-rose-500/10 text-rose-500 border-rose-500/20', icon: XCircle, label: 'Đã thu hồi' },
};

function LicenseStatusBadge({ status }) {
  const o = STATUS[status] || STATUS.EXPIRED;
  const Icon = o.icon;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${o.cls}`}>
      <Icon size={12} /><span>{o.label}</span>
    </span>
  );
}

function maskKey(k) {
  if (!k) return '—';
  const t = String(k).replace(/[\s-]/g, '');
  return t.length <= 16 ? t : `${t.slice(0, 8)}····${t.slice(-8)}`;
}
function fmtDay(v) {
  if (!v) return '—';
  try { return new Date(v).toLocaleDateString('vi-VN', { year: 'numeric', month: '2-digit', day: '2-digit' }); } catch { return v; }
}

function AiModuleDetails({ limits, metadata, usedCameras = 0, maxCamerasProp = null, moduleUsage = {} }) {
  const moduleCams = limits?.module_cameras || {};
  const keys = metadata?.ai_module_keys || [];
  const maxRaw = maxCamerasProp ?? limits?.max_cameras;
  const used = Number(usedCameras || 0);
  const max = maxRaw != null ? Number(maxRaw) : null;
  const pct = max && max > 0 ? Math.min(100, Math.round((used / max) * 100)) : 0;
  const over = max != null && used > max;
  return (
    <div className="flex flex-col gap-2.5 mt-2">
      {max != null && (
        <div className={`flex flex-col gap-1.5 p-2.5 rounded-lg ${TERTIARY} text-xs`}>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Camera size={13} className="text-blue-500 shrink-0" />
              <span className={TXT2}>Hạn mức camera AI:</span>
            </div>
            <span className={`font-bold font-mono ${over ? 'text-rose-500' : 'text-blue-600 dark:text-blue-400'}`}>{used} / {max} camera ({pct}%)</span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div className={`h-full rounded-full transition-all ${over ? 'bg-rose-500' : pct >= 80 ? 'bg-amber-500' : 'bg-emerald-500'}`} style={{ width: `${Math.min(100, pct)}%` }} />
          </div>
        </div>
      )}
      {keys.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <span className={`text-[11px] font-medium ${TXT2}`}>Danh sách Module AI được cấp:</span>
          <div className="flex flex-wrap gap-1.5">
            {keys.map((k) => (
              <span key={k} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20 text-[11px] font-mono font-semibold">
                <Brain size={11} /><span>{k}</span>
                <span className="px-1 rounded bg-purple-500/20 text-[10px]">{moduleUsage?.[k] ?? 0} cam</span>
              </span>
            ))}
          </div>
        </div>
      )}
      {Object.keys(moduleCams).length > 0 && (
        <div className="flex flex-wrap gap-2">
          {Object.entries(moduleCams).map(([k, v]) => (
            <div key={k} className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg ${TERTIARY} text-xs`}>
              <span className={`font-medium ${TXT1}`}>{k}:</span>
              <span className="inline-flex items-center gap-1 font-semibold text-blue-500 font-mono"><Camera size={12} />{moduleUsage?.[k] ?? 0}/{v} camera</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function RecordingDetails({ limits, usedCameras = 0, maxCamerasProp = null }) {
  if (!limits) return null;
  const max = maxCamerasProp ?? limits.max_recording_cameras ?? limits.max_cameras;
  const days = limits.max_retention_days ?? limits.retention_days;
  const used = Number(usedCameras || 0);
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
      {max != null && (
        <div className={`flex items-center justify-between gap-2 p-2 rounded-lg ${TERTIARY} text-xs`}>
          <div className="flex items-center gap-1.5"><Camera size={13} className="text-blue-500" /><span className={TXT2}>Camera tối đa:</span></div>
          <span className="font-bold font-mono text-blue-600 dark:text-blue-400">{used} / {max} cam</span>
        </div>
      )}
      {days != null && (
        <div className={`flex items-center gap-2 p-2 rounded-lg ${TERTIARY} text-xs`}>
          <Calendar size={13} className={TXT2} /><span className={TXT2}>Lưu trữ:</span>
          <span className={`font-semibold font-mono ${TXT1}`}>{days} ngày</span>
        </div>
      )}
      {limits.allowed_modes != null && (
        <div className={`flex items-center gap-2 p-2 rounded-lg ${TERTIARY} text-xs col-span-full`}>
          <Layers size={13} className={TXT2} /><span className={TXT2}>Chế độ:</span>
          <span className={`font-semibold ${TXT1}`}>{Array.isArray(limits.allowed_modes) ? limits.allowed_modes.join(', ') : String(limits.allowed_modes)}</span>
        </div>
      )}
    </div>
  );
}

export default function LicenseTab() {
  const { user: me } = useAuth();
  const qc = useQueryClient();
  const entQ = useApi('/licenses/my-entitlements');
  const loading = entQ.isLoading;
  const error = entQ.error ? (entQ.error.message || 'Không thể tải thông tin license') : '';
  const entitlements = useMemo(() => {
    const d = entQ.data;
    const arr = d?.data || d?.entitlements || [];
    return Array.isArray(arr) ? arr : [];
  }, [entQ.data]);
  const summary = entQ.data?.summary || null;

  const aiEnabled = true;
  const [tab, setTab] = useState('AI_MODULE');
  const [revealed, setRevealed] = useState(() => new Set());
  const [revealFor, setRevealFor] = useState(null);
  const [copiedKey, setCopiedKey] = useState(null);
  const canManage = !!(me?.is_system_admin || me?.is_organization_admin || me?.is_company_admin);

  const [keyInput, setKeyInput] = useState('');
  const [activating, setActivating] = useState(false);
  const [result, setResult] = useState(null);

  const copy = useCallback(async (text) => {
    if (!text) return;
    try { await navigator.clipboard.writeText(text); } catch { /* trình duyệt chặn clipboard */ }
    setCopiedKey(text);
    toast('Đã sao chép mã bản quyền vào bộ nhớ tạm.');
    setTimeout(() => setCopiedKey(null), 2500);
  }, []);

  const toggleReveal = (id) => {
    if (revealed.has(id)) setRevealed((s) => { const n = new Set(s); n.delete(id); return n; });
    else setRevealFor(id);
  };

  const activate = async (e) => {
    e.preventDefault();
    if (!keyInput.trim()) return;
    setActivating(true); setResult(null);
    try {
      const res = await api.post('/licenses/activate', { license_key: keyInput.trim() });
      const msg = res?.message || 'Kích hoạt License Key thành công!';
      setResult({ type: 'success', text: msg }); toast(msg); setKeyInput('');
      qc.invalidateQueries({ queryKey: ['/licenses/my-entitlements'] });
    } catch (err) {
      const msg = err?.body?.detail || err?.message || 'Mã License Key không hợp lệ hoặc đã được sử dụng';
      setResult({ type: 'error', text: msg }); toast(msg, 'error');
    } finally { setActivating(false); }
  };

  const shown = entitlements.filter((s) => (s.subject_type || '').toUpperCase() === tab);
  const expiring = summary?.expiring_soon_licenses || [];

  return (
    <div className={`${CARD} border rounded-xl p-4 sm:p-4 shadow-sm flex flex-col gap-4`}>
      {expiring.length > 0 && (
        <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-3">
          <AlertTriangle size={18} className="text-amber-500 shrink-0 mt-0.5" />
          <div className="flex flex-col gap-1 text-xs">
            <span className="font-bold text-amber-600 dark:text-amber-400">Cảnh báo bản quyền mở rộng sắp hết hạn (trước 30 ngày)</span>
            <div className="flex flex-wrap gap-2">
              {expiring.map((s) => (
                <span key={s.license_id} className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-300 font-mono text-[11px] font-semibold">{s.bundle_name || s.plan_code}: còn {s.days_remaining} ngày</span>
              ))}
            </div>
          </div>
        </div>
      )}

      {summary && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          <div className={`p-3 rounded-xl ${TERTIARY} flex flex-col gap-0.5`}>
            <span className={`text-[11px] ${TXT2} font-medium`}>Tổng camera tối đa</span>
            <span className="text-sm font-extrabold font-mono text-blue-600 dark:text-blue-400">{summary.max_cameras ?? 10} camera</span>
          </div>
          <div className={`p-3 rounded-xl ${TERTIARY} flex flex-col gap-0.5`}>
            <span className={`text-[11px] ${TXT2} font-medium`}>Số cơ sở được tạo</span>
            <span className="text-sm font-extrabold font-mono text-indigo-600 dark:text-indigo-400">Tối đa {summary.max_sites ?? 1} site</span>
          </div>
          <div className={`p-3 rounded-xl ${TERTIARY} flex flex-col gap-0.5`}>
            <span className={`text-[11px] ${TXT2} font-medium`}>Lưu trữ ghi hình</span>
            <span className="text-sm font-extrabold font-mono text-emerald-600 dark:text-emerald-400">{summary.max_retention_days ?? 7} ngày</span>
          </div>
          <div className={`p-3 rounded-xl ${TERTIARY} flex flex-col gap-0.5`}>
            <span className={`text-[11px] ${TXT2} font-medium`}>Chức năng IoT</span>
            <span className={`text-sm font-extrabold font-mono ${summary.iot_enabled ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400'}`}>{summary.iot_enabled ? 'Đã mở khóa' : 'Không bao gồm'}</span>
          </div>
          {aiEnabled && (
            <div className={`p-3 rounded-xl ${TERTIARY} flex flex-col gap-0.5 col-span-2 sm:col-span-1`}>
              <span className={`text-[11px] ${TXT2} font-medium`}>Module AI hoạt động</span>
              <span className="text-sm font-extrabold font-mono text-purple-600 dark:text-purple-400">{summary.ai_module_keys?.length ?? 0} modules</span>
            </div>
          )}
        </div>
      )}

      {canManage && (
        <form onSubmit={activate} className="p-4 bg-gradient-to-r from-blue-50/80 via-indigo-50/50 to-blue-50/80 border border-blue-200/80 rounded-2xl flex flex-col gap-3 shadow-xs">
          <div className="flex items-center justify-between gap-2 flex-wrap sm:flex-nowrap">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-blue-600/10 text-blue-600 border border-blue-200 flex items-center justify-center shrink-0"><Key className="w-4 h-4" /></div>
              <div>
                <span className="text-xs font-bold text-slate-900 block leading-tight">Kích Hoạt License Mới</span>
                <span className="text-[11px] text-slate-500">Nhập mã License do Quản trị viên cấp để kích hoạt hệ thống</span>
              </div>
            </div>
          </div>
          {result && (
            <div className={`p-3 rounded-xl text-xs font-semibold flex items-center gap-2.5 ${result.type === 'success' ? 'bg-emerald-50 border border-emerald-200 text-emerald-700' : 'bg-rose-50 border border-rose-200 text-rose-700'}`}>
              {result.type === 'success' ? <CheckCircle2 size={16} className="shrink-0 text-emerald-600" /> : <AlertTriangle size={16} className="shrink-0 text-rose-600" />}
              <span>{result.text}</span>
            </div>
          )}
          <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
            <div className="relative flex-1 w-full">
              <Hash className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
              <input type="text" placeholder="Nhập mã License (XXXX-XXXX-XXXX-XXXX)..." value={keyInput} onChange={(e) => setKeyInput(e.target.value)} disabled={activating}
                className="w-full pl-9 pr-3.5 py-2.5 uppercase text-xs sm:text-sm bg-white border border-slate-300 rounded-xl text-slate-900 font-bold placeholder:text-slate-400 placeholder:font-normal placeholder:normal-case focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-500/20 shadow-2xs transition-all" />
            </div>
            <button type="submit" disabled={activating || !keyInput.trim()} className="w-full sm:w-auto h-10 px-5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer shrink-0">
              {activating ? <><Loader2 size={16} className="animate-spin" /><span>Đang kích hoạt...</span></> : <><Shield size={16} /><span>Kích Hoạt License</span></>}
            </button>
          </div>
        </form>
      )}

      <div className="flex flex-wrap items-center gap-2 border-b border-[#dde5f1] dark:border-slate-800 pb-3">
        {TABS.map((t) => {
          const Icon = t.icon;
          const count = entitlements.filter((x) => (x.subject_type || '').toUpperCase() === t.id).length;
          const on = tab === t.id;
          return (
            <button key={t.id} type="button" onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg transition-all cursor-pointer ${on ? 'text-[#0065a8] dark:text-sky-400 font-semibold border border-[#dde5f1] dark:border-slate-700' : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 border border-transparent'}`}>
              <Icon size={16} /><span>{t.label}</span>
              {count > 0 && <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold text-[#0270ad] dark:text-sky-400">{count}</span>}
            </button>
          );
        })}
      </div>

      <div className="min-w-0">
        {loading && (
          <div className="flex flex-col items-center justify-center p-12 gap-3 text-center">
            <Loader2 size={28} className="animate-spin text-blue-500" />
            <span className={`text-xs ${TXT2} font-medium`}>Đang tải thông tin...</span>
          </div>
        )}
        {error && !loading && <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-xl text-red-500 text-xs font-semibold">{error}</div>}
        {!loading && !error && shown.length === 0 && (
          <div className={`flex flex-col items-center justify-center p-12 gap-3 text-center ${TERTIARY} rounded-xl`}>
            <Shield size={48} className={`${TXT2} opacity-50`} strokeWidth={1.2} />
            <h3 className={`text-sm font-bold ${TXT1} m-0`}>Không có license</h3>
            <p className={`text-xs ${TXT2} m-0 max-w-sm`}>Chưa có license nào được kích hoạt cho danh mục này.</p>
          </div>
        )}
        {!loading && !error && shown.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {shown.map((s, i) => {
              const isAi = tab === 'AI_MODULE';
              const st = (s.assignment_status || s.status || '').toUpperCase();
              const meta = s.metadata || {};
              const id = s.assignment_id || s.id || i;
              const open = revealed.has(id);
              const live = st === 'ACTIVE' || st === 'TRIAL';
              const fullKey = s.license_key || s.license_key_prefix || s.license_key_hash;
              return (
                <div key={id} className={`bg-white dark:bg-[#0f172a] border rounded-xl p-4 sm:p-4 flex flex-col gap-3.5 shadow-sm transition-all border-[#dde5f1] dark:border-slate-800 ${live ? '' : 'opacity-75'}`}>
                  <div className="flex items-center justify-between gap-3 border-b border-[#dde5f1] dark:border-slate-800 pb-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-xl text-blue-500 border border-[#dde5f1] dark:border-slate-700 flex items-center justify-center flex-shrink-0">
                        {isAi ? <Brain size={18} /> : <HardDrive size={18} />}
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className={`text-sm font-bold ${TXT1} truncate`}>
                          {s.bundle_name || meta.bundle_name || s.subject_key_display || (s.subject_key === '__AI_BUNDLE__' ? 'Gói Tổng Hợp AI Bundle' : s.subject_key) || (isAi ? 'Module AI' : 'Ghi hình')}
                        </span>
                        <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
                          {s.plan_code && <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-500/10 text-purple-400 border border-purple-500/20 w-fit">{s.plan_code}</span>}
                          {s.is_basic_package && <span className="px-2 py-0.5 rounded text-[10px] font-bold text-[#0f8540] border border-[#dde5f1] dark:border-slate-700 w-fit">Gói cơ bản vĩnh viễn</span>}
                          {s.is_expiring_soon && <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/15 text-amber-500 border border-amber-500/30 w-fit">Còn {s.days_remaining} ngày</span>}
                        </div>
                      </div>
                    </div>
                    <LicenseStatusBadge status={st} />
                  </div>

                  <div className={`flex flex-col gap-2 ${TERTIARY} rounded-xl p-3`}>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className={`flex items-center gap-1.5 ${TXT2} shrink-0`}><Key size={13} /><span>Mã License:</span></div>
                      <div className={`flex items-center gap-1.5 font-mono ${TXT1} font-semibold min-w-0`}>
                        <span className="truncate max-w-[180px] sm:max-w-[240px]" title={open ? fullKey : undefined}>
                          {open ? fullKey || '—' : `${s.license_key_prefix || maskKey(s.license_key || s.license_key_hash)}••••`}
                        </span>
                        {canManage && (s.license_key || s.license_key_hash) && (
                          <>
                            <button type="button" onClick={() => toggleReveal(id)} title={open ? 'Ẩn mã license' : 'Mã License'}
                              className="p-1 rounded text-blue-500 hover:bg-slate-100 transition-colors cursor-pointer shrink-0">
                              {open ? <EyeOff size={14} /> : <Eye size={14} />}
                            </button>
                            <button type="button" disabled={!open} onClick={() => open && copy(fullKey)}
                              title={open ? 'Sao chép mã bản quyền' : 'Xác thực mật khẩu để hiện và sao chép mã bản quyền'}
                              className={`p-1 rounded transition-colors shrink-0 ${open ? 'text-blue-500 hover:bg-slate-100 cursor-pointer' : `${TXT2} opacity-40 cursor-not-allowed`}`}>
                              {copiedKey === fullKey ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className={`flex items-center gap-1.5 ${TXT2}`}><Calendar size={13} /><span>Kích hoạt:</span></div>
                      <span className={`${TXT1} font-medium`}>{fmtDay(s.activated_at)}</span>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className={`flex items-center gap-1.5 ${TXT2}`}><Clock size={13} /><span>Hết hạn:</span></div>
                      <span className={`${TXT1} font-medium`}>{s.valid_to ? fmtDay(s.valid_to) : 'Vĩnh viễn'}</span>
                    </div>
                  </div>

                  {live && (
                    <div className="flex flex-col gap-1 pt-1">
                      <div className={`flex items-center gap-1.5 text-xs font-semibold ${TXT1}`}>
                        <Hash size={13} className="text-blue-500" /><span>{isAi ? 'Chi tiết Module' : 'Chi tiết Ghi hình'}</span>
                      </div>
                      {isAi
                        ? <AiModuleDetails limits={s.limits || {}} metadata={meta} usedCameras={s.used_cameras} maxCamerasProp={s.max_cameras} moduleUsage={s.module_usage} />
                        : <RecordingDetails limits={s.limits || {}} usedCameras={s.used_cameras} maxCamerasProp={s.max_cameras} />}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <LicenseRevealModal
        show={revealFor != null}
        username={me?.keycloak_username || ''}
        onClose={() => setRevealFor(null)}
        onVerified={() => { setRevealed((s) => new Set(s).add(revealFor)); setRevealFor(null); }}
      />
    </div>
  );
}
