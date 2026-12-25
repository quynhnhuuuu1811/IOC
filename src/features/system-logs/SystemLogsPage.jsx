// /system-logs — Nhật ký hệ thống & Phiên làm việc của tổ chức (bản gốc: OrganizationSystemLogs).
import { useMemo, useState } from 'react';
import clsx from 'clsx';
import { FileText, Search, ShieldCheck, ShieldAlert, RefreshCw, Eye, Monitor, Smartphone, Globe, X } from 'lucide-react';
import { useApi, unwrap } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { fmtDateTime } from '@/lib/format';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';

const CATEGORY_LABEL = {
  data_exploitation: 'Khai thác dữ liệu',
  configuration: 'Cấu hình hệ thống',
  authentication: 'Xác thực & Phiên',
  security: 'Bảo mật',
  camera: 'Thiết bị & Camera',
};

const ACTION_TONE = {
  create: 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300',
  update: 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-300',
  delete: 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300',
  login: 'border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-800 dark:bg-sky-950/50 dark:text-sky-300',
  query: 'border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300',
};

export default function SystemLogsPage() {
  const { organizationId } = useAuth();
  const orgId = organizationId ?? 112;
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [action, setAction] = useState('all');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [detail, setDetail] = useState(null);

  const q = useApi('/config-audit/sessions', { page: 1, page_size: 100, organization_id: orgId });
  const body = unwrap(q.data) ?? {};
  const events = useMemo(() => (Array.isArray(body.events) ? body.events : Array.isArray(body) ? body : []), [body]);

  const categories = useMemo(() => [...new Set(events.map((e) => e.log_category).filter(Boolean))], [events]);
  const actions = useMemo(() => [...new Set(events.map((e) => e.action).filter(Boolean))], [events]);

  const filtered = useMemo(() => {
    const t = search.trim().toLowerCase();
    return events.filter((e) => {
      if (category !== 'all' && e.log_category !== category) return false;
      if (action !== 'all' && e.action !== action) return false;
      if (t && !`${e.full_name || ''} ${e.email || ''} ${e.action || ''} ${e.ip_address || ''} ${e.device_summary || ''} ${e.resource_name || ''} ${e.path || ''}`.toLowerCase().includes(t)) return false;
      return true;
    });
  }, [events, search, category, action]);

  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const cur = Math.min(page, pages);
  const rows = filtered.slice((cur - 1) * pageSize, cur * pageSize);
  const verifiedCount = filtered.filter((e) => e.integrity_verified !== false).length;

  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-bg-card p-4 shadow-sm">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand/10 text-sky-700 dark:text-sky-400"><FileText size={20} /></div>
          <div>
            <h1 className="m-0 text-lg font-bold text-ink">Nhật ký hệ thống &amp; Phiên làm việc</h1>
            <p className="m-0 text-xs text-ink-soft">Theo dõi lịch sử truy cập, thao tác cấu hình và tính toàn vẹn dữ liệu nhật ký.</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
            <ShieldCheck size={14} /> Toàn vẹn: {verifiedCount}/{filtered.length}
          </span>
          <Button variant="secondary" size="sm" onClick={() => q.refetch()} disabled={q.isFetching}>
            <RefreshCw size={14} className={q.isFetching ? 'animate-spin' : ''} /> Làm mới
          </Button>
        </div>
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-line bg-bg-card p-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-mute" />
            <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Tìm theo người dùng, email, IP, hành động..."
              className="h-9 w-full rounded-lg border border-line bg-bg pl-9 pr-8 text-sm text-ink outline-none focus:border-brand" />
            {search && <button type="button" onClick={() => setSearch('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-ink-mute hover:text-ink"><X size={14} /></button>}
          </div>
          <select value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }} className="h-9 rounded-lg border border-line bg-bg px-3 text-xs font-semibold text-ink">
            <option value="all">Tất cả danh mục</option>
            {categories.map((c) => <option key={c} value={c}>{CATEGORY_LABEL[c] ?? c}</option>)}
          </select>
          <select value={action} onChange={(e) => { setAction(e.target.value); setPage(1); }} className="h-9 rounded-lg border border-line bg-bg px-3 text-xs font-semibold text-ink">
            <option value="all">Tất cả hành động</option>
            {actions.map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
        </div>

        <div className="overflow-x-auto rounded-xl border border-line">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="bg-bg-muted text-xs uppercase text-ink-soft">
              <tr>
                <th className="px-4 py-3">Thời gian</th><th className="px-4 py-3">Người thực hiện</th><th className="px-4 py-3">Hành động</th>
                <th className="px-4 py-3">Danh mục</th><th className="px-4 py-3">Thiết bị &amp; IP</th><th className="px-4 py-3 text-center">Toàn vẹn</th><th className="px-4 py-3 text-center">Chi tiết</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {q.isLoading ? <tr><td colSpan={7} className="py-10 text-center text-xs text-ink-soft">Đang tải nhật ký hệ thống...</td></tr>
                : !rows.length ? <tr><td colSpan={7} className="py-10 text-center text-xs text-ink-soft">Không có nhật ký phù hợp với bộ lọc.</td></tr>
                  : rows.map((e, i) => (
                    <tr key={e.id || i} onClick={() => setDetail(e)} className="cursor-pointer transition-colors hover:bg-bg-muted/60">
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-ink-soft">{fmtDateTime(e.created_at)}</td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-ink">{e.full_name || 'Hệ thống'}</div>
                        <div className="text-xs text-ink-soft">{e.email || '—'}</div>
                      </td>
                      <td className="px-4 py-3">
                        <span className={clsx('inline-block rounded-md border px-2 py-0.5 font-mono text-xs font-bold uppercase', ACTION_TONE[e.action] ?? ACTION_TONE.query)}>{e.action || 'event'}</span>
                      </td>
                      <td className="px-4 py-3 text-xs font-medium text-ink-soft">{CATEGORY_LABEL[e.log_category] ?? e.log_category ?? e.event_type ?? '—'}</td>
                      <td className="px-4 py-3 text-xs">
                        <div className="flex items-center gap-1.5 font-mono font-semibold text-ink"><Globe size={12} className="text-brand" />{e.ip_address || '—'}</div>
                        <div className="mt-0.5 flex items-center gap-1 text-ink-soft">
                          {e.device_type === 'mobile' ? <Smartphone size={11} /> : <Monitor size={11} />}
                          <span>{e.device_summary || e.browser || '—'}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-center">
                        {e.integrity_verified !== false
                          ? <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"><ShieldCheck size={12} />Hợp lệ</span>
                          : <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-xs font-semibold text-rose-700 dark:bg-rose-950/50 dark:text-rose-300"><ShieldAlert size={12} />Cảnh báo</span>}
                      </td>
                      <td className="px-4 py-3 text-center" onClick={(ev) => ev.stopPropagation()}>
                        <button type="button" onClick={() => setDetail(e)} className="rounded-lg p-1.5 text-ink-soft hover:bg-bg-muted hover:text-sky-700 dark:hover:text-sky-400" title="Xem chi tiết"><Eye size={15} /></button>
                      </td>
                    </tr>
                  ))}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-ink-soft">
          <div className="flex items-center gap-2">
            <span>Hiển thị {filtered.length ? (cur - 1) * pageSize + 1 : 0}–{Math.min(cur * pageSize, filtered.length)} / {filtered.length} bản ghi</span>
            <select value={pageSize} onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }} className="rounded-lg border border-line bg-bg px-2 py-1 text-xs">
              {[10, 20, 50, 100].map((n) => <option key={n} value={n}>{n} / trang</option>)}
            </select>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" disabled={cur <= 1} onClick={() => setPage(cur - 1)}>Trước</Button>
            <span className="font-mono font-semibold">Trang {cur} / {pages}</span>
            <Button variant="secondary" size="sm" disabled={cur >= pages} onClick={() => setPage(cur + 1)}>Sau</Button>
          </div>
        </div>
      </div>

      <Modal open={!!detail} onClose={() => setDetail(null)} title="Chi tiết nhật ký hệ thống" size="lg">
        {detail && (
          <div className="space-y-3 text-sm">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {[
                ['Mã bản ghi', detail.id],
                ['Thời gian', fmtDateTime(detail.created_at)],
                ['Người dùng', `${detail.full_name || '—'} (${detail.email || '—'})`],
                ['Địa chỉ IP', detail.ip_address],
                ['Thiết bị', detail.device_summary || detail.browser],
                ['Hành động / Danh mục', `${detail.action || '—'} · ${CATEGORY_LABEL[detail.log_category] ?? detail.log_category ?? '—'}`],
              ].map(([k, v]) => (
                <div key={k} className="rounded-xl border border-line bg-bg-muted/40 p-3">
                  <div className="text-2xs font-semibold uppercase text-ink-mute">{k}</div>
                  <div className="mt-0.5 break-all font-semibold text-ink">{v || '—'}</div>
                </div>
              ))}
            </div>
            {detail.integrity_hash && (
              <div className="rounded-xl border border-line bg-bg-muted/40 p-3">
                <div className="text-2xs font-semibold uppercase text-ink-mute">Mã băm toàn vẹn (SHA-256)</div>
                <code className="mt-1 block break-all font-mono text-xs text-sky-700 dark:text-sky-400">{detail.integrity_hash}</code>
              </div>
            )}
            {(detail.before_state || detail.after_state) && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div><div className="mb-1 text-xs font-bold text-ink-soft">Trạng thái trước</div><pre className="m-0 max-h-48 overflow-auto rounded-xl bg-slate-950 p-3 font-mono text-xs text-slate-100">{JSON.stringify(detail.before_state, null, 2)}</pre></div>
                <div><div className="mb-1 text-xs font-bold text-ink-soft">Trạng thái sau</div><pre className="m-0 max-h-48 overflow-auto rounded-xl bg-slate-950 p-3 font-mono text-xs text-slate-100">{JSON.stringify(detail.after_state, null, 2)}</pre></div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
