import { useMemo, useState } from 'react';
import clsx from 'clsx';
import { Users, Building, CheckCircle2, CreditCard, RefreshCw, Download, Camera, Plus, Eye, Pencil, Trash2, LogOut } from 'lucide-react';
import { useApi, useApiMutation, listOf, totalOf } from '@/lib/api';
import { fmtDateTime, fmtTime } from '@/lib/format';
import { KInput, KSelect, Btn, RangeSelector, useRange, TableWrap, Th, Tr, Td, EmptyRow, LoadingRow, TablePagination, PhotoThumb, ConfirmModal, useNotice, downloadCsv, errMsg, RowAction } from './ui';
import { PhotoSearchModal } from './PhotoSearchModal';
import { VisitorFormModal, VisitorDetailModal, PURPOSES } from './VisitorModals';

const STATUS_TABS = [
  { value: 'ALL', label: 'Tất cả', on: 'bg-blue-600 text-white shadow-sm' },
  { value: 'IN_BUILDING', label: 'Đang trong tòa nhà', on: 'bg-emerald-600 text-white shadow-sm', dot: true },
  { value: 'CHECKED_OUT', label: 'Đã rời đi', on: 'bg-slate-700 text-white shadow-sm' },
];
const isIn = (v) => !v.check_out_time && String(v.status || '').toUpperCase() !== 'CHECKED_OUT';
const minutes = (v) => v.duration_minutes ?? (v.check_in_time ? Math.max(0, Math.round(((v.check_out_time ? new Date(v.check_out_time) : new Date()) - new Date(v.check_in_time)) / 60000)) : 0);
const toLocal = (iso) => iso?.replace(/([+-]\d\d:\d\d|Z)$/, '');

function Kpi({ icon: Icon, label, value, unit, tone }) {
  const green = tone === 'green';
  const indigo = tone === 'indigo';
  const border = green ? 'border-l-[#0f8540]' : indigo ? 'border-l-indigo-500' : 'border-l-blue-500';
  const box = green
    ? 'bg-emerald-50 dark:bg-emerald-900/30 text-[#0f8540] dark:text-emerald-400'
    : indigo
      ? 'bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400'
      : 'bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400';
  return (
    <div className={clsx('flex items-center gap-3 rounded-2xl border border-slate-200/80 dark:border-slate-800 border-l-4 bg-white dark:bg-slate-900 p-3.5 shadow-xs transition-all duration-200 hover:shadow-md hover:-translate-y-0.5', border)}>
      <div className={clsx('relative flex h-10 w-10 shrink-0 items-center justify-center rounded-[0.75rem]', box)}>
        <Icon size={18} aria-hidden />
      </div>
      <div className="flex min-w-0 flex-col">
        <div className="flex items-baseline gap-1.5">
          <span className={clsx('text-xl font-bold font-mono tabular-nums leading-none', green ? 'text-[#0c7237] dark:text-emerald-400' : 'text-slate-900 dark:text-white')}>{value ?? 0}</span>
          {unit && <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500">{unit}</span>}
        </div>
        <span className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 truncate">
          {green && <span className="h-1.5 w-1.5 rounded-full bg-[#0f8540] animate-pulse shrink-0" aria-hidden />}
          <span className="truncate">{label}</span>
        </span>
      </div>
    </div>
  );
}

export default function FaceVisitors() {
  const [status, setStatus] = useState('ALL');
  const [q, setQ] = useState('');
  const [dept, setDept] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [form, setForm] = useState(null); // {} = thêm mới, bản ghi = sửa
  const [detail, setDetail] = useState(null);
  const [del, setDel] = useState(null);
  const [photo, setPhoto] = useState(false);
  const [notice, notify] = useNotice();
  const rs = useRange('today');

  const depts = listOf(useApi('/smart-face/departments').data);
  const params = {
    limit: pageSize, offset: (page - 1) * pageSize, date_from: toLocal(rs.range.from), date_to: toLocal(rs.range.to),
    status: status !== 'ALL' ? status : undefined, q: q.trim() || undefined, department_id: dept || undefined,
  };
  const list = useApi('/smart-face/visitors', params);
  const summary = list.data?.summary ?? {};
  const rows = useMemo(() => listOf(list.data).filter((v) => {
    if (status === 'IN_BUILDING' && !isIn(v)) return false;
    if (status === 'CHECKED_OUT' && isIn(v)) return false;
    if (dept && String(v.department_id) !== dept) return false;
    const s = q.trim().toLowerCase();
    return !s || `${v.full_name} ${v.citizen_id} ${v.license_plate} ${v.badge_number}`.toLowerCase().includes(s);
  }), [list.data, status, dept, q]);

  const checkout = useApiMutation('POST', (v) => `/smart-face/visitors/${v.id}/checkout`, { invalidate: ['/smart-face/visitors'] });
  const remove = useApiMutation('DELETE', (v) => `/smart-face/visitors/${v.id}`, { invalidate: ['/smart-face/visitors'] });
  const doCheckout = (v) => checkout.mutate({ id: v.id, body: {} }, {
    onSuccess: () => { notify(`Đã ghi nhận khách ${v.full_name} rời tòa nhà.`); setDetail(null); },
    onError: (e) => notify(errMsg(e, 'Không thể check-out khách.'), 'error'),
  });

  const exportCsv = () => downloadCsv(`nhat-ky-khach-${Date.now()}.csv`,
    ['STT', 'Họ và tên', 'Số CCCD', 'Số điện thoại', 'Phòng ban đến', 'Cán bộ tiếp đón', 'Lý do đến', 'Biển số xe', 'Số thẻ khách', 'Giờ vào', 'Giờ ra', 'Thời gian lưu trú (phút)', 'Trạng thái'],
    rows.map((v, i) => [i + 1, v.full_name, v.citizen_id, v.phone_number, v.department_name, v.host_name, v.visit_purpose, v.license_plate, v.badge_number,
      fmtDateTime(v.check_in_time), v.check_out_time ? fmtDateTime(v.check_out_time) : '', minutes(v), isIn(v) ? 'Đang trong tòa nhà' : 'Đã rời tòa nhà']));

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi icon={Users} label="Khách hôm nay" value={summary.total_today} unit="lượt" />
        <Kpi icon={Building} label="Đang trong tòa nhà" value={summary.in_building} unit="chưa rời đi" tone="green" />
        <Kpi icon={CheckCircle2} label="Đã rời tòa nhà" value={summary.checked_out_today} unit="đã check-out" tone="indigo" />
        <div className="flex items-center justify-between rounded-xl border border-line bg-bg-card p-4 shadow-sm" title="Bản mirror không kết nối đầu đọc CCCD">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-slate-500/20 bg-slate-500/10 text-slate-500"><CreditCard size={24} aria-hidden /></div>
            <div className="flex min-w-0 flex-col">
              <span className="text-xs font-medium text-ink-soft">Đầu đọc CCCD</span>
              <div className="mt-0.5 flex items-center gap-1.5"><span className="h-2 w-2 shrink-0 rounded-full bg-slate-400" /><span className="truncate text-xs font-semibold text-ink">Chưa kết nối</span></div>
            </div>
          </div>
          <Btn iconOnly icon={RefreshCw} title="Thử kết nối lại đầu đọc CCCD" disabled />
        </div>
      </div>

      <div className="flex flex-col gap-3 rounded-xl border border-line bg-bg-card p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex gap-1 rounded-lg border border-line bg-slate-100 p-1 dark:bg-slate-800">
            {STATUS_TABS.map((t) => (
              <button key={t.value} type="button" aria-pressed={status === t.value} onClick={() => { setStatus(t.value); setPage(1); }}
                className={clsx('flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-all', status === t.value ? t.on : 'text-ink-soft hover:text-ink')}>
                {t.dot && <span className="h-2 w-2 rounded-full bg-emerald-400" />}{t.label}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Btn icon={Download} onClick={exportCsv} disabled={!rows.length} className="font-medium">Xuất Excel</Btn>
            <Btn icon={Camera} onClick={() => setPhoto(true)} title="Tìm khách bằng ảnh khuôn mặt" className="font-medium">Tìm theo ảnh</Btn>
            <Btn iconOnly icon={RefreshCw} onClick={() => list.refetch()} title="Làm mới danh sách" />
            <Btn icon={CreditCard} disabled title="Chưa kết nối máy đọc thẻ CCCD" className="border-slate-300 bg-slate-100 text-slate-600 dark:bg-slate-800">
              Quét CCCD<span className="inline-flex items-center rounded-full bg-slate-200 px-1.5 text-[10px] font-medium text-slate-500 dark:bg-slate-700">Chưa kết nối</span>
            </Btn>
            <Btn variant="primary" icon={Plus} onClick={() => setForm({})} className="shadow-md shadow-blue-500/20">Đón tiếp khách</Btn>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
          <div className="flex min-w-[300px] flex-1 flex-wrap items-center gap-3">
            <KInput className="min-w-[220px] flex-1" value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Tìm họ tên, CCCD, biển số xe, thẻ..." />
            <KSelect className="min-w-[220px] flex-1" value={dept} onChange={(v) => { setDept(v); setPage(1); }}
              options={[{ value: '', label: 'Tất cả phòng ban / bộ phận' }, ...depts.map((d) => ({ value: String(d.id), label: d.name }))]} />
          </div>
          <RangeSelector state={rs} onChange={() => setPage(1)} withTime={false} />
        </div>
      </div>

      <TableWrap>
        <thead><tr>
          <Th>STT</Th><Th>Ảnh</Th><Th>Khách đến</Th><Th>Bộ phận đến</Th><Th>Lý do đến</Th><Th>Giờ vào</Th><Th>Giờ ra / Lưu trú</Th><Th>Xe / Thẻ</Th><Th align="center">Trạng thái</Th><Th align="right">Thao tác</Th>
        </tr></thead>
        <tbody>
          {list.isLoading ? <LoadingRow colSpan={10} text="Đang tải danh sách khách..." /> : rows.length === 0 ? (
            <EmptyRow colSpan={10} icon={Users} title="Chưa có lượt khách nào"
              action={<Btn icon={Plus} onClick={() => setForm({})} className="mt-1">Đón tiếp khách đầu tiên</Btn>} />
          ) : rows.map((v, i) => (
            <Tr key={v.id ?? i} onClick={() => setDetail(v)}>
              <Td className="text-xs">{(page - 1) * pageSize + i + 1}</Td>
              <Td><PhotoThumb src={v.snapshot_url} alt={v.full_name} round className="h-9 w-9" /></Td>
              <Td><div className="flex flex-col"><span className="text-xs font-semibold">{v.full_name}</span><span className="font-mono text-[11px] text-slate-500">{v.citizen_id || v.phone_number || '—'}</span></div></Td>
              <Td><div className="flex flex-col text-xs"><span className="font-medium">{v.department_name || 'Chung'}</span>{v.host_name && <span className="text-[11px] text-slate-500">Gặp: {v.host_name}</span>}</div></Td>
              <Td className="max-w-[200px] truncate text-xs">{v.visit_purpose || 'Liên hệ công tác'}</Td>
              <Td className="font-mono text-xs">{fmtTime(v.check_in_time)}</Td>
              <Td className="text-xs">{v.check_out_time ? <div className="flex flex-col"><span className="font-mono">{fmtTime(v.check_out_time)}</span><span className="text-[11px] text-slate-500">Lưu trú: {minutes(v)} phút</span></div>
                : <div className="flex flex-col"><span className="text-amber-600">Chưa rời đi</span><span className="text-[11px] text-slate-500">Đã ở {minutes(v)} phút</span></div>}</Td>
              <Td className="text-xs"><div className="flex flex-col"><span className="font-mono">{v.license_plate || '—'}</span>{v.badge_number && <span className="text-[11px] text-slate-500">Thẻ: {v.badge_number}</span>}</div></Td>
              <Td align="center">{isIn(v)
                ? <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">Đang trong tòa nhà</span>
                : <span className="inline-flex items-center rounded-full border border-slate-300 bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800">Đã rời tòa nhà</span>}</Td>
              <Td align="right"><div className="inline-flex items-center gap-1.5">
                {isIn(v) && <Btn size="xs" variant="soft" icon={LogOut} onClick={(e) => { e.stopPropagation(); doCheckout(v); }}>Ghi nhận ra</Btn>}
                <RowAction icon={Eye} title="Xem chi tiết phiếu khách" onClick={() => setDetail(v)} />
                <RowAction icon={Pencil} title="Sửa thông tin" onClick={() => setForm(v)} />
                <RowAction icon={Trash2} title="Xóa lượt khách" tone="red" onClick={() => setDel(v)} />
              </div></Td>
            </Tr>
          ))}
        </tbody>
      </TableWrap>
      {rows.length > 0 && <TablePagination page={page} pageSize={pageSize} total={totalOf(list.data)} onChange={setPage} onPageSize={(s) => { setPageSize(s); setPage(1); }} unit="lượt khách" />}

      {form && <VisitorFormModal visitor={form.id ? form : null} depts={depts} purposes={PURPOSES} onClose={() => setForm(null)} notify={notify} />}
      <VisitorDetailModal visitor={detail} onClose={() => setDetail(null)} onCheckout={doCheckout} busy={checkout.isPending} />
      <ConfirmModal open={!!del} title="Xóa lượt khách trực ban" message={`Bạn có chắc chắn muốn xóa lượt khách của ${del?.full_name ?? ''}?`} confirmLabel="Xác nhận xóa"
        loading={remove.isPending} onClose={() => setDel(null)}
        onConfirm={() => remove.mutate(del, { onSuccess: () => { notify('Đã xóa lượt khách thành công.'); setDel(null); }, onError: (e) => notify(errMsg(e, 'Không thể xóa lượt khách.'), 'error') })} />
      <PhotoSearchModal open={photo} onClose={() => setPhoto(false)} endpoint="/smart-face/visitors/search-by-face" title="Tìm khách bằng ảnh"
        subtitle="Tải lên ảnh khuôn mặt để tìm các lượt khách ra vào của người này" onResult={(r) => notify(`Tìm thấy ${r.length} lượt khách khớp khuôn mặt`)} />
      {notice}
    </div>
  );
}
