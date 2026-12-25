// Lịch Sử Cảnh Báo Cháy & Khói (bản gốc: FireSmokeHistory) + cấu hình "Giảm cảnh báo sai".
import { useEffect, useState } from 'react';
import { Flame, Search, Camera, ShieldAlert, Eye, Clock, SlidersHorizontal, MapPin, Hash, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { api, useApi, listOf, unwrap } from '@/lib/api';
import { Panel, PanelTitle, Field, TextInput, SelectBox, TableWrap, THead, Th, TBody, Tr, Td, EmptyRow, LoadingBlock, ErrorBlock, Pagination, RowIconButton, Btn } from '../components/kit';
import { SnapshotThumb, EventDetailModal, snapshotOf } from '../components/overlays';
import { useTimeRange, TimeBar, useHistory, useCameraOptions, dDate, dTime, exportCsv } from '../components/history';
import { cameraOf } from '../zone/ZoneHistory';

const TYPE = { FIRE: 'Báo cháy', SMOKE: 'Báo khói', FIRESMOKE: 'Cháy & Khói' };
const LEVEL = { CRITICAL: 'Nghiêm trọng', HIGH: 'Khẩn cấp', MEDIUM: 'Cảnh báo', LOW: 'Thông tin' };
const STATUS = { NEW: 'Chờ xử lý', OPEN: 'Chờ xử lý', PENDING: 'Chờ xử lý', IN_PROGRESS: 'Đang xử lý', ACKNOWLEDGED: 'Đang xử lý', RESOLVED: 'Đã xử lý', CLOSED: 'Đã xử lý', REJECTED: 'Báo động giả', FALSE_ALARM: 'Báo động giả' };
const typeOf = (e) => String(e.entity_type || e.event_type || e.payload?.type || '').toUpperCase();
const levelOf = (e) => String(e.alert_level || e.payload?.alert_level || e.severity || '').toUpperCase();
const TYPE_CLS = { FIRE: 'bg-rose-500/15 text-rose-700 dark:text-rose-400 border-rose-500/20', SMOKE: 'bg-slate-500/15 text-slate-600 dark:text-slate-400 border-slate-500/20' };
const LEVEL_CLS = { HIGH: 'bg-rose-500/15 text-rose-700 dark:text-rose-400 border-rose-500/20', MEDIUM: 'bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/20', LOW: 'bg-sky-500/15 text-sky-700 dark:text-sky-400 border-sky-500/20' };
const OTHER_CLS = 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700';
const NUM = 'w-16 rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-bold dark:border-slate-700 dark:bg-slate-800';
const LBL = 'flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-100';
const DEFAULT_CFG = { sensitivityThreshold: 85, confirmDelaySec: 5, requireBothFireAndSmoke: false, notifyEmail: true, notifyMobile: true };

/** Cấu hình FALSE_ALARM_REDUCTION: đọc /alerts/ai-modules/<code>/config, ghi ngay khi đổi. */
function FalseAlarmConfig({ code }) {
  const q = useApi(`/alerts/ai-modules/${code}/config`);
  const [cfg, setCfg] = useState(DEFAULT_CFG);
  useEffect(() => {
    const d = unwrap(q.data);
    const list = Array.isArray(d?.configs) ? d.configs : Array.isArray(q.data?.configs) ? q.data.configs : listOf(q.data);
    const c = (list.find((x) => x.rule_code === 'FALSE_ALARM_REDUCTION') || list[0])?.config_json;
    if (c && typeof c === 'object') setCfg({ ...DEFAULT_CFG, ...c, sensitivityThreshold: Number(c.sensitivityThreshold) || 85 });
  }, [q.data]);
  const set = (patch) => setCfg((prev) => {
    const next = { ...prev, ...patch };
    api.put(`/alerts/ai-modules/${code}/config?rule_code=FALSE_ALARM_REDUCTION`, { config_json: next, severity: 'CRITICAL', is_enabled: true }).catch(() => {});
    return next;
  });
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-900/40">
      <div className="flex flex-wrap items-center gap-4">
        <label className={LBL}><span>Độ nhạy (%):</span><input type="number" min={50} max={99} value={cfg.sensitivityThreshold} onChange={(e) => set({ sensitivityThreshold: Number(e.target.value) || 85 })} className={NUM} /></label>
        <label className={LBL}><span>Trễ xác nhận (giây):</span><input type="number" min={0} max={60} value={cfg.confirmDelaySec} onChange={(e) => set({ confirmDelaySec: Math.max(0, Number(e.target.value) || 0) })} className={NUM} /></label>
        <label className={`${LBL} cursor-pointer`}><input type="checkbox" checked={cfg.requireBothFireAndSmoke} onChange={(e) => set({ requireBothFireAndSmoke: e.target.checked })} className="h-4 w-4 rounded accent-rose-600" /><span>Kết hợp Khói + Lửa</span></label>
      </div>
      <div className="flex items-center gap-3">
        <label className={`${LBL} cursor-pointer gap-1.5`}><input type="checkbox" checked={cfg.notifyEmail} onChange={(e) => set({ notifyEmail: e.target.checked })} className="h-4 w-4 rounded accent-sky-600" /><span>Email</span></label>
        <label className={`${LBL} cursor-pointer gap-1.5`}><input type="checkbox" checked={cfg.notifyMobile} onChange={(e) => set({ notifyMobile: e.target.checked })} className="h-4 w-4 rounded accent-sky-600" /><span>Push Mobile</span></label>
      </div>
    </div>
  );
}

export default function FireSmokeHistory({ moduleCode = 'FIRE' }) {
  const [q, setQ] = useState('');
  const [type, setType] = useState('all');
  const [level, setLevel] = useState('all');
  const [cam, setCam] = useState('all');
  const [auto, setAuto] = useState(false);
  const [showCfg, setShowCfg] = useState(false);
  const [detail, setDetail] = useState(null);
  const tr = useTimeRange();
  const h = useHistory(`/ai-services/${moduleCode}/history`, {
    tr, q, cameraId: cam, auto,
    extra: { entity_type: type !== 'all' ? type : undefined, alert_level: level !== 'all' ? level : undefined },
    match: (r, s) => `${cameraOf(r)} ${r.camera_code ?? ''} ${r.payload?.zone_name ?? ''}`.toLowerCase().includes(s),
    filter: (r) => (type === 'all' || typeOf(r) === type) && (level === 'all' || levelOf(r) === level),
  });
  const cams = useCameraOptions(moduleCode, h.all);
  const { isLoading, isFetching, error, refetch } = h.query;
  const reset = (fn) => (v) => { fn(v); h.reset(); };

  const onExport = () => exportCsv('BaoCao_ChayKhoi', ['STT', 'Ngày', 'Thời gian', 'Camera', 'Khu vực / Vị trí', 'Loại sự kiện', 'Mức cảnh báo', 'Trạng thái xử lý'],
    h.rows.map((r, i) => [i + 1, dDate(r.event_time), dTime(r.event_time), r.camera_name || r.camera_code, r.payload?.zone_name || r.zone_name || '—', TYPE[typeOf(r)] ?? typeOf(r), LEVEL[levelOf(r)] ?? levelOf(r), STATUS[String(r.processing_status || 'NEW').toUpperCase()] ?? 'Chờ xử lý']));

  return (
    <Panel>
      <div className="flex flex-col gap-4 border-b border-line pb-3">
        <PanelTitle icon={Flame} iconClass="text-rose-700 dark:text-rose-300" title="Lịch Sử Cảnh Báo Cháy & Khói"
          actions={<Btn variant="secondary" size="sm" onClick={() => setShowCfg((v) => !v)}><SlidersHorizontal size={14} /><span>Giảm cảnh báo sai</span></Btn>} />
        {showCfg && <FalseAlarmConfig code={moduleCode} />}
        <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          <Field icon={Search} label="Tìm kiếm">
            <TextInput icon={Search} value={q} onChange={(e) => reset(setQ)(e.target.value)} onClear={() => setQ('')} placeholder="Từ khóa camera, khu vực..." />
          </Field>
          <Field icon={Flame} label="Loại sự kiện">
            <SelectBox value={type} onChange={reset(setType)} options={[{ value: 'all', label: 'Tất cả loại sự kiện' }, { value: 'FIRE', label: '🔥 Phát hiện Cháy (Lửa)' }, { value: 'SMOKE', label: '💨 Phát hiện Khói' }]} />
          </Field>
          <Field icon={ShieldAlert} label="Mức cảnh báo">
            <SelectBox value={level} onChange={reset(setLevel)} options={[{ value: 'all', label: 'Mọi mức cảnh báo' }, { value: 'HIGH', label: '🚨 Khẩn cấp' }, { value: 'MEDIUM', label: '⚠️ Cảnh báo' }, { value: 'LOW', label: 'ℹ️ Thông tin' }]} />
          </Field>
          <Field icon={Camera} label="Thiết bị">
            <SelectBox value={cam} onChange={reset(setCam)} options={[{ value: 'all', label: 'Tất cả thiết bị' }, ...cams]} />
          </Field>
        </div>
        <TimeBar tr={tr} auto={auto} setAuto={setAuto} onExport={onExport} onRefresh={() => refetch()} loading={isFetching} />
      </div>

      {isLoading ? <LoadingBlock /> : error ? <ErrorBlock message={error.message} onRetry={() => refetch()} /> : (
        <TableWrap minWidth={1050}>
          <THead>
            <Th align="center" className="w-[56px]">#</Th>
            <Th className="w-[105px]">Ngày</Th>
            <Th className="w-[105px]">Thời gian</Th>
            <Th className="w-[40%] min-w-[180px]">Vị trí / Camera</Th>
            <Th className="w-[140px]">Loại sự kiện</Th>
            <Th align="center" className="w-[130px]">Mức cảnh báo</Th>
            <Th align="center" className="w-[95px]">Ảnh</Th>
            <Th align="center" className="w-[70px]">Thao tác</Th>
          </THead>
          <TBody>
            {h.rows.length === 0 ? <EmptyRow colSpan={8} icon={Flame} title="Chưa có sự kiện cháy/khói nào" description="Thử điều chỉnh bộ lọc hoặc làm mới." /> : h.rows.map((e, a) => {
              const t = typeOf(e); const l = levelOf(e);
              return (
                <Tr key={`${e.id}-${a}`}>
                  <Td align="center" className="font-mono text-xs text-slate-500 dark:text-slate-400">{h.page.offset + a + 1}</Td>
                  <Td className="font-mono text-xs font-medium text-slate-900 dark:text-slate-100">{dDate(e.event_time)}</Td>
                  <Td className="font-mono text-xs text-slate-600 dark:text-slate-300">{dTime(e.event_time)}</Td>
                  <Td className="text-xs font-semibold text-slate-900 dark:text-slate-100"><div className="flex items-center gap-1.5"><Camera size={13} className="shrink-0 text-slate-500 dark:text-slate-400" /><span>{cameraOf(e)}</span></div></Td>
                  <Td><span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${TYPE_CLS[t] ?? OTHER_CLS}`}>{t === 'FIRE' ? <Flame size={12} className="text-rose-500" /> : t === 'SMOKE' ? <span className="text-xs">💨</span> : null}<span>{TYPE[t] ?? (t || '—')}</span></span></Td>
                  <Td align="center"><span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${LEVEL_CLS[l] ?? OTHER_CLS}`}>{LEVEL[l] ?? (l || '—')}</span></Td>
                  <Td align="center"><SnapshotThumb src={snapshotOf(e)} alt="Ảnh" className="mx-auto h-11 w-16 overflow-hidden rounded-md border border-slate-200 bg-slate-900 dark:border-slate-800" header={cameraOf(e)} /></Td>
                  <Td align="center"><RowIconButton icon={Eye} title="Xem chi tiết" onClick={() => setDetail(e)} /></Td>
                </Tr>
              );
            })}
          </TBody>
        </TableWrap>
      )}
      <Pagination offset={h.page.offset} limit={h.page.limit} total={h.total} count={h.rows.length}
        onOffset={(o) => h.setPage((p) => ({ ...p, offset: o }))} onLimit={(l) => h.setPage({ limit: l, offset: 0 })} />

      <EventDetailModal event={detail} onClose={() => setDetail(null)} title="Chi tiết cảnh báo cháy/khói" image={snapshotOf(detail)}
        fields={[
          { key: 'event_time', label: 'Thời gian', icon: Clock, render: (v) => `${dDate(v)} ${dTime(v)}` },
          { key: 'camera_code', label: 'Mã camera', icon: Hash },
          { key: 'camera_name', label: 'Tên camera', icon: Camera },
          { key: 'zone', label: 'Khu vực', icon: MapPin, render: (_, e) => e.payload?.zone_name || e.zone_name || '—' },
          { key: 'entity_type', label: 'Loại sự kiện', icon: Flame, render: (_, e) => TYPE[typeOf(e)] ?? typeOf(e) },
          { key: 'alert_level', label: 'Mức cảnh báo', icon: AlertTriangle, render: (_, e) => LEVEL[levelOf(e)] ?? levelOf(e) },
          { key: 'processing_status', label: 'Trạng thái xử lý', icon: CheckCircle2, render: (v) => STATUS[String(v || 'NEW').toUpperCase()] ?? v },
          { key: 'treatment_note', label: 'Ghi chú xử lý', icon: ShieldAlert },
        ]} />
    </Panel>
  );
}
