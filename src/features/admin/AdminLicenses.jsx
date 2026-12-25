// Trung tâm License Keys — quản trị bản quyền toàn nền tảng (Super Admin).
import { useMemo, useState } from 'react';
import clsx from 'clsx';
import { Boxes, CheckCircle2, Clock, Copy, KeyRound, RefreshCw, Search, Sparkles, XCircle } from 'lucide-react';
import { useApiMutation, request } from '@/lib/api';
import { useQueryClient } from '@tanstack/react-query';
import { ConfirmDialog, useFlash } from './components/AdminKit';
import { Pager } from './components/AdminDevicesUi';
import { STATUS_FILTERS, copy, useCatalog, useLicenses } from './components/AdminLicensesData';
import { LicensesTable } from './components/AdminLicensesTable';
import { AssignModal, DetailModal, EditModal, IssueModal } from './components/AdminLicensesModals';
import { PackagesModal } from './components/AdminLicensesPackages';

const selCls = 'h-8 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100';

function Kpi({ label, value, icon: Icon, active, onClick, tone }) {
  const t = { blue: ['text-slate-900 dark:text-white', 'border-blue-500/20 bg-blue-500/10 text-blue-700 dark:text-blue-300', 'border-blue-500 ring-1 ring-blue-500/20'],
    green: ['text-emerald-700 dark:text-emerald-400', 'border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300', 'border-emerald-500 ring-1 ring-emerald-500/20'],
    sky: ['text-blue-700 dark:text-blue-400', 'border-blue-500/20 bg-blue-500/10 text-blue-700 dark:text-blue-300', 'border-blue-500 ring-1 ring-blue-500/20'],
    rose: ['text-rose-700 dark:text-rose-400', 'border-rose-500/20 bg-rose-500/10 text-rose-700 dark:text-rose-300', 'border-rose-500 ring-1 ring-rose-500/20'] }[tone];
  return (
    <button type="button" onClick={onClick} className={clsx('flex cursor-pointer items-center justify-between rounded-2xl border bg-white p-3.5 text-left transition-all dark:bg-[#0f172a]', active ? t[2] : 'border-slate-200 hover:border-slate-300 dark:border-slate-800')}>
      <span className="flex flex-col gap-0.5">
        <span className="text-2xs font-semibold text-slate-500 dark:text-slate-400">{label}</span>
        <span className={clsx('font-mono text-xl font-bold', t[0])}>{value}</span>
      </span>
      <span className={clsx('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border', t[1])}><Icon className="h-[18px] w-[18px]" /></span>
    </button>
  );
}

export default function AdminLicenses() {
  const [status, setStatus] = useState('ALL');
  const [subject, setSubject] = useState('ALL');
  const [company, setCompany] = useState('ALL');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [issue, setIssue] = useState(false);
  const [pkgs, setPkgs] = useState(false);
  const [edit, setEdit] = useState(null);
  const [assign, setAssign] = useState(null);
  const [detail, setDetail] = useState(null);
  const [revoke, setRevoke] = useState(null);
  const [delPkg, setDelPkg] = useState(null);
  const [issued, setIssued] = useState(null);
  const [busy, setBusy] = useState(false);
  const [flash, flashNode] = useFlash();
  const qc = useQueryClient();

  const lic = useLicenses();
  const catalog = useCatalog(lic.rows);
  const refresh = () => qc.invalidateQueries({ predicate: (x) => /^\/(admin\/licenses|licenses)/.test(String(x.queryKey[0])) });

  const summary = useMemo(() => {
    const c = (s) => lic.rows.filter((l) => l.status === s).length;
    return { total: lic.rows.length, active: c('ACTIVE'), unused: c('UNUSED'), expired: c('EXPIRED'), revoked: c('REVOKED') };
  }, [lic.rows]);

  const filtered = useMemo(() => lic.rows.filter((l) =>
    (status === 'ALL' || (status === 'EXPIRING_SOON' ? l.is_expiring_soon : l.status === status))
    && (subject === 'ALL' || l.subject_type === subject)
    && (company === 'ALL' || String(l.company_id) === company)
    && (!q.trim() || `${l.license_key_prefix} ${l.license_key} ${l.company_name} ${l.plan_code} ${l.subject_display}`.toLowerCase().includes(q.trim().toLowerCase()))), [lic.rows, status, subject, company, q]);
  const rows = filtered.slice((page - 1) * pageSize, page * pageSize);
  const go = (fn) => (v) => { fn(v); setPage(1); };

  // Gọi API ghi chung: thông báo + làm mới danh sách
  const run = async (method, path, body, ok, fail, after) => {
    setBusy(true);
    try { const res = await request(method, path, { body }); flash(ok); refresh(); after?.(res); } catch (e) { flash(e.message || fail, 'error'); } finally { setBusy(false); }
  };
  const updateLic = useApiMutation('PUT', (v) => `/admin/licenses/${v.id}`, { invalidate: ['/admin/licenses'] });

  return (
    <div className="grid w-full grid-cols-12 gap-4 text-slate-900 dark:text-slate-100">
      <div className="col-span-12 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Tổng số bản quyền" value={summary.total} icon={KeyRound} tone="blue" active={status === 'ALL'} onClick={() => go(setStatus)('ALL')} />
        <Kpi label="Đang kích hoạt" value={summary.active} icon={CheckCircle2} tone="green" active={status === 'ACTIVE'} onClick={() => go(setStatus)('ACTIVE')} />
        <Kpi label="Chưa kích hoạt (Mã rời)" value={summary.unused} icon={Clock} tone="sky" active={status === 'UNUSED'} onClick={() => go(setStatus)('UNUSED')} />
        <Kpi label="Hết hạn / Đã thu hồi" value={summary.expired + summary.revoked} icon={XCircle} tone="rose" active={status === 'REVOKED' || status === 'EXPIRED'} onClick={() => go(setStatus)('REVOKED')} />
      </div>

      {issued && (
        <div className="col-span-12 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-300 bg-emerald-50 p-3.5 dark:border-emerald-800 dark:bg-emerald-950/30">
          <div className="min-w-0">
            <p className="text-xs font-bold text-emerald-700 dark:text-emerald-300">{issued.mode === 'PROVISION' ? 'Đã gán thành công cho Organization' : 'Mã License Key phát hành mới'}</p>
            <p className="select-all truncate font-mono text-xs text-slate-600 dark:text-slate-100">{issued.key || '—'}</p>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => { copy(issued.key); flash('Đã sao chép mã License Key vào bộ nhớ tạm!'); }} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-emerald-300 bg-white px-2.5 text-xs font-semibold text-emerald-700"><Copy className="h-3.5 w-3.5" />Sao chép mã Key</button>
            <button type="button" onClick={() => setIssued(null)} className="h-8 rounded-lg px-2 text-xs text-slate-500 dark:text-slate-400 hover:bg-white">Đóng</button>
          </div>
        </div>
      )}

      <div className="col-span-12 flex flex-col items-stretch justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm dark:border-slate-800 dark:bg-[#0f172a] md:flex-row md:items-center">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
          {STATUS_FILTERS.map((s) => (
            <button key={s.id} type="button" onClick={() => go(setStatus)(s.id)}
              className={clsx('cursor-pointer whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-medium transition-all', status === s.id ? 'border-blue-500/30 bg-blue-500/10 font-bold text-blue-700 dark:text-blue-400' : 'border-transparent text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800/60')}>{s.label}</button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
          <select aria-label="Tổ chức" value={company} onChange={(e) => go(setCompany)(e.target.value)} className={clsx(selCls, 'max-w-44 truncate')}>
            <option value="ALL">Tất cả tổ chức</option>
            {catalog.organizations.map((o) => <option key={o.id} value={String(o.id)}>{o.name} ({o.code})</option>)}
          </select>
          <select aria-label="Loại bản quyền" value={subject} onChange={(e) => go(setSubject)(e.target.value)} className={selCls}>
            <option value="ALL">Tất cả loại bản quyền</option><option value="AI_MODULE">Gói AI (AI Module)</option><option value="RECORDING">Ghi hình (Recording)</option>
          </select>
          <div className="relative flex-1 sm:w-56">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500 dark:text-slate-400" />
            <input type="text" value={q} onChange={(e) => go(setQ)(e.target.value)} placeholder="Tìm theo mã, tổ chức, gói..." aria-label="Tìm kiếm"
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100" />
          </div>
          <button type="button" onClick={() => lic.refetch()} title="Tải lại" aria-label="Tải lại" className="cursor-pointer rounded-lg border border-slate-200 p-1.5 text-slate-500 dark:text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:hover:bg-slate-800"><RefreshCw className="h-3.5 w-3.5" /></button>
          <button type="button" onClick={() => setPkgs(true)} className="inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-600 shadow-sm hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"><Boxes className="h-3.5 w-3.5" />Cấu hình các gói</button>
          <button type="button" onClick={() => setIssue(true)} className="inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-brand px-3 text-xs font-semibold text-white shadow-sm hover:bg-brand-hover"><Sparkles className="h-3.5 w-3.5" />Phát hành License mới</button>
        </div>
      </div>

      <div className="col-span-12 flex min-w-0 flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-[#0f172a]">
        <LicensesTable rows={rows} loading={lic.isLoading} onDetail={setDetail} onEdit={setEdit} onAssign={setAssign} onRevoke={setRevoke} onCopied={(m) => flash(m)} />
        {filtered.length > 0 && <Pager page={page} pageSize={pageSize} total={filtered.length} unit="License" onPage={setPage} onPageSize={(s) => { setPageSize(s); setPage(1); }} />}
      </div>

      <IssueModal open={issue} catalog={catalog} saving={busy} onClose={() => setIssue(false)} onError={(m) => flash(m, 'error')}
        onSubmit={(path, body, mode) => run('POST', path, body, mode === 'PROVISION' ? 'Đã gán và kích hoạt License thành công!' : 'Đã tạo mã License Key thành công!', 'Lỗi khi phát hành License',
          (res) => { setIssue(false); const d = res?.data ?? res; setIssued({ mode, key: d?.license_key ?? d?.key }); })} />
      <PackagesModal open={pkgs} catalog={catalog} saving={busy} onClose={() => setPkgs(false)} onError={(m) => flash(m, 'error')}
        onSave={(method, path, body, name, basic) => run(method, path, body, basic ? (body.apply_to_existing_orgs ? 'Đã lưu cấu hình Gói Cơ Bản và đồng bộ cho toàn bộ Doanh nghiệp!' : 'Đã lưu cấu hình Gói Cơ Bản!') : `Đã lưu cấu hình gói "${name}" thành công!`, 'Lỗi khi lưu cấu hình gói')}
        onDelete={(code, name) => setDelPkg({ code, name })} />
      <EditModal license={edit} catalog={catalog} saving={updateLic.isPending} onClose={() => setEdit(null)}
        onSubmit={(id, body) => updateLic.mutate({ id, body }, { onSuccess: () => { flash('Đã cập nhật & đồng bộ bản quyền thành công!'); setEdit(null); refresh(); }, onError: (e) => flash(e.message || 'Lỗi khi cập nhật bản quyền', 'error') })} />
      <AssignModal license={assign} orgs={catalog.organizations} saving={busy} onClose={() => setAssign(null)}
        onSubmit={(id, body) => run('POST', `/admin/licenses/${id}/assign`, body, 'Đã gán và kích hoạt bản quyền cho tổ chức thành công.', 'Lỗi khi gán bản quyền cho tổ chức', () => setAssign(null))} />
      <DetailModal license={detail} modules={catalog.aiModules} onClose={() => setDetail(null)} onCopied={(m) => flash(m)} />
      <ConfirmDialog open={!!revoke} title="Xác nhận Thu Hồi License" confirmLabel={busy ? 'Đang thu hồi...' : 'Thu hồi License'} loading={busy} onClose={() => setRevoke(null)}
        message={revoke && `Bạn có chắc chắn muốn thu hồi License "${revoke.subject_display || revoke.plan_code}" (${revoke.company_name || 'Chưa gán tổ chức'})? Thao tác này sẽ vô hiệu hóa quyền hạn của tổ chức ngay lập tức.`}
        onConfirm={() => run('PUT', `/admin/licenses/${revoke.license_id || revoke.id}/revoke`, undefined, 'Đã thu hồi License thành công!', 'Lỗi khi thu hồi License', () => setRevoke(null))} />
      <ConfirmDialog open={!!delPkg} title="Xác nhận xóa gói mẫu" confirmLabel="Xóa gói mẫu" loading={busy} onClose={() => setDelPkg(null)}
        message={delPkg && `Bạn có chắc chắn muốn xóa gói mẫu "${delPkg.name}"?`}
        onConfirm={() => run('DELETE', `/admin/licenses/packages/${delPkg.code}`, undefined, `Đã xóa gói mẫu "${delPkg.name}"`, 'Không thể xóa gói mẫu', () => setDelPkg(null))} />
      {flashNode}
    </div>
  );
}
