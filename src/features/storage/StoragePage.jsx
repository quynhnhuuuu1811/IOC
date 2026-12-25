// /storage — Quản Lý Lưu Trữ (bản gốc: Storage): Tổng quan dung lượng, dự báo 7 ngày, băng thông theo giờ, ổ đĩa vật lý & lịch sử ghi hình.
import { useState } from 'react';
import clsx from 'clsx';
import { HardDrive, Database, Activity, AlertTriangle, RefreshCw, Video, Server } from 'lucide-react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';
import { useApi, unwrap } from '@/lib/api';
import { Button } from '@/components/ui/Button';

const fmtGb = (v) => {
  const n = Number(v || 0);
  return n >= 1024 ? `${(n / 1024).toFixed(2)} TB` : `${n.toFixed(2)} GB`;
};

export default function StoragePage() {
  const [tab, setTab] = useState('overview');
  const sysQ = useApi('/storage/system-breakdown');
  const bwQ = useApi('/storage/bandwidth-by-hour');
  const recQ = useApi('/storage/recordings-breakdown');
  const fcQ = useApi('/storage/forecast-7-days');
  const stQ = useApi('/storage/stats');

  const sys = unwrap(sysQ.data) ?? {};
  const bw = unwrap(bwQ.data) ?? {};
  const rec = unwrap(recQ.data) ?? {};
  const fc = unwrap(fcQ.data) ?? {};
  const st = unwrap(stQ.data) ?? {};

  const breakdown = Array.isArray(sys.breakdown) ? sys.breakdown : [];
  const hourly = (bw.hourly_data || []).map((h) => ({ hour: `${String(h.hour).padStart(2, '0')}h`, mb: Number(h.mb || 0) }));
  const forecast = (fc.forecast_days || []).map((d) => ({ day: `Ngày +${d.day}`, projected: Number(d.projected_usage_gb || 0), limit: Number(d.capacity_limit_gb || 0) }));
  const blockDevices = Array.isArray(st.block_devices) ? st.block_devices : [];
  const cameras = Array.isArray(rec.cameras) ? rec.cameras : [];
  const pct = Number(sys.percent || 0);

  const refresh = () => { sysQ.refetch(); bwQ.refetch(); recQ.refetch(); fcQ.refetch(); stQ.refetch(); };

  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-bg-card p-4 shadow-sm">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand/10 text-sky-700 dark:text-sky-400"><HardDrive size={20} /></div>
          <div>
            <h1 className="m-0 text-lg font-bold text-ink">Quản Lý Lưu Trữ</h1>
            <p className="m-0 text-xs text-ink-soft">Giám sát dung lượng ổ đĩa NVR, tốc độ ghi hình và dự báo đầy bộ nhớ.</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-xl border border-line bg-bg-muted p-1">
            {[['overview', 'Tổng quan dung lượng'], ['history', 'Lịch sử ghi hình']].map(([id, label]) => (
              <button key={id} type="button" onClick={() => setTab(id)}
                className={clsx('cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-all', tab === id ? 'bg-bg-card text-sky-700 dark:text-sky-400 shadow-sm' : 'text-ink-soft hover:text-ink')}>{label}</button>
            ))}
          </div>
          <Button variant="secondary" size="sm" onClick={refresh} disabled={sysQ.isFetching}>
            <RefreshCw size={14} className={sysQ.isFetching ? 'animate-spin' : ''} /> Làm mới
          </Button>
        </div>
      </div>

      {tab === 'overview' ? (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-line bg-bg-card p-4 shadow-sm">
              <div className="flex items-center justify-between text-xs font-semibold text-ink-soft"><span>Tổng dung lượng</span><HardDrive size={16} className="text-brand" /></div>
              <div className="mt-2 font-mono text-xl font-bold text-ink">{fmtGb(sys.total_gb)}</div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-bg-muted">
                <div className={clsx('h-full rounded-full', pct > 90 ? 'bg-rose-500' : pct > 80 ? 'bg-amber-500' : 'bg-brand')} style={{ width: `${Math.min(100, pct)}%` }} />
              </div>
              <div className="mt-1.5 flex justify-between font-mono text-xs text-ink-soft"><span>Đã dùng {pct}%</span><span>Trống {fmtGb(sys.free_gb)}</span></div>
            </div>

            <div className="rounded-2xl border border-line bg-bg-card p-4 shadow-sm">
              <div className="flex items-center justify-between text-xs font-semibold text-ink-soft"><span>Đã sử dụng</span><Database size={16} className="text-emerald-600" /></div>
              <div className="mt-2 font-mono text-xl font-bold text-ink">{fmtGb(sys.used_gb)}</div>
              <div className="mt-2 text-xs text-ink-soft">Ghi hình + CSDL + Hệ điều hành</div>
            </div>

            <div className="rounded-2xl border border-line bg-bg-card p-4 shadow-sm">
              <div className="flex items-center justify-between text-xs font-semibold text-ink-soft"><span>Lưu lượng ghi / ngày</span><Activity size={16} className="text-indigo-500" /></div>
              <div className="mt-2 font-mono text-xl font-bold text-ink">{fmtGb(fc.daily_bandwidth_gb)}</div>
              <div className="mt-2 text-xs text-ink-soft">Ước tính trung bình 24 giờ gần nhất</div>
            </div>

            <div className="rounded-2xl border border-line bg-bg-card p-4 shadow-sm">
              <div className="flex items-center justify-between text-xs font-semibold text-ink-soft"><span>Dự báo đầy ổ đĩa</span><AlertTriangle size={16} className={fc.days_until_full <= 7 ? 'text-rose-700 dark:text-rose-300' : 'text-amber-700 dark:text-amber-300'} /></div>
              <div className={clsx('mt-2 font-mono text-xl font-bold', fc.days_until_full <= 7 ? 'text-rose-700 dark:text-rose-300' : 'text-ink')}>
                {fc.days_until_full != null ? `${fc.days_until_full} ngày` : '—'}
              </div>
              <div className="mt-2 text-xs text-ink-soft">{fc.days_until_full <= 7 ? 'Cần dọn dẹp hoặc mở rộng lưu trữ' : 'Mức lưu trữ ổn định'}</div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="rounded-2xl border border-line bg-bg-card p-4 shadow-sm lg:col-span-5">
              <h2 className="m-0 mb-3 text-base font-bold text-ink">Phân bổ dung lượng hệ thống</h2>
              <div className="flex flex-col items-center gap-4 sm:flex-row">
                <div className="h-48 w-48 shrink-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={breakdown} dataKey="size_gb" nameKey="name" cx="50%" cy="50%" innerRadius={48} outerRadius={76} paddingAngle={2} isAnimationActive={false}>
                        {breakdown.map((b) => <Cell key={b.key} fill={b.color || '#0284c7'} />)}
                      </Pie>
                      <Tooltip formatter={(v) => fmtGb(v)} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="flex w-full flex-col gap-2">
                  {breakdown.map((b) => (
                    <div key={b.key} className="flex items-center justify-between gap-2 rounded-xl border border-line bg-bg-muted/40 px-3 py-2 text-xs">
                      <span className="flex items-center gap-2 font-semibold text-ink"><span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: b.color }} />{b.name}</span>
                      <span className="font-mono font-bold text-ink">{fmtGb(b.size_gb)}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-line bg-bg-card p-4 shadow-sm lg:col-span-7">
              <h2 className="m-0 mb-3 text-base font-bold text-ink">Dự báo mức sử dụng 7 ngày tới (GB)</h2>
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={forecast} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#94a3b8" opacity={0.25} />
                    <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#64748b' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                    <Tooltip formatter={(v) => `${Number(v).toLocaleString('vi-VN')} GB`} />
                    <Area type="monotone" dataKey="projected" name="Dự kiến sử dụng" stroke="#0284c7" fill="#0284c7" fillOpacity={0.18} strokeWidth={2} isAnimationActive={false} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="rounded-2xl border border-line bg-bg-card p-4 shadow-sm lg:col-span-7">
              <h2 className="m-0 mb-3 text-base font-bold text-ink">Băng thông ghi hình theo giờ (MB)</h2>
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={hourly} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#94a3b8" opacity={0.25} />
                    <XAxis dataKey="hour" tick={{ fontSize: 11, fill: '#64748b' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                    <Tooltip formatter={(v) => `${v} MB`} />
                    <Bar dataKey="mb" name="Dung lượng ghi" fill="#10b981" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-2xl border border-line bg-bg-card p-4 shadow-sm lg:col-span-5">
              <h2 className="m-0 mb-3 flex items-center gap-2 text-base font-bold text-ink"><Server size={15} className="text-brand" />Thiết bị lưu trữ vật lý ({blockDevices.length})</h2>
              <div className="flex flex-col gap-2.5">
                {blockDevices.length === 0 ? <div className="py-10 text-center text-xs text-ink-soft">Chưa có thông tin ổ đĩa vật lý.</div>
                  : blockDevices.map((d) => (
                    <div key={d.device || d.name} className="rounded-xl border border-line bg-bg-muted/40 p-3">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-mono font-bold text-ink">{d.device || `/dev/${d.name}`} {d.is_primary && <span className="ml-1 rounded bg-brand/15 px-1.5 py-0.5 text-2xs text-sky-700 dark:text-sky-400">Chính</span>}</span>
                        <span className="font-mono font-bold text-sky-700 dark:text-sky-400">{d.size_human || fmtGb(d.size_gb)}</span>
                      </div>
                      <div className="mt-1 text-xs text-ink-soft">{d.model || 'Disk'} · {d.type || 'HDD'}</div>
                      {(d.partitions || []).length > 0 && (
                        <div className="mt-1.5 flex flex-wrap gap-1">
                          {d.partitions.map((p) => <span key={p.name} className="rounded border border-line bg-bg-card px-2 py-0.5 font-mono text-2xs text-ink-soft">{p.name} → {p.mount || 'unmounted'} ({fmtGb(p.size_gb)})</span>)}
                        </div>
                      )}
                    </div>
                  ))}
              </div>
            </div>
          </div>
        </>
      ) : (
        <div className="rounded-2xl border border-line bg-bg-card p-4 shadow-sm">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="m-0 flex items-center gap-2 text-base font-bold text-ink"><Video size={16} className="text-brand" />Chi tiết lưu trữ ghi hình theo Camera</h2>
            <div className="flex gap-3 font-mono text-xs text-ink-soft">
              <span>Camera: <strong className="text-ink">{rec.total_stats?.camera_count ?? cameras.length}</strong></span>
              <span>Đoạn clip: <strong className="text-ink">{rec.total_stats?.total_segments ?? 0}</strong></span>
              <span>Tổng dung lượng: <strong className="text-sky-700 dark:text-sky-400">{fmtGb(rec.total_stats?.total_size_gb)}</strong></span>
            </div>
          </div>
          <div className="overflow-x-auto rounded-xl border border-line">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="bg-bg-muted text-xs uppercase text-ink-soft">
                <tr><th className="px-4 py-3">Camera</th><th className="px-4 py-3">Mã</th><th className="px-4 py-3 text-right">Số đoạn clip</th><th className="px-4 py-3 text-right">Thời lượng (giờ)</th><th className="px-4 py-3 text-right">Dung lượng</th></tr>
              </thead>
              <tbody className="divide-y divide-line">
                {cameras.length === 0 ? <tr><td colSpan={5} className="py-10 text-center text-xs text-ink-soft">Chưa có bản ghi video nào trên máy chủ lưu trữ.</td></tr>
                  : cameras.map((c, i) => (
                    <tr key={c.camera_code || i}>
                      <td className="px-4 py-3 font-semibold">{c.camera_name || c.camera_code}</td>
                      <td className="px-4 py-3 font-mono text-xs text-ink-soft">{c.camera_code}</td>
                      <td className="px-4 py-3 text-right font-mono">{c.segments ?? c.segment_count ?? 0}</td>
                      <td className="px-4 py-3 text-right font-mono">{c.duration_hours ?? 0}</td>
                      <td className="px-4 py-3 text-right font-mono font-bold text-sky-700 dark:text-sky-400">{fmtGb(c.size_gb)}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
