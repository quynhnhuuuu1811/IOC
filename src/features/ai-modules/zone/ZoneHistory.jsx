// Lịch Sử Giám Sát Vùng Cấm (bản gốc: ZoneHistory)
import { useState } from 'react';
import { History, Search, Camera, Shield, ShieldAlert, Eye, Clock, MapPin, User, Fingerprint } from 'lucide-react';
import { Panel, PanelTitle, Field, TextInput, SelectBox, TableWrap, THead, Th, TBody, Tr, Td, EmptyRow, LoadingBlock, ErrorBlock, Pagination, RowIconButton } from '../components/kit';
import { SnapshotThumb, EventDetailModal, snapshotOf } from '../components/overlays';
import { useTimeRange, TimeBar, useHistory, useCameraOptions, dDate, dTime, exportCsv } from '../components/history';

const UNKNOWN = /^(UNKNOWN|UNKOWN|UNIDENTIFIED|NONE|NULL|N\/A|NA)$|^(UNKNOWN_|OBJ_)/i;
export const entityLabel = (t) => (t === 'PERSON' ? 'Người' : t === 'VEHICLE' ? 'Phương tiện' : t || '-');
export const cameraOf = (a) => a.camera_name || a.camera_code || a.camera_location || a.location || a.location_zone || a.zone_name || a.area_name || '-';
const zoneOf = (a) => a.zone_name || a.zone_name_cached || '—';
export function identityOf(a) {
  const p = a.payload && typeof a.payload === 'object' ? a.payload : {};
  const t = String(a.entity_type || '').toUpperCase();
  const c = t === 'PERSON' ? [a.person_name, a.full_name, a.employee_name, a.person_identity, a.employee_code, p.person_name, p.person_identity, a.entity_id]
    : t === 'VEHICLE' ? [a.license_plate_text, a.plate_number, a.license_plate, a.plate, p.license_plate_text, p.license_plate, a.entity_id]
      : [a.person_name, a.person_identity, a.license_plate_text, a.plate_number, a.license_plate, a.entity_id];
  for (const v of c) { const s = v == null ? '' : String(v).trim(); if (s && !UNKNOWN.test(s)) return s; }
  return 'Chưa xác định';
}
const direction = (a) => ({ IN: 'Vào', OUT: 'Ra' }[String(a.direction || a.payload?.direction || '').toUpperCase()] || 'Xâm nhập');

export default function ZoneHistory({ moduleCode = 'ZONE' }) {
  const [q, setQ] = useState('');
  const [cam, setCam] = useState('all');
  const [auto, setAuto] = useState(false);
  const [detail, setDetail] = useState(null);
  const tr = useTimeRange();
  const h = useHistory(`/ai-services/${moduleCode}/history`, {
    tr, q, cameraId: cam, auto,
    match: (r, s) => `${cameraOf(r)} ${zoneOf(r)} ${identityOf(r)} ${r.camera_code ?? ''}`.toLowerCase().includes(s),
  });
  const cams = useCameraOptions(moduleCode, h.all);
  const { isLoading, isFetching, error, refetch } = h.query;

  const onExport = () => exportCsv('BaoCao_VungCam', ['STT', 'Ngày', 'Thời gian', 'Camera', 'Vùng cấm', 'Đối tượng', 'Thông tin đối tượng', 'Hành vi / Hướng'],
    h.rows.map((r, i) => [i + 1, dDate(r.event_time), dTime(r.event_time), cameraOf(r), zoneOf(r), entityLabel(r.entity_type), identityOf(r), direction(r)]));

  return (
    <Panel>
      <div className="flex flex-col gap-4 border-b border-line pb-3">
        <PanelTitle icon={History} title="Lịch Sử Giám Sát Vùng Cấm" />
        <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2 md:grid-cols-3">
          <Field icon={Search} label="Tìm kiếm">
            <TextInput icon={Search} value={q} onChange={(e) => { setQ(e.target.value); h.reset(); }} onClear={() => setQ('')} placeholder="Từ khóa (tên vùng, camera...)" />
          </Field>
          <Field icon={Camera} label="Thiết bị">
            <SelectBox value={cam} onChange={(v) => { setCam(v); h.reset(); }} title="Lọc theo camera" options={[{ value: 'all', label: 'Tất cả thiết bị' }, ...cams]} />
          </Field>
        </div>
        <TimeBar tr={tr} auto={auto} setAuto={setAuto} onExport={onExport} onRefresh={() => refetch()} loading={isFetching} />
      </div>

      {isLoading ? <LoadingBlock /> : error ? <ErrorBlock message={error.message || 'Không thể tải lịch sử vùng cấm'} onRetry={() => refetch()} /> : (
        <TableWrap minWidth={760}>
          <THead>
            <Th align="center" className="w-[64px]">STT</Th>
            <Th className="w-[125px]">Ngày</Th>
            <Th className="w-[125px]">Thời gian</Th>
            <Th className="w-[28%] min-w-[180px]">Vị trí camera</Th>
            <Th className="w-[28%] min-w-[180px]">Vùng cấm</Th>
            <Th className="min-w-[90px]">Loại đối tượng</Th>
            <Th className="min-w-[140px]">Định danh / Biển số</Th>
            <Th align="center" className="w-[110px]">Ảnh</Th>
            <Th align="center" className="w-[88px]">Thao tác</Th>
          </THead>
          <TBody>
            {h.rows.length === 0 ? <EmptyRow colSpan={9} icon={Shield} title="Chưa có sự kiện vùng cấm nào" /> : h.rows.map((t, n) => (
              <Tr key={`${t.id}-${n}`}>
                <Td align="center" className="font-mono text-xs text-slate-500 dark:text-slate-400">{h.page.offset + n + 1}</Td>
                <Td className="font-mono text-xs font-medium text-slate-800 dark:text-slate-100">{dDate(t.event_time)}</Td>
                <Td className="font-mono text-xs text-slate-600 dark:text-slate-300">{dTime(t.event_time)}</Td>
                <Td className="whitespace-normal break-words text-xs font-semibold text-slate-900 dark:text-slate-100">{cameraOf(t)}</Td>
                <Td className="whitespace-normal break-words text-xs text-slate-700 dark:text-slate-300">{zoneOf(t)}</Td>
                <Td className="text-xs text-slate-700 dark:text-slate-300">{entityLabel(t.entity_type)}</Td>
                <Td className="whitespace-normal break-words text-xs text-slate-700 dark:text-slate-300">{identityOf(t)}</Td>
                <Td align="center"><SnapshotThumb src={snapshotOf(t)} className="mx-auto h-11 w-16 overflow-hidden rounded-md border border-slate-200 bg-slate-900 dark:border-slate-800" header={`${cameraOf(t)} — ${zoneOf(t)}`} /></Td>
                <Td align="center"><RowIconButton icon={Eye} title="Xem chi tiết" onClick={() => setDetail(t)} /></Td>
              </Tr>
            ))}
          </TBody>
        </TableWrap>
      )}
      <Pagination offset={h.page.offset} limit={h.page.limit} total={h.total} count={h.rows.length}
        onOffset={(o) => h.setPage((p) => ({ ...p, offset: o }))} onLimit={(l) => h.setPage({ limit: l, offset: 0 })} />

      <EventDetailModal event={detail} onClose={() => setDetail(null)} title="Chi tiết sự kiện vùng cấm" image={snapshotOf(detail)}
        fields={[
          { key: 'event_time', label: 'Thời gian', icon: Clock, render: (v) => `${dDate(v)} ${dTime(v)}` },
          { key: 'camera_name', label: 'Vị trí camera', icon: Camera, render: (_, e) => cameraOf(e) },
          { key: 'zone_name', label: 'Vùng cấm', icon: MapPin, render: (_, e) => zoneOf(e) },
          { key: 'entity_type', label: 'Loại đối tượng', icon: User, render: (v) => entityLabel(v) },
          { key: 'person_name', label: 'Định danh / Biển số', icon: Fingerprint, render: (_, e) => identityOf(e) },
          { key: 'direction', label: 'Hành vi / Hướng', icon: ShieldAlert, render: (_, e) => direction(e) },
        ]} />
    </Panel>
  );
}
