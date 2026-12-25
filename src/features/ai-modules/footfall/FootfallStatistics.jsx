// Thống kê đếm người (bản gốc: FootfallStatistics): bộ lọc, 4 thẻ, bản đồ mật độ + vị trí camera, xếp hạng, biểu đồ theo giờ, bảng tổng hợp.
import { useMemo, useState } from 'react';
import clsx from 'clsx';
import { Users, Activity, Flame, Clock, ArrowDownLeft, ArrowUpRight, Camera, TrendingUp, MapPin, Layers, Search, Map as MapIcon, Navigation } from 'lucide-react';
import { useApi, listOf } from '@/lib/api';
import { MapView } from '@/components/map/MapView';
import { RangeTabs, useTimeRange } from '../components/history';
import { SelectBox, TextInput, TableWrap, THead, Th, TBody, Tr, Td, EmptyRow } from '../components/kit';
import { useDensityConfig } from './density';

const STATUS = {
  overcrowded: { label: 'Đông người', color: '#ef4444', badge: 'bg-rose-50 text-rose-700 border-rose-200', bar: 'bg-rose-500' },
  warning: { label: 'Mật độ cao', color: '#f59e0b', badge: 'bg-amber-50 text-amber-700 border-amber-200', bar: 'bg-amber-500' },
  normal: { label: 'Bình thường', color: '#10b981', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200', bar: 'bg-emerald-500' },
  low: { label: 'Vắng người', color: '#3b82f6', badge: 'bg-blue-50 text-blue-700 border-blue-200', bar: 'bg-blue-500' },
};
const CARD = 'rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-line dark:bg-bg-card';
const OUTLINE = 'inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-colors';
const hourVN = (t) => Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', hour12: false }).format(new Date(t))) % 24;

function Stat({ title, value, valueClass, icon: Icon, iconClass, children }) {
  return (
    <div className={clsx(CARD, 'flex items-center justify-between')}>
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">{title}</p>
        <p className={clsx('mt-1 text-xl font-bold', valueClass)}>{value}</p>
        <div className="mt-1.5 flex items-center gap-3 text-xs font-semibold">{children}</div>
      </div>
      <div className={clsx('flex h-11 w-11 items-center justify-center rounded-xl', iconClass)}><Icon className="h-5 w-5" /></div>
    </div>
  );
}

export default function FootfallStatistics() {
  const tr = useTimeRange('today');
  const [area, setArea] = useState('all');
  const [cam, setCam] = useState('all');
  const [showCfg, setShowCfg] = useState(false);
  const [mode, setMode] = useState('all');
  const [search, setSearch] = useState('');
  const [lvl, setLvl] = useState('all');
  const density = useDensityConfig();
  const events = useApi('/ai-services/footfall/footfall-events', { limit: 200, offset: 0, from: tr.api.from, to: tr.api.to });
  useApi('/ai-services/FOOTFALL/timeseries', { period: tr.preset === 'today' ? 'today' : tr.preset === 'month' ? 'month' : '7day' });
  const camsQ = useApi('/cameras', { limit: 500, ai_module_code: 'FOOTFALL' });
  const cameras = listOf(camsQ.data);
  const rows = useMemo(() => listOf(events.data).filter((r) => tr.inRange(r.event_time) && (cam === 'all' || String(r.camera_id) === cam) && (area === 'all' || String(r.iam_area_id) === area)), [events.data, tr, cam, area]); // eslint-disable-line react-hooks/exhaustive-deps

  const s = useMemo(() => {
    const byCam = new Map();
    const hours = Array.from({ length: 24 }, (_, h) => ({ hour: h, count: 0 }));
    let totalIn = 0; let totalOut = 0;
    for (const r of rows) {
      const i = Number(r.count_in) || (String(r.direction).toUpperCase() === 'IN' ? 1 : 0);
      const o = Number(r.count_out) || (String(r.direction).toUpperCase() === 'OUT' ? 1 : 0);
      totalIn += i; totalOut += o;
      if (r.event_time) hours[hourVN(r.event_time)].count += i + o;
      const k = String(r.camera_id ?? r.camera_code);
      const c = byCam.get(k) ?? { id: k, cameraName: r.camera_name || r.camera_code || `Camera #${k}`, zoneName: r.zone_name || 'Khu vực giám sát', in: 0, out: 0 };
      c.in += i; c.out += o; byCam.set(k, c);
    }
    const { maxThreshold: mx, minThreshold: mn } = density.cfg;
    const points = [...byCam.values()].map((c) => {
      const occ = Math.max(0, c.in - c.out); const total = c.in + c.out;
      const st = occ >= mx ? 'overcrowded' : occ >= mx * 0.7 ? 'warning' : occ <= mn ? 'low' : 'normal';
      return { ...c, occ, total, status: STATUS[st], key: st };
    }).sort((a, b) => b.total - a.total);
    const peak = hours.reduce((a, b) => (b.count > a.count ? b : a), hours[0]);
    return { totalIn, totalOut, total: totalIn + totalOut, occ: Math.max(0, totalIn - totalOut), points, hours, peak, over: points.filter((p) => p.key === 'overcrowded').length };
  }, [rows, density.cfg]);

  const ranked = s.points.filter((p) => (lvl === 'all' || p.key === lvl) && (!search || `${p.cameraName} ${p.zoneName}`.toLowerCase().includes(search.toLowerCase())));
  const maxHour = Math.max(1, ...s.hours.map((h) => h.count));
  const markers = cameras.filter((c) => c.longitude && c.latitude).map((c) => ({ id: c.id, lngLat: [Number(c.longitude), Number(c.latitude)], label: c.name, color: '#0ea5e9' }));
  const areas = [...new Map(listOf(events.data).filter((r) => r.iam_area_id).map((r) => [String(r.iam_area_id), r.area_name || `Khu vực ${r.iam_area_id}`])).entries()].map(([value, label]) => ({ value, label }));
  const camOpts = cameras.map((c) => ({ value: String(c.id), label: c.name || c.code }));

  return (
    <div className="space-y-4">
      <div className={clsx(CARD, 'space-y-3')}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <RangeTabs tr={tr} />
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <div className="w-44"><SelectBox size="sm" value={area} onChange={setArea} options={[{ value: 'all', label: 'Tất cả khu vực' }, ...areas]} /></div>
            <div className="w-48"><SelectBox size="sm" value={cam} onChange={setCam} options={[{ value: 'all', label: 'Tất cả camera' }, ...camOpts]} /></div>
            <button type="button" onClick={() => setShowCfg((v) => !v)} className={clsx(OUTLINE, showCfg ? 'border-brand bg-brand text-white' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100')}>Ngưỡng mật độ</button>
            <button type="button" onClick={() => events.refetch()} className={clsx(OUTLINE, 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100')}>Làm mới</button>
          </div>
        </div>
        {showCfg && (
          <div className="flex flex-wrap items-center gap-4 border-t border-slate-100 pt-3 dark:border-line">
            {[['maxThreshold', 'Ngưỡng đông người (Max):', 1], ['minThreshold', 'Ngưỡng vắng người (Min):', 0]].map(([k, l, min]) => (
              <div key={k} className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">{l}</span>
                <div className="w-24"><TextInput size="sm" type="number" min={min} value={density.cfg[k]} onChange={(e) => density.save({ [k]: Math.max(min, Number(e.target.value) || min) })} /></div>
                <span className="text-xs text-slate-500 dark:text-slate-400">người</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <Stat title="Tổng lượt nhận diện người" value={s.total} valueClass="text-slate-900 dark:text-slate-100" icon={Users} iconClass="bg-sky-50 text-sky-700 dark:text-sky-400 dark:bg-sky-500/10">
          <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-300"><ArrowDownLeft className="h-3.5 w-3.5" />Vào: {s.totalIn}</span>
          <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-300"><ArrowUpRight className="h-3.5 w-3.5" />Ra: {s.totalOut}</span>
        </Stat>
        <Stat title="Mật độ hiện diện ước tính" value={s.occ} valueClass="text-emerald-700 dark:text-emerald-300" icon={Activity} iconClass="bg-emerald-50 text-emerald-700 dark:text-emerald-300 dark:bg-emerald-500/10">
          <span className="flex items-center gap-2 text-slate-600 dark:text-slate-400"><Camera className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />{s.points.length} điểm camera giám sát</span>
        </Stat>
        <Stat title="Điểm nóng tập trung đông người" value={s.over} valueClass="text-rose-700 dark:text-rose-300" icon={Flame} iconClass="bg-rose-50 text-rose-700 dark:text-rose-300 dark:bg-rose-500/10">
          <span className="text-rose-700 dark:text-rose-300">Ngưỡng cảnh báo: &gt;= {density.cfg.maxThreshold} người</span>
        </Stat>
        <Stat title="Khung giờ cao điểm" value={s.peak.count ? `${String(s.peak.hour).padStart(2, '0')}:00` : '--:--'} valueClass="text-indigo-700 dark:text-indigo-300" icon={Clock} iconClass="bg-indigo-50 text-indigo-700 dark:text-indigo-300 dark:bg-indigo-500/10">
          <span className="flex items-center gap-2 text-slate-600 dark:text-slate-400"><TrendingUp className="h-3.5 w-3.5 text-indigo-500" />{s.peak.count} lượt nhận diện</span>
        </Stat>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-line dark:bg-bg-card xl:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3 dark:border-line">
            <div className="flex items-center gap-2"><MapPin className="h-4 w-4 text-rose-600" /><h3 className="text-base font-bold text-slate-900 dark:text-slate-100">Bản đồ Nhiệt Mật Độ Người &amp; Vị Trí Camera</h3></div>
            <div className="flex flex-wrap items-center gap-1.5">
              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-800">
                {[['all', 'Kết hợp'], ['heatmap', 'Bản đồ nhiệt'], ['cameras', 'Vị trí Camera']].map(([k, l]) => (
                  <button key={k} type="button" onClick={() => setMode(k)} className={clsx('rounded-md px-2.5 py-1 text-xs font-semibold transition-colors', mode === k ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900 dark:text-slate-300')}>{l}</button>
                ))}
              </div>
              <button type="button" className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"><MapIcon className="h-3.5 w-3.5 text-brand" />Bản đồ chuẩn</button>
              <button type="button" className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"><Navigation className="h-3.5 w-3.5 text-indigo-600" />Toàn cảnh</button>
            </div>
          </div>
          <div className="relative h-[480px] w-full bg-slate-900">
            <MapView className="h-full w-full" zoom={15} center={[106.336, 20.448]} markers={mode === 'heatmap' ? [] : markers} />
          </div>
        </div>
        <div className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-line dark:bg-bg-card xl:col-span-4">
          <div className="space-y-2 border-b border-slate-100 p-3 dark:border-line">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2"><Layers className="h-4 w-4 text-indigo-600" /><h3 className="text-base font-bold text-slate-900 dark:text-slate-100">Xếp hạng Mật độ Khu vực &amp; Camera</h3></div>
              <span className="text-xs text-slate-500 dark:text-slate-400">{ranked.length} điểm</span>
            </div>
            <div className="flex gap-2">
              <TextInput size="sm" icon={Search} value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Tìm camera, khu vực..." />
              <div className="w-40 shrink-0"><SelectBox size="sm" value={lvl} onChange={setLvl} options={[{ value: 'all', label: 'Tất cả mức độ' }, ...Object.entries(STATUS).map(([value, v]) => ({ value, label: v.label }))]} /></div>
            </div>
          </div>
          <div className="max-h-[440px] flex-1 divide-y divide-slate-100 overflow-y-auto dark:divide-line">
            {ranked.length === 0 ? (
              <div className="flex h-full min-h-[300px] flex-col items-center justify-center gap-2 text-slate-500 dark:text-slate-400"><MapPin className="h-6 w-6 text-slate-500 dark:text-slate-400" /><p className="text-sm font-medium">Chưa có dữ liệu mật độ</p></div>
            ) : ranked.map((p) => (
              <div key={p.id} className="p-3 hover:bg-slate-50 dark:hover:bg-slate-800/50">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">{p.cameraName}</p>
                  <span className={clsx('inline-flex items-center rounded-full border px-2 py-0.5 text-2xs font-bold', p.status.badge)}>{p.status.label}</span>
                </div>
                <p className="truncate text-xs text-slate-500 dark:text-slate-400">{p.zoneName} · {p.total} lượt · Hiện diện: {p.occ}</p>
                <div className="mt-2 h-1.5 rounded-full bg-slate-100 dark:bg-slate-800"><div className={clsx('h-full rounded-full', p.status.bar)} style={{ width: `${Math.max(4, (p.total / Math.max(1, ranked[0].total)) * 100)}%` }} /></div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <div className={CARD}>
          <div className="mb-4 flex items-center gap-2"><Clock className="h-4 w-4 text-brand" /><h3 className="text-base font-bold text-slate-900 dark:text-slate-100">Biểu đồ Mật độ Người theo Khung giờ</h3></div>
          <div className="flex h-48 items-end gap-1">
            {s.hours.map((h) => (
              <div key={h.hour} className="group flex h-full flex-1 flex-col items-center justify-end gap-1" title={`${h.hour}h: ${h.count}`}>
                <div className={clsx('w-full rounded-t-md transition-all', h.hour === s.peak.hour && h.count ? 'bg-rose-500' : h.count > 0 ? 'bg-blue-500 group-hover:bg-blue-600' : 'bg-slate-200 dark:bg-slate-700')} style={{ height: `${h.count > 0 ? Math.max(8, (h.count / maxHour) * 100) : 3}%` }} />
                <span className="text-2xs text-slate-500 dark:text-slate-400">{String(h.hour).padStart(2, '0')}h</span>
              </div>
            ))}
          </div>
        </div>
        <div className={CARD}>
          <div className="mb-3 flex items-center gap-2"><Users className="h-4 w-4 text-emerald-600" /><h3 className="text-base font-bold text-slate-900 dark:text-slate-100">Bảng Thống kê Mật độ theo Vị trí Camera</h3></div>
          <TableWrap>
            <THead><Th>Camera / Vị trí</Th><Th>Khu vực</Th><Th align="center">Vào / Ra</Th><Th align="center">Tổng lượt</Th><Th align="center">Mức độ</Th></THead>
            <TBody>
              {s.points.length === 0 ? <EmptyRow colSpan={5} icon={Users} title="Chưa có dữ liệu mật độ" /> : s.points.map((p) => (
                <Tr key={p.id}>
                  <Td className="text-xs font-semibold">{p.cameraName}</Td><Td className="text-xs">{p.zoneName}</Td>
                  <Td align="center" className="font-mono text-xs"><span className="text-emerald-700 dark:text-emerald-300">{p.in}</span> / <span className="text-amber-700 dark:text-amber-300">{p.out}</span></Td>
                  <Td align="center" className="font-mono text-xs font-bold">{p.total}</Td>
                  <Td align="center"><span className={clsx('inline-flex rounded-full border px-2 py-0.5 text-2xs font-bold', p.status.badge)}>{p.status.label}</span></Td>
                </Tr>
              ))}
            </TBody>
          </TableWrap>
        </div>
      </div>
    </div>
  );
}
