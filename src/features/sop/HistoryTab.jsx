import { useMemo, useState } from 'react';
import clsx from 'clsx';
import { Layers, Activity, CheckCircle2, XCircle, Search, Filter, RefreshCw, Clock, ChevronLeft, ChevronRight, Loader2, Eye } from 'lucide-react';
import { useApi, listOf, totalOf } from '@/lib/api';
import { RUN_GROUPS, RUN_STATUSES, groupOf, fmtVnDateTime } from './sopShared';
import { Dialog } from './components/Dialog';

const KPI = [
  { key: 'total', label: 'Tổng lượt kích hoạt', desc: 'Toàn bộ sự cố đã kích hoạt', icon: Layers, box: 'border-slate-200 dark:border-slate-800', lab: 'text-slate-500 dark:text-slate-400', ic: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-100', val: 'text-slate-900 dark:text-white', d: 'text-slate-500 dark:text-slate-400' },
  { key: 'in_progress', label: 'Đang thực thi (Active)', desc: 'Đang chạy các bước liên kết', icon: Activity, box: 'border-sky-200 dark:border-sky-400/30', lab: 'text-sky-700 dark:text-sky-400', ic: 'bg-sky-50 text-sky-700 dark:bg-sky-900/30 dark:text-sky-400', val: 'text-sky-700 dark:text-sky-400', d: 'text-sky-600/70' },
  { key: 'resolved', label: 'Đã hoàn thành', desc: 'Xử lý thành công toàn bộ flow', icon: CheckCircle2, box: 'border-emerald-200 dark:border-emerald-400/30', lab: 'text-emerald-700 dark:text-emerald-400', ic: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400', val: 'text-emerald-700 dark:text-emerald-400', d: 'text-slate-600 dark:text-slate-400' },
  { key: 'rejected', label: 'Đã bác bỏ / Hủy', desc: 'Bị gián đoạn hoặc từ chối', icon: XCircle, box: 'border-rose-200 dark:border-rose-400/30', lab: 'text-rose-700 dark:text-rose-400', ic: 'bg-rose-50 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400', val: 'text-rose-700 dark:text-rose-400', d: 'text-rose-600/70' },
];
const ST = {
  RESOLVED: ['Đã hoàn thành', 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-800/40'],
  REJECTED: ['Đã bác bỏ / Huỷ', 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-400 dark:border-rose-800/40'],
  IN_PROGRESS: ['Đang xử lý', 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-400 dark:border-sky-800/40'],
  NEW: ['Mới kích hoạt', 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-800/40'],
};
const TH = 'px-4 py-3.5';

export default function HistoryTab({ org }) {
  const [group, setGroup] = useState('ALL');
  const [status, setStatus] = useState('ALL');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(20);
  const [detail, setDetail] = useState(null);
  const res = useApi('/sop/instances', { organization_id: org, limit: size, offset: (page - 1) * size, status: status === 'ALL' ? undefined : status });
  const all = listOf(res.data);
  const rows = useMemo(() => all.filter((r) => {
    const g = String(r.incident_group || r.workflow_code || '').toUpperCase();
    const s = q.trim().toLowerCase();
    return (group === 'ALL' || (group === 'SIMULATION' ? r.is_trial || r.simulation : g.includes(group)))
      && (status === 'ALL' || r.status === status)
      && (!s || `${r.incident_key} ${r.workflow_code} ${r.workflow_name} ${r.current_step_name}`.toLowerCase().includes(s));
  }), [all, group, status, q]);
  const kpi = useMemo(() => ({
    total: all.length,
    in_progress: all.filter((r) => ['NEW', 'IN_PROGRESS'].includes(r.status)).length,
    resolved: all.filter((r) => r.status === 'RESOLVED').length,
    rejected: all.filter((r) => r.status === 'REJECTED').length,
  }), [all]);
  const total = Math.max(totalOf(res.data), rows.length);
  const pages = Math.max(1, Math.ceil(total / size));

  return (
    <div className="flex flex-col space-y-5">
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {KPI.map((k) => (
          <div key={k.key} className={clsx('rounded-lg border bg-white p-4 shadow-sm dark:bg-slate-900', k.box)}>
            <div className="flex items-center justify-between">
              <span className={clsx('text-xs font-semibold uppercase tracking-wider', k.lab)}>{k.label}</span>
              <div className={clsx('flex h-8 w-8 items-center justify-center rounded-md', k.ic)}><k.icon className="h-4 w-4" /></div>
            </div>
            <div className={clsx('mt-2 text-xl font-bold', k.val)}>{kpi[k.key]}</div>
            <span className={clsx('mt-1 block text-2xs', k.d)}>{k.desc}</span>
          </div>
        ))}
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {RUN_GROUPS.map((g) => (
          <button key={g.id} type="button" onClick={() => { setGroup(g.id); setPage(1); }}
            className={clsx('inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold transition-all',
              group === g.id ? `${g.active} shadow-sm` : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100')}>
            <g.icon className={clsx('h-3.5 w-3.5', group === g.id ? 'text-inherit' : g.color || 'text-slate-500 dark:text-slate-400')} /><span>{g.label}</span>
          </button>
        ))}
      </div>

      <div className="flex flex-col items-stretch justify-between gap-3 rounded-lg border border-slate-200 bg-white p-3 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500 dark:text-slate-400" />
          <input type="text" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Tìm lịch sử" placeholder="Tìm theo mã quy trình, mã sự cố, vị trí..."
            className="w-full rounded-md border border-slate-200 bg-slate-50/50 py-1.5 pl-9 pr-3 text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-sky-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100" />
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 text-xs">
            <Filter className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
            <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} aria-label="Trạng thái" className="rounded-md border border-slate-200 bg-slate-50/50 px-2.5 py-1.5 text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-sky-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100">
              {RUN_STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
          </div>
          <button type="button" onClick={() => res.refetch()} disabled={res.isFetching} title="Làm mới bảng lịch sử"
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100">
            <RefreshCw className={clsx('h-3.5 w-3.5', res.isFetching && 'animate-spin text-sky-600')} /><span className="hidden sm:inline">Làm mới</span>
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50/90 text-xs font-bold uppercase tracking-wider text-slate-600 dark:border-slate-800 dark:bg-slate-800 dark:text-slate-100">
              <tr>
                <th className={TH}>Mã quy trình &amp; sự cố</th><th className="px-3 py-3.5">Loại sự cố</th><th className={TH}>Quản lý quy trình xử lý sự cố</th>
                <th className={TH}>Node hiện tại</th><th className="px-3 py-3.5">Trạng thái</th><th className="px-3 py-3.5">Kết quả / Kết luận:</th>
                <th className={TH}>Thời điểm kích hoạt</th><th className={clsx(TH, 'text-right')}>Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {res.isLoading ? (
                <tr><td colSpan={8} className="py-12 text-center text-slate-500 dark:text-slate-400"><Loader2 className="mx-auto mb-2 h-6 w-6 animate-spin text-sky-600" /><span className="text-sm font-medium">Đang tải danh sách lịch sử thực thi quy trình...</span></td></tr>
              ) : rows.length === 0 ? (
                <tr><td colSpan={8} className="py-12 text-center">
                  <div className="flex flex-col items-center justify-center gap-2">
                    <Clock className="h-8 w-8 text-slate-300 dark:text-slate-400" />
                    <span className="text-sm font-semibold text-slate-600 dark:text-slate-100">Không có dữ liệu lịch sử kích hoạt SOP phù hợp.</span>
                  </div>
                </td></tr>
              ) : rows.map((r) => {
                const g = groupOf(String(r.incident_group || '').toUpperCase());
                const [sl, sc] = ST[r.status] ?? ST.NEW;
                return (
                  <tr key={r.id ?? r.incident_key} onClick={() => setDetail(r)} className="group cursor-pointer transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/50">
                    <td className="whitespace-nowrap px-4 py-3.5 font-mono text-sm font-bold text-slate-900 group-hover:text-sky-700 dark:text-slate-100">{r.incident_key}</td>
                    <td className="whitespace-nowrap px-3 py-3.5"><span className={clsx('inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold', g.cls)}>{g.label}</span></td>
                    <td className="px-4 py-3.5"><div className="text-sm font-bold text-slate-900 dark:text-slate-100">{r.workflow_name || r.workflow_code}</div><div className="font-mono text-xs font-semibold text-sky-700 dark:text-sky-400">{r.workflow_code}</div></td>
                    <td className="px-4 py-3.5 text-xs text-slate-600 dark:text-slate-300">{r.current_step_name || '—'}</td>
                    <td className="whitespace-nowrap px-3 py-3.5"><span className={clsx('inline-flex rounded-md border px-2.5 py-1 text-xs font-bold', sc)}>{sl}</span></td>
                    <td className="px-3 py-3.5 text-xs text-slate-600 dark:text-slate-300">{r.disposition || r.result || '—'}</td>
                    <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs text-slate-600 dark:text-slate-300">{fmtVnDateTime(r.triggered_at || r.created_at)}</td>
                    <td className="px-4 py-3.5 text-right"><Eye className="ml-auto h-4 w-4 text-slate-500 dark:text-slate-400" /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between gap-3 border-t border-slate-200 bg-slate-50/60 px-3 py-3 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
          <div className="flex items-center gap-2">
            <span>Hiển thị</span>
            <select value={size} onChange={(e) => { setSize(+e.target.value); setPage(1); }} aria-label="Số dòng mỗi trang" className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100">
              {[10, 20, 50, 100].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
            <span>Hiển thị {rows.length} kết quả</span>
          </div>
          <div className="flex items-center gap-2">
            <span>Trang {page} / {pages}</span>
            <button type="button" aria-label="Trang trước" disabled={page <= 1} onClick={() => setPage(page - 1)} className="rounded-md border border-slate-200 p-1 disabled:opacity-40 dark:border-slate-700"><ChevronLeft className="h-3.5 w-3.5" /></button>
            <button type="button" aria-label="Trang sau" disabled={page >= pages} onClick={() => setPage(page + 1)} className="rounded-md border border-slate-200 p-1 disabled:opacity-40 dark:border-slate-700"><ChevronRight className="h-3.5 w-3.5" /></button>
          </div>
        </div>
      </div>

      <Dialog open={!!detail} onClose={() => setDetail(null)} title={detail?.workflow_name || 'Chi tiết phiên SOP'} size="max-w-2xl">
        {detail && (
          <ol className="relative space-y-3 border-l border-slate-200 pl-5 dark:border-slate-700">
            {(detail.step_history ?? []).map((s, i) => (
              <li key={i} className="text-xs"><span className="absolute -left-1.5 mt-1 h-3 w-3 rounded-full border-2 border-white bg-sky-500 dark:border-slate-900" />
                <div className="font-semibold text-slate-900 dark:text-slate-100">{s.step_name || s.node_name || s.action}</div>
                <div className="text-slate-500 dark:text-slate-400">{fmtVnDateTime(s.created_at || s.at)} · {s.actor || s.user || ''}</div>
                {s.note && <div className="mt-1 text-slate-600 dark:text-slate-300">{s.note}</div>}
              </li>
            ))}
            {!detail.step_history?.length && <li className="text-xs text-slate-500 dark:text-slate-400">Chưa có nhật ký bước.</li>}
          </ol>
        )}
      </Dialog>
    </div>
  );
}
