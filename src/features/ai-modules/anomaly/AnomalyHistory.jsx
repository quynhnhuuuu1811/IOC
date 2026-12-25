// Lịch sử phát hiện hành vi bất thường, dùng chung cho nhóm module CROWD/FIGHT/FALL/… (bản gốc: AnomalyHistory trong AIModuleDetail).
import { useState } from 'react';
import { History, Search, Camera, AlertTriangle, Eye, Clock, MapPin, Users, Waves } from 'lucide-react';
import { Panel, PanelTitle, Field, TextInput, SelectBox, TableWrap, THead, Th, TBody, Tr, Td, EmptyRow, LoadingBlock, ErrorBlock, Pagination, RowIconButton } from '../components/kit';
import { SnapshotThumb, EventDetailModal, snapshotOf } from '../components/overlays';
import { useTimeRange, TimeBar, useHistory, useCameraOptions, dDate, dTime, exportCsv } from '../components/history';

const TYPE_LABEL = {
  CROWD: 'Phát hiện đám đông', FIGHT: 'Ẩu đả', INTRUSION: 'Phát hiện leo trèo', CLIMBING: 'Phát hiện leo trèo', FALL: 'Té ngã', FALLING: 'Té ngã',
  DANGER_ZONE_HAND_INTRUSION: 'Đưa tay vào vùng nguy hiểm', HAND_IN_DANGER_ZONE: 'Đưa tay vào vùng nguy hiểm', HAND_INTRUSION: 'Đưa tay vào vùng nguy hiểm',
  SMOKING: 'Hút thuốc', LOITERING: 'Lảng vảng', RUNNING: 'Chạy nhanh', SUICIDE: 'Hành vi rủi ro cao', SUICIDE_ATTEMPT: 'Hành vi rủi ro cao', HIGH_RISK_BEHAVIOR: 'Hành vi rủi ro cao',
  WEAPON: 'Phát hiện vũ khí', LITTERING: 'Vứt rác bừa bãi', LITTER: 'Vứt rác bừa bãi', TRASH: 'Vứt rác bừa bãi', SIDEWALK: 'Lấn chiếm vỉa hè', ENCROACHMENT: 'Lấn chiếm vỉa hè',
  WATER_LEVEL: 'Giám sát mực nước', WATER_LEVEL_ALERT: 'Mực nước vượt ngưỡng', FLOOD: 'Cảnh báo ngập lụt', MUC_NUOC: 'Giám sát mực nước',
};
const norm = (s) => String(s || '').trim().toUpperCase().replace(/_DETECTION$|_GATHERING$/, '');
const SEVERITY = { CRITICAL: 'Nghiêm trọng', HIGH: 'Cao', MEDIUM: 'Trung bình', LOW: 'Thấp' };

/** Tiêu đề theo module như bản gốc. */
const TITLES = {
  CROWD_DETECTION: 'Lịch Sử Phát Hiện Đám Đông', FIGHT_DETECTION: 'Lịch Sử Phát Hiện Đánh Nhau', FALL_DETECTION: 'Lịch Sử Phát Hiện Té Ngã',
  SMOKING_DETECTION: 'Lịch Sử Phát Hiện Hút Thuốc', LITTERING_DETECTION: 'Lịch Sử Cảnh Báo Vứt Rác', SIDEWALK_ENCROACHMENT: 'Lịch Sử Cảnh Báo Lấn Chiếm Vỉa Hè',
  WATER_LEVEL_DETECTION: 'Lịch Sử Cảnh Báo Mực Nước', INTRUSION_DETECTION: 'Lịch Sử Phát Hiện Leo Trèo',
  WEAPON_DETECTION: 'Lịch Sử Phát hiện cầm hung khí', DANGER_ZONE_HAND_INTRUSION: 'Lịch Sử Phát hiện đưa tay vào vùng nguy hiểm', SUICIDE_ATTEMPT: 'Lịch Sử Phát hiện hành vi tự tử',
};

export function anomalyType(e, code) {
  for (const c of [e.event_type, e.payload?.type, e.alert_type, e.type, e.module_code, code]) {
    const k = norm(c); if (k && TYPE_LABEL[k]) return TYPE_LABEL[k];
  }
  return 'Sự kiện bất thường';
}
const severityOf = (e) => { const s = String(e.severity || e.payload?.severity || '').toUpperCase(); return SEVERITY[s] ?? (s || '—'); };
const cameraOf = (t) => t.camera_name || t.camera_code || t.camera_location || t.location || t.location_zone || t.zone_name || t.area_name || '';
const meta = (t) => ({ ...(t.anomaly_metadata || t.metadata || {}), ...(t.payload && typeof t.payload === 'object' ? t.payload : {}) });
const peopleOf = (t) => { const m = meta(t); const r = t.people_count ?? t.person_count ?? m.people_count ?? m.person_count ?? m.count; return r != null ? String(r) : '—'; };
const waterOf = (t) => { const m = meta(t); const r = m.water_level ?? t.water_level; return r == null || r === '' ? '—' : `${r} ${m.unit || ''}`.trim(); };

export default function AnomalyHistory({ moduleCode }) {
  const crowd = moduleCode === 'CROWD_DETECTION';
  const water = moduleCode === 'WATER_LEVEL_DETECTION';
  const areaOf = (d) => (crowd ? d.area_name || d.site_name || '—' : d.zone_name || d.site_name || '—');
  const [q, setQ] = useState('');
  const [cam, setCam] = useState('all');
  const [auto, setAuto] = useState(false);
  const [detail, setDetail] = useState(null);
  const tr = useTimeRange();
  // Bản gốc gọi /ai-services/<code thường>/history; dữ liệu ghi nằm ở đường dẫn chữ hoa (giống AIModuleDetail tải ban đầu).
  const h = useHistory(`/ai-services/${moduleCode}/history`, {
    tr, q, cameraId: cam, auto, dateKeys: ['from', 'to', 'from_time', 'to_time'],
    match: (r, s) => `${cameraOf(r)} ${areaOf(r)} ${anomalyType(r, moduleCode)} ${r.zone_name ?? ''}`.toLowerCase().includes(s),
  });
  const cams = useCameraOptions(moduleCode, h.all);
  const { isLoading, isFetching, error, refetch } = h.query;
  const title = TITLES[moduleCode] ?? 'Lịch Sử Sự Kiện Bất Thường';
  const cols = 8 + (crowd ? 1 : 0) + (water ? 1 : 0);

  const onExport = () => exportCsv(`LichSu_${moduleCode}`,
    ['STT', 'Ngày', 'Thời gian', 'Khu vực', crowd ? 'Vị trí' : 'Camera', ...(crowd ? ['Số người'] : []), ...(water ? ['Mực nước'] : []), crowd ? 'Mức cảnh báo' : 'Loại cảnh báo'],
    h.rows.map((d, i) => [i + 1, dDate(d.event_time), dTime(d.event_time), areaOf(d), crowd ? d.zone_name || '' : cameraOf(d), ...(crowd ? [peopleOf(d)] : []), ...(water ? [waterOf(d)] : []), crowd ? severityOf(d) : anomalyType(d, moduleCode)]));

  return (
    <Panel>
      <div className="flex flex-col gap-4 border-b border-line pb-3">
        <PanelTitle icon={History} title={title} />
        <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2">
          <Field icon={Search} label="Tìm kiếm">
            <TextInput icon={Search} value={q} onChange={(e) => { setQ(e.target.value); h.reset(); }} onClear={() => setQ('')} placeholder="Từ khóa (camera, loại cảnh báo, vùng...)" />
          </Field>
          <Field icon={Camera} label="Thiết bị">
            <SelectBox value={cam} onChange={(v) => { setCam(v); h.reset(); }} title="Lọc theo camera" options={[{ value: 'all', label: 'Tất cả thiết bị' }, ...cams]} />
          </Field>
        </div>
        <TimeBar tr={tr} auto={auto} setAuto={setAuto} onExport={onExport} onRefresh={() => refetch()} loading={isFetching} />
      </div>

      {isLoading ? <LoadingBlock /> : error ? <ErrorBlock message={error.message || 'Không thể tải lịch sử cảnh báo'} onRetry={() => refetch()} /> : (
        <TableWrap minWidth={900}>
          <THead>
            <Th align="center" className="w-[64px]">STT</Th>
            <Th className="w-[105px]">Ngày</Th>
            <Th className="w-[105px]">Thời gian</Th>
            <Th className="min-w-[160px]">Khu vực</Th>
            <Th className="min-w-[180px]">{crowd ? 'Vị trí' : 'Camera'}</Th>
            {crowd && <Th align="center">Số người</Th>}
            {water && <Th align="center">Mực nước</Th>}
            <Th className="min-w-[150px]">{crowd ? 'Mức cảnh báo' : 'Loại cảnh báo'}</Th>
            <Th align="center" className="w-[110px]">Ảnh</Th>
            <Th align="center" className="w-[88px]">Thao tác</Th>
          </THead>
          <TBody>
            {h.rows.length === 0
              ? <EmptyRow colSpan={cols} icon={AlertTriangle} title={water ? 'Chưa có dữ liệu cảnh báo mực nước nào' : 'Chưa có cảnh báo bất thường nào'} />
              : h.rows.map((d, i) => (
                <Tr key={`${d.id}-${i}`}>
                  <Td align="center" className="font-mono text-xs text-slate-500 dark:text-slate-400">{h.page.offset + i + 1}</Td>
                  <Td className="font-mono text-xs font-medium">{dDate(d.event_time || d.created_at)}</Td>
                  <Td className="font-mono text-xs text-slate-600 dark:text-slate-300">{dTime(d.event_time || d.created_at)}</Td>
                  <Td className="text-xs"><div className="flex items-center gap-1.5"><MapPin size={13} className="shrink-0 text-slate-500 dark:text-slate-400" /><span className="truncate">{areaOf(d)}</span></div></Td>
                  <Td className="text-xs font-semibold"><div className="flex items-center gap-1.5">{crowd ? <MapPin size={13} className="shrink-0 text-slate-500 dark:text-slate-400" /> : <Camera size={13} className="shrink-0 text-slate-500 dark:text-slate-400" />}<span>{(crowd ? d.zone_name : cameraOf(d)) || '—'}</span></div></Td>
                  {crowd && <Td align="center" className="font-mono text-xs font-semibold">{peopleOf(d)}</Td>}
                  {water && <Td align="center" className="font-mono text-xs font-semibold">{waterOf(d)}</Td>}
                  <Td><span className="inline-flex items-center rounded-full border border-rose-500/20 bg-rose-500/15 px-2.5 py-0.5 text-xs font-semibold text-rose-700 dark:text-rose-400">{crowd ? severityOf(d) : anomalyType(d, moduleCode)}</span></Td>
                  <Td align="center"><SnapshotThumb src={snapshotOf(d)} className="mx-auto h-11 w-16 overflow-hidden rounded-md border border-slate-200 bg-slate-900 dark:border-slate-800" header={`${areaOf(d)} — ${cameraOf(d)}`} /></Td>
                  <Td align="center"><RowIconButton icon={Eye} title="Chi tiết" onClick={() => setDetail(d)} /></Td>
                </Tr>
              ))}
          </TBody>
        </TableWrap>
      )}
      <Pagination offset={h.page.offset} limit={h.page.limit} total={h.total} count={h.rows.length}
        onOffset={(o) => h.setPage((p) => ({ ...p, offset: o }))} onLimit={(l) => h.setPage({ limit: l, offset: 0 })} />

      <EventDetailModal event={detail} onClose={() => setDetail(null)} image={snapshotOf(detail)}
        title={`Chi tiết sự kiện bất thường - ${crowd ? 'Đám đông' : water ? 'Mực nước' : detail ? anomalyType(detail, moduleCode) : ''}`}
        fields={[
          { key: 'event_time', label: 'Thời gian', icon: Clock, render: (v, e) => `${dDate(v || e.created_at)} ${dTime(v || e.created_at)}` },
          { key: 'camera_name', label: crowd ? 'Camera' : 'Vị trí camera', icon: Camera, render: (_, e) => cameraOf(e) || '—' },
          ...(crowd ? [{ key: 'zone_name', label: 'Vị trí', icon: MapPin }, { key: 'area_name', label: 'Khu vực', icon: MapPin, render: (_, e) => areaOf(e) }, { key: 'people_count', label: 'Số người', icon: Users, render: (_, e) => peopleOf(e) }] : []),
          ...(water ? [{ key: 'water_level', label: 'Mực nước đo được', icon: Waves, render: (_, e) => waterOf(e) }] : []),
          { key: 'severity', label: 'Mức cảnh báo', icon: AlertTriangle, render: (_, e) => severityOf(e) },
          ...(!crowd ? [{ key: 'event_type', label: 'Loại cảnh báo', icon: AlertTriangle, render: (_, e) => anomalyType(e, moduleCode) }] : []),
        ]} />
    </Panel>
  );
}
