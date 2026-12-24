// /system-logs — Nhật ký hệ thống & Phiên làm việc của tổ chức (bản gốc: OrganizationSystemLogs).
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Activity, CheckCircle2, Download, FileText, Layers, List, RefreshCw, RotateCcw, Search, ShieldCheck, Users, X } from 'lucide-react';
import { useApi, unwrap } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { DateRangeSelector } from '@/features/reports/components/ReportControls';
import { TablePagination } from '@/features/ai-modules/face/ui';
import { CATEGORY, RESOURCE_OPTIONS, exportCsv, rangeFor, resourceLabel } from './logMeta';
import { EventsTable, LogDetailModal, SessionCard } from './LogParts';

const CARD = 'rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/80 shadow-xs';
const LABEL = 'flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5';
const SELECT = 'w-full px-3 py-1.5 h-[38px] rounded-xl text-xs font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-sky-500';
const viewBtn = (on) => `inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${on ? 'bg-sky-600 text-white shadow-2xs' : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'}`;

const DEFAULT_SUMMARY = {
  total_sessions: 0, active_sessions: 0, logged_out_sessions: 0, total_resource_actions: 0,
  unique_users: 0, unique_ips: 0, encrypted_events_count: 0, category_counts: {},
};

function Kpi({ label, icon: Icon, iconClass, children }) {
  return (
    <div className={`flex items-center justify-between gap-3 p-4 ${CARD}`}>
      <div>
        <p className="text-xs font-bold text-slate-600 dark:text-slate-300">{label}</p>
        {children}
      </div>
      <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${iconClass}`}><Icon className="w-5 h-5" /></div>
    </div>
  );
}

const matchText = (o, t) => !t || [o.username, o.full_name, o.email, o.ip_address, ...(o.ip_addresses || []), o.device_summary, o.resource_name, o.summary, o.request_path]
  .some((v) => v && String(v).toLowerCase().includes(t));

export default function SystemLogsPage() {
  const { organizationId } = useAuth() ?? {};
  const orgId = organizationId ?? 112;

  const [view, setView] = useState('sessions');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [userId, setUserId] = useState('');
  const [category, setCategory] = useState('');
  const [resource, setResource] = useState('');
  const [status, setStatus] = useState('');
  const [range, setRange] = useState('day');
  const [dateFrom, setDateFrom] = useState(() => rangeFor('day').from);
  const [dateTo, setDateTo] = useState(() => rangeFor('day').to);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [expanded, setExpanded] = useState(() => new Set());
  const [detail, setDetail] = useState(null);

  // Tìm kiếm trễ 350ms như bản gốc.
  useEffect(() => {
    const t = setTimeout(() => {
      const v = searchInput.trim();
      setSearch((prev) => { if (prev !== v) setPage(1); return v; });
    }, 350);
    return () => clearTimeout(t);
  }, [searchInput]);

  const params = useMemo(() => {
    const p = { page, page_size: pageSize, organization_id: orgId };
    if (userId) p.user_id = userId;
    if (category) p.log_category = category;
    if (resource) p.resource_type = resource;
    if (status) p.session_status = status;
    if (search) p.search = search;
    if (dateFrom) p.date_from = dateFrom;
    if (dateTo) p.date_to = dateTo;
    return p;
  }, [page, pageSize, orgId, userId, category, resource, status, search, dateFrom, dateTo]);

  const q = useApi('/config-audit/sessions', params);
  const body = unwrap(q.data) ?? {};
  const summary = body.summary ?? DEFAULT_SUMMARY;
  const counts = summary.category_counts || {};
  const users = useMemo(() => (Array.isArray(body.organization_users) ? body.organization_users : []), [body]);
  const resourceTypes = Array.isArray(body.resource_types) ? body.resource_types : [];

  // Bản mirror trả dữ liệu ghi sẵn nên lọc thêm phía client cho khớp bộ lọc.
  const filtering = !!(userId || category || resource || status || search);
  const sessions = useMemo(() => {
    const list = Array.isArray(body.sessions) ? body.sessions : [];
    const t = search.toLowerCase();
    return list.filter((s) => {
      if (userId && String(s.user_id) !== String(userId) && s.username !== userId) return false;
      if (status && s.status !== status) return false;
      if (resource && !(s.resources_touched || []).includes(resource)) return false;
      if (category && !(s.events || []).some((e) => e.log_category === category)) return false;
      return matchText(s, t);
    });
  }, [body, userId, status, resource, category, search]);
  const events = useMemo(() => {
    const list = Array.isArray(body.events) ? body.events : [];
    const t = search.toLowerCase();
    return list.filter((e) => {
      if (userId && String(e.user_id) !== String(userId) && e.username !== userId) return false;
      if (status && e.session_status !== status) return false;
      if (resource && e.resource_type !== resource) return false;
      if (category && e.log_category !== category) return false;
      return matchText(e, t);
    });
  }, [body, userId, status, resource, category, search]);

  // Mặc định mở phiên đầu tiên của trang 1.
  useEffect(() => {
    setExpanded((prev) => {
      if (!sessions.length) return prev.size ? new Set() : prev;
      if (page === 1 && !sessions.some((s) => prev.has(s.session_id))) return new Set([sessions[0].session_id]);
      return prev;
    });
  }, [sessions, page]);

  const toggle = (id) => setExpanded((prev) => { const n = new Set(prev); if (n.has(id)) n.delete(id); else n.add(id); return n; });

  const changeRange = (id, r) => {
    setRange(id);
    setPage(1);
    if (id === 'all') { setDateFrom(''); setDateTo(''); return; }
    if (id === 'custom') { if (r?.startDate) setDateFrom(r.startDate); if (r?.endDate) setDateTo(r.endDate); return; }
    const d = rangeFor(id);
    if (d) { setDateFrom(d.from); setDateTo(d.to); }
  };
  const reset = () => {
    setSearchInput(''); setSearch(''); setUserId(''); setCategory(''); setResource(''); setStatus('');
    changeRange('day');
  };

  const loading = q.isLoading || q.isFetching;
  const total = view === 'sessions'
    ? (filtering ? sessions.length : Number(body.total_sessions || 0))
    : (filtering ? events.length : Number(body.total_events || 0));
  const canReset = !!(searchInput || userId || category || resource || status || range !== 'day');
  const closeDetail = useCallback(() => setDetail(null), []);

  const chips = [
    { id: '', label: 'Tất cả nhóm nhật ký', count: null },
    ...Object.entries(CATEGORY).map(([id, c]) => ({ id, label: c.label, count: counts[id] })),
  ];

  return (
    <div className="flex w-full min-w-0 min-h-0 flex-col gap-4 bg-transparent box-border system-logs-page text-[1rem] leading-[1.6]">
      <div className={`flex flex-col gap-3.5 p-4 ${CARD}`}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800/80 pb-3">
          <div className="flex flex-wrap items-center gap-2">
            <DateRangeSelector value={range} onChange={changeRange} startDate={dateFrom} endDate={dateTo}
              onStartDateChange={(v) => { setDateFrom(v); setRange('custom'); setPage(1); }}
              onEndDateChange={(v) => { setDateTo(v); setRange('custom'); setPage(1); }} />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700/80 p-0.5">
              <button type="button" data-testid="org-logs-view-sessions" onClick={() => { setView('sessions'); setPage(1); }} className={viewBtn(view === 'sessions')}>
                <Layers className="w-3.5 h-3.5" />Theo phiên làm việc
              </button>
              <button type="button" data-testid="org-logs-view-events" onClick={() => { setView('events'); setPage(1); }} className={viewBtn(view === 'events')}>
                <List className="w-3.5 h-3.5" />Tất cả thao tác
              </button>
            </div>
            {canReset && (
              <button type="button" onClick={reset} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/50 hover:bg-rose-100 dark:hover:bg-rose-900/50 border border-rose-200 dark:border-rose-800/80 transition-colors cursor-pointer">
                <RotateCcw className="w-3.5 h-3.5" />Đặt lại
              </button>
            )}
            <button type="button" data-testid="org-logs-export-csv" onClick={() => exportCsv(view, sessions, events)}
              disabled={loading || (view === 'sessions' ? !sessions.length : !events.length)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition-colors disabled:opacity-50 cursor-pointer">
              <Download className="w-3.5 h-3.5 text-sky-500" />Xuất CSV
            </button>
            <button type="button" onClick={() => q.refetch()} disabled={loading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-sky-600 hover:bg-sky-700 text-white border border-sky-600 shadow-2xs transition-colors disabled:opacity-60 cursor-pointer">
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />Làm mới
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 dark:border-slate-800/80 pb-3">
          {chips.map((c) => {
            const on = category === c.id;
            return (
              <button key={c.id || 'all'} type="button" data-testid={`org-logs-category-${c.id || 'all'}`} onClick={() => { setCategory(c.id); setPage(1); }}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${on ? 'bg-sky-600 text-white border-sky-600 shadow-2xs' : 'bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-sky-400'}`}>
                <span>{c.label}</span>
                {c.count != null && <span className={`px-1.5 rounded-md text-[10px] font-mono ${on ? 'bg-white/20 text-white' : 'bg-slate-200/80 dark:bg-slate-700 text-slate-700 dark:text-slate-200'}`}>{c.count}</span>}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3">
          <div className="flex flex-col min-w-0 xl:col-span-2">
            <label className={LABEL}><Search className="w-3.5 h-3.5 text-sky-500 shrink-0" /><span>Tìm kiếm</span></label>
            <div className="relative flex items-center">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
              <input type="text" data-testid="org-logs-search-input" value={searchInput} onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Tìm theo tài khoản, họ tên, địa chỉ IP, thiết bị, tên tài nguyên..."
                className="w-full pl-9 pr-8 py-1.5 h-[38px] rounded-xl text-xs font-medium bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500" />
              {searchInput && (
                <button type="button" onClick={() => setSearchInput('')} aria-label="Xóa tìm kiếm" className="absolute right-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
          <div className="flex flex-col min-w-0">
            <label className={LABEL}><Users className="w-3.5 h-3.5 text-sky-500 shrink-0" /><span>Người dùng</span></label>
            <select value={userId} onChange={(e) => { setUserId(e.target.value); setPage(1); }} className={SELECT}>
              <option value="">Tất cả người dùng ({users.length})</option>
              {users.map((u) => {
                const v = u.user_id || u.username;
                return <option key={v} value={v}>{u.full_name && u.full_name !== u.username ? `${u.full_name} (@${u.username})` : u.username || u.full_name}</option>;
              })}
            </select>
          </div>
          <div className="flex flex-col min-w-0">
            <label className={LABEL}><Layers className="w-3.5 h-3.5 text-sky-500 shrink-0" /><span>Loại tài nguyên</span></label>
            <select data-testid="org-logs-resource-select" value={resource} onChange={(e) => { setResource(e.target.value); setPage(1); }} className={SELECT}>
              <option value="">Tất cả loại tài nguyên</option>
              {RESOURCE_OPTIONS.map((k) => {
                const rt = resourceTypes.find((r) => r.code === k);
                return <option key={k} value={k}>{resourceLabel(k)}{rt ? ` (${rt.count})` : ''}</option>;
              })}
            </select>
          </div>
          <div className="flex flex-col min-w-0">
            <label className={LABEL}><Activity className="w-3.5 h-3.5 text-sky-500 shrink-0" /><span>Trạng thái phiên</span></label>
            <select data-testid="org-logs-status-select" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className={SELECT}>
              <option value="">Tất cả trạng thái phiên</option>
              <option value="active">Đang trực tuyến</option>
              <option value="logged_out">Đã đăng xuất</option>
              <option value="failed_login">Đăng nhập thất bại</option>
            </select>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Kpi label="Tổng phiên làm việc" icon={Layers} iconClass="bg-sky-50 dark:bg-sky-950/60 border-sky-200 dark:border-sky-800/80 text-sky-600 dark:text-sky-400">
          <p className="text-2xl font-black tracking-tight text-slate-900 dark:text-slate-100 font-mono mt-1">{summary.total_sessions || 0}</p>
        </Kpi>
        <Kpi label="Phiên đang hoạt động" icon={CheckCircle2} iconClass="bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800/80 text-emerald-700 dark:text-emerald-400">
          <div className="flex items-baseline gap-2 mt-1">
            <p className="text-2xl font-black tracking-tight text-emerald-700 dark:text-emerald-400 font-mono">{summary.active_sessions || 0}</p>
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">• {summary.logged_out_sessions || 0} đã đăng xuất</span>
          </div>
        </Kpi>
        <Kpi label="Thao tác đã mã hóa & ký số" icon={ShieldCheck} iconClass="bg-amber-50 dark:bg-amber-950/60 border-amber-200 dark:border-amber-800/80 text-amber-600 dark:text-amber-400">
          <div className="flex items-baseline gap-2 mt-1">
            <p className="text-2xl font-black tracking-tight text-amber-600 dark:text-amber-400 font-mono">{summary.total_resource_actions || 0}</p>
            <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">• WORM / HMAC</span>
          </div>
        </Kpi>
        <Kpi label="Tài khoản & IP truy cập" icon={Users} iconClass="bg-indigo-50 dark:bg-indigo-950/60 border-indigo-200 dark:border-indigo-800/80 text-indigo-600 dark:text-indigo-400">
          <div className="flex items-baseline gap-2 mt-1">
            <p className="text-2xl font-black tracking-tight text-indigo-600 dark:text-indigo-400 font-mono">{summary.unique_users || 0}</p>
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">người dùng • {summary.unique_ips || 0} IP</span>
          </div>
        </Kpi>
      </div>

      {loading ? (
        <div className={`p-12 flex flex-col items-center justify-center gap-3 ${CARD}`}>
          <RefreshCw className="w-7 h-7 text-sky-500 animate-spin" />
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Đang tải nhật ký phiên làm việc...</p>
        </div>
      ) : view === 'sessions' ? (
        sessions.length === 0 ? (
          <div className={`p-12 text-center ${CARD}`}>
            <FileText className="w-10 h-10 text-slate-400 mx-auto mb-2 opacity-60" />
            <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">Chưa ghi nhận phiên làm việc nào phù hợp</p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {sessions.map((s) => (
              <SessionCard key={s.session_id} s={s} open={expanded.has(s.session_id)} onToggle={() => toggle(s.session_id)} onDetail={setDetail} />
            ))}
          </div>
        )
      ) : (
        <div className={`overflow-hidden ${CARD}`}>
          {events.length === 0 ? (
            <div className="p-12 text-center">
              <FileText className="w-10 h-10 text-slate-400 mx-auto mb-2 opacity-60" />
              <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">Chưa có thao tác nào phù hợp với bộ lọc</p>
            </div>
          ) : (
            <EventsTable events={events} onDetail={setDetail} />
          )}
        </div>
      )}

      {total > 0 && (
        <TablePagination page={page} pageSize={pageSize} total={total} onChange={setPage}
          onPageSize={(n) => { setPageSize(n); setPage(1); }} sizes={[10, 20, 50]}
          unit={view === 'sessions' ? 'phiên làm việc' : 'thao tác'} />
      )}

      {detail && <LogDetailModal ev={detail} onClose={closeDetail} />}
    </div>
  );
}
