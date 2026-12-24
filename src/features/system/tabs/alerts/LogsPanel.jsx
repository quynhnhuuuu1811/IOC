// Sub-tab "Nhật ký & Thống kê" (bản gốc: hàm Xr + Fr trong chunk Alerts).
import { useEffect, useMemo, useState } from 'react';
import {
  Activity, AlertCircle, BarChart3, Calendar, CheckCircle2, ChevronLeft, ChevronRight, Clock, Download, FileText, RefreshCw, XCircle,
} from 'lucide-react';
import { listOf, totalOf, useApi } from '@/lib/api';
import { Button, SearchInput, Table, TBody, TableMessage, Td, Th, THead, Tr, toast } from '../../components/ui';
import { AutoRefreshToggle, LabeledSelect, TimeRangeFilter } from './ui';
import { SEVERITIES, SEVERITY_PILL, rangeFor } from './constants';

const OK = new Set(['sent', 'success', 'delivered', 'simulated']);
const FAIL = new Set(['failed', 'error']);
const CARD = 'bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 shadow-2xs min-w-0';
const PAGER_BTN = 'inline-flex items-center gap-1 px-2.5 h-8 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer shadow-2xs';

const STAT_LABELS = {
  total_alerts: 'Tổng cảnh báo', total: 'Tổng cảnh báo', total_sent: 'Đã gửi thành công', sent: 'Đã gửi thành công', total_failed: 'Gửi thất bại', failed: 'Gửi thất bại',
  total_pending: 'Đang chờ xử lý', pending: 'Đang chờ xử lý', success_rate: 'Tỷ lệ thành công (%)', success_rate_pct: 'Tỷ lệ thành công (%)', active_rules: 'Quy tắc đang bật',
  by_channel: 'Theo kênh gửi', channels: 'Theo kênh gửi', by_alert_type: 'Theo loại cảnh báo', by_type: 'Theo loại cảnh báo', by_status: 'Theo trạng thái', by_severity: 'Theo mức độ nghiêm trọng',
};
const titleCase = (k) => String(k || '').trim().replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
const statLabel = (k) => STAT_LABELS[String(k).toLowerCase()] || titleCase(k);
const isScalar = (v) => ['string', 'number', 'boolean'].includes(typeof v) || v === null;
const fmtVal = (k, v) => (v == null ? '—' : typeof v === 'number' ? (/pct|_rate$/.test(k) ? `${v}%` : v.toLocaleString()) : String(v));

function StatsView() {
  const [range, setRange] = useState('all');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const q = useApi('/alerts/stats', { date_from: from || undefined, date_to: to || undefined });
  const data = q.data && typeof q.data === 'object' && !Array.isArray(q.data) ? q.data : null;
  const scalars = data ? Object.entries(data).filter(([k, v]) => k !== 'success' && isScalar(v)) : [];
  const groups = data ? Object.entries(data).filter(([, v]) => v && typeof v === 'object') : [];
  const onRange = (id) => { setRange(id); if (id === 'all') { setFrom(''); setTo(''); } else if (id !== 'custom') { const r = rangeFor(id); setFrom(r.from); setTo(r.to); } };
  return (
    <div className="flex flex-col gap-4 min-w-0">
      <div className={`${CARD} flex flex-col gap-4`}>
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 m-0 flex items-center gap-2"><BarChart3 size={16} className="text-blue-600 dark:text-blue-400" /><span>Thống Kê Cảnh Báo</span></h3>
          <Button variant="primary" size="sm" onClick={() => q.refetch()} loading={q.isFetching}><RefreshCw size={13} /><span>{q.isFetching ? 'Đang tải...' : 'Tải Thống Kê'}</span></Button>
        </div>
        <TimeRangeFilter icon={Calendar} value={range} onChange={onRange} from={from} to={to} onFrom={(v) => { setFrom(v); setRange('custom'); }} onTo={(v) => { setTo(v); setRange('custom'); }} />
      </div>
      <div className={`${CARD} flex flex-col gap-4`}>
        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 border-b border-slate-200 dark:border-slate-800 pb-3 m-0 flex items-center gap-2"><Activity size={16} className="text-blue-600 dark:text-blue-400" /><span>Kết quả</span></h3>
        {q.isError && <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-600 dark:text-red-400 text-xs font-semibold flex items-center gap-2"><AlertCircle size={15} className="shrink-0" /><span>Không thể tải dữ liệu thống kê</span></div>}
        {!q.isError && !q.isLoading && scalars.length === 0 && groups.length === 0 && <div className="text-xs text-slate-500 dark:text-slate-400 italic py-8 text-center">Chưa có dữ liệu thống kê</div>}
        {scalars.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
            {scalars.map(([k, v]) => (
              <div key={k} className="bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/80 rounded-xl p-4 flex flex-col gap-1 shadow-2xs min-w-0">
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 truncate">{statLabel(k)}</span>
                <span className="text-2xl font-bold text-slate-900 dark:text-slate-100 font-mono">{fmtVal(k, v)}</span>
              </div>
            ))}
          </div>
        )}
        {groups.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 mt-1">
            {groups.map(([k, v]) => {
              const rows = Array.isArray(v) ? v.map((x, i) => (x && typeof x === 'object' ? [x.channel || x.alert_type || x.status || x.severity || x.key || `#${i + 1}`, x.count ?? x.total ?? x.value] : [`#${i + 1}`, x])) : Object.entries(v || {});
              return (
                <div key={k} className="bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/80 rounded-xl p-4 flex flex-col gap-2.5 min-w-0">
                  <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 m-0 border-b border-slate-200/80 dark:border-slate-700/80 pb-2">{statLabel(k)}</h4>
                  {rows.length === 0 ? <div className="text-xs text-slate-400 italic py-2">Không có dữ liệu</div> : (
                    <div className="flex flex-col gap-1.5">
                      {rows.map(([name, val]) => (
                        <div key={name} className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-white dark:bg-[#0f172a] border border-slate-200/80 dark:border-slate-800 text-xs min-w-0">
                          <span className="font-medium text-slate-700 dark:text-slate-200 truncate">{statLabel(name)}</span>
                          <span className="px-2 py-0.5 rounded-md bg-blue-500/10 text-blue-700 dark:text-blue-300 font-mono font-bold shrink-0">{fmtVal(name, isScalar(val) ? val : JSON.stringify(val))}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default function LogsPanel({ initialView = 'logs' }) {
  const [view, setView] = useState(initialView);
  const [type, setType] = useState('');
  const [severity, setSeverity] = useState('');
  const [channel, setChannel] = useState('');
  const [status, setStatus] = useState('');
  const [range, setRange] = useState('all');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [auto, setAuto] = useState(true);
  const [skip, setSkip] = useState(0);
  const [limit, setLimit] = useState(50);
  useEffect(() => setView(initialView), [initialView]);

  const params = { skip, limit, alert_type: type || undefined, severity: severity || undefined, channel: channel || undefined, status: status || undefined, date_from: from || undefined, date_to: to || undefined };
  const q = useApi(view === 'logs' ? '/alerts/logs' : null, params, { refetchInterval: auto ? 30000 : false });
  const rows = useMemo(() => listOf(q.data), [q.data]);
  const total = totalOf(q.data) || rows.length;
  const hasFilter = !!(type || severity || channel || status || range !== 'all');
  const reset = () => { setType(''); setSeverity(''); setChannel(''); setStatus(''); setRange('all'); setFrom(''); setTo(''); setSkip(0); };
  const onRange = (id) => { setRange(id); setSkip(0); if (id === 'all') { setFrom(''); setTo(''); } else if (id !== 'custom') { const r = rangeFor(id); setFrom(r.from); setTo(r.to); } };
  const page = Math.floor(skip / limit) + 1;
  const shownFrom = rows.length ? skip + 1 : 0;
  const shownTo = skip + rows.length;

  const segBtn = (on) => `inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${on ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-xs' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'}`;
  return (
    <div className="flex flex-col gap-4 min-w-0">
      <div className={`flex flex-col gap-3.5 ${CARD}`}>
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-3 min-w-0">
          <div className="flex items-center gap-2"><Activity className="text-blue-600 dark:text-blue-400 shrink-0" size={18} /><h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 m-0">Nhật Ký Cảnh Báo</h3></div>
          <div className="flex items-center gap-2.5 flex-wrap sm:flex-nowrap">
            <div className="inline-flex p-1 bg-slate-100 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
              <button type="button" onClick={() => setView('logs')} className={segBtn(view === 'logs')}><FileText size={14} /><span>Nhật ký chi tiết</span></button>
              <button type="button" onClick={() => setView('stats')} className={segBtn(view === 'stats')}><BarChart3 size={14} /><span>Báo cáo thống kê</span></button>
            </div>
          </div>
        </div>
        {view === 'logs' && (
          <div className="flex flex-col gap-3 pt-3.5 border-t border-slate-100 dark:border-slate-800 min-w-0">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end min-w-0">
              <div className="flex flex-col min-w-0 w-full">
                <label className="text-[11px] font-bold text-slate-500 dark:text-ioc-dim uppercase tracking-wider pl-0.5 mb-1 block truncate">Loại cảnh báo</label>
                <SearchInput value={type} onChange={(v) => { setSkip(0); setType(v); }} placeholder="VD: FIRE, FACE, PLATE..." className="w-full" />
              </div>
              <LabeledSelect label="Mức độ nghiêm trọng" value={severity} onChange={(v) => { setSkip(0); setSeverity(v); }} options={[{ value: '', label: 'Tất cả' }, ...SEVERITIES.map((s) => ({ value: s, label: s }))]} />
              <LabeledSelect label="Kênh thông báo" value={channel} onChange={(v) => { setSkip(0); setChannel(v); }} options={[{ value: '', label: 'Tất cả' }, { value: 'web', label: 'Thông báo Web' }, { value: 'telegram', label: 'Telegram' }, { value: 'email', label: 'Email (SMTP)' }]} />
              <LabeledSelect label="Trạng thái" value={status} onChange={(v) => { setSkip(0); setStatus(v); }} options={[{ value: '', label: 'Tất cả' }, { value: 'sent', label: 'Đã gửi thành công' }, { value: 'failed', label: 'Gửi thất bại' }, { value: 'pending', label: 'Đang chờ xử lý' }, { value: 'skipped', label: 'Đã bỏ qua' }]} />
            </div>
            <div className="flex flex-wrap items-end justify-between gap-4 pt-3 border-t border-slate-100 dark:border-slate-800 min-w-0">
              <TimeRangeFilter icon={Calendar} value={range} onChange={onRange} from={from} to={to} onFrom={(v) => { setFrom(v); setRange('custom'); setSkip(0); }} onTo={(v) => { setTo(v); setRange('custom'); setSkip(0); }} />
              <div className="flex items-center gap-2.5 ml-auto flex-wrap">
                {hasFilter && <Button variant="secondary" size="sm" onClick={reset}><span>Xóa bộ lọc</span></Button>}
                <AutoRefreshToggle checked={auto} onChange={setAuto} />
                <Button variant="primary" size="sm" disabled={q.isFetching} onClick={() => toast(rows.length ? 'Đã xuất Excel' : 'Không có dữ liệu để xuất', rows.length ? 'success' : 'warning')}>
                  <Download size={14} /><span className="hidden sm:inline">Xuất Excel</span>
                </Button>
                <Button variant="secondary" size="sm" onClick={() => q.refetch()} disabled={q.isFetching} title="Làm mới"><RefreshCw size={14} className={q.isFetching ? 'animate-spin' : ''} /><span>Làm mới</span></Button>
              </div>
            </div>
          </div>
        )}
      </div>

      {view === 'stats' ? <StatsView /> : (
        <>
          <Table>
            <THead><Th>Thời gian</Th><Th>Loại</Th><Th>Mức độ nghiêm trọng</Th><Th>Kênh thông báo</Th><Th>Người nhận</Th><Th>Trạng thái</Th><Th>Tiêu đề</Th></THead>
            <TBody>
              {rows.map((y) => {
                const st = String(y.status || '').trim().toLowerCase();
                const ok = OK.has(st); const fail = FAIL.has(st);
                return (
                  <Tr key={y.id}>
                    <Td className="text-slate-600 dark:text-slate-300 whitespace-nowrap text-xs"><div className="flex items-center gap-1.5"><Clock size={13} className="text-slate-400" /><span>{y.created_at ? new Date(y.created_at).toLocaleString() : '—'}</span></div></Td>
                    <Td><code className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-mono text-[11px] text-slate-800 dark:text-slate-200">{y.alert_type}</code></Td>
                    <Td><span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border ${SEVERITY_PILL(y.severity)}`}>{y.severity}</span></Td>
                    <Td className="text-slate-700 dark:text-slate-300 text-xs"><span className="capitalize font-medium">{y.channel}</span></Td>
                    <Td><code className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-mono text-[11px] text-slate-700 dark:text-slate-300">{y.recipient || '—'}</code></Td>
                    <Td>
                      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${ok ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20' : fail ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20' : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20'}`}>
                        {ok ? <CheckCircle2 size={11} /> : fail ? <XCircle size={11} /> : <Clock size={11} />}<span>{y.status}</span>
                      </span>
                    </Td>
                    <Td className="font-semibold text-slate-900 dark:text-slate-100 text-xs">{y.title}</Td>
                  </Tr>
                );
              })}
              {!q.isLoading && rows.length === 0 && <TableMessage colSpan={7}>{q.isError ? 'Dịch vụ cảnh báo ngoại tuyến' : 'Không có nhật ký cảnh báo nào'}</TableMessage>}
            </TBody>
          </Table>
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-2.5 bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xs select-none">
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 dark:text-slate-300 font-medium">
              <span>Hiển thị <strong className="font-semibold text-slate-900 dark:text-slate-100">{shownFrom} – {shownTo}</strong> mục</span>
              <span className="hidden sm:inline text-slate-300 dark:text-slate-700">|</span>
              <div className="flex items-center gap-1.5">
                <span className="text-slate-500 dark:text-slate-400">Hiển thị mỗi trang</span>
                <select value={limit} onChange={(e) => { setSkip(0); setLimit(Number(e.target.value) || 50); }} aria-label="Hiển thị"
                  className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer">
                  {[20, 50, 100, 200].map((n) => <option key={n} value={n}>{n} / trang</option>)}
                </select>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button type="button" disabled={skip === 0 || q.isFetching} onClick={() => setSkip(Math.max(0, skip - limit))} className={PAGER_BTN}><ChevronLeft size={14} /><span>Trang trước</span></button>
              <span className="min-w-[32px] h-8 px-2.5 inline-flex items-center justify-center text-xs font-bold rounded-lg bg-blue-600 text-white shadow-xs">{page}</span>
              <button type="button" disabled={skip + rows.length >= total || rows.length < limit || q.isFetching} onClick={() => setSkip(skip + limit)} className={PAGER_BTN}><span>Trang sau</span><ChevronRight size={14} /></button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
