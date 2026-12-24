// Lịch sử vi phạm giao thông (bản gốc: PlateViolation).
import { useState } from 'react';
import clsx from 'clsx';
import { AlertTriangle, Search, AlertCircle, Car, Tag, Camera, CheckCircle2, FileText, Eye, Clock, CalendarClock, HelpCircle, XCircle } from 'lucide-react';
import { api, useApi, listOf } from '@/lib/api';
import { Panel, PanelTitle, Field, TextInput, SelectBox, TableWrap, THead, Th, TBody, Tr, Td, EmptyRow, LoadingBlock, ErrorBlock, Pagination } from '../components/kit';
import { SnapshotThumb, EventDetailModal, Dialog, snapshotOf } from '../components/overlays';
import { useTimeRange, TimeBar, useHistory, useCameraOptions, dDate, dTime } from '../components/history';
import { cameraOf } from './plateUtils';

const STATUS = { PENDING: 'Chờ xử lý', CONFIRMED: 'Đã xác nhận', RESOLVED: 'Đã lập biên bản', CANCELLED: 'Đã hủy' };
const STATUS_CLS = {
  PENDING: 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/20',
  CONFIRMED: 'bg-blue-500/15 text-blue-600 dark:text-blue-400 border border-blue-500/20',
  RESOLVED: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20',
  CANCELLED: 'bg-slate-500/15 text-slate-600 dark:text-slate-400 border border-slate-500/20',
};
const TYPES = [
  ['NO_HELMET', 'Không đội mũ bảo hiểm'], ['OVERLOAD_PASSENGER', 'Chở quá số người quy định'], ['ILLEGAL_PARKING', 'Đậu đỗ sai quy định'],
  ['WRONG_LANE', 'Đi sai làn đường'], ['WRONG_WAY', 'Đi ngược chiều'], ['RED_LIGHT', 'Vượt đèn đỏ'], ['SPEEDING_10_20', 'Quá tốc độ (10–20 km/h)'],
  ['PHONE_WHILE_DRIVING', 'Sử dụng điện thoại khi lái xe'], ['NO_ENTRY', 'Đi vào đường cấm'], ['NO_YIELD_PEDESTRIAN', 'Không nhường đường cho người đi bộ'],
  ['BLACKLIST', 'Phương tiện trong danh sách đen'],
];
const VT = { CAR: 'Ô tô', BIKE: 'Xe máy', MOTORCYCLE: 'Xe máy', TRUCK: 'Xe tải', BUS: 'Xe khách' };
const vt = (v) => (v ? VT[String(v).toUpperCase()] || v : '—');

export default function PlateViolation() {
  const [q, setQ] = useState('');
  const [type, setType] = useState('all');
  const [vtype, setVtype] = useState('all');
  const [status, setStatus] = useState('all');
  const [cam, setCam] = useState('all');
  const [auto, setAuto] = useState(false);
  const [detail, setDetail] = useState(null);
  const [action, setAction] = useState(null);
  const [busy, setBusy] = useState(false);
  const tr = useTimeRange();
  const catalogQ = useApi('/plate-violations/catalog');
  const catalog = listOf(catalogQ.data);
  const title = (code) => catalog.find((c) => c.code === code)?.title || TYPES.find(([c]) => c === code)?.[1] || code || '—';

  const h = useHistory('/plate-violations/cases', {
    tr, q, cameraId: cam, auto,
    extra: { ...(type !== 'all' && { violation_type_code: type }), ...(vtype !== 'all' && { vehicle_type: vtype }), ...(status !== 'all' && { status }) },
    match: (r, s) => `${r.license_plate_text ?? ''} ${cameraOf(r)}`.toLowerCase().includes(s),
    filter: (r) => (type === 'all' || r.violation_type_code === type) && (vtype === 'all' || String(r.vehicle_type || '').toUpperCase() === vtype)
      && (status === 'all' || String(r.status || 'PENDING').toUpperCase() === status),
  });
  const cams = useCameraOptions('PLATE', h.all);
  const { isLoading, isFetching, error, refetch } = h.query;
  const set = (fn) => (v) => { fn(v); h.reset(); };

  const runAction = async () => {
    setBusy(true);
    try { await api.patch(`/plate-violations/cases/${action.data.id}`, { status: action.type === 'CONFIRM' ? 'CONFIRMED' : 'CANCELLED' }); await refetch(); setAction(null); } finally { setBusy(false); }
  };

  return (
    <Panel>
      <div className="flex flex-col gap-4 border-b border-line pb-3">
        <PanelTitle icon={AlertTriangle} iconClass="text-amber-500" title="Lịch Sử Vi Phạm Giao Thông" />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
          <Field icon={Search} label="Tìm kiếm">
            <TextInput icon={Search} value={q} onChange={(e) => { setQ(e.target.value); h.reset(); }} onClear={() => setQ('')} placeholder="Biển số, vị trí..." />
          </Field>
          <div className="flex min-w-0 flex-col">
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-ink-soft"><AlertCircle size={13} className="shrink-0 text-rose-500" /><span>Loại vi phạm</span></label>
            <SelectBox value={type} onChange={set(setType)} options={[{ value: 'all', label: 'Tất cả loại vi phạm' }, ...TYPES.map(([value, label]) => ({ value, label }))]} />
          </div>
          <Field icon={Car} label="Loại phương tiện">
            <SelectBox value={vtype} onChange={set(setVtype)} options={[{ value: 'all', label: 'Tất cả loại phương tiện' }, { value: 'CAR', label: 'Ô tô' }, { value: 'BIKE', label: 'Xe máy' }, { value: 'TRUCK', label: 'Xe tải' }, { value: 'BUS', label: 'Xe khách' }]} />
          </Field>
          <Field icon={Tag} label="Trạng thái">
            <SelectBox value={status} onChange={set(setStatus)} options={[{ value: 'all', label: 'Tất cả trạng thái' }, ...Object.entries(STATUS).map(([value, label]) => ({ value, label }))]} />
          </Field>
          <Field icon={Camera} label="Thiết bị">
            <SelectBox value={cam} onChange={set(setCam)} title="Bấm để lọc theo camera này" options={[{ value: 'all', label: 'Tất cả thiết bị' }, ...cams]} />
          </Field>
        </div>
        <TimeBar tr={tr} auto={auto} setAuto={setAuto} exportable={false} onRefresh={() => refetch()} loading={isFetching} />
      </div>

      {isLoading ? <LoadingBlock label="Đang tải..." /> : error ? <ErrorBlock message={error.message} onRetry={() => refetch()} /> : (
        <TableWrap minWidth={1200}>
          <THead>
            <Th align="center" className="w-[56px] min-w-[56px] max-w-[56px]">STT</Th>
            <Th className="w-[105px] min-w-[105px]">Ngày</Th>
            <Th className="w-[105px] min-w-[105px]">Giờ</Th>
            <Th className="w-[22%] min-w-[170px]">Camera / Vị trí</Th>
            <Th className="w-[130px] min-w-[130px]">Biển số</Th>
            <Th className="w-[100px] min-w-[100px]">Loại xe</Th>
            <Th className="w-[24%] min-w-[160px]">Vi phạm</Th>
            <Th className="w-[110px] min-w-[110px]">Hạn xử lý</Th>
            <Th className="w-[130px] min-w-[130px]">Trạng thái</Th>
            <Th align="center" className="w-[95px] min-w-[95px]">Hình ảnh</Th>
            <Th align="center" className="w-[90px] min-w-[90px]">Thao tác</Th>
          </THead>
          <TBody>
            {h.rows.length === 0 ? <EmptyRow colSpan={11} icon={Car} title="Chưa có vi phạm giao thông" /> : h.rows.map((t, l) => {
              const time = t.event_time || t.created_at;
              const img = snapshotOf(t);
              const st = String(t.status || 'PENDING').toUpperCase();
              return (
                <Tr key={t.id ?? l}>
                  <Td align="center" className="font-mono text-xs text-slate-500 dark:text-slate-400">{h.page.offset + l + 1}</Td>
                  <Td className="font-mono text-xs font-medium text-slate-800 dark:text-slate-100">{dDate(time)}</Td>
                  <Td className="font-mono text-xs text-slate-600 dark:text-slate-300">{dTime(time)}</Td>
                  <Td className="break-words text-xs font-semibold text-slate-900 dark:text-slate-100">{cameraOf(t)}</Td>
                  <Td><code className="whitespace-nowrap rounded border border-slate-200 bg-slate-100 px-2 py-0.5 font-mono text-xs font-bold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100">{t.license_plate_text || '—'}</code></Td>
                  <Td className="text-xs text-slate-700 dark:text-slate-300">{vt(t.vehicle_type)}</Td>
                  <Td className="break-words text-xs font-medium text-slate-900 dark:text-slate-100">{title(t.violation_type_code)}</Td>
                  <Td className="text-xs">{t.deadline_at ? <div className="flex flex-col gap-0.5"><span className="font-medium text-slate-800 dark:text-slate-100">{dDate(t.deadline_at)}</span><span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">{dTime(t.deadline_at)}</span></div> : '—'}</Td>
                  <Td><span className={clsx('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold', STATUS_CLS[st] || STATUS_CLS.CANCELLED)}>{STATUS[st] || t.status}</span></Td>
                  <Td align="center">{img ? <SnapshotThumb src={img} alt="Ảnh vi phạm" className="mx-auto h-11 w-16 overflow-hidden rounded-md border border-slate-200 bg-slate-900 dark:border-slate-800" /> : <span className="text-xs text-slate-400">—</span>}</Td>
                  <Td align="center">
                    <div className="flex items-center justify-center gap-1.5">
                      {st === 'PENDING' && <button type="button" title="Xác nhận" onClick={() => setAction({ type: 'CONFIRM', data: t })} className="cursor-pointer rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-1.5 text-emerald-600 transition-colors hover:bg-emerald-500/20 dark:text-emerald-400"><CheckCircle2 size={14} /></button>}
                      {st === 'CONFIRMED' && <button type="button" title="Lập biên bản" onClick={() => setDetail(t)} className="cursor-pointer rounded-lg border border-blue-500/30 bg-blue-500/10 p-1.5 text-blue-600 transition-colors hover:bg-blue-500/20 dark:text-blue-400"><FileText size={14} /></button>}
                      <button type="button" title="Chi tiết" onClick={() => setDetail(t)} className="cursor-pointer rounded-lg border border-slate-200 bg-slate-50 p-1.5 text-slate-600 transition-colors hover:border-blue-500/50 hover:text-blue-600 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300"><Eye size={14} /></button>
                    </div>
                  </Td>
                </Tr>
              );
            })}
          </TBody>
        </TableWrap>
      )}
      <Pagination offset={h.page.offset} limit={h.page.limit} total={h.total} count={h.rows.length} unit="vi phạm" limitLabel="Hiển thị mỗi trang"
        onOffset={(o) => h.setPage((p) => ({ ...p, offset: o }))} onLimit={(n) => h.setPage({ limit: n, offset: 0 })} />

      <EventDetailModal event={detail} onClose={() => setDetail(null)} title="Hồ sơ vi phạm giao thông" image={snapshotOf(detail)}
        fields={[
          { key: 'event_time', label: 'Thời điểm vi phạm', icon: Clock, render: (v, e) => { const x = v || e.created_at; return x ? `${dDate(x)} ${dTime(x)}` : '—'; } },
          { key: 'camera_name', label: 'Camera / Vị trí', icon: Camera, render: (_, e) => cameraOf(e) },
          { key: 'license_plate_text', label: 'Biển số', icon: Tag, render: (v) => <code className="font-mono text-[15px] font-bold">{v || '—'}</code> },
          { key: 'vehicle_type', label: 'Loại xe', icon: Car, render: (v) => vt(v) },
          { key: 'violation_type_code', label: 'Loại vi phạm', icon: AlertTriangle, render: (v) => title(v) },
          { key: 'deadline_at', label: 'Hạn xử lý', icon: CalendarClock, render: (v) => (v ? `${dDate(v)} ${dTime(v)}` : '—') },
          { key: 'status', label: 'Trạng thái', icon: Clock, render: (v) => { const k = String(v || 'PENDING').toUpperCase(); return <span className={clsx('inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold', STATUS_CLS[k])}>{STATUS[k] || v}</span>; } },
          { key: 'note', label: 'Ghi chú xử lý', icon: FileText, render: (v) => v || '—' },
        ]} />

      <Dialog open={!!action} onClose={() => setAction(null)} size="sm" icon={action?.type === 'CONFIRM' ? HelpCircle : XCircle}
        title={action?.type === 'CONFIRM' ? 'Xác nhận vi phạm' : 'Hủy bỏ vi phạm'}
        footer={<>
          <button type="button" onClick={() => setAction(null)} disabled={busy} className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white p-2.5 px-4 text-sm font-semibold text-gray-600 shadow-sm transition-all hover:bg-gray-50 hover:text-gray-900 disabled:cursor-not-allowed disabled:opacity-65">Đóng</button>
          <button type="button" onClick={runAction} disabled={busy} className={clsx('inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border-0 p-2.5 px-4 text-sm font-semibold text-white shadow-sm transition-all disabled:cursor-not-allowed disabled:opacity-65', action?.type === 'CONFIRM' ? 'bg-blue-600 hover:bg-blue-700' : 'bg-red-500 hover:bg-red-600')}>
            {busy ? 'Đang xử lý...' : action?.type === 'CONFIRM' ? 'Xác nhận vi phạm' : 'Đồng ý hủy'}</button>
        </>}>
        <p className="m-0 mb-3 text-sm leading-relaxed text-gray-600">{action?.type === 'CONFIRM' ? 'Xác nhận vi phạm cho phương tiện biển số:' : 'Bạn có chắc chắn muốn hủy bỏ vi phạm của phương tiện:'}</p>
        <span className="inline-block rounded-md border border-slate-200 bg-slate-100 p-0.5 px-2 font-mono font-bold tracking-wider text-slate-900">{action?.data.license_plate_text || '—'}</span>
      </Dialog>
    </Panel>
  );
}
