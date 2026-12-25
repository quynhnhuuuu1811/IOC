import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, RotateCcw, Radio, RefreshCw, Download, Search, X, Building2, Layers, MapPin, Activity, AlertTriangle, Thermometer, CheckCircle2, Eye } from 'lucide-react';
import { useApi } from '@/lib/api';
import { fmtDateTime } from '@/lib/format';
import { Btn, Sel, RangeTabs, TableWrap, THead, TBody, TR, TD, TMessage, Pagination, Dialog } from './components/ui';
import { TrendChart } from './components/TrendChart';
import { METRICS, flattenHierarchy, metricLabel, thresholdText, typeLabel } from './iotMeta';

const RANGE_LABEL = { day: 'Hôm nay (24h)', week: '7 ngày gần nhất', month: '30 ngày gần nhất', custom: 'Tùy chỉnh' };
const AUTO = [{ value: 2, label: 'Realtime' }, { value: 5, label: '5s' }, { value: 10, label: '10s' }, { value: 30, label: '30s' }, { value: 60, label: '60s' }, { value: 0, label: 'Tắt' }];
const COLUMNS = [
  { key: 'idx', label: '#', align: 'center', className: 'w-12 text-xs font-bold' },
  { key: 'ts', label: 'Thời gian ghi nhận', className: 'text-xs font-bold' },
  { key: 'device', label: 'Thiết bị & Mã định danh', className: 'text-xs font-bold' },
  { key: 'location', label: 'Vị trí lắp đặt', className: 'text-xs font-bold' },
  { key: 'metric', label: 'Chỉ số & Giá trị', className: 'text-xs font-bold' },
  { key: 'value', label: 'Giá trị đo', className: 'text-xs font-bold' },
  { key: 'thr', label: 'Ngưỡng cảnh báo', className: 'text-xs font-bold' },
  { key: 'status', label: 'Trạng thái', align: 'center', className: 'text-xs font-bold' },
  { key: 'actions', label: 'Thao tác', align: 'center', className: 'w-20 text-xs font-bold' },
];

/** Mốc bắt đầu theo giờ Việt Nam (UTC+7) cho khung thời gian. */
function rangeOf(preset, from, to) {
  const now = new Date();
  const vnMidnight = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) - 7 * 3600e3);
  if (now - vnMidnight >= 24 * 3600e3) vnMidnight.setTime(vnMidnight.getTime() + 24 * 3600e3);
  if (preset === 'week') return { from_ts: new Date(vnMidnight - 6 * 86400e3).toISOString() };
  if (preset === 'month') return { from_ts: new Date(vnMidnight - 29 * 86400e3).toISOString() };
  if (preset === 'custom' && from) return { from_ts: new Date(from).toISOString(), to_ts: to ? new Date(to).toISOString() : undefined };
  return { from_ts: vnMidnight.toISOString() };
}

const Label = ({ icon: Icon, children }) => (
  <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300"><Icon size={13} className="shrink-0 text-blue-500" /><span>{children}</span></label>
);
const CARD = 'flex flex-col gap-1 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-4 shadow-sm';

export default function IotHistoryPage() {
  const navigate = useNavigate();
  const [preset, setPreset] = useState('day');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [q, setQ] = useState('');
  const [site, setSite] = useState('all');
  const [area, setArea] = useState('all');
  const [zone, setZone] = useState('all');
  const [metric, setMetric] = useState('all');
  const [status, setStatus] = useState('all');
  const [auto, setAuto] = useState(2);
  const [bucket, setBucket] = useState('hour');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [detail, setDetail] = useState(null);

  const tree = useApi('/user-management/hierarchy/tree');
  const h = useMemo(() => flattenHierarchy(tree.data), [tree.data]);
  const range = useMemo(() => rangeOf(preset, customFrom, customTo), [preset, customFrom, customTo]);
  const filters = {
    ...range, site_id: site !== 'all' ? site : undefined, area_id: area !== 'all' ? area : undefined, zone_id: zone !== 'all' ? zone : undefined,
    metric: metric !== 'all' ? metric : undefined, status: status !== 'all' ? status : undefined,
  };
  const refetchInterval = auto > 0 ? Math.max(auto, 5) * 1000 : false;
  const list = useApi('/iot-devices/history', { page, page_size: pageSize, sort_by: 'ts', sort_order: 'desc', search: q.trim() || undefined, ...filters }, { refetchInterval });
  const chart = useApi('/iot-devices/history/chart', { ...filters, bucket }, { refetchInterval });
  const devices = useApi('/iot-devices', { limit: 500 });

  useEffect(() => { setPage(1); }, [preset, customFrom, customTo, q, site, area, zone, metric, status, pageSize]);

  const data = list.data ?? {};
  const summary = data.summary ?? {};
  const ms = summary.metrics_stats ?? {};
  // Dữ liệu ghi không đổi theo tham số lọc → lọc thêm phía trình duyệt.
  const items = useMemo(() => (Array.isArray(data.items) ? data.items : []).filter((o) => {
    const s = q.trim().toLowerCase();
    return (!s || `${o.device_name} ${o.device_code} ${o.location} ${o.metric}`.toLowerCase().includes(s))
      && (status === 'all' || (status === 'breach') === !!o.is_breach) && (metric === 'all' || String(o.metric).toUpperCase() === metric);
  }), [data.items, q, status, metric]);
  const total = data.total ?? 0;
  const deviceCount = Array.isArray(devices.data) ? devices.data.length : (devices.data?.data?.length ?? 0);

  const activeFilters = [q.trim(), site !== 'all', area !== 'all', zone !== 'all', metric !== 'all', status !== 'all', preset !== 'day'].filter(Boolean).length;
  const reset = () => { setPreset('day'); setCustomFrom(''); setCustomTo(''); setQ(''); setSite('all'); setArea('all'); setZone('all'); setMetric('all'); setStatus('all'); setBucket('hour'); };
  const onPreset = (p) => { setPreset(p); setBucket(p === 'week' || p === 'month' ? 'day' : 'hour'); };
  const refresh = () => { list.refetch(); chart.refetch(); };
  const locationOf = (o) => o.location || [h.sites.find((s) => String(s.id) === String(o.site_id))?.name, h.zones.find((z) => String(z.id) === String(o.zone_id))?.name].filter(Boolean).join(' · ') || '—';

  const exportCsv = () => {
    const head = ['Thời gian ghi nhận', 'Mã thiết bị', 'Tên thiết bị', 'Vị trí lắp đặt', 'Chỉ số', 'Giá trị đo', 'Ngưỡng cảnh báo', 'Trạng thái'];
    const lines = items.map((o) => [fmtDateTime(o.ts), o.device_code, o.device_name, locationOf(o), metricLabel(o.metric), `${o.value} ${o.unit ?? ''}`, thresholdText(o.threshold_min, o.threshold_max, o.unit), o.is_breach ? 'Vượt ngưỡng' : 'Bình thường']);
    const csv = '\uFEFF' + [head, ...lines].map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    a.download = `bao-cao-lich-su-iot_${preset}_${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const areaOpts = site === 'all' ? [{ value: 'all', label: '(Chọn cơ sở trước)' }] : [{ value: 'all', label: 'Tất cả khu vực' }, ...h.areas.filter((a) => String(a.site_id) === site).map((a) => ({ value: String(a.id), label: a.name }))];
  const zoneOpts = site === 'all' || area === 'all' ? [{ value: 'all', label: site === 'all' ? '(Chọn cơ sở trước)' : '(Chọn khu vực trước)' }] : [{ value: 'all', label: 'Tất cả phân vùng' }, ...h.zones.filter((z) => String(z.area_id) === area).map((z) => ({ value: String(z.id), label: z.name }))];

  return (
    <div className="box-border flex min-h-0 w-full min-w-0 flex-col gap-4 bg-transparent">
      <div className="flex flex-col gap-3.5 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3 dark:border-slate-800/80">
          <div className="flex flex-wrap items-center gap-2">
            <div className="mr-1 flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-ink-soft"><Calendar size={14} className="shrink-0 text-blue-500" /><span>Khung thời gian</span></div>
            <RangeTabs value={preset} onChange={onPreset} from={customFrom} to={customTo} onFrom={setCustomFrom} onTo={setCustomTo} />
          </div>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            {activeFilters > 0 && (
              <Btn variant="ghost" size="sm" onClick={reset} className="gap-1.5 text-xs font-bold text-rose-700 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40">
                <RotateCcw size={13} /><span>Xóa bộ lọc</span><span className="rounded-full bg-rose-100 px-1.5 text-2xs font-bold dark:bg-rose-900/60">{activeFilters}</span>
              </Btn>
            )}
            <Btn variant="secondary" size="sm" onClick={() => navigate('/iot-devices')} className="gap-1.5 text-xs font-bold"><Radio size={14} className="text-blue-500" /><span>Quản lý thiết bị IoT</span></Btn>
            <div className="flex items-center gap-2 text-xs">
              <span className="flex items-center gap-1.5 font-bold text-slate-600 dark:text-slate-100"><RefreshCw size={13} className={auto > 0 ? 'animate-spin text-emerald-500 [animation-duration:3s]' : 'text-blue-500'} />Tự động cập nhật:</span>
              <Sel size="sm" value={auto} onChange={(v) => setAuto(Number(v))} options={AUTO} className="!w-24" title="Tự động cập nhật" />
            </div>
            <Btn variant="secondary" size="sm" onClick={exportCsv} disabled={!items.length} className="gap-1.5 text-xs font-bold"><Download size={14} className="text-emerald-600 dark:text-emerald-400" /><span>Xuất Excel</span></Btn>
            <Btn variant="brand" size="sm" onClick={refresh} className="gap-1.5 text-xs font-bold"><RefreshCw size={14} className={list.isFetching ? 'animate-spin' : ''} /><span>Làm mới</span></Btn>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-6">
          <div className="flex min-w-0 flex-col">
            <Label icon={Search}>Tìm kiếm</Label>
            <div className="relative flex items-center">
              <Search size={14} className="pointer-events-none absolute left-3 text-slate-500 dark:text-slate-400" />
              <input type="text" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm theo mã, tên thiết bị, vị trí, metric..." aria-label="Tìm kiếm"
                className="h-[38px] w-full rounded-xl border border-slate-200 bg-white py-1.5 pl-9 pr-8 text-xs font-bold text-slate-900 placeholder-slate-500 outline-none transition-all placeholder:font-normal focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100" />
              {q && <button type="button" onClick={() => setQ('')} aria-label="Xóa" className="absolute right-2.5 rounded-md p-0.5 text-slate-500 dark:text-slate-400 transition-colors hover:text-slate-900 dark:hover:text-slate-100"><X size={13} /></button>}
            </div>
          </div>
          <div className="flex min-w-0 flex-col"><Label icon={Building2}>Cơ sở</Label>
            <Sel value={site} onChange={(v) => { setSite(v); setArea('all'); setZone('all'); }} options={[{ value: 'all', label: 'Tất cả cơ sở' }, ...h.sites.map((s) => ({ value: String(s.id), label: s.name }))]} title="Cơ sở" /></div>
          <div className="flex min-w-0 flex-col"><Label icon={Layers}>Khu vực</Label>
            <Sel value={area} onChange={(v) => { setArea(v); setZone('all'); }} disabled={site === 'all'} options={areaOpts} title="Khu vực" /></div>
          <div className="flex min-w-0 flex-col"><Label icon={MapPin}>Phân vùng</Label>
            <Sel value={zone} onChange={setZone} disabled={site === 'all' || area === 'all'} options={zoneOpts} title="Phân vùng" /></div>
          <div className="flex min-w-0 flex-col"><Label icon={Activity}>Chỉ số</Label>
            <Sel value={metric} onChange={setMetric} options={[{ value: 'all', label: 'Tất cả chỉ số (Metrics)' }, ...METRICS.map((m) => ({ value: m.value, label: m.label }))]} title="Chỉ số" /></div>
          <div className="flex min-w-0 flex-col"><Label icon={AlertTriangle}>Trạng thái</Label>
            <Sel value={status} onChange={setStatus} options={[{ value: 'all', label: 'Tất cả trạng thái' }, { value: 'normal', label: 'Bình thường' }, { value: 'breach', label: 'Vượt ngưỡng (Cảnh báo)' }]} title="Trạng thái" /></div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <div className={CARD}>
          <div className="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-300"><span>Tổng bản ghi đo đạc</span><Activity size={16} className="text-blue-500" /></div>
          <div className="mt-1 flex items-baseline gap-2"><span className="font-mono text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">{summary.total_readings ?? total}</span><span className="text-2xs font-bold text-slate-500 dark:text-slate-400">bản ghi</span></div>
          <p className="mt-0.5 text-2xs font-semibold text-slate-500 dark:text-slate-400">{RANGE_LABEL[preset]}</p>
        </div>
        <div className={CARD}>
          <div className="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-300"><span>Cảnh báo / Vượt ngưỡng</span><AlertTriangle size={16} className="text-rose-500" /></div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className={`font-mono text-xl font-bold tracking-tight ${(summary.total_breaches || 0) > 0 ? 'text-rose-700 dark:text-rose-400' : 'text-emerald-700 dark:text-emerald-400'}`}>{summary.total_breaches || 0}</span>
            <span className="text-2xs font-bold text-slate-500 dark:text-slate-400">{(summary.total_breaches || 0) > 0 ? 'cảnh báo' : 'an toàn'}</span>
          </div>
          <p className="mt-0.5 text-2xs font-semibold text-slate-500 dark:text-slate-400">Vượt ngưỡng cảnh báo</p>
        </div>
        <div className={CARD}>
          <div className="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-300"><span>Thiết bị truyền dữ liệu</span><Radio size={16} className="text-emerald-500" /></div>
          <div className="mt-1 flex items-baseline gap-2"><span className="font-mono text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">{summary.active_devices ?? 0}</span><span className="text-2xs font-bold text-slate-500 dark:text-slate-400">/{deviceCount} thiết bị</span></div>
          <p className="mt-0.5 text-2xs font-semibold text-slate-500 dark:text-slate-400">Cảm biến đang gửi dữ liệu</p>
        </div>
        <div className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-300"><span>Chỉ số đo trung bình</span><Thermometer size={16} className="text-amber-500" /></div>
          <div className="grid grid-cols-3 gap-1 pt-1 text-center font-mono">
            <div className="rounded-lg bg-amber-50/60 p-1 dark:bg-amber-950/40"><span className="block font-sans text-2xs font-bold text-amber-700 dark:text-amber-400">Nhiệt độ (°C)</span><span className="text-xs font-bold text-slate-900 dark:text-slate-100">{ms.temperature?.avg ?? '--'}°C</span></div>
            <div className="rounded-lg bg-cyan-50/60 p-1 dark:bg-cyan-950/40"><span className="block font-sans text-2xs font-bold text-cyan-600 dark:text-cyan-400">Độ ẩm (%)</span><span className="text-xs font-bold text-slate-900 dark:text-slate-100">{ms.humidity?.avg ?? '--'}%</span></div>
            <div className="rounded-lg bg-purple-50/60 p-1 dark:bg-purple-950/40"><span className="block font-sans text-2xs font-bold text-purple-700 dark:text-purple-400">Bụi mịn PM2.5</span><span className="text-xs font-bold text-slate-900 dark:text-slate-100">{ms.pm2_5?.avg ?? '--'}</span></div>
          </div>
        </div>
      </div>

      <TrendChart data={chart.data} loading={chart.isLoading} bucket={bucket} onBucket={setBucket} />

      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
        <h3 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-slate-100">
          <span>Danh sách Nhật ký Đo đạc Telemetry</span>
          <span className="rounded-full bg-slate-100 px-2 py-0.5 font-mono text-xs font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">{total}</span>
        </h3>
        <TableWrap>
          <THead columns={COLUMNS} />
          <TBody>
            {list.isLoading ? <TMessage colSpan={9}>Đang tải dữ liệu...</TMessage> : items.length === 0 ? (
              <TMessage colSpan={9}><div className="flex flex-col items-center justify-center gap-2 py-6"><p className="text-sm font-semibold text-slate-500 dark:text-slate-400">Chưa có bản ghi đo đạc nào.</p></div></TMessage>
            ) : items.map((o, i) => (
              <TR key={o.id ?? `${o.device_id}_${o.ts}_${i}`} className={o.is_breach ? 'bg-rose-50/30 dark:bg-rose-950/10' : ''}>
                <TD className="text-center font-mono text-xs font-bold text-slate-500 dark:text-slate-400">{(page - 1) * pageSize + i + 1}</TD>
                <TD className="whitespace-nowrap font-mono text-xs font-bold text-slate-900 dark:text-slate-100">{fmtDateTime(o.ts)}</TD>
                <TD><div><div className="text-xs font-bold text-slate-900 dark:text-slate-100">{o.device_name || o.device_code}</div><div className="font-mono text-2xs font-bold text-slate-500 dark:text-slate-400">{o.device_code}</div></div></TD>
                <TD className="text-xs font-semibold text-slate-600 dark:text-slate-300"><div className="flex items-center gap-1.5"><MapPin size={12} className="shrink-0 text-slate-500 dark:text-slate-400" /><span className="max-w-[180px] truncate">{locationOf(o)}</span></div></TD>
                <TD><span className="inline-flex items-center gap-1 text-xs font-bold text-slate-900 dark:text-slate-100">{metricLabel(o.metric)}</span></TD>
                <TD><span className={`font-mono text-xs font-bold ${o.is_breach ? 'text-rose-700 dark:text-rose-400' : 'text-slate-900 dark:text-slate-100'}`}>{o.value} {o.unit}</span></TD>
                <TD className="font-mono text-xs font-bold text-slate-600 dark:text-slate-300">{thresholdText(o.threshold_min, o.threshold_max, o.unit)}</TD>
                <TD align="center">{o.is_breach
                  ? <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-2xs font-bold text-rose-700 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-400"><AlertTriangle size={11} />Vượt ngưỡng</span>
                  : <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-2xs font-bold text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-400"><CheckCircle2 size={11} />Bình thường</span>}</TD>
                <TD align="center"><Btn variant="ghost" size="sm" onClick={() => setDetail(o)} className="h-7 w-7 !p-0 text-slate-500 dark:text-slate-400 hover:bg-blue-50 hover:text-blue-700 dark:hover:bg-blue-950/40" title="Xem chi tiết" aria-label="Xem chi tiết"><Eye size={14} /></Btn></TD>
              </TR>
            ))}
          </TBody>
        </TableWrap>
        <Pagination page={page} pageSize={pageSize} total={total} onPage={setPage} onPageSize={setPageSize} />
      </div>

      <Dialog open={!!detail} onClose={() => setDetail(null)} title="Chi tiết Bản ghi Telemetry IoT"
        icon={<div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${detail?.is_breach ? 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-400' : 'border-blue-100 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-400'}`}>{detail?.is_breach ? <AlertTriangle size={20} /> : <Radio size={20} />}</div>}
        footer={<Btn variant="secondary" onClick={() => setDetail(null)}>Đóng</Btn>}>
        {detail && (
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-xs">
            {[['Thời điểm ghi nhận', fmtDateTime(detail.ts)], ['Tên thiết bị', detail.device_name], ['Mã thiết bị', detail.device_code], ['Loại thiết bị', typeLabel(detail.device_type)],
              ['Vị trí lắp đặt', locationOf(detail)], ['Chỉ số', metricLabel(detail.metric)], ['Giá trị đo', `${detail.value} ${detail.unit ?? ''}`],
              ['Ngưỡng cảnh báo', thresholdText(detail.threshold_min, detail.threshold_max, detail.unit)], ['Trạng thái', detail.is_breach ? 'Vượt ngưỡng' : 'Bình thường']]
              .map(([k, v]) => <><dt key={k} className="text-slate-500 dark:text-slate-400">{k}</dt><dd key={`${k}v`} className="font-semibold text-slate-900 dark:text-slate-100">{v ?? '—'}</dd></>)}
          </dl>
        )}
      </Dialog>
    </div>
  );
}
