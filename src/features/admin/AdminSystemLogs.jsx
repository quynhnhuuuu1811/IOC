// /admin/system-logs — Nhật ký hệ thống toàn nền tảng (chunk gốc: AdminSystemLogs).
import { useMemo, useState } from 'react';
import clsx from 'clsx';
import { Activity, AlertTriangle, CheckCircle2, Clock, RefreshCw, Search, Server, ShieldAlert } from 'lucide-react';
import { useApi, listOf } from '@/lib/api';
import { objOf } from './components/AdminKit';
import {
  QUICK_CODES, matchType, statusTone, quickTone, LBL, FIELD, SBTN, SBTN_SECONDARY,
  InfoCard, MetricCard, StatusCodePicker, DateRangePills, LogPager, rangeOf, ClearX,
} from './components/AdminSystemLogsParts';

export default function AdminSystemLogs() {
  const [search, setSearch] = useState('');
  const [method, setMethod] = useState('ALL');
  const [type, setType] = useState('all');
  const [codes, setCodes] = useState([]);
  const [range, setRange] = useState('all');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  const sumQ = useApi('/traffic/summary');
  const logsQ = useApi('/traffic/recent', { page: 1, page_size: 200 });
  const sum = objOf(sumQ.data);
  const raw = listOf(logsQ.data);

  const toggleCode = (c) => { setCodes((p) => (p.includes(c) ? p.filter((x) => x !== c) : [...p, c])); setPage(1); };
  const addCode = (c) => { setCodes((p) => (p.includes(c) ? p : [...p, c])); setPage(1); };

  const filtered = useMemo(() => {
    const t = search.trim().toLowerCase();
    const r = range === 'custom' ? { from, to } : rangeOf(range);
    return raw.filter((n) => {
      if (method !== 'ALL' && String(n.method || '').toUpperCase() !== method) return false;
      if (type !== 'all' && !matchType(n.status, type)) return false;
      if (codes.length && !codes.includes(Number(n.status))) return false;
      if (r?.from && n.time && String(n.time).slice(0, 10) < r.from) return false;
      if (r?.to && n.time && String(n.time).slice(0, 10) > r.to) return false;
      if (t && !`${n.path || ''} ${n.client_ip || ''} ${n.user_label || ''} ${n.method || ''} ${n.status || ''}`.toLowerCase().includes(t)) return false;
      return true;
    });
  }, [raw, search, method, type, codes, range, from, to]);

  const rows = filtered.slice((page - 1) * pageSize, page * pageSize);
  const errCount = filtered.filter((n) => Number(n.status) >= 400).length;
  const avgMs = filtered.length ? Math.round(filtered.reduce((s, n) => s + Number(n.duration_ms || 0), 0) / filtered.length) : 0;

  return (
    <div className="flex w-full flex-col gap-4 font-sans text-slate-900 dark:text-slate-100">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard icon={Activity} iconClass="text-sky-700 dark:text-sky-400" label="Tổng yêu cầu ghi nhận" value={(sum.total_requests ?? raw.length).toLocaleString('vi-VN')} />
        <MetricCard icon={CheckCircle2} iconClass="text-emerald-700 dark:text-emerald-300" label="Tỷ lệ thành công" value={sum.success_rate != null ? `${sum.success_rate}%` : `${filtered.length ? Math.round(((filtered.length - errCount) / filtered.length) * 100) : 100}%`} />
        <MetricCard icon={ShieldAlert} iconClass="text-rose-700 dark:text-rose-300" label="Yêu cầu lỗi (≥400)" value={errCount.toLocaleString('vi-VN')} />
        <MetricCard icon={Clock} iconClass="text-blue-700 dark:text-blue-300" label="Độ trễ trung bình" value={`${Math.round(Number(sum.avg_duration_ms ?? avgMs))} ms`} />
      </div>

      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#0f172a]">
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-[220px] flex-1">
            <label className={LBL}><Search size={14} className="text-blue-500" /> Tìm kiếm</label>
            <div className="relative">
              <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Tìm đường dẫn API, IP, người dùng..." className={clsx(FIELD, 'pr-8')} />
              {search && <ClearX onClick={() => setSearch('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-500 dark:text-slate-400 hover:text-slate-900" />}
            </div>
          </div>
          <div className="w-36">
            <label className={LBL}><Server size={14} className="text-blue-500" /> Phương thức</label>
            <select value={method} onChange={(e) => { setMethod(e.target.value); setPage(1); }} className={FIELD}>
              {['ALL', 'GET', 'POST', 'PUT', 'PATCH', 'DELETE'].map((m) => <option key={m} value={m}>{m === 'ALL' ? 'Tất cả' : m}</option>)}
            </select>
          </div>
          <div className="w-40">
            <label className={LBL}><AlertTriangle size={14} className="text-blue-500" /> Nhóm phản hồi</label>
            <select value={type} onChange={(e) => { setType(e.target.value); setPage(1); }} className={FIELD}>
              <option value="all">Tất cả</option><option value="2xx">2xx Thành công</option><option value="3xx">3xx Chuyển hướng</option>
              <option value="4xx">4xx Lỗi Client</option><option value="5xx">5xx Lỗi Server</option><option value="error">Chỉ lỗi (≥400)</option>
            </select>
          </div>
          <StatusCodePicker selected={codes} onToggle={toggleCode} onAdd={addCode} onClear={() => setCodes([])} />
          <button type="button" onClick={() => { sumQ.refetch(); logsQ.refetch(); }} className={clsx(SBTN, SBTN_SECONDARY, 'h-9 px-3 text-xs')}>
            <RefreshCw size={14} className={logsQ.isFetching ? 'animate-spin' : ''} /> Làm mới
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
          <DateRangePills value={range} onChange={(r) => { setRange(r); setPage(1); }} from={from} to={to} setFrom={setFrom} setTo={setTo} />
          <div className="flex flex-wrap items-center gap-1">
            {QUICK_CODES.map((c) => (
              <button key={c} type="button" onClick={() => toggleCode(c)} className={clsx('cursor-pointer rounded-md border px-2 py-0.5 font-mono text-2xs font-bold transition-all', quickTone(c, codes.includes(c)))}>{c}</button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-900/60 dark:text-slate-400">
              <tr>
                <th className="px-4 py-2.5">Thời gian</th><th className="px-4 py-2.5 text-center">Phương thức</th><th className="px-4 py-2.5">Đường dẫn API</th>
                <th className="px-4 py-2.5 text-center">Mã HTTP</th><th className="px-4 py-2.5 text-center">Độ trễ</th><th className="px-4 py-2.5">Client IP & Người dùng</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {logsQ.isLoading ? <tr><td colSpan={6} className="py-10 text-center text-xs text-slate-500 dark:text-slate-400">Đang tải nhật ký hệ thống...</td></tr>
                : !rows.length ? <tr><td colSpan={6} className="py-10 text-center text-xs text-slate-500 dark:text-slate-400">Không có bản ghi nhật ký nào phù hợp.</td></tr>
                  : rows.map((n, i) => (
                    <tr key={n.request_id || i} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="whitespace-nowrap px-4 py-2.5 font-mono text-xs text-slate-500 dark:text-slate-400">{n.time || n.created_at || '—'}</td>
                      <td className="px-4 py-2.5 text-center font-mono text-xs font-bold">{n.method || 'GET'}</td>
                      <td className="max-w-[380px] truncate px-4 py-2.5 font-mono text-xs text-slate-900 dark:text-slate-100" title={n.path}>{n.path || '—'}</td>
                      <td className="px-4 py-2.5 text-center"><span className={clsx('inline-block rounded-full border px-2 py-0.5 font-mono text-xs font-bold', statusTone(Number(n.status || 200)))}>{n.status || 200}</span></td>
                      <td className="whitespace-nowrap px-4 py-2.5 text-center font-mono text-xs">{n.duration_ms ?? 0} ms</td>
                      <td className="px-4 py-2.5 text-xs">
                        <div className="font-mono font-semibold text-slate-900 dark:text-white">{n.client_ip || '—'}</div>
                        {n.user_label && <div className="max-w-[200px] truncate text-slate-500 dark:text-slate-400">{n.user_label}</div>}
                      </td>
                    </tr>
                  ))}
            </tbody>
          </table>
        </div>

        <LogPager page={page} pageSize={pageSize} total={filtered.length} count={rows.length} onPage={setPage} onSize={(s) => { setPageSize(s); setPage(1); }} />
      </div>
    </div>
  );
}
