// Thẻ phiên làm việc, bảng "Tất cả thao tác" và modal chi tiết (bản gốc: OrganizationSystemLogs).
import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, ChevronRight, Clock, Eye, Globe, Lock, LogIn, LogOut, XCircle } from 'lucide-react';
import { CATEGORY, actionMeta, categoryLabel, deviceIcon, fmtDuration, fmtTime, fmtTs, resourceLabel, statusMeta } from './logMeta';

const DETAIL_BTN = 'inline-flex items-center gap-1 rounded-lg text-[11px] font-semibold bg-sky-50 hover:bg-sky-100 dark:bg-sky-950/60 dark:hover:bg-sky-900/60 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800 transition-colors cursor-pointer';

function SessionEvent({ ev, onDetail, isFirst, isLast }) {
  const am = actionMeta(ev.action);
  const AIcon = am.icon;
  const cat = CATEGORY[ev.log_category];
  return (
    <div className="relative flex items-stretch gap-3">
      <div className="relative flex w-4 shrink-0 items-center justify-center" aria-hidden="true">
        {!isFirst && <span className="absolute -top-2 bottom-1/2 left-1/2 -translate-x-1/2 w-[2px] bg-slate-200 dark:bg-slate-800" />}
        {!isLast && <span className="absolute top-1/2 -bottom-2 left-1/2 -translate-x-1/2 w-[2px] bg-slate-200 dark:bg-slate-800" />}
        <span className="relative z-[1] w-2.5 h-2.5 rounded-full bg-sky-500 ring-4 ring-slate-50 dark:ring-slate-950" />
      </div>
      <div className="flex-1 min-w-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 px-3.5 py-2.5 shadow-2xs">
      <div className="flex items-start sm:items-center gap-2.5 min-w-0 flex-wrap">
        {cat && <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold border shrink-0 ${cat.badgeClass}`}>{categoryLabel(ev.log_category)}</span>}
        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold border shrink-0 ${am.badgeClass}`}><AIcon className="w-3 h-3" />{am.label}</span>
        <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 shrink-0">{resourceLabel(ev.resource_type)}</span>
        <div className="min-w-0">
          <p className="text-xs font-medium text-slate-800 dark:text-slate-100 break-words">
            {ev.summary}
            {ev.resource_name && !String(ev.summary || '').includes(ev.resource_name) && (
              <span className="ml-1.5 text-sky-600 dark:text-sky-400 font-semibold">({ev.resource_name})</span>
            )}
          </p>
          {ev.request_path && <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate">{ev.request_method ? `${ev.request_method} ` : ''}{ev.request_path}</p>}
        </div>
      </div>
      <div className="flex items-center gap-2.5 shrink-0 self-end sm:self-center text-xs text-slate-500 dark:text-slate-400">
        {ev.is_encrypted && (
          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 text-[10px] font-semibold">
            <Lock className="w-2.5 h-2.5" />Mã hóa
          </span>
        )}
        {ev.ip_address && <span className="font-mono text-[11px] font-semibold text-sky-600 dark:text-sky-400">{ev.ip_address}</span>}
        <span className="font-mono text-[11px]">{fmtTs(ev.created_at)}</span>
        <button type="button" onClick={() => onDetail(ev)} className={`${DETAIL_BTN} px-2 py-1`}><Eye className="w-3 h-3" />Chi tiết</button>
      </div>
      </div>
    </div>
  );
}

export function SessionCard({ s, open, onToggle, onDetail }) {
  const st = statusMeta(s.status);
  const DevIcon = deviceIcon(s.device_type);
  const events = Array.isArray(s.events) ? s.events : [];
  const extraIps = Math.max(0, (s.ip_addresses?.length || 0) - 1);
  const breakdown = s.resource_breakdown || [];
  return (
    <div data-testid={`org-logs-session-${s.session_id}`} className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/80 overflow-hidden shadow-xs transition-colors">
      <div role="button" tabIndex={0} onClick={onToggle}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onToggle(); } }}
        className="p-3.5 sm:px-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 cursor-pointer hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
        <div className="flex items-start sm:items-center gap-3 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-500 dark:text-slate-400 shrink-0 mt-0.5 sm:mt-0">
            {open ? <ChevronDown className="w-4 h-4 text-sky-500" /> : <ChevronRight className="w-4 h-4" />}
          </div>
          <div className="w-9 h-9 rounded-full bg-sky-50 dark:bg-sky-950/70 border border-sky-200 dark:border-sky-800 flex items-center justify-center text-sky-700 dark:text-sky-300 font-bold text-xs shrink-0">
            {String(s.full_name || s.username || 'U').trim().charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">{s.full_name || s.username}</span>
              {s.username && <span className="text-xs font-mono text-slate-500 dark:text-slate-400">@{s.username}</span>}
              <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${st.badgeClass}`}>
                <span className={`w-1.5 h-1.5 rounded-full ${st.dotClass}`} />{st.label}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1 text-xs text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1 font-mono font-semibold text-sky-600 dark:text-sky-400">
                <Globe className="w-3.5 h-3.5" />{s.ip_address || 'Không rõ IP'}
                {extraIps > 0 && <span className="px-1.5 py-0.5 rounded bg-sky-50 dark:bg-sky-950/60 border border-sky-200 dark:border-sky-800 text-[10px]">+{extraIps} IP</span>}
              </span>
              <span className="inline-flex items-center gap-1"><DevIcon className="w-3.5 h-3.5 text-slate-400" />{s.device_summary || 'Trình duyệt web'}</span>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between lg:justify-end gap-3 pl-10 lg:pl-0">
          <div className="flex flex-col sm:items-end text-xs">
            <div className="flex items-center gap-1.5 text-slate-800 dark:text-slate-200 font-medium">
              <LogIn className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span className="font-mono">{fmtTs(s.login_at || s.started_at)}</span>
              <span className="text-slate-400">→</span>
              {s.logout_at ? (
                <><LogOut className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" /><span className="font-mono">{fmtTs(s.logout_at)}</span></>
              ) : s.status === 'active' ? (
                <span className="text-emerald-700 dark:text-emerald-400 font-semibold">Đang trực tuyến</span>
              ) : (
                <span className="font-mono">{fmtTime(s.last_activity_at)}</span>
              )}
            </div>
            <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              <Clock className="w-3 h-3" /><span>Thời lượng: {fmtDuration(s.duration_seconds)}</span>
            </div>
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className={`px-2.5 py-1 rounded-lg text-xs font-semibold border ${s.action_count > 0 ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700'}`}>
              {s.action_count || 0} thao tác tài nguyên
            </span>
            {breakdown.slice(0, 3).map((b) => (
              <span key={b.resource_type} className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800">
                {resourceLabel(b.resource_type)} ({b.count})
              </span>
            ))}
            {breakdown.length > 3 && (
              <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">+{breakdown.length - 3}</span>
            )}
          </div>
        </div>
      </div>
      {open && (
        <div className="border-t border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 pb-2.5 border-b border-slate-200/80 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-4">
              <span>Mã phiên: <strong className="font-mono text-slate-800 dark:text-slate-200">{s.session_id}</strong></span>
              {s.email && <span>Email: <strong className="text-slate-800 dark:text-slate-200">{s.email}</strong></span>}
              {s.ip_addresses?.length > 0 && <span>IP trong phiên: <strong className="font-mono text-sky-600 dark:text-sky-400">{s.ip_addresses.join(', ')}</strong></span>}
            </div>
            {s.user_agent && <span className="truncate max-w-xl font-mono text-[11px] opacity-80" title={s.user_agent}>{s.user_agent}</span>}
          </div>
          <div className="space-y-2">
            {events.map((ev, idx) => (
              <SessionEvent key={ev.id} ev={ev} onDetail={onDetail} isFirst={idx === 0} isLast={idx === events.length - 1} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

const TH = 'py-3 px-4';
export function EventsTable({ events, onDetail }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
            <th className={TH}>Thời gian</th>
            <th className={TH}>Người dùng</th>
            <th className={TH}>IP &amp; Thiết bị</th>
            <th className={TH}>Nhóm &amp; Tài nguyên</th>
            <th className={TH}>Hành động</th>
            <th className={TH}>Nội dung thao tác</th>
            <th className={`${TH} text-right`}>Dữ liệu</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800 text-xs [&_td]:text-[0.875rem]">
          {events.map((t) => {
            const am = actionMeta(t.action);
            const AIcon = am.icon;
            const cat = CATEGORY[t.log_category];
            return (
              <tr key={t.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
                <td className="py-3 px-4 font-mono whitespace-nowrap text-slate-600 dark:text-slate-300">{fmtTs(t.created_at)}</td>
                <td className="py-3 px-4 whitespace-nowrap">
                  <div className="font-bold text-slate-900 dark:text-slate-100">{t.full_name || t.username || 'Người dùng'}</div>
                  {t.username && <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">@{t.username}</div>}
                </td>
                <td className="py-3 px-4 whitespace-nowrap">
                  <div className="font-mono font-semibold text-sky-600 dark:text-sky-400">{t.ip_address || '—'}</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">{t.device_summary || 'Trình duyệt web'}</div>
                </td>
                <td className="py-3 px-4 whitespace-nowrap">
                  <div className="flex flex-col items-start gap-1">
                    {cat && <span className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${cat.badgeClass}`}>{categoryLabel(t.log_category)}</span>}
                    <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200">{resourceLabel(t.resource_type)}</span>
                  </div>
                </td>
                <td className="py-3 px-4 whitespace-nowrap">
                  <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-semibold border ${am.badgeClass}`}><AIcon className="w-3 h-3" />{am.label}</span>
                </td>
                <td className="py-3 px-4">
                  <div className="font-medium text-slate-800 dark:text-slate-100">{t.summary}</div>
                  {t.request_path && <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">{t.request_method ? `${t.request_method} ` : ''}{t.request_path}</div>}
                </td>
                <td className="py-3 px-4 text-right whitespace-nowrap">
                  <button type="button" onClick={() => onDetail(t)} className={`${DETAIL_BTN} px-2.5 py-1`}><Eye className="w-3.5 h-3.5" />Chi tiết</button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

const PRE = 'p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 font-mono text-[11px] overflow-x-auto';
export function LogDetailModal({ ev, onClose }) {
  useEffect(() => {
    const h = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [onClose]);
  return createPortal(
    <div className="modal-backdrop-smooth fixed inset-0 z-[210000] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose}>
      <div data-testid="org-logs-detail-modal" className="modal-dialog-smooth w-full max-w-2xl rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">{ev.summary || 'Chi tiết thao tác'}</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{fmtTs(ev.created_at)} • {ev.full_name || ev.username} • IP: {ev.ip_address || '—'}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Đóng" className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">
            <XCircle className="w-5 h-5" />
          </button>
        </div>
        <div className="p-5 max-h-[70vh] overflow-y-auto space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            <div><span className="text-slate-500 dark:text-slate-400">Nhóm nghiệp vụ:</span> <strong className="text-slate-800 dark:text-slate-100">{categoryLabel(ev.log_category)}</strong></div>
            <div>
              <span className="text-slate-500 dark:text-slate-400">Trạng thái bảo mật:</span>{' '}
              <strong className={ev.is_encrypted || ev.integrity_hash ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-600 dark:text-slate-300'}>
                {ev.is_encrypted ? 'Mã hóa lưu trữ (AEAD) & WORM' : ev.integrity_hash ? 'Niêm phong HMAC-SHA256' : 'Không mã hóa'}
              </strong>
            </div>
            {ev.integrity_hash && (
              <div className="sm:col-span-2"><span className="text-slate-500 dark:text-slate-400">Chữ ký HMAC-SHA256:</span> <code className="font-mono text-[11px] text-sky-600 dark:text-sky-400 break-all">{ev.integrity_hash}</code></div>
            )}
            {ev.prev_hash && (
              <div className="sm:col-span-2"><span className="text-slate-500 dark:text-slate-400">Liên kết chuỗi trước (Prev Hash):</span> <code className="font-mono text-[11px] text-slate-600 dark:text-slate-300 break-all">{ev.prev_hash}</code></div>
            )}
          </div>
          {ev.before_state && (
            <div>
              <p className="font-bold text-slate-600 dark:text-slate-300 mb-1.5">Dữ liệu trước thao tác:</p>
              <pre className={`${PRE} text-slate-700 dark:text-slate-300`}>{JSON.stringify(ev.before_state, null, 2)}</pre>
            </div>
          )}
          {ev.after_state && (
            <div>
              <p className="font-bold text-slate-600 dark:text-slate-300 mb-1.5">Dữ liệu ghi nhận:</p>
              <pre className={`${PRE} text-sky-700 dark:text-sky-300`}>{JSON.stringify(ev.after_state, null, 2)}</pre>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
