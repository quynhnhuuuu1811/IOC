// Lịch sử nhận diện đồ bảo hộ lao động (bản gốc: PPEHistory) + cấu hình "Quy chuẩn PPE".
import { useEffect, useState } from 'react';
import { ShieldCheck, Search, Camera, User, Eye, Clock, SlidersHorizontal, Hash, Building2, HardHat } from 'lucide-react';
import { api, useApi, listOf, unwrap } from '@/lib/api';
import { Panel, PanelTitle, Field, TextInput, SelectBox, TableWrap, THead, Th, TBody, Tr, Td, MessageRow, LoadingBlock, ErrorBlock, Pagination, RowIconButton, Btn } from '../components/kit';
import { SnapshotThumb, EventDetailModal, snapshotOf } from '../components/overlays';
import { useTimeRange, TimeBar, useHistory, useCameraOptions, dDate, dTime, exportCsv } from '../components/history';

const ITEMS = [{ code: 'HELMET', label: 'Mũ bảo hộ' }, { code: 'SAFETY_VEST', label: 'Áo phản quang' }, { code: 'SAFETY_GLOVES', label: 'Găng tay bảo hộ' }, { code: 'SAFETY_PANTS', label: 'Quần/Giày bảo hộ' }];
const MISSING = { HELMET: 'Mũ bảo hộ', SAFETY_VEST: 'Áo bảo hộ', SAFETY_GLOVES: 'Găng tay bảo hộ', SAFETY_PANTS: 'Quần bảo hộ' };
const DEFAULT = { requiredItems: ITEMS.map((i) => i.code), confidenceThreshold: 75 };
const isViolation = (s) => ['VIOLATION', 'UNKNOWN', 'NON_COMPLIANT'].includes(String(s || '').toUpperCase());
const missingOf = (e) => {
  let m = e.missing_items ?? e.payload?.missing_items;
  if (typeof m === 'string') { try { m = JSON.parse(m); } catch { m = [m]; } }
  return Array.isArray(m) ? m.map((x) => MISSING[String(x).toUpperCase()] ?? x) : [];
};
const statusText = (e) => (String(e.compliance_status || '').toUpperCase() === 'COMPLIANT' ? 'Đạt' : `Vi phạm${missingOf(e).length ? `: Thiếu ${missingOf(e).join(', ')}` : ''}`);

function PpeRules({ code }) {
  const q = useApi(`/alerts/ai-modules/${code}/config`);
  const [cfg, setCfg] = useState(DEFAULT);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    const d = unwrap(q.data);
    const list = Array.isArray(d?.configs) ? d.configs : listOf(q.data);
    const c = (list.find((x) => x.rule_code === 'PPE_RULES') || list[0])?.config_json;
    if (c && typeof c === 'object') setCfg({ requiredItems: Array.isArray(c.requiredItems) ? c.requiredItems : DEFAULT.requiredItems, confidenceThreshold: Number(c.confidenceThreshold) > 0 ? Number(c.confidenceThreshold) : 75 });
  }, [q.data]);
  const save = async (next) => {
    setCfg(next); setSaving(true);
    try { await api.put(`/alerts/ai-modules/${code}/config?rule_code=PPE_RULES`, { config_json: next, severity: 'HIGH', is_enabled: true }); } catch { /* bỏ qua như bản gốc */ } finally { setSaving(false); }
  };
  const toggle = (c) => save({ ...cfg, requiredItems: cfg.requiredItems.includes(c) ? cfg.requiredItems.filter((x) => x !== c) : [...cfg.requiredItems, c] });
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-900/40">
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-xs font-bold text-slate-600 dark:text-slate-100">Trang bị bắt buộc:</span>
        {ITEMS.map((i) => {
          const on = cfg.requiredItems.includes(i.code);
          return <button key={i.code} type="button" disabled={saving} onClick={() => toggle(i.code)} aria-pressed={on}
            className={`cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${on ? 'border-brand bg-brand text-white' : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'}`}>{i.label}</button>;
        })}
      </div>
      <div className="flex items-center gap-2">
        <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">Ngưỡng độ tin cậy (%):</span>
        <input type="number" min={30} max={99} value={cfg.confidenceThreshold}
          onChange={(e) => setCfg((c) => ({ ...c, confidenceThreshold: e.target.value }))}
          onBlur={(e) => save({ ...cfg, confidenceThreshold: Math.max(30, Math.min(99, Number(e.target.value) || 75)) })}
          className="w-20 rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-bold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100" />
      </div>
    </div>
  );
}

export default function PPEHistory({ moduleCode = 'PPE' }) {
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('all');
  const [object, setObject] = useState('all');
  const [cam, setCam] = useState('all');
  const [auto, setAuto] = useState(false);
  const [showCfg, setShowCfg] = useState(false);
  const [detail, setDetail] = useState(null);
  const tr = useTimeRange();
  const h = useHistory('/ai-services/ppe/ppe-events', {
    tr, q, cameraId: cam, auto,
    extra: { compliance_status: status !== 'all' ? status : undefined, person_type: object === 'employee' ? 'employee' : undefined },
    match: (r, s) => `${r.camera_name ?? ''} ${r.camera_code ?? ''} ${r.user_name ?? ''} ${r.user_code ?? ''} ${r.department_name ?? ''}`.toLowerCase().includes(s),
    filter: (r) => {
      const st = String(r.compliance_status || '').toUpperCase();
      return (status === 'all' || (status === 'NON_COMPLIANT' ? isViolation(st) : st === status)) && (object === 'all' || !!r.user_code);
    },
  });
  const cams = useCameraOptions(moduleCode, h.all);
  const { isLoading, isFetching, error, refetch } = h.query;
  const reset = (fn) => (v) => { fn(v); h.reset(); };

  const onExport = () => exportCsv('BaoCao_PPE', ['STT', 'Ngày', 'Thời gian', 'Thiết bị', 'Mã NV', 'Tên NV', 'Phòng ban', 'Trạng thái'],
    h.rows.map((r, i) => [i + 1, dDate(r.event_time), dTime(r.event_time), r.camera_name || r.camera_code, r.user_code, r.user_name, r.department_name, statusText(r)]));

  return (
    <Panel>
      <div className="flex flex-col gap-4 border-b border-line pb-3">
        <PanelTitle icon={ShieldCheck} title="Lịch sử nhận diện"
          actions={<Btn variant="secondary" size="sm" onClick={() => setShowCfg((v) => !v)}><SlidersHorizontal size={14} /><span>Quy chuẩn PPE</span></Btn>} />
        {showCfg && <PpeRules code={moduleCode} />}
        <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Field icon={Search} label="Tìm kiếm">
            <TextInput icon={Search} value={q} onChange={(e) => reset(setQ)(e.target.value)} onClear={() => setQ('')} placeholder="Nhập camera / nhân sự / phòng ban..." />
          </Field>
          <Field icon={ShieldCheck} label="Trạng thái">
            <SelectBox value={status} onChange={reset(setStatus)} options={[{ value: 'all', label: 'Tất cả trạng thái' }, { value: 'COMPLIANT', label: 'Đạt' }, { value: 'VIOLATION', label: 'Vi phạm' }, { value: 'UNKNOWN', label: 'Không xác định' }, { value: 'NON_COMPLIANT', label: 'Vi phạm + không xác định' }]} />
          </Field>
          <Field icon={User} label="Đối tượng">
            <SelectBox value={object} onChange={reset(setObject)} options={[{ value: 'all', label: 'Tất cả' }, { value: 'employee', label: 'Nhân viên' }]} />
          </Field>
          <Field icon={Camera} label="Thiết bị">
            <SelectBox value={cam} onChange={reset(setCam)} title="Lọc theo camera" options={[{ value: 'all', label: 'Tất cả thiết bị' }, ...cams]} />
          </Field>
        </div>
        <TimeBar tr={tr} auto={auto} setAuto={setAuto} onExport={onExport} onRefresh={() => refetch()} loading={isFetching} />
      </div>

      {isLoading ? <LoadingBlock label="Đang tải dữ liệu đồ bảo hộ..." /> : error ? <ErrorBlock message={error.message} onRetry={() => refetch()} /> : (
        <TableWrap minWidth={1000}>
          <THead>
            <Th align="center" className="w-[64px]">STT</Th>
            <Th className="w-[105px]">Ngày</Th>
            <Th className="w-[105px]">Thời gian</Th>
            <Th className="min-w-[120px]">Thiết bị</Th>
            <Th className="min-w-[100px]">Mã NV</Th>
            <Th className="min-w-[180px]">Tên NV</Th>
            <Th className="min-w-[160px]">Phòng ban</Th>
            <Th className="min-w-[220px]">Trạng thái</Th>
            <Th align="center" className="w-[100px]">Ảnh</Th>
            <Th align="center" className="w-[88px]">Thao tác</Th>
          </THead>
          <TBody>
            {h.rows.length === 0 ? <MessageRow colSpan={10}>Chưa có sự kiện đồ bảo hộ</MessageRow> : h.rows.map((e, i) => {
              const bad = isViolation(e.compliance_status);
              return (
                <Tr key={`${e.id}-${i}`}>
                  <Td align="center" className="font-mono text-xs text-slate-500 dark:text-slate-400">{h.page.offset + i + 1}</Td>
                  <Td className="font-mono text-xs font-medium">{dDate(e.event_time)}</Td>
                  <Td className="font-mono text-xs text-slate-600 dark:text-slate-300">{dTime(e.event_time)}</Td>
                  <Td className="text-xs font-semibold">{e.camera_name || e.camera_code || '—'}</Td>
                  <Td className="font-mono text-xs">{e.user_code || '—'}</Td>
                  <Td className="text-xs font-semibold">{e.user_name || '—'}</Td>
                  <Td className="text-xs">{e.department_name || '—'}</Td>
                  <Td><span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${bad ? 'border border-rose-500/30 bg-rose-500/15 text-rose-700 dark:text-rose-400' : 'border border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'}`}>{statusText(e)}</span></Td>
                  <Td align="center"><SnapshotThumb src={snapshotOf(e)} className="mx-auto h-11 w-16 overflow-hidden rounded-md border border-slate-200 bg-slate-900 dark:border-slate-800" /></Td>
                  <Td align="center"><RowIconButton icon={Eye} title="Xem chi tiết" onClick={() => setDetail(e)} /></Td>
                </Tr>
              );
            })}
          </TBody>
        </TableWrap>
      )}
      <Pagination offset={h.page.offset} limit={h.page.limit} total={h.total} count={h.rows.length}
        onOffset={(o) => h.setPage((p) => ({ ...p, offset: o }))} onLimit={(l) => h.setPage({ limit: l, offset: 0 })} />

      <EventDetailModal event={detail} onClose={() => setDetail(null)} title="Chi tiết sự kiện đồ bảo hộ" image={snapshotOf(detail)}
        fields={[
          { key: 'event_time', label: 'Thời gian', icon: Clock, render: (v) => `${dDate(v)} ${dTime(v)}` },
          { key: 'camera_code', label: 'Thiết bị', icon: Camera, render: (_, e) => e.camera_name || e.camera_code },
          { key: 'user_code', label: 'Mã NV', icon: Hash },
          { key: 'user_name', label: 'Tên NV', icon: User },
          { key: 'department_name', label: 'Phòng ban', icon: Building2 },
          { key: 'compliance_status', label: 'Trạng thái', icon: HardHat, render: (_, e) => statusText(e) },
        ]} />
    </Panel>
  );
}
