// Lịch sử đếm người (bản gốc: FootfallHistory): 4 thẻ tổng hợp + bộ lọc + bảng sự kiện.
import { useMemo, useState } from 'react';
import { Search, Camera, ArrowLeftRight, Users, Car, Activity, AlertTriangle, SlidersHorizontal, Eye, Clock, MapPin, LogIn, LogOut } from 'lucide-react';
import { Panel, Field, TextInput, SelectBox, TableWrap, THead, Th, TBody, Tr, Td, EmptyRow, LoadingBlock, ErrorBlock, Pagination, RowIconButton } from '../components/kit';
import { SnapshotThumb, EventDetailModal, snapshotOf } from '../components/overlays';
import { useTimeRange, TimeBar, useHistory, useCameraOptions, dDate, dTime, exportCsv } from '../components/history';
import { useDensityConfig, DensityConfigPanel } from './density';

const DIR = { IN: 'Vào', OUT: 'Ra' };
const VEHICLES = ['vehicle', 'car', 'motorbike', 'truck', 'bus', 'bicycle'];
const CARD = 'flex flex-col justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-900/40';
const CARD_T = 'text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300';
const K = 'text-2xs font-medium text-slate-500 dark:text-slate-400';
const V = 'font-mono text-lg font-bold';
const zoneOf = (e) => e.zone_name || e.payload?.zone_name || 'Khu vực chung';

export default function FootfallHistory() {
  const [q, setQ] = useState('');
  const [dir, setDir] = useState('all');
  const [cam, setCam] = useState('all');
  const [auto, setAuto] = useState(false);
  const [showCfg, setShowCfg] = useState(false);
  const [detail, setDetail] = useState(null);
  const density = useDensityConfig();
  const tr = useTimeRange();
  const h = useHistory('/ai-services/footfall/footfall-events', {
    tr, q, cameraId: cam, auto, dateKeys: ['from', 'to', 'from_time', 'to_time'],
    extra: { direction: dir !== 'all' ? dir : undefined },
    match: (r, s) => `${r.camera_name ?? ''} ${r.camera_code ?? ''} ${zoneOf(r)} ${r.entity_id ?? ''}`.toLowerCase().includes(s),
    filter: (r) => dir === 'all' || String(r.direction || '').toUpperCase() === dir,
  });
  const cams = useCameraOptions('FOOTFALL', h.all);
  const { isLoading, isFetching, error, refetch } = h.query;
  const summary = h.query.data?.summary;

  const stats = useMemo(() => {
    const rows = h.rows;
    const totalIn = summary?.total_in ?? rows.reduce((s, r) => s + (Number(r.count_in) || (String(r.direction).toUpperCase() === 'IN' ? 1 : 0)), 0);
    const totalOut = summary?.total_out ?? rows.reduce((s, r) => s + (Number(r.count_out) || (String(r.direction).toUpperCase() === 'OUT' ? 1 : 0)), 0);
    const vehicleCount = summary?.vehicle_count ?? rows.filter((r) => VEHICLES.includes(String(r.entity_type || r.object_type || '').toLowerCase())).length;
    const personCount = summary?.person_count ?? rows.length - vehicleCount;
    const byZone = new Map();
    for (const r of rows) {
      const k = `${zoneOf(r)}-${r.camera_code ?? ''}`;
      const z = byZone.get(k) ?? { zone_name: zoneOf(r), camera: r.camera_name || r.camera_code || '—', in: 0, out: 0 };
      z.in += Number(r.count_in) || 0; z.out += Number(r.count_out) || 0; byZone.set(k, z);
    }
    const zones = summary?.zones?.length ? summary.zones : [...byZone.values()];
    const occ = (z) => (Number(z.in ?? z.total_in) || 0) - (Number(z.out ?? z.total_out) || 0);
    return {
      totalIn, totalOut, net: Math.max(0, totalIn - totalOut), personCount, vehicleCount, totalEvents: summary?.total ?? h.total, zones,
      over: zones.filter((z) => occ(z) >= density.cfg.maxThreshold).length,
      under: zones.filter((z) => occ(z) <= density.cfg.minThreshold).length,
      cameras: new Set(rows.map((r) => r.camera_id).filter(Boolean)).size,
    };
  }, [h.rows, h.total, summary, density.cfg]);

  const onExport = () => exportCsv('LichSuDemNguoi', ['STT', 'Ngày', 'Thời gian', 'Thiết bị', 'Khu vực', 'Hướng', 'Số vào', 'Số ra'],
    h.rows.map((r, i) => [i + 1, dDate(r.event_time), dTime(r.event_time), r.camera_name || r.camera_code, zoneOf(r), DIR[String(r.direction).toUpperCase()] ?? r.direction, r.count_in ?? 0, r.count_out ?? 0]));

  return (
    <Panel>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className={CARD}>
          <div className="flex items-center justify-between"><span className={CARD_T}>Lưu lượng Vào / Ra</span><div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-500/10 text-sky-700 dark:text-sky-400"><ArrowLeftRight size={16} /></div></div>
          <div className="grid grid-cols-3 gap-2 pt-1">
            <div><div className={K}>Lượt vào</div><div className={`${V} text-emerald-700 dark:text-emerald-400`}>{stats.totalIn}</div></div>
            <div><div className={K}>Lượt ra</div><div className={`${V} text-rose-700 dark:text-rose-400`}>{stats.totalOut}</div></div>
            <div><div className={K}>Hiện diện</div><div className={`${V} text-sky-700 dark:text-sky-400`}>{stats.net}</div></div>
          </div>
        </div>
        <div className={CARD}>
          <div className="flex items-center justify-between"><span className={CARD_T}>Số hóa Người & Phương tiện</span><div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-700 dark:text-indigo-400"><Users size={16} /></div></div>
          <div className="grid grid-cols-2 gap-2 pt-1">
            <div className="flex items-center gap-2"><Users size={15} className="shrink-0 text-sky-500" /><div><div className={K}>Người</div><div className={`${V} text-slate-900 dark:text-slate-100`}>{stats.personCount}</div></div></div>
            <div className="flex items-center gap-2"><Car size={15} className="shrink-0 text-amber-500" /><div><div className={K}>Phương tiện</div><div className={`${V} text-slate-900 dark:text-slate-100`}>{stats.vehicleCount}</div></div></div>
          </div>
        </div>
        <div className={CARD}>
          <div className="flex items-center justify-between"><span className={CARD_T}>Điểm đo & Khu vực</span><div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"><Activity size={16} /></div></div>
          <div className="grid grid-cols-3 gap-2 pt-1">
            <div><div className={K}>Sự kiện</div><div className={`${V} text-slate-900 dark:text-slate-100`}>{stats.totalEvents}</div></div>
            <div><div className={K}>Khu vực</div><div className={`${V} text-slate-900 dark:text-slate-100`}>{stats.zones.length}</div></div>
            <div><div className={K}>Camera</div><div className={`${V} text-slate-900 dark:text-slate-100`}>{stats.cameras}</div></div>
          </div>
        </div>
        <div className={CARD}>
          <div className="flex items-center justify-between gap-2">
            <span className={`${CARD_T} flex items-center gap-1.5`}><AlertTriangle size={14} className={stats.over + stats.under > 0 ? 'text-rose-500' : 'text-amber-500'} /><span>Mật độ bất thường</span></span>
            <button type="button" onClick={() => setShowCfg((v) => !v)} className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-2xs font-semibold text-slate-600 hover:border-brand/50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"><SlidersHorizontal size={12} /><span>Ngưỡng</span></button>
          </div>
          <div className="grid grid-cols-2 gap-2 pt-1">
            <div className="flex items-center justify-between rounded-lg border border-rose-500/20 bg-rose-500/10 px-2.5 py-1.5"><span className="text-xs font-semibold text-rose-700 dark:text-rose-300">Quá đông (≥{density.cfg.maxThreshold})</span><span className="font-mono text-base font-bold text-rose-700 dark:text-rose-400">{stats.over}</span></div>
            <div className="flex items-center justify-between rounded-lg border border-amber-500/20 bg-amber-500/10 px-2.5 py-1.5"><span className="text-xs font-semibold text-amber-700 dark:text-amber-300">Quá vắng (≤{density.cfg.minThreshold})</span><span className="font-mono text-base font-bold text-amber-700 dark:text-amber-400">{stats.under}</span></div>
          </div>
        </div>
      </div>
      {showCfg && <DensityConfigPanel density={density} />}

      <div className="flex flex-col gap-4 border-b border-line pb-3">
        <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2 md:grid-cols-3">
          <Field icon={Search} label="Tìm kiếm">
            <TextInput icon={Search} value={q} onChange={(e) => { setQ(e.target.value); h.reset(); }} onClear={() => setQ('')} placeholder="Nhập camera / khu vực / entity..." />
          </Field>
          <Field icon={ArrowLeftRight} label="Hướng">
            <SelectBox value={dir} onChange={(v) => { setDir(v); h.reset(); }} options={[{ value: 'all', label: 'Tất cả hướng' }, { value: 'IN', label: 'Vào' }, { value: 'OUT', label: 'Ra' }]} />
          </Field>
          <Field icon={Camera} label="Thiết bị">
            <SelectBox value={cam} onChange={(v) => { setCam(v); h.reset(); }} title="Lọc theo camera" options={[{ value: 'all', label: 'Tất cả thiết bị' }, ...cams]} />
          </Field>
        </div>
        <TimeBar tr={tr} auto={auto} setAuto={setAuto} onExport={onExport} onRefresh={() => refetch()} loading={isFetching} />
      </div>

      {isLoading ? <LoadingBlock /> : error ? <ErrorBlock message={error.message || 'Không thể tải dữ liệu'} onRetry={() => refetch()} /> : (
        <TableWrap minWidth={980}>
          <THead>
            <Th align="center" className="w-[64px]">STT</Th>
            <Th className="w-[105px]">Ngày</Th>
            <Th className="w-[105px]">Thời gian</Th>
            <Th className="min-w-[140px]">Thiết bị</Th>
            <Th className="w-[35%] min-w-[160px]">Khu vực</Th>
            <Th align="center">Hướng</Th>
            <Th align="center">Số vào</Th>
            <Th align="center">Số ra</Th>
            <Th align="center" className="w-[100px]">Ảnh</Th>
            <Th align="center" className="w-[88px]">Thao tác</Th>
          </THead>
          <TBody>
            {h.rows.length === 0 ? <EmptyRow colSpan={10} icon={Users} title="Chưa có sự kiện đếm người" /> : h.rows.map((t, i) => {
              const d = String(t.direction || '').toUpperCase();
              return (
                <Tr key={`${t.id}-${i}`}>
                  <Td align="center" className="font-mono text-xs text-slate-500 dark:text-slate-400">{h.page.offset + i + 1}</Td>
                  <Td className="font-mono text-xs font-medium">{dDate(t.event_time)}</Td>
                  <Td className="font-mono text-xs text-slate-600 dark:text-slate-300">{dTime(t.event_time)}</Td>
                  <Td className="text-xs font-semibold">{t.camera_name || t.camera_code || '—'}</Td>
                  <Td className="text-xs">{zoneOf(t)}</Td>
                  <Td align="center"><span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${d === 'IN' ? 'border-emerald-500/20 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' : 'border-rose-500/20 bg-rose-500/15 text-rose-700 dark:text-rose-300'}`}>{DIR[d] ?? (d || '—')}</span></Td>
                  <Td align="center" className="font-mono text-xs font-bold text-emerald-700 dark:text-emerald-300">{t.count_in ?? 0}</Td>
                  <Td align="center" className="font-mono text-xs font-bold text-rose-700 dark:text-rose-300">{t.count_out ?? 0}</Td>
                  <Td align="center"><SnapshotThumb src={snapshotOf(t)} className="mx-auto h-11 w-16 overflow-hidden rounded-md border border-slate-200 bg-slate-900 dark:border-slate-800" /></Td>
                  <Td align="center"><RowIconButton icon={Eye} title="Xem chi tiết" onClick={() => setDetail(t)} /></Td>
                </Tr>
              );
            })}
          </TBody>
        </TableWrap>
      )}
      <Pagination offset={h.page.offset} limit={h.page.limit} total={h.total} count={h.rows.length}
        onOffset={(o) => h.setPage((p) => ({ ...p, offset: o }))} onLimit={(l) => h.setPage({ limit: l, offset: 0 })} />

      <EventDetailModal event={detail} onClose={() => setDetail(null)} title="Chi tiết sự kiện đếm người" image={snapshotOf(detail)}
        fields={[
          { key: 'event_time', label: 'Thời gian', icon: Clock, render: (v) => `${dDate(v)} ${dTime(v)}` },
          { key: 'camera_name', label: 'Thiết bị', icon: Camera, render: (_, e) => e.camera_name || e.camera_code },
          { key: 'zone_name', label: 'Khu vực', icon: MapPin, render: (_, e) => zoneOf(e) },
          { key: 'direction', label: 'Hướng', icon: ArrowLeftRight, render: (v) => DIR[String(v).toUpperCase()] ?? v },
          { key: 'count_in', label: 'Số vào', icon: LogIn },
          { key: 'count_out', label: 'Số ra', icon: LogOut },
        ]} />
    </Panel>
  );
}
