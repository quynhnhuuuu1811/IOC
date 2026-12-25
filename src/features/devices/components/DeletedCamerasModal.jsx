// "Camera đã xóa" — danh sách camera xóa trong 30 ngày, cho phép khôi phục (theo DeletedCamerasModal gốc).
// API giả không có endpoint thùng rác nên danh sách lấy từ các camera đã xóa trong phiên này.
import { useMemo, useState } from 'react';
import clsx from 'clsx';
import { CalendarX2, Building2, CheckCircle, MapPin, Network, RotateCcw, RefreshCw, Trash2, User, Video, XCircle, AlertCircle, Brain } from 'lucide-react';
import { AppDialog, Btn, SearchInput } from './ui';
import { STATUS_LABEL, statusOf } from '../cameraMeta';

const KEY = 'aioc_mirror_deleted_cameras';
export const deletedStore = {
  list() { try { return JSON.parse(sessionStorage.getItem(KEY) || '[]'); } catch { return []; } },
  add(cam, by) {
    const rows = this.list().filter((c) => c.id !== cam.id);
    rows.unshift({ ...cam, is_deleted: true, deleted_at: new Date().toISOString(), deleted_by: by });
    sessionStorage.setItem(KEY, JSON.stringify(rows));
  },
  remove(id) { sessionStorage.setItem(KEY, JSON.stringify(this.list().filter((c) => c.id !== id))); },
};

const fmt = (s) => (s ? new Date(s).toLocaleString('vi-VN', { hour12: false }) : '');

export default function DeletedCamerasModal({ open, onClose, orgName, onRestore, restoringId }) {
  const [q, setQ] = useState('');
  const [rev, setRev] = useState(0);
  const rows = useMemo(() => deletedStore.list(), [rev, open, restoringId]); // eslint-disable-line react-hooks/exhaustive-deps
  const filtered = rows.filter((c) => !q || [c.name, c.code, c.zone_name, c.area_name, c.site_name, c.ip_address, c.deleted_by]
    .filter(Boolean).join(' ').toLowerCase().includes(q.toLowerCase()));

  return (
    <AppDialog open={open} onClose={onClose} maxWidth="max-w-[1120px]" bodyClassName="p-4 sm:p-5"
      title="Camera đã xóa" description="Camera đã xóa trong 30 ngày gần nhất."
      icon={<Trash2 size={18} />} iconClassName="bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-400"
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2" />
          <Btn data-testid="deleted-cameras-close-btn" onClick={onClose}>Đóng</Btn>
        </div>
      }>
      <div data-testid="deleted-cameras-modal" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SearchInput size="sm" value={q} onChange={setQ} placeholder="Tìm theo tên, mã, khu vực, IP, người xóa..." className="w-full sm:w-80" data-testid="deleted-cameras-search-input" />
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center rounded-full border border-[var(--color-border)] bg-[var(--color-bg-tertiary)] px-2.5 py-1 text-xs font-medium text-[var(--color-text-secondary)]">
              {filtered.length} camera đã xóa
            </span>
            <Btn size="sm" data-testid="deleted-cameras-refresh-btn" onClick={() => setRev((r) => r + 1)}>
              <RefreshCw size={14} /><span>Làm mới</span>
            </Btn>
          </div>
        </div>

        {rows.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-[var(--color-border)] py-12 text-center text-[var(--color-text-secondary)]">
            <Trash2 size={32} className="text-[var(--color-text-muted)] opacity-70" />
            <p className="m-0 text-sm font-medium">Không có camera nào đã xóa trong 30 ngày gần nhất.</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-[var(--color-border)] py-10 text-center text-[var(--color-text-secondary)]">
            <p className="m-0 text-sm font-medium">Không tìm thấy camera đã xóa phù hợp.</p>
            <Btn size="sm" onClick={() => setQ('')}>Xóa tìm kiếm</Btn>
          </div>
        ) : (
          <div className="w-full overflow-x-auto rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-primary)]">
            <table data-testid="deleted-cameras-table" className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--color-border)] bg-[var(--color-bg-tertiary)] text-xs font-semibold uppercase tracking-wider text-[var(--color-text-secondary)] whitespace-nowrap">
                  <th className="px-4 py-3">Tên camera</th>
                  <th className="px-4 py-3">Vị trí</th>
                  <th className="px-4 py-3">Thiết bị &amp; Trạng thái</th>
                  <th className="px-4 py-3">Module AI</th>
                  <th className="px-4 py-3">Ngày xóa</th>
                  <th className="px-4 py-3">Người xóa</th>
                  <th className="px-4 py-3 text-right">Hành động</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)]">
                {filtered.map((y) => {
                  const f = statusOf(y);
                  const le = f === 'ONLINE'; const X = f === 'OFFLINE'; const we = f === 'MAINTENANCE';
                  const path = [y.site_name, y.area_name, y.zone_name].filter(Boolean).join(' › ');
                  const mods = y.ai_modules ?? [];
                  return (
                    <tr key={y.id} data-testid="deleted-camera-row" className="align-top transition-colors hover:bg-[var(--color-bg-card-hover)]">
                      <td className="px-4 py-3">
                        <div className="flex flex-col gap-1 min-w-0 max-w-xs">
                          <span className="font-semibold text-sm text-[var(--color-text-primary)] break-words" title={y.name}>{y.name}</span>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <code className="inline-block rounded-md border border-[var(--color-border)] bg-[var(--color-bg-tertiary)] px-2 py-0.5 font-mono text-xs font-medium text-[var(--color-text-secondary)]">{y.code}</code>
                            {y.device_type && <span className="inline-flex items-center rounded-md border border-[var(--color-border)] bg-[var(--color-bg-tertiary)] px-1.5 py-0.5 text-xs font-medium text-[var(--color-text-secondary)]">{y.device_type === 'CAMERA_IP' ? 'IP' : y.device_type}</span>}
                          </div>
                          {y.description && <p className="m-0 text-xs text-[var(--color-text-secondary)] line-clamp-2" title={y.description}>{y.description}</p>}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-col gap-1 text-xs">
                          {orgName && <div className="flex items-center gap-1.5 font-medium text-[var(--color-text-secondary)]"><Building2 size={13} className="shrink-0 text-[var(--color-text-muted)]" /><span>{orgName}</span></div>}
                          <div className="flex items-center gap-1.5">
                            <MapPin size={13} className={path ? 'shrink-0 text-blue-500' : 'shrink-0 text-slate-500 dark:text-slate-400'} />
                            {path ? <span className="font-medium text-[var(--color-text-primary)]">{path}</span>
                              : <span className="inline-flex items-center rounded-md border border-[var(--color-border)] bg-[var(--color-bg-tertiary)] px-2 py-0.5 text-xs text-[var(--color-text-muted)]">Chưa gán khu vực</span>}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-col items-start gap-1.5 text-xs">
                          {f && (
                            <span className={clsx('inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-semibold whitespace-nowrap',
                              le ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400' : X ? 'border-rose-500/20 bg-rose-500/10 text-rose-700 dark:text-rose-400'
                                : we ? 'border-amber-500/20 bg-amber-500/10 text-amber-700 dark:text-amber-400' : 'border-[var(--color-border)] bg-[var(--color-bg-tertiary)] text-[var(--color-text-secondary)]')}>
                              {le && <CheckCircle size={12} className="shrink-0" />}{X && <XCircle size={12} className="shrink-0" />}{!le && !X && <AlertCircle size={12} className="shrink-0" />}
                              <span>{STATUS_LABEL[f] ?? f}</span>
                            </span>
                          )}
                          <span className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-medium whitespace-nowrap border-slate-500/20 bg-slate-500/10 text-slate-500 dark:text-slate-400">
                            <Video size={12} className="shrink-0" /><span>Chưa cấu hình</span>
                          </span>
                          {y.ip_address && (
                            <div className="flex flex-col gap-0.5 text-[var(--color-text-secondary)]">
                              <div className="flex items-center gap-1 font-mono"><Network size={12} className="shrink-0 text-[var(--color-text-muted)]" /><span>{y.ip_address}</span></div>
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        {mods.length > 0 ? (
                          <div className="flex flex-wrap gap-1 max-w-44">
                            {mods.map((m) => (
                              <span key={m} className="inline-flex items-center gap-1 rounded-md border border-blue-500/25 bg-blue-500/10 px-2 py-0.5 text-xs font-semibold text-blue-700 dark:text-blue-400"><Brain size={11} className="shrink-0" /><span>{m}</span></span>
                            ))}
                          </div>
                        ) : <span className="text-xs text-[var(--color-text-muted)]">—</span>}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="flex flex-col gap-1 text-xs">
                          <div className="flex items-center gap-1.5 font-medium text-[var(--color-text-primary)]"><CalendarX2 size={13} className="shrink-0 text-rose-500 dark:text-rose-400" /><time dateTime={y.deleted_at}>{fmt(y.deleted_at) || '—'}</time></div>
                          {y.created_at && <span className="text-[var(--color-text-muted)]">Tạo lúc: {fmt(y.created_at)}</span>}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5 text-xs">
                          <User size={13} className="shrink-0 text-[var(--color-text-muted)]" />
                          {y.deleted_by ? <span className="font-medium text-[var(--color-text-primary)]">{y.deleted_by}</span> : <span className="text-[var(--color-text-muted)]">Không xác định</span>}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <Btn size="sm" data-testid="restore-deleted-camera-btn" loading={restoringId === y.id} onClick={() => onRestore(y)}>
                          {restoringId !== y.id && <RotateCcw size={14} />}<span>Khôi phục</span>
                        </Btn>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AppDialog>
  );
}
