// Lịch sử nhận diện biển số (bản gốc: PlateHistory).
import { useMemo, useState } from 'react';
import clsx from 'clsx';
import { History, Search, Hash, ArrowUpDown, Car, Camera, Shield, Palette, Eye, MapPin, Clock, Truck, Tag, Users } from 'lucide-react';
import { useApi, listOf, unwrap } from '@/lib/api';
import { Panel, PanelTitle, Field, TextInput, SelectBox, TableWrap, THead, Th, TBody, Tr, Td, EmptyRow, LoadingBlock, ErrorBlock, Pagination, RowIconButton } from '../components/kit';
import { SnapshotThumb, EventDetailModal } from '../components/overlays';
import { useTimeRange, TimeBar, useHistory, useCameraOptions, dDate, dTime, exportCsv } from '../components/history';
import { vehicleLabel, colorLabel, normPlate, plateText, hasPlate, cameraOf, brandOf, vehicleColorOf, plateColorOf, sceneSrc, plateCropSrc, directionOf } from './plateUtils';
import JourneyMapModal from './JourneyMapModal';
import { DirectionBadge } from './ui';

const PLATE_COLOR_CLS = {
  WHITE: 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700',
  YELLOW: 'bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700',
  BLUE: 'bg-blue-100 dark:bg-blue-950/50 text-blue-800 dark:text-blue-300 border border-blue-300 dark:border-blue-700',
  RED: 'bg-red-100 dark:bg-red-950/50 text-red-800 dark:text-red-300 border border-red-300 dark:border-red-700',
};
const PLATE_COLOR_LABEL = { WHITE: 'Trắng', YELLOW: 'Vàng', BLUE: 'Xanh dương', RED: 'Đỏ', GREEN: 'Xanh lá', BLACK: 'Đen' };

function PlateColorBadge({ value }) {
  if (!value || value === '-' || value === '—') return <span className="font-mono text-slate-400">—</span>;
  const k = String(value).toUpperCase().trim();
  return (
    <span className={clsx('inline-flex items-center whitespace-nowrap rounded px-2 py-0.5 text-xs font-semibold',
      PLATE_COLOR_CLS[k] || 'border border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300')}>
      {PLATE_COLOR_LABEL[k] || value}
    </span>
  );
}


const all = (v) => v === 'all';
const eqU = (a, b) => String(a || '').toUpperCase().trim() === String(b || '').toUpperCase().trim();

export default function PlateHistory({ title = 'Lịch sử nhận diện' }) {
  const [q, setQ] = useState('');
  const [recog, setRecog] = useState('detected');
  const [dir, setDir] = useState('all');
  const [vtype, setVtype] = useState('all');
  const [cam, setCam] = useState('all');
  const [listStatus, setListStatus] = useState('all');
  const [brand, setBrand] = useState('all');
  const [color, setColor] = useState('all');
  const [auto, setAuto] = useState(false);
  const [detail, setDetail] = useState(null);
  const [journey, setJourney] = useState(null);
  const tr = useTimeRange();

  const wl = useApi('/ai-services/PLATE/whitelist', { limit: 500, offset: 0 });
  const wlSet = useMemo(() => new Set(listOf(wl.data).filter((x) => x?.is_active !== false).map((x) => normPlate(x?.license_plate_text)).filter(Boolean)), [wl.data]);
  const filtersQ = useApi('/ai-services/PLATE/history-filters', vtype !== 'all' ? { vehicle_type: vtype } : undefined);
  const fopts = unwrap(filtersQ.data) || {};
  const brands = Array.isArray(fopts.manufacturers) ? fopts.manufacturers : [];
  const colors = Array.isArray(fopts.vehicle_colors) ? fopts.vehicle_colors : [];

  const extra = {
    plate_recognition: recog,
    ...(!all(dir) && { direction: dir }), ...(!all(listStatus) && { plate_list_status: listStatus }),
    ...(!all(vtype) && { vehicle_type: vtype }), ...(!all(brand) && { manufacturer: brand }), ...(!all(color) && { vehicle_color: color }),
  };
  const h = useHistory('/ai-services/PLATE/history', {
    tr, q, cameraId: cam, auto, extra,
    match: (r, s) => {
      const n = normPlate(s);
      return [plateText(r), r.license_plate_text, r.normalized_license_plate, r.chassis_number, r.vehicle_owner_name, r.camera_code, r.camera_name]
        .some((v) => { const t = String(v || '').toLowerCase(); return t && (t.includes(s) || (n && normPlate(t).includes(n))); });
    },
    filter: (r) => !((recog === 'detected' && !hasPlate(r)) || (recog === 'undetected' && hasPlate(r))
      || (!all(dir) && !eqU(r.direction, dir)) || (!all(vtype) && !eqU(r.vehicle_type, vtype))
      || (!all(brand) && !eqU(r.manufacturer, brand)) || (!all(color) && !eqU(r.vehicle_color, color))
      || (listStatus === 'blacklist' && !r.is_blacklisted) || (listStatus === 'whitelist' && !r.is_whitelisted)),
  });
  const cams = useCameraOptions('PLATE', h.all);
  const { isLoading, isFetching, error, refetch } = h.query;
  const set = (fn) => (v) => { fn(v); h.reset(); };

  const onExport = () => exportCsv('LichSu_PhuongTien', ['STT', 'Ngày', 'Thời gian', 'Biển số', 'Màu biển số', 'Hướng', 'Phân loại danh sách', 'Loại xe', 'Hãng xe', 'Màu xe', 'Camera', 'Vị trí'],
    h.rows.map((r, i) => {
      const t = r.event_time || r.created_at;
      const d = directionOf(r.direction);
      const cls = r.is_blacklisted ? 'Danh sách đen' : r.is_whitelisted || wlSet.has(normPlate(plateText(r))) ? 'Danh sách trắng' : 'Vãng lai / Thường';
      return [i + 1, dDate(t), dTime(t), hasPlate(r) ? plateText(r) : 'Chưa xác định', PLATE_COLOR_LABEL[String(plateColorOf(r)).toUpperCase()] || '—', d === 'IN' ? 'Vào' : d === 'OUT' ? 'Ra' : r.direction || '—', cls,
        vehicleLabel(r.vehicle_type), brandOf(r), colorLabel(vehicleColorOf(r)), r.camera_name || r.camera_code || '—', r.camera_location || r.location_zone || r.zone_name || r.area_name || '—'];
    }));

  return (
    <Panel>
      <div className="flex flex-col gap-4 border-b border-line pb-3">
        <PanelTitle icon={History} title={title} />
        <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2 md:grid-cols-4 xl:grid-cols-8">
          <Field icon={Search} label="Tìm kiếm">
            <TextInput icon={Search} value={q} onChange={(e) => { setQ(e.target.value); h.reset(); }} onClear={() => setQ('')} placeholder="Tìm theo biển số, camera..." />
          </Field>
          <Field icon={Hash} label="Nhận diện biển">
            <SelectBox value={recog} onChange={set(setRecog)} title="Lọc theo trạng thái nhận diện biển số"
              options={[{ value: 'detected', label: 'Có biển số' }, { value: 'all', label: 'Tất cả lượt xe' }, { value: 'undetected', label: 'Chưa rõ biển số' }]} />
          </Field>
          <Field icon={ArrowUpDown} label="Chiều xe">
            <SelectBox value={dir} onChange={set(setDir)} title="Bấm để lọc theo chiều đi này"
              options={[{ value: 'all', label: 'Tất cả chiều đi' }, { value: 'IN', label: 'Xe vào' }, { value: 'OUT', label: 'Xe ra' }]} />
          </Field>
          <Field icon={Car} label="Loại phương tiện">
            <SelectBox value={vtype} onChange={set(setVtype)} title="Bấm để lọc theo loại phương tiện này"
              options={[{ value: 'all', label: 'Tất cả loại phương tiện' }, { value: 'CAR', label: 'Ô tô' }, { value: 'MOTORCYCLE', label: 'Xe máy' }, { value: 'TRUCK', label: 'Xe tải' }, { value: 'BUS', label: 'Xe khách' }]} />
          </Field>
          <Field icon={Camera} label="Thiết bị">
            <SelectBox value={cam} onChange={set(setCam)} title="Bấm để lọc theo camera này" options={[{ value: 'all', label: 'Tất cả thiết bị' }, ...cams]} />
          </Field>
          <Field icon={Shield} label="Phân loại biển số">
            <SelectBox value={listStatus} onChange={set(setListStatus)} title="Bấm để lọc theo trạng thái biển số này"
              options={[{ value: 'all', label: 'Tất cả biển số' }, { value: 'blacklist', label: 'Blacklist' }, { value: 'whitelist', label: 'Whitelist' }]} />
          </Field>
          <Field icon={Car} label="Hãng xe">
            <SelectBox value={brand} onChange={set(setBrand)} title="Bấm để lọc theo hãng xe này" options={[{ value: 'all', label: 'Tất cả hãng xe' }, ...brands.map((b) => ({ value: b, label: b }))]} />
          </Field>
          <Field icon={Palette} label="Màu phương tiện">
            <SelectBox value={color} onChange={set(setColor)} title="Bấm để lọc theo màu xe này" options={[{ value: 'all', label: 'Tất cả màu' }, ...colors.map((c) => ({ value: c, label: colorLabel(c) }))]} />
          </Field>
        </div>
        <TimeBar tr={tr} auto={auto} setAuto={setAuto} onExport={onExport} onRefresh={() => refetch()} loading={isFetching} />
      </div>

      {isLoading ? <LoadingBlock label="Đang tải..." /> : error ? <ErrorBlock message={error.message} onRetry={() => refetch()} /> : (
        <TableWrap minWidth={1360}>
          <THead>
            <Th align="center" className="w-[56px] min-w-[56px] max-w-[56px]">STT</Th>
            <Th className="w-[145px] min-w-[145px]">Biển số</Th>
            <Th className="w-[105px] min-w-[105px]">Ngày</Th>
            <Th className="w-[105px] min-w-[105px]">Giờ</Th>
            <Th className="w-[20%] min-w-[170px]">Camera / Vị trí</Th>
            <Th className="w-[100px] min-w-[100px]">Màu biển số</Th>
            <Th align="center" className="w-[110px] min-w-[110px]">Chiều xe</Th>
            <Th className="w-[130px] min-w-[130px]">Phương tiện</Th>
            <Th className="w-[110px] min-w-[110px]">Hãng xe</Th>
            <Th className="w-[100px] min-w-[100px]">Màu phương tiện</Th>
            <Th align="center" className="w-[110px] min-w-[110px]">Ảnh biển số</Th>
            <Th align="center" className="w-[105px] min-w-[105px]">Ảnh toàn cảnh</Th>
            <Th align="center" className="w-[80px] min-w-[80px]">Thao tác</Th>
          </THead>
          <TBody>
            {h.rows.length === 0 ? <EmptyRow colSpan={13} icon={Car} title="Chưa có lượt nhận diện biển số" /> : h.rows.map((t, s) => {
              const time = t.event_time || t.created_at;
              const crop = plateCropSrc(t);
              const scene = sceneSrc(t);
              const plate = plateText(t);
              const ok = hasPlate(t);
              const black = ok && !!t.is_blacklisted;
              const white = ok && (!!t.is_whitelisted || wlSet.has(normPlate(plate)));
              return (
                <Tr key={t.id ?? s} className={black ? 'bg-red-50/70 text-red-800 hover:bg-red-100/80 dark:bg-red-950/30 dark:text-red-300 dark:hover:bg-red-900/40' : white ? 'bg-emerald-50/70 text-emerald-800 hover:bg-emerald-100/80 dark:bg-emerald-950/30 dark:text-emerald-300 dark:hover:bg-emerald-900/40' : ''}>
                  <Td align="center" className="font-mono text-xs text-slate-500 dark:text-slate-400">{h.page.offset + s + 1}</Td>
                  <Td>
                    <div className="inline-flex flex-wrap items-center gap-2">
                      <code className={clsx('rounded border px-2.5 py-0.5 font-mono text-xs font-bold',
                        black ? 'border-red-300 bg-red-100 text-red-700 dark:border-red-800 dark:bg-red-950/50'
                          : white ? 'border-emerald-300 bg-emerald-100 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/50'
                            : ok ? 'border-slate-300 bg-slate-100 text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100'
                              : 'border-slate-200 bg-slate-50 text-slate-400 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-500')}>{ok ? plate : 'Biển không xác định'}</code>
                      {black && <span className="inline-flex items-center rounded bg-red-600 px-2 py-0.5 text-xs font-bold text-white">Blacklist</span>}
                      {white && <span className="inline-flex items-center rounded bg-emerald-600 px-2 py-0.5 text-xs font-bold text-white">Whitelist</span>}
                    </div>
                  </Td>
                  <Td className="font-mono text-xs font-medium text-slate-800 dark:text-slate-100">{dDate(time)}</Td>
                  <Td className="font-mono text-xs text-slate-600 dark:text-slate-300">{dTime(time)}</Td>
                  <Td className="break-words text-xs font-semibold text-slate-900 dark:text-slate-100">
                    <div className="flex items-center gap-1.5 whitespace-nowrap"><Camera size={13} className="shrink-0 text-slate-400 dark:text-slate-500" /><span>{cameraOf(t)}</span></div>
                  </Td>
                  <Td className="text-xs text-slate-700 dark:text-slate-300"><PlateColorBadge value={plateColorOf(t)} /></Td>
                  <Td align="center"><DirectionBadge value={t.direction || t.payload?.direction} /></Td>
                  <Td className="text-xs font-medium text-slate-800 dark:text-slate-200">{vehicleLabel(t.vehicle_type)}</Td>
                  <Td className="text-xs text-slate-700 dark:text-slate-300">{brandOf(t)}</Td>
                  <Td className="text-xs text-slate-700 dark:text-slate-300">{colorLabel(vehicleColorOf(t))}</Td>
                  <Td align="center">{crop ? <SnapshotThumb src={crop} alt="Ảnh biển số" className="mx-auto h-11 w-20 overflow-hidden rounded-md border border-slate-200 bg-slate-950 object-contain p-0.5 dark:border-slate-800" /> : <span className="text-xs text-slate-400">—</span>}</Td>
                  <Td align="center">{scene ? <SnapshotThumb src={scene} alt="Ảnh toàn cảnh" header={cameraOf(t)} className="mx-auto h-11 w-16 overflow-hidden rounded-md border border-slate-200 bg-slate-900 dark:border-slate-800" /> : <span className="text-xs text-slate-400">—</span>}</Td>
                  <Td align="center">
                    <div className="inline-flex items-center justify-center gap-1.5">
                      <RowIconButton icon={Eye} title="Chi tiết" onClick={() => setDetail(t)} />
                      {ok && <RowIconButton icon={MapPin} title="Lộ trình" onClick={() => setJourney({ plate, from: tr.range.from, to: tr.range.to })} />}
                    </div>
                  </Td>
                </Tr>
              );
            })}
          </TBody>
        </TableWrap>
      )}
      {h.rows.length > 0 && (
        <Pagination offset={h.page.offset} limit={h.page.limit} total={h.total} count={h.rows.length} unit="lượt nhận diện" limitLabel="Hiển thị mỗi trang"
          onOffset={(o) => h.setPage((p) => ({ ...p, offset: o }))} onLimit={(l) => h.setPage({ limit: l, offset: 0 })} />
      )}

      <EventDetailModal event={detail} onClose={() => setDetail(null)} title="Chi tiết sự kiện biển số" image={detail ? sceneSrc(detail) || plateCropSrc(detail) : null}
        fields={[
          { key: 'event_time', label: 'Giờ', icon: Clock, render: (_, e) => { const v = e.event_time || e.created_at; return v ? `${dTime(v)} ${dDate(v)}` : '-'; } },
          { key: 'direction', label: 'Chiều xe', icon: ArrowUpDown, render: (_, e) => <DirectionBadge value={e.direction || e.payload?.direction} /> },
          { key: 'camera_name', label: 'Camera / Vị trí', icon: Camera, render: (_, e) => cameraOf(e) },
          { key: 'license_plate_text', label: 'Biển số', icon: Hash, render: (_, e) => (hasPlate(e) ? <code className="font-mono text-[15px] font-bold">{plateText(e)}</code> : 'Biển không xác định') },
          { key: 'vehicle_type', label: 'Loại phương tiện', icon: Truck, render: (v) => vehicleLabel(v) },
          { key: 'manufacturer', label: 'Hãng xe', icon: Tag, render: (_, e) => brandOf(e) },
          { key: 'vehicle_color', label: 'Màu phương tiện', icon: Palette, render: (_, e) => colorLabel(vehicleColorOf(e)) },
          { key: 'plate_color', label: 'Màu biển số', icon: Palette, render: (v) => (v ? PLATE_COLOR_LABEL[String(v).toUpperCase()] || v : '-') },
          { key: 'total_number_of_seats', label: 'Số chỗ', icon: Users },
        ]} />
      {journey && <JourneyMapModal plateNumber={journey.plate} fromTime={journey.from} toTime={journey.to} onClose={() => setJourney(null)} />}
    </Panel>
  );
}
