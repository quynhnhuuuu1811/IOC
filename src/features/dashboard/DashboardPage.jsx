import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Camera, Wifi, WifiOff, BellRing, CloudSun, Droplets, Wind, Gauge } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, PieChart, Pie, Cell, Legend } from 'recharts';
import { useApi, listOf, unwrap } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { fmtTime, fmtNumber, vnDayRange } from '@/lib/format';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatCard } from '@/components/ui/StatCard';
import { Card } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageLoader } from '@/components/ui/Spinner';
import { MapView } from '@/components/map/MapView';

const AREA_COLORS = ['#0284c7', '#f6931d', '#0f8540', '#a855f7', '#ef4444', '#14b8a6'];
const STATUS_COLORS = { 'Mới': '#3b82f6', 'Đang xử lý': '#f59e0b', 'Đã điều phối': '#a855f7', 'Đã xử lý': '#0f8540', 'Từ chối': '#94a3b8' };

export default function DashboardPage() {
  const { organizationId: org = 112 } = useAuth();
  const today = vnDayRange();
  const tree = useApi('/user-management/hierarchy/tree', { organization_id: org });
  const site = (Array.isArray(tree.data) ? tree.data : listOf(tree.data))[0]?.sites?.[0];
  const cams = useApi('/cameras', { organization_id: org, site_id: site?.site_id, limit: 200 }, { enabled: !!site });
  const stats = useApi('/events/stats', { alerts_only: true, organization_id: org, ...today });
  const recent = useApi('/events', { organization_id: org, alerts_only: true, ...today, order: 'desc', limit: 10, offset: 0 });
  const weather = useApi('/weather/current', site && { lat: site.latitude?.toFixed(2), lon: site.longitude?.toFixed(2), organization_id: org, location_name: site.name, short_name: site.name });

  const areas = useMemo(() => (site?.areas ?? []).filter((a) => a.meta?.gps_polygon?.length > 2)
    .map((a, i) => ({ id: a.area_id, name: a.name, coords: a.meta.gps_polygon, color: AREA_COLORS[i % AREA_COLORS.length] })), [site]);
  const markers = useMemo(() => (site?.latitude ? [{ id: site.site_id, lngLat: [site.longitude, site.latitude], label: site.name, color: '#0044a4' }] : []), [site]);

  if (tree.isLoading) return <PageLoader />;
  const s = unwrap(stats.data) ?? {};
  const counts = cams.data?.counts ?? {};
  const byType = (s.by_type ?? []).map((t) => ({ name: t.name ?? t.code, value: t.count }));
  const byStatus = [['Mới', s.new_count], ['Đang xử lý', s.in_progress_count], ['Đã điều phối', s.dispatched_count], ['Đã xử lý', s.resolved_count], ['Từ chối', s.rejected_count]]
    .filter(([, v]) => v > 0).map(([name, value]) => ({ name, value }));
  const w = weather.data;

  return (
    <>
      <PageHeader title="Dashboard" description={site ? `${site.name} · ${areas.length} khu vực` : undefined} />
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard label="Tổng camera" value={counts.total} icon={Camera} />
        <StatCard label="Trực tuyến" value={counts.online} icon={Wifi} tone="success" />
        <StatCard label="Mất kết nối" value={counts.offline} icon={WifiOff} tone="danger" />
        <StatCard label="Cảnh báo hôm nay" value={s.today} hint={`${fmtNumber(s.new_count)} chưa xử lý`} icon={BellRing} tone="warning" />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card title="Bản đồ khu vực" className="xl:col-span-2" bodyClassName="p-2">
          <MapView polygons={areas} markers={markers} className="h-[380px]" />
          <div className="flex flex-wrap gap-3 px-2 pt-2 text-xs text-ink-soft">
            {areas.map((a) => <span key={a.id} className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: a.color }} />{a.name}</span>)}
          </div>
        </Card>
        <Card title="Thời tiết">
          {!w ? <EmptyState title="Không có dữ liệu thời tiết" icon={CloudSun} /> : (
            <div>
              <div className="flex items-end gap-3">
                <p className="text-5xl font-semibold tabular-nums">{Math.round(w.temp)}°</p>
                <p className="pb-1 text-sm text-ink-soft">Cảm giác {Math.round(w.feelsLike)}° · {Math.round(w.tempMin)}°–{Math.round(w.tempMax)}°</p>
              </div>
              <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
                <Metric icon={Droplets} label="Độ ẩm" value={`${w.humidity}%`} />
                <Metric icon={Wind} label="Gió" value={w.windDirection} />
                <Metric icon={Gauge} label="AQI" value={w.aqi} />
                <Metric icon={CloudSun} label="UV" value={w.uvIndex} />
              </dl>
              <div className="mt-4 grid grid-cols-5 gap-1 text-center text-xs">
                {(w.daily ?? []).map((d) => (
                  <div key={d.date} className="rounded-lg bg-bg-muted py-2">
                    <p className="text-ink-mute">{d.date.slice(8, 10)}/{d.date.slice(5, 7)}</p>
                    <p className="font-medium">{Math.round(d.tempMax)}°</p>
                    <p className="text-ink-mute">{Math.round(d.tempMin)}°</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Card>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card title="Cảnh báo theo loại (hôm nay)" className="xl:col-span-2">
          {byType.length ? (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={byType} margin={{ left: -16 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgb(var(--line))" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'rgb(var(--ink-soft))' }} interval={0} angle={-25} textAnchor="end" height={60} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: 'rgb(var(--ink-soft))' }} />
                <Tooltip cursor={{ fill: 'rgb(var(--card-muted))' }} />
                <Bar dataKey="value" name="Số cảnh báo" fill="#0284c7" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : <EmptyState />}
        </Card>
        <Card title="Trạng thái xử lý">
          {byStatus.length ? (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie data={byStatus} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={2}>
                  {byStatus.map((d) => <Cell key={d.name} fill={STATUS_COLORS[d.name]} />)}
                </Pie>
                <Tooltip /><Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          ) : <EmptyState />}
        </Card>
      </div>

      <Card title="Cảnh báo mới nhất" className="mt-4" bodyClassName="p-0" actions={<Link to="/events" className="text-xs font-medium text-brand hover:underline">Xem tất cả</Link>}>
        <ul className="divide-y divide-line">
          {listOf(recent.data).map((e) => (
            <li key={e.id} className="flex items-center gap-3 px-4 py-2.5">
              <span className="w-12 shrink-0 text-xs tabular-nums text-ink-mute">{fmtTime(e.event_time)}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{e.ai_module_name} · {e.person_name ?? e.event_type}</p>
                <p className="truncate text-xs text-ink-soft">{e.camera_name} · {e.location_path}</p>
              </div>
              <StatusBadge status={e.processing_status} />
            </li>
          ))}
          {!recent.isLoading && !listOf(recent.data).length && <li><EmptyState title="Không có cảnh báo hôm nay" /></li>}
        </ul>
      </Card>
    </>
  );
}

const Metric = ({ icon: Icon, label, value }) => (
  <div className="flex items-center gap-2"><Icon className="h-4 w-4 text-ink-mute" aria-hidden /><dt className="text-ink-soft">{label}</dt><dd className="ml-auto font-medium">{value ?? '—'}</dd></div>
);
