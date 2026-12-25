// Thành phần con của màn Tổng quan hệ thống (/admin/overview): thanh host, thẻ KPI, endpoint, lưu trữ, nhật ký.
import clsx from 'clsx';
import { Server, Clock, Pause, Activity, RefreshCw, AlertTriangle, Cpu, HardDrive, Zap, ArrowUpRight, Database, Search, AlertCircle, Loader2 } from 'lucide-react';

export const CARD = 'rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-[#0f172a]';
export const SUBBOX = 'rounded-xl border border-slate-100 bg-slate-50 dark:border-slate-800 dark:bg-slate-900/60';
export const INNER = 'rounded-lg border border-slate-200/80 bg-white dark:border-slate-700 dark:bg-slate-900';
export const H2 = 'm-0 flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white';
export const HEAD = 'flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800';
export const SEG = 'flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs dark:border-slate-700 dark:bg-slate-800';
export const segBtn = (on, onCls = 'text-sky-700 dark:text-sky-400') => clsx('cursor-pointer rounded-md px-2.5 py-1 font-semibold transition-all', on ? `bg-white shadow-sm dark:bg-slate-900 ${onCls}` : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white');
export const LINK = 'flex shrink-0 cursor-pointer items-center gap-1 text-xs font-semibold text-sky-700 dark:text-sky-400 hover:text-brand-hover';

export function uptime(sec) {
  const t = Number(sec) || 0; const d = Math.floor(t / 86400); const h = Math.floor((t % 86400) / 3600); const m = Math.floor((t % 3600) / 60);
  return d > 0 ? `${d}d ${h}h ${m}m` : h > 0 ? `${h}h ${m}m` : `${m}m`;
}
export function compact(v) {
  const n = Number(v);
  if (!Number.isFinite(n) || n === 0) return '0';
  for (const [th, sfx] of [[1e12, 'T'], [1e9, 'B'], [1e6, 'M'], [1e3, 'K']]) if (Math.abs(n) >= th) return `${Number((n / th).toFixed(n / th >= 100 ? 0 : n / th >= 10 ? 1 : 2))}${sfx}`;
  return Number.isInteger(n) ? String(n) : String(Number(n.toFixed(1)));
}
const methodTone = (m) => ({ GET: 'border-blue-200 bg-blue-50 text-blue-700', POST: 'border-emerald-200 bg-emerald-50 text-emerald-700', PUT: 'border-amber-200 bg-amber-50 text-amber-700', PATCH: 'border-amber-200 bg-amber-50 text-amber-700', DELETE: 'border-rose-200 bg-rose-50 text-rose-700' }[String(m || '').toUpperCase()] ?? 'border-slate-200 bg-slate-100 text-slate-600');
const statusTone = (s) => { const n = Number(s) || 0; return n >= 200 && n < 300 ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : n >= 400 && n < 500 ? 'border-amber-200 bg-amber-50 text-amber-700' : n >= 500 ? 'border-rose-200 bg-rose-50 text-rose-700' : 'border-slate-200 bg-slate-100 text-slate-600'; };
const Bar = ({ pct, color, min = 2 }) => (
  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
    <div className={clsx('h-full rounded-full transition-all duration-300', color)} style={{ width: `${Math.min(100, Math.max(min, Number(pct) || 0))}%` }} />
  </div>
);

export function HostBar({ host, loading, paused, partialError, onTogglePause, onRefresh }) {
  return (
    <div className="col-span-12 flex flex-col gap-2">
      <div className={clsx(CARD, 'flex flex-wrap items-center justify-between gap-3 p-3')}>
        <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-400">
          <Server className="h-4 w-4 shrink-0 text-brand" />
          <span className="font-bold text-slate-900 dark:text-white">{host.hostname}</span><span aria-hidden>•</span>
          <span>{host.os}</span><span aria-hidden>•</span>
          <span className="flex items-center gap-1 font-mono text-slate-500 dark:text-slate-400"><Clock className="h-3 w-3" />Uptime: {uptime(host.host_uptime_sec)}</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={onTogglePause} title={paused ? 'Tiếp tục đồng bộ Realtime 1s' : 'Tạm dừng đồng bộ Realtime 1s'}
            className={clsx('flex h-8 shrink-0 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-all', paused ? 'border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100' : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100', 'dark:border-slate-700 dark:bg-slate-800')}>
            <span className={clsx('h-1.5 w-1.5 rounded-full', paused ? 'bg-amber-500' : 'animate-pulse bg-emerald-500')} />
            {paused ? <Pause className="h-3 w-3" /> : <Activity className="h-3 w-3" />}{paused ? 'Đã dừng (1s)' : 'Realtime 1s'}
          </button>
          <button type="button" onClick={onRefresh} disabled={loading} title="Làm mới dữ liệu số liệu thực tế"
            className="flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-100 px-3 text-xs font-semibold text-slate-600 transition-all hover:bg-slate-200 hover:text-slate-900 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100">
            <RefreshCw className={clsx('h-3 w-3', loading && 'animate-spin')} /><span className="hidden sm:inline">{loading ? 'Đang cập nhật...' : 'Làm mới'}</span>
          </button>
        </div>
      </div>
      {partialError && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50/80 px-3.5 py-2.5 dark:border-amber-900 dark:bg-amber-950/40">
          <div className="flex items-center gap-2 text-xs font-medium text-amber-800 dark:text-amber-300"><AlertTriangle className="h-4 w-4 shrink-0" />Không thể tải một số chỉ số hệ thống. Dữ liệu hiển thị có thể chưa đầy đủ.</div>
          <button type="button" onClick={onRefresh} className="flex items-center gap-1.5 rounded-lg border border-amber-300 bg-white px-2.5 py-1 text-xs font-semibold text-amber-800 hover:bg-amber-50"><RefreshCw className="h-3 w-3" />Thử lại</button>
        </div>
      )}
    </div>
  );
}

function Kpi({ title, icon: Icon, iconBg, hover, value, right, bar, foot }) {
  return (
    <div className={clsx(CARD, 'relative col-span-12 flex flex-col justify-between overflow-hidden p-4 transition-colors sm:col-span-6 lg:col-span-3', hover)}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">{title}</span>
        <div className={clsx('flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white shadow-sm', iconBg)}><Icon className="h-4 w-4" /></div>
      </div>
      <div className="mt-3 flex flex-col gap-1.5">
        <div className="flex items-baseline justify-between gap-2">
          <span className="font-mono text-xl font-bold tracking-tight text-slate-900 dark:text-white">{value}</span>{right}
        </div>
        {bar}
        <span className="truncate text-xs text-slate-500 dark:text-slate-400">{foot}</span>
      </div>
    </div>
  );
}
const Strong = ({ className = 'text-slate-600 dark:text-slate-100', children }) => <strong className={clsx('font-mono', className)}>{children}</strong>;
const Right = ({ children, className = 'font-medium text-slate-500 dark:text-slate-400' }) => <span className={clsx('font-mono text-xs', className)}>{children}</span>;

export function KpiCards({ cpu, ram, disk, recordings, database, todayRequests, todaySuccessRate, todayAvgLatency }) {
  const lvl = (p, hi, mid, base) => (p > hi ? 'bg-rose-500' : p > mid ? 'bg-amber-500' : base);
  return (
    <>
      <Kpi title="Tải Máy Chủ & CPU" icon={Cpu} iconBg="bg-brand" hover="hover:border-brand/60" value={`${cpu.cpu_percent}%`} right={<Right>{cpu.cpu_count} Cores</Right>}
        bar={<Bar pct={cpu.cpu_percent} color={lvl(cpu.cpu_percent, 85, 70, 'bg-brand')} />} foot={<span className="font-mono">Load: {cpu.load_avg?.join(' / ') || '0 / 0 / 0'}</span>} />
      <Kpi title="Bộ Nhớ RAM" icon={Server} iconBg="bg-emerald-600" hover="hover:border-emerald-500/60" value={`${ram.percent}%`} right={<Right>{ram.used_gb} / {ram.total_gb} GB</Right>}
        bar={<Bar pct={ram.percent} color={lvl(ram.percent, 85, 70, 'bg-emerald-600')} />} foot={<>Khả dụng: <Strong>{ram.free_gb} GB</Strong></>} />
      <Kpi title="Dung Lượng Ổ Cứng" icon={HardDrive} iconBg="bg-indigo-600" hover="hover:border-indigo-500/60" value={`${disk.percent}%`} right={<Right>{disk.used_gb} / {disk.total_gb} GB</Right>}
        bar={<Bar pct={disk.percent} color={lvl(disk.percent, 90, 80, 'bg-indigo-600')} />} foot={<>Video: <Strong>{recordings.total_gb} GB</Strong> • DB: <Strong>{database.size_pretty}</Strong></>} />
      <Kpi title="Lưu Lượng Yêu Cầu (Hôm nay)" icon={Zap} iconBg="bg-amber-600" hover="hover:border-amber-500/60" value={Number(todayRequests).toLocaleString('vi-VN')}
        right={<Right className="font-bold text-emerald-700 dark:text-emerald-300">{todaySuccessRate != null ? `${todaySuccessRate}% OK` : '—'}</Right>}
        bar={<Bar pct={todaySuccessRate ?? 0} color="bg-emerald-500" min={0} />} foot={<>Độ trễ TB: <Strong className="text-sky-700 dark:text-sky-400">{todayAvgLatency} ms</Strong></>} />
    </>
  );
}

export function EndpointsCard({ items, loading }) {
  const max = Math.max(0, ...items.map((e) => Number(e.requests || 0)));
  return (
    <section className={clsx(CARD, 'col-span-12 flex flex-col gap-3 p-4 lg:col-span-6')}>
      <div className={HEAD}><h2 className={H2}><Zap className="h-4 w-4 shrink-0 text-amber-500" />Các Endpoint API gọi nhiều nhất</h2><span className="font-mono text-xs text-slate-500 dark:text-slate-400">Tần suất cao</span></div>
      <div className="flex flex-col gap-2">
        {loading && !items.length ? [0, 1, 2, 3, 4].map((i) => <div key={i} className="h-14 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800" />)
          : !items.length ? <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">Chưa có số liệu endpoint</div>
            : items.map((e) => {
              const n = Number(e.requests || 0);
              return (
                <div key={e.endpoint} className={clsx(SUBBOX, 'flex flex-col gap-1.5 rounded-lg p-2.5')}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 flex-col">
                      <span className="truncate font-mono text-xs font-bold text-slate-900 dark:text-slate-100" title={e.endpoint}>{e.endpoint}</span>
                      <span className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">Độ trễ TB: <Strong className="text-sky-700 dark:text-sky-400">{e.avg_duration_ms} ms</Strong></span>
                    </div>
                    <div className="flex shrink-0 flex-col items-end">
                      <span className="font-mono text-xs font-bold text-slate-900 dark:text-white">{n.toLocaleString('vi-VN')} req</span>
                      {e.errors > 0 && <span className="font-mono text-xs font-semibold text-rose-700 dark:text-rose-300">{e.errors} lỗi</span>}
                    </div>
                  </div>
                  <div className="h-1 w-full overflow-hidden rounded-full bg-slate-200/70 dark:bg-slate-800">
                    <div className={clsx('h-full rounded-full', e.errors > 0 ? 'bg-amber-500' : 'bg-blue-500')} style={{ width: `${max > 0 ? Math.max(4, Math.round((n / max) * 100)) : 0}%` }} />
                  </div>
                </div>
              );
            })}
      </div>
    </section>
  );
}

export function StorageCard({ disks, blockDevices, database, recordings, loading, hasData, onNavigate }) {
  return (
    <section className={clsx(CARD, 'col-span-12 flex flex-col gap-3 p-4 lg:col-span-6')}>
      <div className={HEAD}>
        <h2 className={clsx(H2, 'min-w-0')}><HardDrive className="h-4 w-4 shrink-0 text-indigo-600" /><span className="truncate">Chi Tiết Lưu Trữ Ổ Cứng & Cơ Sở Dữ Liệu</span></h2>
        <button type="button" onClick={onNavigate} className={LINK}>Hạ tầng thiết bị<ArrowUpRight className="h-3.5 w-3.5" /></button>
      </div>
      {loading && !hasData ? <div className="h-52 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" /> : (
        <div className="flex flex-col gap-3">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div className={clsx(SUBBOX, 'flex items-center justify-between gap-2 p-3')}>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white"><Database className="h-3.5 w-3.5 shrink-0 text-emerald-600" />PostgreSQL</div>
                <div className="mt-0.5 truncate font-mono text-xs text-slate-500 dark:text-slate-400">Kết nối: {database.active_connections}/{database.total_connections}</div>
              </div>
              <div className="shrink-0 font-mono text-sm font-bold text-emerald-700 dark:text-emerald-300">{database.size_pretty}</div>
            </div>
            <div className={clsx(SUBBOX, 'flex items-center justify-between gap-2 p-3')}>
              <div className="min-w-0">
                <div className="truncate text-xs font-bold text-slate-900 dark:text-white">Video Ghi Hình (NVR)</div>
                <div className="mt-0.5 truncate font-mono text-xs text-slate-500 dark:text-slate-400">{recordings.segment_count} đoạn clip • {recordings.camera_count} cam</div>
              </div>
              <div className="shrink-0 font-mono text-sm font-bold text-indigo-700 dark:text-indigo-300">{recordings.total_gb} GB</div>
            </div>
          </div>
          <div className={clsx(SUBBOX, 'flex flex-col gap-2 p-3')}>
            <span className="flex items-center justify-between gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-300">
              <span className="flex items-center gap-1.5"><HardDrive className="h-3.5 w-3.5 shrink-0 text-brand" />Phân Vùng Ổ Đĩa Hệ Thống</span>
              <span className="font-mono text-xs text-slate-500 dark:text-slate-400">{disks.length}</span>
            </span>
            <div className="flex max-h-52 flex-col gap-2 overflow-y-auto pr-0.5">
              {!disks.length ? <div className="py-4 text-center text-xs text-slate-500 dark:text-slate-400">Không phát hiện ổ đĩa nào đang được gắn kết trên máy chủ.</div> : disks.map((d, i) => {
                const p = Number(d.percent ?? d.usage_percent ?? 0);
                return (
                  <div key={`${d.device || 'disk'}-${d.mount_point || d.mount || i}`} className={clsx(INNER, 'flex flex-col gap-1.5 p-2.5')}>
                    <div className="flex items-center justify-between gap-2 text-xs font-medium">
                      <div className="flex min-w-0 items-center gap-1.5">
                        <span className="truncate font-mono font-bold text-slate-900 dark:text-white">{d.mount_point || d.mount || '—'}</span>
                        {d.device && <span className="truncate font-mono text-xs text-slate-500 dark:text-slate-400">({d.device}{d.fstype ? ` · ${d.fstype}` : ''})</span>}
                        {d.is_nvr_storage && <span className="shrink-0 rounded bg-blue-500/15 px-1.5 py-0.5 text-xs font-bold text-sky-700 dark:text-sky-400">NVR</span>}
                      </div>
                      <span className="shrink-0 font-mono text-slate-600 dark:text-slate-400">{d.used_human || `${d.used_gb ?? 0} GB`} / {d.size_human || `${d.total_gb ?? 0} GB`}</span>
                    </div>
                    <Bar pct={p} min={0} color={p > 90 ? 'bg-rose-500' : p > 80 ? 'bg-amber-500' : 'bg-brand'} />
                    <div className="flex items-center justify-between font-mono text-xs text-slate-500 dark:text-slate-400"><span>{p}%</span><span>Trống {d.avail_human || `${d.free_gb ?? 0} GB`}</span></div>
                  </div>
                );
              })}
            </div>
            {blockDevices.length > 0 && (
              <div className="flex flex-wrap gap-1.5 border-t border-slate-200/70 pt-2 dark:border-slate-800">
                {blockDevices.map((b, i) => {
                  const size = b.size_human || b.size || (b.size_gb ? `${b.size_gb} GB` : '');
                  const mounts = b.mountpoint || b.mount || (b.partitions || []).map((p) => p?.mount || p?.mountpoint).filter(Boolean).join(', ');
                  return <span key={b.name || i} className={clsx(INNER, 'rounded px-2 py-0.5 font-mono text-xs text-slate-600 dark:text-slate-300')}>{b.device || `/dev/${b.name}`}{size && ` · ${size}`}{b.type && ` · ${b.type}`}{b.model && b.model !== 'Unknown' && ` · ${b.model}`}{mounts && ` → ${mounts}`}</span>;
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

export function RecentLogsCard({ logs, loading, error, filter, search, frozen, onSearch, onFilter, onNavigate }) {
  const th = 'whitespace-nowrap px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400';
  return (
    <section className={clsx(CARD, 'col-span-12 flex flex-col gap-3 p-4')}>
      <div className={HEAD}>
        <div className="flex flex-wrap items-center gap-2">
          <Activity className="h-4 w-4 shrink-0 text-brand" /><h2 className={H2}>Nhật Ký Hoạt Động & Yêu Cầu Gần Nhất</h2>
          {frozen && <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-700"><Pause className="h-3 w-3" />Tạm giữ bảng khi lọc</span>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-900">
            <Search className="h-3.5 w-3.5 shrink-0 text-slate-500 dark:text-slate-400" />
            <input type="text" placeholder="Tìm URL, IP, User..." value={search} onChange={(e) => onSearch(e.target.value)} className="w-40 bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-500 dark:text-slate-100 sm:w-56" />
          </div>
          <div className={SEG}>
            <button type="button" onClick={() => onFilter('all')} className={segBtn(filter === 'all')}>Tất cả</button>
            <button type="button" onClick={() => onFilter('error')} className={clsx(segBtn(filter === 'error', 'text-rose-700 dark:text-rose-300'), 'flex items-center gap-1')}><AlertCircle className="h-3 w-3" />Lỗi (≥400)</button>
          </div>
          <button type="button" onClick={onNavigate} className={clsx(LINK, 'rounded-lg px-2.5 py-1.5 hover:bg-blue-50 dark:hover:bg-slate-800')}>Xem toàn bộ nhật ký<ArrowUpRight className="h-3.5 w-3.5" /></button>
        </div>
      </div>
      {error && !logs.length ? (
        <div className="flex items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50/60 p-4 text-xs font-medium text-rose-700"><AlertTriangle className="h-4 w-4 shrink-0" />Không thể tải nhật ký yêu cầu gần nhất.</div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 dark:bg-slate-900/60"><tr>
              <th className={th}>Thời gian</th><th className={clsx(th, 'text-center')}>Phương thức</th><th className={th}>Đường dẫn API (Path)</th>
              <th className={clsx(th, 'text-center')}>Mã phản hồi</th><th className={clsx(th, 'text-center')}>Độ trễ</th><th className={th}>Client IP & Người dùng</th>
            </tr></thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading && !logs.length ? (
                <tr><td colSpan={6} className="py-8 text-center text-xs text-slate-500 dark:text-slate-400"><Loader2 className="mr-2 inline h-4 w-4 animate-spin" />Đang tải dữ liệu...</td></tr>
              ) : !logs.length ? (
                <tr><td colSpan={6} className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">Không có nhật ký hoạt động phù hợp</td></tr>
              ) : logs.map((n, i) => (
                <tr key={n.request_id || i} className="transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/50">
                  <td className="whitespace-nowrap px-4 py-2.5 font-mono text-xs text-slate-500 dark:text-slate-400">{n.time || '—'}</td>
                  <td className="px-4 py-2.5 text-center"><span className={clsx('inline-block rounded border px-2 py-0.5 font-mono text-xs font-bold', methodTone(n.method))}>{n.method}</span></td>
                  <td className="max-w-[360px] truncate px-4 py-2.5 font-mono text-xs text-slate-900 dark:text-slate-100" title={n.path}>{n.path}</td>
                  <td className="px-4 py-2.5 text-center"><span className={clsx('inline-block rounded-full border px-2 py-0.5 font-mono text-xs font-bold', statusTone(n.status))}>{n.status}</span></td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-center font-mono text-xs text-slate-600 dark:text-slate-300">{n.duration_ms} ms</td>
                  <td className="px-4 py-2.5 text-xs text-slate-600 dark:text-slate-300"><div className="flex flex-col">
                    <span className="font-mono font-semibold text-slate-900 dark:text-white">{n.client_ip || '—'}</span>
                    {n.user_label && <span className="max-w-[220px] truncate text-xs text-slate-500 dark:text-slate-400" title={n.user_label}>{n.user_label}</span>}
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
