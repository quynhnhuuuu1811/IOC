// /storage — Quản Lý Lưu Trữ: đồng nhất design system với Dashboard (thẻ rounded-2xl, KPI border-l-4,
// pill điều khiển thống nhất, biểu đồ trực quan, bảng phân trang & bộ lọc theo camera).
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity, AlertTriangle, Camera, CheckCircle2, ChevronLeft, ChevronRight, Clock, Cpu, Database,
  HardDrive, Pause, PieChart, Play, RefreshCw, Search, Server, ShieldAlert, TrendingUp, Video, X,
} from 'lucide-react';
import { api, unwrap, useApi } from '@/lib/api';
import { useSnackbar } from '@/components/ui/Snackbar';
import { AllocationDonut, Bandwidth24h, Forecast7d, fmtCapacity } from './StorageCharts';

const CARD = 'bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xs';
const TONE = {
  blue: ['border-l-blue-500', 'bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400', 'text-blue-600 dark:text-blue-400'],
  emerald: ['border-l-[#0f8540]', 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400', 'text-emerald-600 dark:text-emerald-400'],
  amber: ['border-l-amber-500', 'bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400', 'text-amber-600 dark:text-amber-400'],
  rose: ['border-l-rose-500', 'bg-rose-50 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400', 'text-rose-600 dark:text-rose-400'],
  purple: ['border-l-purple-500', 'bg-purple-50 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400', 'text-purple-600 dark:text-purple-400'],
};

const uptime = (s) => {
  if (!s || s <= 0) return '—';
  const d = Math.floor(s / 86400); const h = Math.floor((s % 86400) / 3600); const m = Math.floor((s % 3600) / 60);
  return d > 0 ? `${d}d ${h}h ${m}m` : h > 0 ? `${h}h ${m}m` : `${m}m`;
};

/** Khung section đồng nhất với CardShell của Dashboard. */
function SectionCard({ title, icon: Icon, iconClass = 'text-blue-600 dark:text-blue-400', badge, actions, className = '', children }) {
  return (
    <section className={`${CARD} p-3.5 sm:px-4 sm:py-3.5 flex flex-col ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 mb-3 border-b border-slate-100 dark:border-slate-800 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <Icon size={15} className={`shrink-0 ${iconClass}`} aria-hidden />
          <h2 className="m-0 text-xs font-bold text-slate-800 dark:text-slate-100 truncate">{title}</h2>
          {badge}
        </div>
        {actions && <div className="flex items-center gap-2 flex-wrap">{actions}</div>}
      </div>
      {children}
    </section>
  );
}

/** Thẻ KPI border-l-4 đồng nhất với Kpi trên ExamDashboard. */
function KpiCard({ tone, icon: Icon, label, value, unit, pulse, bar, meta }) {
  const [border, box] = TONE[tone] || TONE.blue;
  return (
    <div className={`flex flex-col justify-between gap-2.5 p-3.5 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 border-l-4 ${border} rounded-2xl shadow-xs transition-all duration-200 hover:shadow-md hover:-translate-y-0.5`}>
      <div className="flex items-center gap-3 min-w-0">
        <div className={`w-10 h-10 flex items-center justify-center rounded-[0.75rem] shrink-0 ${box}`}>
          <Icon size={18} aria-hidden />
        </div>
        <div className="flex flex-col min-w-0 flex-1">
          <div className="flex items-baseline gap-1.5 min-w-0">
            {pulse && <span className="w-2 h-2 rounded-full bg-[#0f8540] animate-pulse shrink-0 self-center" aria-hidden />}
            <span className="text-xl font-bold text-slate-900 dark:text-white tracking-tight font-mono tabular-nums leading-none truncate">{value}</span>
            {unit && <span className="text-xs font-semibold text-slate-400 dark:text-slate-500 font-mono tabular-nums shrink-0">{unit}</span>}
          </div>
          <span className="text-xs text-slate-600 dark:text-slate-300 font-semibold mt-1 truncate">{label}</span>
        </div>
      </div>

      {bar && (
        <div className="h-2 bg-slate-100 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700 rounded-full overflow-hidden p-0.5">
          <div className={`h-full rounded-full transition-all duration-500 ease-out ${bar.cls}`} style={{ width: `${Math.min(100, Math.max(bar.pct > 0 ? 2 : 0, bar.pct))}%` }} />
        </div>
      )}

      {meta && (
        <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-100 dark:border-slate-800/80">
          <span className="truncate">{meta[0]}</span>
          <span className="font-mono tabular-nums font-bold text-slate-700 dark:text-slate-200 shrink-0">{meta[1]}</span>
        </div>
      )}
    </div>
  );
}

export default function StoragePage() {
  const navigate = useNavigate();
  const [toast, snackbar] = useSnackbar();
  const statsQ = useApi('/storage/stats');
  const recQ = useApi('/storage/recordings-breakdown');
  const sysQ = useApi('/storage/system-breakdown');
  const bwQ = useApi('/storage/bandwidth-by-hour');
  const fcQ = useApi('/storage/forecast-7-days');
  const [refreshing, setRefreshing] = useState(false);
  const [toggling, setToggling] = useState(false);
  const [paused, setPaused] = useState(false);
  const [recOverride, setRecOverride] = useState(null);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const statsRaw = unwrap(statsQ.data);
  const rec = unwrap(recQ.data);
  const sys = unwrap(sysQ.data);
  const bw = unwrap(bwQ.data);
  const fc = unwrap(fcQ.data);
  const c = statsRaw && typeof statsRaw === 'object' ? statsRaw : null;

  const allCams = useMemo(() => rec?.cameras || [], [rec]);
  const onlineCount = useMemo(() => allCams.filter((i) => i.camera_status === 'ONLINE').length, [allCams]);
  const offlineCount = allCams.length - onlineCount;

  const cams = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allCams.filter((i) => {
      const okQ = q === '' || `${i.camera_code || ''} ${i.camera_name || ''} ${i.area_name || ''}`.toLowerCase().includes(q);
      const okF = filter === 'all' || (filter === 'online' && i.camera_status === 'ONLINE') || (filter === 'offline' && i.camera_status !== 'ONLINE');
      return okQ && okF;
    });
  }, [allCams, search, filter]);

  useEffect(() => { setPage(1); }, [search, filter, pageSize]);

  const totalPages = Math.max(1, Math.ceil(cams.length / pageSize));
  const pagedCams = useMemo(() => cams.slice((page - 1) * pageSize, page * pageSize), [cams, page, pageSize]);
  const totalBytes = useMemo(() => allCams.reduce((a, i) => a + (i.total_bytes || 0), 0), [allCams]);

  const refresh = async () => {
    setRefreshing(true);
    await Promise.allSettled([statsQ.refetch(), recQ.refetch(), sysQ.refetch(), bwQ.refetch(), fcQ.refetch()]);
    setRefreshing(false);
    toast('Đã cập nhật dữ liệu lưu trữ mới nhất', 'success');
  };

  const isRecord = recOverride ?? !!c?.recording_service?.is_record;
  const toggleRecording = async () => {
    const next = !isRecord;
    try {
      setToggling(true);
      const r = await api.put('/storage/recording-config', { is_record: next });
      if (r && r.success === false) throw new Error(r.error || 'Update failed');
      setRecOverride(next);
      toast(next ? 'Đã bật chế độ ghi hình camera hệ thống' : 'Đã tạm dừng chế độ ghi hình camera', 'success');
    } catch {
      toast('Không thể thay đổi cấu hình ghi hình', 'error');
    } finally { setToggling(false); }
  };

  if (statsQ.isLoading) {
    return (
      <div className={`${CARD} p-8 w-full flex-1 flex flex-col items-center justify-center py-24 text-slate-500 dark:text-slate-400 gap-3 min-h-[450px]`}>
        <RefreshCw className="animate-spin text-blue-600 dark:text-blue-400" size={36} />
        <p className="text-sm font-medium m-0">Đang tải thông tin lưu trữ...</p>
      </div>
    );
  }
  if (!c) {
    return (
      <div className={`${CARD} p-8 w-full flex-1 flex flex-col items-center justify-center py-20 text-slate-500 dark:text-slate-400 gap-3 min-h-[400px]`}>
        {snackbar}
        <AlertTriangle size={40} className="text-rose-500" />
        <h3 className="text-base font-bold text-slate-900 dark:text-white m-0">Không thể tải dữ liệu lưu trữ</h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 m-0">Vui lòng kiểm tra kết nối hoặc tải lại trang.</p>
        <button type="button" onClick={refresh} className="inline-flex items-center gap-2 h-9 px-4 rounded-[0.75rem] bg-[#0284c7] hover:bg-[#0369a1] text-white text-xs font-semibold cursor-pointer shadow-xs transition-colors">
          <RefreshCw size={14} /><span>Thử lại</span>
        </button>
      </div>
    );
  }

  const disk = c.primary_disk || c.disk_usage || {};
  const disks = Array.isArray(c.disks) ? c.disks.filter((s) => s && (s.device || s.mount_point || s.mount)) : [];
  const blocks = Array.isArray(c.block_devices) ? c.block_devices : Array.isArray(c.system_metrics?.block_devices) ? c.system_metrics.block_devices : [];
  const sm = c.system_metrics || {};
  const cpu = sm.cpu || {};
  const ram = sm.ram || {};
  const host = sm.host || {};
  const pct = Number(disk.percent ?? 0);
  const full = pct >= 90;
  const warn = pct >= 80 && pct < 90;
  const diskLine = disk.device
    ? `${disk.device}${disk.mount_point ? ` · ${disk.mount_point}` : ''}${disk.fstype ? ` (${disk.fstype})` : ''}`
    : disk.mount_point ? `${disk.mount_point}${disk.fstype ? ` (${disk.fstype})` : ''}` : 'Phân vùng lưu trữ NVR';
  const recSizeGb = c.recordings?.size_gb ?? rec?.total_stats?.total_size_gb ?? 0;
  const recClips = c.recordings?.segment_count || rec?.total_stats?.total_segments || 0;
  const recCamCount = c.recordings?.camera_count || rec?.total_stats?.camera_count || 0;
  const dailyBw = c.recommendations?.daily_bandwidth_gb ?? fc?.daily_bandwidth_gb ?? 0;

  return (
    <div className="flex w-full min-w-0 flex-auto flex-col gap-3 text-slate-900 dark:text-slate-100 box-border pb-4 font-sans">
      {snackbar}

      {/* Thanh tiêu đề & điều khiển đồng nhất với header ExamDashboard */}
      <header className={`${CARD} p-3 sm:px-4 flex flex-wrap items-center justify-between gap-3`}>
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-[0.75rem] bg-blue-50 dark:bg-blue-950/60 border border-blue-200/70 dark:border-blue-800/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
            <Server size={19} aria-hidden />
          </div>
          <div className="min-w-0">
            <h1 className="text-base font-bold text-slate-900 dark:text-white m-0 leading-tight truncate">Quản lý Lưu trữ NVR</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 m-0 mt-0.5 truncate font-mono tabular-nums">
              {diskLine}{host.hostname ? ` · ${host.hostname}` : ''}{host.uptime_seconds ? ` · Uptime ${uptime(host.uptime_seconds)}` : ''}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Thông số máy chủ */}
          <div className="inline-flex items-center gap-2 h-10 px-3 rounded-[0.75rem] border border-slate-200/90 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/85 text-xs font-semibold text-slate-700 dark:text-slate-200 shadow-2xs font-mono tabular-nums">
            <Cpu size={14} className="text-blue-600 dark:text-blue-400 shrink-0" aria-hidden />
            <span>CPU {cpu.percent ?? 0}%</span>
            <span className="w-px h-4 bg-slate-200 dark:bg-slate-700" aria-hidden />
            <span>RAM {ram.percent ?? 0}%{ram.total_gb ? ` (${ram.used_gb ?? 0}/${ram.total_gb} GB)` : ''}</span>
          </div>

          {/* Trạng thái dung lượng ổ đĩa */}
          <span className={`inline-flex items-center gap-1.5 h-10 px-3 rounded-[0.75rem] border text-xs font-bold shadow-2xs ${
            full
              ? 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border-rose-200/80 dark:border-rose-800/70'
              : warn
                ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-200/80 dark:border-amber-800/70'
                : 'bg-emerald-50 dark:bg-emerald-950/50 text-[#0c7237] dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-800/70'
          }`}>
            {full ? <ShieldAlert size={14} className="animate-pulse shrink-0" /> : warn ? <AlertTriangle size={14} className="shrink-0" /> : <CheckCircle2 size={14} className="shrink-0" />}
            <span className="font-mono tabular-nums">{pct}%</span>
            <span>{full ? 'Sắp đầy' : warn ? 'Cảnh báo' : 'Ổn định'}</span>
          </span>

          {/* Công tắc ghi hình NVR đồng nhất với công tắc Hệ thống AI trên ExamDashboard */}
          <button
            type="button"
            role="switch"
            aria-checked={isRecord}
            disabled={toggling}
            onClick={toggleRecording}
            className={`inline-flex items-center gap-2.5 h-10 px-3 rounded-[0.75rem] border text-xs font-semibold transition-all cursor-pointer shadow-2xs shrink-0 ${
              isRecord
                ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800 text-[#0c7237] dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-950/70'
                : 'bg-slate-50 dark:bg-slate-800/80 border-slate-200/90 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600'
            } ${toggling ? 'opacity-60 cursor-wait' : ''}`}
          >
            <Video size={14} className={isRecord ? 'text-[#0f8540] dark:text-emerald-400' : 'text-slate-400'} aria-hidden />
            <span>{isRecord ? 'Đang ghi hình' : 'Tạm dừng ghi'}</span>
            <span className={`relative inline-flex h-5 w-9 items-center rounded-full p-0.5 transition-colors ${isRecord ? 'bg-[#0f8540]' : 'bg-slate-300 dark:bg-slate-600'}`}>
              <span className={`block h-4 w-4 rounded-full bg-white shadow-xs transition-transform ${isRecord ? 'translate-x-4' : 'translate-x-0'}`} />
            </span>
          </button>

          {/* Chế độ đồng bộ Realtime */}
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            title={paused ? 'Tiếp tục đồng bộ realtime' : 'Tạm dừng đồng bộ realtime'}
            className={`inline-flex items-center gap-1.5 h-10 px-3 rounded-[0.75rem] border text-xs font-semibold transition-colors cursor-pointer shadow-2xs shrink-0 ${
              paused
                ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300'
                : 'bg-slate-50 dark:bg-slate-800 border-slate-200/90 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-blue-300 hover:text-blue-600 dark:hover:text-blue-400'
            }`}
          >
            {paused ? <Play size={13} aria-hidden /> : <Pause size={13} aria-hidden />}
            <span>{paused ? 'Đã dừng (1s)' : 'Realtime 1s'}</span>
          </button>

          {/* Nút làm mới vuông đồng nhất ExamDashboard */}
          <button
            type="button"
            onClick={refresh}
            disabled={refreshing}
            title="Làm mới dữ liệu lưu trữ"
            aria-label="Làm mới dữ liệu lưu trữ"
            className="inline-flex items-center justify-center h-10 w-10 rounded-[0.75rem] bg-slate-50 dark:bg-slate-800 border border-slate-200/90 dark:border-slate-700/80 text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 hover:border-blue-300 dark:hover:border-blue-500 hover:bg-white dark:hover:bg-slate-800 active:scale-95 transition-all cursor-pointer shadow-2xs shrink-0"
          >
            <RefreshCw size={15} className={refreshing ? 'animate-spin text-blue-600 dark:text-blue-400' : ''} aria-hidden />
          </button>
        </div>
      </header>

      {/* 4 thẻ KPI đồng nhất ExamDashboard */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <KpiCard
          tone={full ? 'rose' : warn ? 'amber' : 'blue'}
          icon={HardDrive}
          label="Ổ đĩa máy chủ NVR"
          value={disk.used_human || fmtCapacity(disk.used_gb)}
          unit={`/ ${disk.size_human || fmtCapacity(disk.total_gb)}`}
          bar={{ pct, cls: full ? 'bg-rose-500' : warn ? 'bg-amber-500' : 'bg-[#0284c7]' }}
          meta={[`Đã dùng ${pct}%`, `Trống ${disk.avail_human || fmtCapacity(disk.free_gb)}`]}
        />
        <KpiCard
          tone="emerald"
          icon={Video}
          label="Video ghi hình"
          value={fmtCapacity(recSizeGb)}
          meta={[`${recClips.toLocaleString('vi-VN')} đoạn video`, `${recCamCount} camera`]}
        />
        <KpiCard
          tone="amber"
          icon={Database}
          label="Cơ sở dữ liệu VMS"
          value={c.database?.size_pretty || `${c.database?.size_mb ?? 0} MB`}
          meta={['vms_db', `${c.database?.active_connections ?? 0}/${c.database?.total_connections ?? 0} kết nối`]}
        />
        <KpiCard
          tone="purple"
          icon={Activity}
          label="Dịch vụ ghi hình NVR"
          value={isRecord ? 'Đang hoạt động' : 'Tạm dừng'}
          pulse={isRecord}
          meta={[`Lưu lượng ${dailyBw} GB/ngày`, c.polled_at ? new Date(c.polled_at).toLocaleTimeString('vi-VN') : 'Realtime 1s']}
        />
      </div>

      {/* 3 Biểu đồ trực quan */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        <SectionCard
          title="Phân bổ dung lượng ổ đĩa"
          icon={PieChart}
          iconClass="text-blue-600 dark:text-blue-400"
          actions={
            <span className="text-[11px] font-mono tabular-nums font-bold px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200/70 dark:border-blue-800/60">
              {disk.size_human || fmtCapacity(disk.total_gb)}
            </span>
          }
        >
          <div className="flex-1 flex items-center justify-center"><AllocationDonut data={sys} /></div>
        </SectionCard>

        <SectionCard
          title="Lưu lượng ghi hình 24 giờ"
          icon={Clock}
          iconClass="text-emerald-600 dark:text-emerald-400"
          actions={
            <span className="text-[11px] font-mono tabular-nums font-bold px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-[#0c7237] dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/60">
              ~{dailyBw} GB/ngày
            </span>
          }
        >
          <div className="flex-1 min-h-[240px] flex items-center"><Bandwidth24h data={bw} /></div>
        </SectionCard>

        <SectionCard
          title="Dự báo dung lượng 7 ngày tới"
          icon={TrendingUp}
          iconClass="text-amber-600 dark:text-amber-400"
          actions={
            <span className="text-[11px] font-mono tabular-nums font-bold px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200/70 dark:border-amber-800/60">
              +7 ngày
            </span>
          }
        >
          <div className="flex-1 min-h-[240px] flex items-center"><Forecast7d data={fc} /></div>
        </SectionCard>
      </div>

      {/* Ổ đĩa đang gắn kết & Thiết bị khối vật lý */}
      <SectionCard
        title="Ổ đĩa đang gắn kết trên máy chủ"
        icon={HardDrive}
        iconClass="text-blue-600 dark:text-blue-400"
        badge={
          <span className="text-[11px] font-mono tabular-nums font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700">
            {disks.length} phân vùng
          </span>
        }
        actions={blocks.length > 0 && (
          <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">{blocks.length} ổ đĩa vật lý</span>
        )}
      >
        <div data-testid="mounted-disks-section" className="flex flex-col gap-3">
          {disks.length === 0 ? (
            <div className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">Không phát hiện phân vùng ổ đĩa đang gắn kết trên máy chủ.</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
              {disks.map((s, i) => {
                const n = Number(s.percent ?? s.usage_percent ?? 0);
                const r = n >= 90; const w = n >= 80 && n < 90;
                return (
                  <div key={`${s.device || 'disk'}-${s.mount_point || s.mount || i}`} className="p-3 rounded-[0.75rem] border border-slate-200/80 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-800/50 flex flex-col gap-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-xs font-mono font-bold text-slate-900 dark:text-white truncate">{s.device || '—'}</span>
                          {s.fstype && <span className="px-1.5 py-0.5 text-[10px] font-mono font-semibold rounded-md bg-slate-200/80 dark:bg-slate-700 text-slate-600 dark:text-slate-300">{s.fstype}</span>}
                          {s.is_nvr_storage && <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-md bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200/70 dark:border-blue-800/60">NVR</span>}
                        </div>
                        <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate mt-0.5">{s.mount_point || s.mount || '—'}</div>
                      </div>
                      <span className={`text-xs font-mono tabular-nums font-bold shrink-0 ${r ? 'text-rose-600 dark:text-rose-400' : w ? 'text-amber-600 dark:text-amber-400' : 'text-[#0284c7] dark:text-sky-400'}`}>{n}%</span>
                    </div>
                    <div className="h-2 bg-slate-100 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700 rounded-full overflow-hidden p-0.5">
                      <div className={`h-full rounded-full transition-all duration-500 ${r ? 'bg-rose-500' : w ? 'bg-amber-500' : 'bg-[#0284c7]'}`} style={{ width: `${Math.min(100, Math.max(n > 0 ? 2 : 0, n))}%` }} />
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-300 font-mono tabular-nums">
                      <span>{s.used_human || fmtCapacity(s.used_gb)} / {s.size_human || fmtCapacity(s.total_gb)}</span>
                      <span className="text-slate-500 dark:text-slate-400">Trống {s.avail_human || fmtCapacity(s.free_gb)}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {blocks.length > 0 && (
            <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mr-1">Thiết bị khối vật lý:</span>
              {blocks.map((s, i) => {
                const size = s.size_human || s.size || (s.size_gb ? fmtCapacity(s.size_gb) : '');
                const parts = Array.isArray(s.partitions) ? s.partitions.map((p) => p?.mount || p?.mountpoint).filter(Boolean) : [];
                const mount = s.mountpoint || s.mount || parts.join(', ');
                return (
                  <div key={s.name || i} className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-800/70 text-[11px] font-mono text-slate-700 dark:text-slate-200 shadow-2xs">
                    <HardDrive size={12} className="text-slate-400 shrink-0" aria-hidden />
                    <span className="font-bold text-slate-800 dark:text-white">{s.device || `/dev/${s.name}`}</span>
                    {size && <span className="text-[#0284c7] dark:text-sky-400 font-semibold">{size}</span>}
                    {s.type && <span className="text-slate-400">({s.type})</span>}
                    {s.model && s.model !== 'Unknown' && <span className="text-slate-500 dark:text-slate-400">{s.model}</span>}
                    {mount && <span className="text-[#0f8540] dark:text-emerald-400 font-semibold">→ {mount}</span>}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </SectionCard>

      {/* Bảng chi tiết dung lượng theo camera (có tìm kiếm, lọc trạng thái & phân trang) */}
      <SectionCard
        title="Chi tiết dung lượng theo camera"
        icon={Camera}
        iconClass="text-blue-600 dark:text-blue-400"
        badge={
          <span className="text-[11px] font-mono tabular-nums font-bold px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200/70 dark:border-blue-800/60">
            {cams.length}/{allCams.length} camera
          </span>
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-56 sm:w-64">
              <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm camera, mã hoặc trung tâm..."
                className="w-full h-9 pl-9 pr-8 rounded-[0.75rem] border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-800/90 text-xs font-medium text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:bg-white dark:focus:bg-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-colors"
              />
              {search && (
                <button type="button" onClick={() => setSearch('')} aria-label="Xóa tìm kiếm" className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer">
                  <X size={13} />
                </button>
              )}
            </div>
            <div role="tablist" aria-label="Lọc trạng thái camera" className="inline-flex items-center gap-1 p-1 rounded-[0.75rem] bg-slate-100/90 dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700/80">
              {[
                ['all', 'Tất cả', allCams.length, null],
                ['online', 'Trực tuyến', onlineCount, 'bg-[#0f8540]'],
                ['offline', 'Ngoại tuyến', offlineCount, 'bg-slate-400'],
              ].map(([id, label, count, dot]) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={filter === id}
                  onClick={() => setFilter(id)}
                  className={`inline-flex items-center gap-1.5 h-7 px-2.5 rounded-lg text-xs transition-all cursor-pointer whitespace-nowrap ${
                    filter === id
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-bold shadow-2xs border border-slate-200/80 dark:border-slate-700'
                      : 'text-slate-600 dark:text-slate-300 font-medium hover:text-slate-900 dark:hover:text-white border border-transparent'
                  }`}
                >
                  {dot && <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dot}`} aria-hidden />}
                  <span>{label}</span>
                  <span className="font-mono tabular-nums text-[11px] text-slate-400 dark:text-slate-500">({count})</span>
                </button>
              ))}
            </div>
          </div>
        }
      >
        <div className="overflow-x-auto -mx-3.5 sm:-mx-4">
          <table className="w-full text-left border-collapse">
            <thead className="bg-slate-50/90 dark:bg-slate-800/80 border-b border-slate-200/80 dark:border-slate-700/80">
              <tr>
                <th className="w-12 text-center">STT</th>
                <th className="min-w-[220px]">Camera</th>
                <th className="text-center">Trạng thái</th>
                <th className="text-right">Số đoạn</th>
                <th className="text-right">Thời lượng</th>
                <th className="text-right">Dung lượng</th>
                <th className="min-w-[160px]">Tỷ lệ chiếm dụng</th>
                <th>Bản ghi gần nhất</th>
                <th className="w-20 text-center">Phát lại</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs">
              {pagedCams.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-14 px-6 text-center text-xs text-slate-500 dark:text-slate-400">
                    Không tìm thấy camera nào phù hợp với điều kiện lọc.
                  </td>
                </tr>
              ) : pagedCams.map((s, i) => {
                const on = s.camera_status === 'ONLINE';
                const gb = Number(s.size_gb ?? s.total_size_gb ?? 0);
                const hrs = s.total_duration_hours ?? s.duration_hours ?? 0;
                const ratio = totalBytes > 0 ? Number(((s.total_bytes / totalBytes) * 100).toFixed(1)) : 0;
                return (
                  <tr key={s.camera_code || i} className="hover:bg-blue-50/50 dark:hover:bg-blue-950/20 transition-colors">
                    <td className="py-3 px-4 text-center font-mono tabular-nums text-slate-400 dark:text-slate-500">{(page - 1) * pageSize + i + 1}</td>
                    <td className="py-3 px-4">
                      <div className="flex flex-col min-w-0">
                        <span className="font-semibold text-slate-800 dark:text-slate-100 truncate">{s.camera_name || s.camera_code}</span>
                        <span className="text-[11px] font-mono text-slate-400 dark:text-slate-500 truncate">
                          {s.camera_code}{s.area_name ? ` · ${s.area_name}` : ''}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[11px] font-semibold whitespace-nowrap ${
                        on
                          ? 'bg-emerald-50 dark:bg-emerald-950/50 text-[#0c7237] dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-800/70'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200/90 dark:border-slate-700'
                      }`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${on ? 'bg-[#0f8540]' : 'bg-slate-400'}`} aria-hidden />
                        {on ? 'Trực tuyến' : 'Ngoại tuyến'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-700 dark:text-slate-200">{s.segment_count || 0}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">{hrs} h</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-[#0284c7] dark:text-sky-400">{gb.toFixed(1)} GB</td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-2 bg-slate-100 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700 rounded-full overflow-hidden p-0.5">
                          <div className="h-full bg-[#0284c7] rounded-full transition-all" style={{ width: `${Math.min(100, Math.max(ratio > 0 ? 4 : 0, ratio * 3))}%` }} />
                        </div>
                        <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 w-10 text-right">{ratio}%</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {s.last_record ? new Date(s.last_record).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' }) : '—'}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <button
                        type="button"
                        onClick={() => navigate(`/playback?camera=${s.camera_code}`)}
                        title="Xem lại video (Playback)"
                        aria-label="Xem lại video"
                        className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-slate-200/80 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-600 dark:hover:bg-blue-950/40 dark:hover:text-blue-400 transition-colors cursor-pointer"
                      >
                        <Play size={13} aria-hidden />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Phân trang gọn gàng */}
        {cams.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 mt-1 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
            <div className="flex items-center gap-2.5">
              <span>
                Hiển thị <strong className="font-mono tabular-nums text-slate-800 dark:text-slate-100">{(page - 1) * pageSize + 1}–{Math.min(page * pageSize, cams.length)}</strong> / <strong className="font-mono tabular-nums text-slate-800 dark:text-slate-100">{cams.length}</strong> camera
              </span>
              <select
                value={pageSize}
                onChange={(e) => setPageSize(Number(e.target.value))}
                aria-label="Số dòng mỗi trang"
                className="h-8 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer outline-none focus:border-blue-500"
              >
                {[10, 20, 50].map((n) => <option key={n} value={n}>{n} / trang</option>)}
              </select>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                aria-label="Trang trước"
                className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
              >
                <ChevronLeft size={14} />
              </button>
              <span className="px-2 font-mono tabular-nums font-semibold text-slate-700 dark:text-slate-200">
                {page} / {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                aria-label="Trang sau"
                className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
              >
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </SectionCard>
    </div>
  );
}
