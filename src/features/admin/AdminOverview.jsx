// /admin/overview — Tổng quan hệ thống (chunk gốc: AdminOverview).
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApi, listOf } from '@/lib/api';
import { objOf } from './components/AdminKit';
import { HostBar, KpiCards, EndpointsCard, StorageCard, RecentLogsCard } from './components/OverviewParts';
import { LicenseCard, licenseStats } from './components/OverviewLicense';
import { TrafficCard, StatusCard } from './components/OverviewTraffic';

export default function AdminOverview() {
  const navigate = useNavigate();
  const [paused, setPaused] = useState(false);
  const [mode, setMode] = useState('daily'); // 'daily' | 'realtime'
  const [days, setDays] = useState(7);
  const [logSearch, setLogSearch] = useState('');
  const [logFilter, setLogFilter] = useState('all');

  const interval = paused ? false : 5000;
  const sysQ = useApi('/traffic/system-metrics', undefined, { refetchInterval: interval });
  const sumQ = useApi('/traffic/summary', undefined, { refetchInterval: interval });
  const dailyQ = useApi('/traffic/daily', { days: 30 }, { refetchInterval: paused ? false : 30000 });
  const tsQ = useApi('/traffic/timeseries', { minutes: 60 }, { enabled: mode === 'realtime', refetchInterval: interval });
  const epQ = useApi('/traffic/endpoints', { limit: 6 }, { refetchInterval: paused ? false : 15000 });
  const recQ = useApi('/traffic/recent', { page: 1, page_size: 20 }, { refetchInterval: paused || logSearch || logFilter !== 'all' ? false : interval });
  const licQ = useApi('/admin/licenses', { status: 'ACTIVE', limit: 200, offset: 0 });

  const sys = objOf(sysQ.data);
  const sum = objOf(sumQ.data);
  const host = {
    hostname: sys.hostname || sys.host?.hostname || 'aioc-server',
    os: sys.os || sys.host?.os || 'Linux x86_64',
    host_uptime_sec: sys.host_uptime_sec ?? sys.uptime_sec ?? sys.host?.uptime_sec ?? 0,
  };
  const cpu = {
    cpu_percent: Number(sys.cpu?.cpu_percent ?? sys.cpu_percent ?? 0),
    cpu_count: Number(sys.cpu?.cpu_count ?? sys.cpu_count ?? 8),
    load_avg: sys.cpu?.load_avg ?? sys.load_avg ?? [0, 0, 0],
  };
  const ram = {
    percent: Number(sys.memory?.percent ?? sys.ram?.percent ?? 0),
    used_gb: Number(sys.memory?.used_gb ?? sys.ram?.used_gb ?? 0),
    total_gb: Number(sys.memory?.total_gb ?? sys.ram?.total_gb ?? 0),
    free_gb: Number(sys.memory?.free_gb ?? sys.ram?.free_gb ?? 0),
  };
  const disk = {
    percent: Number(sys.disk?.percent ?? 0),
    used_gb: Number(sys.disk?.used_gb ?? 0),
    total_gb: Number(sys.disk?.total_gb ?? 0),
  };
  const recordings = {
    total_gb: Number(sys.recordings?.total_gb ?? 0),
    segment_count: Number(sys.recordings?.segment_count ?? 0),
    camera_count: Number(sys.recordings?.camera_count ?? 0),
  };
  const database = {
    size_pretty: sys.database?.size_pretty || '0 MB',
    active_connections: Number(sys.database?.active_connections ?? 0),
    total_connections: Number(sys.database?.total_connections ?? 0),
  };

  const dailyRows = useMemo(() => {
    const arr = listOf(dailyQ.data);
    return arr.slice(-days).map((d) => ({
      ...d,
      label: d.label || (d.date ? String(d.date).slice(5) : ''),
      status_2xx: Number(d.status_2xx ?? d['2xx'] ?? 0),
      status_4xx: Number(d.status_4xx ?? d['4xx'] ?? 0),
      status_5xx: Number(d.status_5xx ?? d['5xx'] ?? 0),
      avg_duration_ms: Number(d.avg_duration_ms ?? 0),
      requests: Number(d.requests ?? d.total ?? 0),
    }));
  }, [dailyQ.data, days]);

  const realtimeRows = useMemo(() => listOf(tsQ.data).map((d) => ({
    ...d,
    label: d.label || d.minute || d.time || '',
    status_2xx: Number(d.status_2xx ?? d['2xx'] ?? 0),
    status_4xx: Number(d.status_4xx ?? d['4xx'] ?? 0),
    status_5xx: Number(d.status_5xx ?? d['5xx'] ?? 0),
    avg_duration_ms: Number(d.avg_duration_ms ?? 0),
    requests: Number(d.requests ?? d.total ?? 0),
  })), [tsQ.data]);

  const chartData = mode === 'daily' ? dailyRows : realtimeRows;
  const totals = useMemo(() => chartData.reduce((a, r) => ({
    s2xx: a.s2xx + r.status_2xx, s4xx: a.s4xx + r.status_4xx, s5xx: a.s5xx + r.status_5xx,
  }), { s2xx: 0, s4xx: 0, s5xx: 0 }), [chartData]);

  const lic = useMemo(() => licenseStats(licQ.data), [licQ.data]);
  const logs = useMemo(() => {
    const t = logSearch.trim().toLowerCase();
    return listOf(recQ.data).filter((n) => {
      if (logFilter === 'error' && Number(n.status) < 400) return false;
      if (t && !`${n.path || ''} ${n.client_ip || ''} ${n.user_label || ''} ${n.method || ''}`.toLowerCase().includes(t)) return false;
      return true;
    });
  }, [recQ.data, logSearch, logFilter]);

  const refreshAll = () => {
    sysQ.refetch(); sumQ.refetch(); dailyQ.refetch(); epQ.refetch(); recQ.refetch(); licQ.refetch();
    if (mode === 'realtime') tsQ.refetch();
  };

  const anyLoading = sysQ.isFetching || sumQ.isFetching || dailyQ.isFetching;
  const partialError = !!(sysQ.error || sumQ.error);

  return (
    <div className="grid w-full grid-cols-12 gap-4 font-sans text-slate-800 dark:text-slate-100">
      <HostBar host={host} loading={anyLoading} paused={paused} partialError={partialError} onTogglePause={() => setPaused((p) => !p)} onRefresh={refreshAll} />

      <KpiCards
        cpu={cpu}
        ram={ram}
        disk={disk}
        recordings={recordings}
        database={database}
        todayRequests={sum.today_requests ?? sum.total_requests ?? totals.s2xx + totals.s4xx + totals.s5xx}
        todaySuccessRate={sum.today_success_rate ?? sum.success_rate ?? null}
        todayAvgLatency={Math.round(Number(sum.today_avg_latency_ms ?? sum.avg_duration_ms ?? 0))}
      />

      <LicenseCard
        s={lic}
        loading={licQ.isLoading}
        error={licQ.error}
        hasData={!!licQ.data}
        onNavigate={(st) => navigate(st ? `/admin/licenses?status=${st}` : '/admin/licenses')}
        onRetry={() => licQ.refetch()}
      />

      <TrafficCard
        mode={mode}
        days={days}
        data={chartData}
        loading={mode === 'daily' ? dailyQ.isLoading : tsQ.isLoading}
        error={mode === 'daily' ? dailyQ.error : tsQ.error}
        onDaily={(d) => { setMode('daily'); setDays(d); }}
        onRealtime={() => setMode('realtime')}
        onRetry={() => (mode === 'daily' ? dailyQ.refetch() : tsQ.refetch())}
      />

      <StatusCard
        mode={mode}
        days={days}
        totals={totals}
        rpm5m={Number(sum.rpm_5m ?? sum.requests_per_min ?? 0)}
        p95={Math.round(Number(sum.p95_5m_ms ?? sum.p95_duration_ms ?? 0))}
        loading={mode === 'daily' ? dailyQ.isLoading : tsQ.isLoading}
        error={mode === 'daily' ? dailyQ.error : tsQ.error}
      />

      <EndpointsCard items={listOf(epQ.data)} loading={epQ.isLoading} />

      <StorageCard
        disks={sys.disks ?? sys.partitions ?? []}
        blockDevices={sys.block_devices ?? []}
        database={database}
        recordings={recordings}
        loading={sysQ.isLoading}
        hasData={!!sysQ.data}
        onNavigate={() => navigate('/admin/devices')}
      />

      <RecentLogsCard
        logs={logs}
        loading={recQ.isLoading}
        error={recQ.error}
        filter={logFilter}
        search={logSearch}
        frozen={!!(logSearch || logFilter !== 'all')}
        onSearch={setLogSearch}
        onFilter={setLogFilter}
        onNavigate={() => navigate('/admin/system-logs')}
      />
    </div>
  );
}
