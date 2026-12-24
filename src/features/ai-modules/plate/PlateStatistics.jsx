// Thống kê giao thông (bản gốc: PlateStatistics).
import { useMemo, useState } from 'react';
import clsx from 'clsx';
import { BarChart3, RefreshCw, ArrowDownLeft, ArrowUpRight, Car, ShieldCheck, Users, Hash, TrendingUp, Truck, AlertTriangle, Navigation, Bike, Clock } from 'lucide-react';
import { useApi, unwrap } from '@/lib/api';
import { RangeTabs, useTimeRange, dDate, dTime } from '../components/history';
import { plateText } from './plateUtils';

const EMPTY_SLOTS = ['00:00', '03:00', '06:00', '09:00', '12:00', '15:00', '18:00', '21:00'].map((hour) => ({ hour, count: 0, height_pct: 0, is_peak: false }));
const BOX = 'bg-white dark:bg-[#0c1220] border border-slate-200/80 dark:border-[#1b2740] rounded-2xl';
const SUB = 'bg-slate-50/70 dark:bg-[#11192d] border border-slate-200/80 dark:border-[#1b2740]';
const Skel = ({ className }) => <span className={clsx('block animate-pulse rounded bg-slate-200 dark:bg-slate-800', className)} />;

function Kpi({ border, label, value, loading, skel, icon: Icon, iconCls, children }) {
  return (
    <div className={clsx(BOX, 'flex items-center justify-between border-l-4 p-4 shadow-sm transition-all hover:shadow-md sm:p-5', border)}>
      <div className="min-w-0">
        <span className="block truncate text-xs font-semibold text-slate-600 dark:text-slate-300">{label}</span>
        <div className="mt-1 font-mono text-2xl font-bold leading-none tabular-nums text-slate-900 dark:text-white">{loading ? <Skel className={clsx('h-8', skel)} /> : value}</div>
        {children}
      </div>
      <div className={clsx('flex h-11 w-11 shrink-0 items-center justify-center rounded-xl', iconCls)}><Icon size={22} /></div>
    </div>
  );
}

export default function PlateStatistics({ title = 'Thống kê' }) {
  const [cam, setCam] = useState('all');
  const tr = useTimeRange();
  const q = useApi('/ai-services/PLATE/statistics', { plate_recognition: 'detected', from: tr.api.from, to: tr.api.to, ...(cam !== 'all' && { camera_id: cam }) });
  const raw = q.data?.kpi ? q.data : unwrap(q.data) || {};
  const loading = q.isLoading || q.isFetching;

  const camOpts = useMemo(() => {
    const src = Array.isArray(raw.available_cameras) ? raw.available_cameras : Array.isArray(raw.cameras) ? raw.cameras : [];
    return [{ id: 'all', name: 'Tất cả cổng & camera' }, ...src.filter((c) => c?.id).map((c) => ({ id: String(c.id), name: c.name || c.code || String(c.id) }))];
  }, [raw]);
  const k = raw.kpi || {};
  const n = (v) => Number(v ?? 0);
  const pct = raw.vehicle_breakdown?.percentages || {};
  const cams = (Array.isArray(raw.cameras) ? raw.cameras : []).map((c) => {
    const flow = n(c.flow_rate);
    const off = String(c.status || '').toUpperCase() === 'OFFLINE';
    const dense = !off && flow > 50;
    return {
      id: String(c.id), name: c.name || c.code || String(c.id), area: c.area_name || c.code || '—', flow,
      label: off ? 'Mất kết nối' : dense ? 'Đông đúc' : flow > 0 ? 'Bình thường' : 'Thông thoáng',
      cls: off ? 'text-slate-600 bg-slate-100 border-slate-300 dark:text-slate-300 dark:bg-slate-800/70 dark:border-slate-700'
        : dense ? 'text-amber-700 bg-amber-50 border-amber-200 dark:text-amber-300 dark:bg-amber-950/40 dark:border-amber-800/60'
          : 'text-emerald-700 bg-emerald-50 border-emerald-200 dark:text-emerald-300 dark:bg-emerald-950/40 dark:border-emerald-800/60',
    };
  });
  const slots = (Array.isArray(raw.hourly_flow?.slots) && raw.hourly_flow.slots.length ? raw.hourly_flow.slots : EMPTY_SLOTS)
    .map((s) => ({ hour: s.hour, count: n(s.count), h: n(s.height_pct), peak: !!s.is_peak }));
  const events = Array.isArray(raw.recent_events) ? raw.recent_events : [];
  const fmtTime = (t) => (t ? (tr.preset === 'today' ? dTime(t) : `${dDate(t)} ${dTime(t)}`) : 'Vừa xong');

  return (
    <div className="box-border flex w-full min-w-0 max-w-full flex-col gap-4 font-sans text-slate-900 dark:text-[#e8eefb]">
      <div className={clsx(BOX, 'flex flex-col justify-between gap-4 p-4 shadow-sm sm:p-5 md:flex-row md:items-center')}>
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-sky-100 bg-sky-50 text-sky-600 dark:border-sky-800/50 dark:bg-sky-950/40 dark:text-sky-400"><BarChart3 size={22} /></div>
          <div>
            <h1 className="m-0 text-base font-bold tracking-tight text-slate-900 dark:text-white sm:text-lg">{title}</h1>
            <div className="mt-0.5 text-xs font-normal text-slate-500 dark:text-slate-400">Theo dõi lưu lượng phương tiện, trạng thái kiểm soát và cảnh báo an toàn giao thông</div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select value={cam} onChange={(e) => setCam(e.target.value)} aria-label="Tất cả cổng & camera"
            className="cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-[0_1px_rgb(0_0_0/0.05)] focus:border-sky-500 focus:outline-none dark:border-[#1b2740] dark:bg-[#0c1220] dark:text-slate-200">
            {camOpts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <RangeTabs tr={tr} />
          <button type="button" onClick={() => q.refetch()} disabled={loading} title="Làm mới"
            className="cursor-pointer rounded-xl border border-slate-200 bg-white p-2 text-slate-600 shadow-[0_1px_rgb(0_0_0/0.05)] transition-colors hover:text-sky-600 dark:border-[#1b2740] dark:bg-[#0c1220] dark:text-slate-300 dark:hover:text-sky-400">
            <RefreshCw size={15} className={loading ? 'animate-spin text-sky-600' : ''} />
          </button>
        </div>
      </div>

      {q.error && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs font-medium text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/30 dark:text-rose-300">
          <span>{q.error.message || 'Không thể tải dữ liệu thống kê biển số'}</span>
          <button type="button" onClick={() => q.refetch()} className="cursor-pointer rounded-lg bg-rose-600 px-3 py-1.5 font-semibold text-white transition-colors hover:bg-rose-500">Thử lại</button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi border="border-l-sky-500" label="Tổng lượt xe qua cổng" value={n(k.total_detections)} loading={q.isLoading} skel="w-20" icon={Car} iconCls="bg-sky-50 text-sky-600 dark:bg-sky-900/30 dark:text-sky-400">
          <div className="mt-1.5 flex items-center gap-3 text-[11px] font-semibold">
            <span className="inline-flex items-center gap-0.5 text-emerald-600 dark:text-emerald-400"><ArrowDownLeft size={13} /> Vào: {n(k.in_count)}</span>
            <span className="inline-flex items-center gap-0.5 text-sky-600 dark:text-sky-400"><ArrowUpRight size={13} /> Ra: {n(k.out_count)}</span>
          </div>
        </Kpi>
        <Kpi border="border-l-emerald-500" label="Biển số duy nhất" value={n(k.unique_plates)} loading={q.isLoading} skel="w-16" icon={Hash} iconCls="bg-emerald-50 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400">
          <div className="mt-1.5 flex items-center gap-3 text-[11px] font-semibold">
            <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400"><ShieldCheck size={13} /> Whitelist: {n(k.whitelisted_unique)}</span>
            <span className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300"><Users size={13} /> Vãng lai: {n(k.visitor_unique)}</span>
          </div>
        </Kpi>
        <Kpi border="border-l-indigo-500" label="Container & Xe tải logistics" value={n(k.heavy_vehicles_count)} loading={q.isLoading} skel="w-12" icon={Truck} iconCls="bg-indigo-50 text-indigo-600 dark:bg-indigo-900/30 dark:text-indigo-400">
          <span className="mt-1.5 inline-flex items-center gap-1 truncate text-[11px] font-medium text-slate-500 dark:text-slate-400"><TrendingUp size={13} className="shrink-0 text-indigo-600 dark:text-indigo-400" /> Tỷ trọng {n(k.heavy_share_pct)}% phương tiện</span>
        </Kpi>
        <Kpi border="border-l-rose-500" label="Cảnh báo an toàn & Vi phạm" value={n(k.total_alerts)} loading={q.isLoading} skel="w-14" icon={AlertTriangle} iconCls="bg-rose-50 text-rose-600 dark:bg-rose-900/30 dark:text-rose-400">
          <div className="mt-1.5 flex items-center gap-2 text-[11px] font-semibold">
            <span className="text-rose-600 dark:text-rose-400">Blacklist: {n(k.blacklist_hits)}</span>
            <span className="text-amber-600 dark:text-amber-400">Vi phạm: {n(k.traffic_violations)}</span>
          </div>
        </Kpi>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className={clsx(BOX, 'flex flex-col justify-between p-4 shadow-sm sm:p-5 lg:col-span-2')}>
          <div>
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800/80">
              <div className="flex items-center gap-2"><Navigation size={18} className="text-sky-600 dark:text-sky-400" /><h2 className="m-0 text-sm font-bold text-slate-900 dark:text-white">Tình trạng các Chốt Kiểm Soát &amp; Trục Đường</h2></div>
            </div>
            {cams.length === 0 ? <div className="py-8 text-center text-xs text-slate-400">Chưa có camera nhận diện biển số nào đang hoạt động.</div> : (
              <div className="grid max-h-[320px] grid-cols-1 gap-3 overflow-y-auto pr-1 sm:grid-cols-2">
                {cams.map((c) => (
                  <div key={c.id} className={clsx(SUB, 'flex flex-col justify-between rounded-xl p-3.5 transition-all hover:border-sky-400 hover:shadow-sm dark:hover:border-sky-500')}>
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="block truncate text-xs font-bold text-slate-900 dark:text-white">{c.name}</span>
                        <span className="block truncate text-[11px] text-slate-500 dark:text-slate-400">Khu vực: {c.area}</span>
                      </div>
                      <span className={clsx('shrink-0 rounded-md border px-2.5 py-0.5 text-[11px] font-bold', c.cls)}>{c.label}</span>
                    </div>
                    <div className="mt-3 flex items-center justify-between border-t border-slate-200/70 pt-2.5 text-xs dark:border-slate-700/60">
                      <div><span className="block text-[10px] text-slate-400">Lượt quét biển số</span><span className="font-mono font-bold tabular-nums text-slate-800 dark:text-slate-200">{c.flow} lượt</span></div>
                      <div className="text-right"><span className="block text-[10px] text-slate-400">Kiểm soát an ninh</span><span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">Tự động 24/7</span></div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="mt-4 border-t border-slate-100 pt-3 dark:border-slate-800/80">
            <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
              {[[Truck, 'Xe Container', pct.container, 'bg-indigo-50 text-indigo-600 dark:bg-indigo-900/30 dark:text-indigo-400'],
                [Truck, 'Xe tải & Xe bồn', pct.truck, 'bg-sky-50 text-sky-600 dark:bg-sky-900/30 dark:text-sky-400'],
                [Car, 'Xe con (Ô tô)', pct.car, 'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400'],
                [Bike, 'Xe máy / Xe 2 bánh', pct.bike, 'bg-amber-50 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400']].map(([I, l, v, cls]) => (
                <div key={l} className={clsx(SUB, 'flex items-center gap-3 rounded-xl p-3 shadow-[0_1px_rgb(0_0_0/0.05)]')}>
                  <div className={clsx('flex h-8 w-8 shrink-0 items-center justify-center rounded-lg', cls)}><I size={18} /></div>
                  <div><span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">{l}</span><span className="font-mono font-bold text-slate-900 dark:text-white">{n(v)}%</span></div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className={clsx(BOX, 'flex flex-col justify-between p-4 shadow-sm sm:p-5')}>
          <div>
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800/80">
              <div className="flex items-center gap-2"><Clock size={18} className="text-sky-600 dark:text-sky-400" /><h2 className="m-0 text-sm font-bold text-slate-900 dark:text-white">Lưu lượng Ra / Vào theo khung giờ</h2></div>
            </div>
            <div className="flex h-44 items-end justify-between gap-1.5 border-b border-slate-200 px-1 pt-4 dark:border-slate-700/80">
              {slots.map((s) => (
                <div key={s.hour} className="group flex h-full flex-1 flex-col items-center justify-end gap-1.5">
                  <span className="font-mono text-[10px] font-semibold text-slate-600 opacity-80 group-hover:opacity-100 dark:text-slate-300">{s.count}</span>
                  <div style={{ height: `${s.count > 0 ? Math.max(s.h, 8) : 4}%` }}
                    className={clsx('w-full max-w-[22px] rounded-t transition-all', s.peak ? 'bg-rose-500 shadow-sm group-hover:bg-rose-400' : s.count > 0 ? 'bg-sky-500 shadow-sm group-hover:bg-sky-400' : 'bg-slate-200 dark:bg-slate-800')} />
                  <span className="text-[9px] font-medium text-slate-500 transition-colors group-hover:text-slate-800 dark:text-slate-400 dark:group-hover:text-slate-200">{s.hour}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3 text-xs dark:border-slate-800/80">
            {[['Cao điểm sáng:', raw.hourly_flow?.morning_peak], ['Cao điểm chiều:', raw.hourly_flow?.afternoon_peak]].map(([l, v]) => (
              <div key={l} className={clsx(SUB, 'rounded-xl p-2.5 shadow-[0_1px_rgb(0_0_0/0.05)]')}>
                <span className="block text-[11px] text-slate-500 dark:text-slate-400">{l}</span>
                <span className="font-mono text-xs font-bold text-slate-900 dark:text-white">{v || '—'}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className={clsx(BOX, 'p-4 shadow-sm sm:p-5')}>
        <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800/80">
          <div className="flex items-center gap-2"><Car size={18} className="text-sky-600 dark:text-sky-400" /><h2 className="m-0 text-sm font-bold text-slate-900 dark:text-white">Nhật ký Phương Tiện &amp; Cảnh báo (Real-time)</h2></div>
        </div>
        {events.length === 0 ? <div className="py-8 text-center text-xs text-slate-400">Chưa có dữ liệu sự kiện biển số trong khung giờ đã chọn</div> : (
          <div className="space-y-2">
            {events.map((t, i) => {
              const r = String(t.vehicle_type || '').toUpperCase();
              const bike = r.includes('MOTOR') || r.includes('BIKE') || r.includes('MÁY');
              const cont = r.includes('CONT');
              const truck = !cont && (r.includes('TRUCK') || r.includes('LORRY') || r.includes('BUS') || r.includes('TẢI') || r.includes('BỒN'));
              const label = cont ? 'Container' : truck ? 'Xe tải' : bike ? 'Xe máy' : 'Ô tô';
              const d = String(t.direction || '').trim().toUpperCase();
              const isIn = d === 'IN' || d === 'VAO' || d === 'VÀO'; const isOut = d === 'OUT' || d === 'RA';
              const I = cont || truck ? Truck : bike ? Bike : Car;
              return (
                <div key={t.id ?? `plate-ev-${i}`} className={clsx(SUB, 'flex items-center justify-between rounded-xl p-3 text-xs shadow-[0_1px_rgb(0_0_0/0.05)] transition-all hover:border-sky-400 dark:hover:border-sky-500')}>
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-sky-100 bg-sky-50 text-sky-600 dark:border-sky-800/50 dark:bg-sky-900/30 dark:text-sky-400"><I size={17} /></div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md border border-slate-200 bg-white px-2.5 py-1 font-mono text-xs font-bold tracking-wider text-slate-900 shadow-[0_1px_rgb(0_0_0/0.05)] dark:border-slate-700 dark:bg-slate-900 dark:text-white">{plateText(t) || 'Không rõ'}</span>
                        <span className="font-semibold text-slate-700 dark:text-slate-300">{label}</span>
                        {t.is_blacklisted ? <span className="rounded bg-rose-600 px-2 py-0.5 text-[11px] font-bold text-white">Blacklist</span> : t.is_whitelisted ? <span className="rounded bg-emerald-600 px-2 py-0.5 text-[11px] font-bold text-white">Whitelist</span> : null}
                      </div>
                      <span className="mt-0.5 block truncate text-[11px] text-slate-500 dark:text-slate-400">{t.camera_name || t.camera_code || 'Chốt cổng'} · {fmtTime(t.event_time)}</span>
                    </div>
                  </div>
                  {(isIn || isOut) && (
                    <span className={clsx('shrink-0 rounded-lg border px-2.5 py-1 text-xs font-semibold', isOut ? 'border-sky-200/90 bg-sky-50 text-sky-700 dark:border-sky-800/60 dark:bg-sky-950/40 dark:text-sky-300' : 'border-emerald-200/90 bg-emerald-50 text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300')}>{isOut ? 'Xe ra' : 'Xe vào'}</span>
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
