import { useMemo, useState } from 'react';
import { CalendarCheck, Search, Building2, Filter, Camera, Download, RefreshCw, Pencil, UserRound } from 'lucide-react';
import { useApi, listOf } from '@/lib/api';
import { DEMO_NOW } from '@/mocks/hrmMock';
import { Modal } from '@/components/ui/Modal';
import {
  Panel, PanelTitle, FilterField, KInput, KSelect, Btn, RangeRow, useRange, TableWrap, Th, Tr, Td,
  EmptyRow, LoadingRow, TablePagination, FormField, inputCls, useNotice, downloadCsv, fmtHms,
} from '../ui';

const DEMO_DAY = new Date(DEMO_NOW + 7 * 3600e3).toISOString().slice(0, 10);

const STATUS_META = {
  ontime: { label: 'Đúng giờ', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30' },
  late: { label: 'Đi muộn', cls: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30' },
  early: { label: 'Về sớm', cls: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/30' },
  late_and_early: { label: 'Muộn & về sớm', cls: 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-500/15 dark:text-orange-300 dark:border-orange-500/30' },
  off_hours: { label: 'Ngoài giờ', cls: 'bg-stone-100 text-stone-700 border-stone-200 dark:bg-stone-800 dark:text-stone-300 dark:border-stone-700' },
  leave: { label: 'Nghỉ phép', cls: 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-500/15 dark:text-purple-300 dark:border-purple-500/30' },
  business_trip: { label: 'Công tác', cls: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/30' },
  absent: { label: 'Vắng mặt', cls: 'bg-rose-50 text-rose-600 border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30' },
  holiday: { label: 'Nghỉ lễ', cls: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-500/30' },
  weekoff: { label: 'Nghỉ tuần', cls: 'bg-slate-100 text-slate-500 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700' },
};

const STATUS_OPTS = [
  { value: 'all', label: 'Tất cả trạng thái' },
  { value: 'ontime', label: 'Đúng giờ' },
  { value: 'late', label: 'Đi muộn' },
  { value: 'early', label: 'Về sớm' },
  { value: 'off_hours', label: 'Ngoài giờ' },
  { value: 'absent', label: 'Vắng mặt' },
  { value: 'leave', label: 'Nghỉ phép' },
  { value: 'business_trip', label: 'Công tác' },
];

const MANUAL_STATUS_OPTS = [
  { value: '', label: 'Tự tính theo giờ vào / ra' },
  { value: 'ontime', label: 'Đúng giờ' },
  { value: 'late', label: 'Đi muộn' },
  { value: 'early', label: 'Về sớm' },
  { value: 'off_hours', label: 'Ngoài giờ' },
  { value: 'absent', label: 'Vắng' },
  { value: 'leave', label: 'Nghỉ phép' },
  { value: 'business_trip', label: 'Công tác' },
];

const fmtTime = (v) => (!v || v === '-' ? '—' : /^\d{2}:\d{2}/.test(v) ? v : fmtHms(v));

export default function HrmAttendance() {
  const [notice, notify] = useNotice();
  const rs = useRange('today');
  const [dept, setDept] = useState('all');
  const [status, setStatus] = useState('all');
  const [camera, setCamera] = useState('all');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(8);
  const [edits, setEdits] = useState({});
  const [editing, setEditing] = useState(null);

  const apiParams = useMemo(() => {
    if (rs.preset === 'week') return { view: 'week', view_mode: 'week', date_str: DEMO_DAY };
    if (rs.preset === 'month') return { view: 'month', view_mode: 'month', date_str: DEMO_DAY };
    if (rs.preset === 'custom') {
      return {
        view: 'custom',
        view_mode: 'custom',
        from: rs.custom.from?.slice(0, 10) || DEMO_DAY,
        to: rs.custom.to?.slice(0, 10) || DEMO_DAY,
      };
    }
    return { view: 'day', view_mode: 'day', date_str: DEMO_DAY };
  }, [rs.preset, rs.custom.from, rs.custom.to]);

  const attQ = useApi('/smart-face/attendance', apiParams);
  const sumQ = useApi('/smart-face/attendance/summary', apiParams);
  const depQ = useApi('/smart-face/departments');
  const devQ = useApi('/smart-face/devices');

  const depts = listOf(depQ.data);
  const cameras = [
    ...(devQ.data?.cameras ?? []).map((c) => ({ value: c.name || c.camera_name, label: c.name || c.camera_name })),
    ...(devQ.data?.faceid_devices ?? []).map((d) => ({ value: d.code || d.device_name, label: d.name || d.code })),
  ];

  const mergedRows = useMemo(() => listOf(attQ.data).map((r) => {
    const key = `${r.user_code}|${r.rec_date}`;
    return edits[key] ? { ...r, ...edits[key] } : r;
  }), [attQ.data, edits]);

  const all = useMemo(() => {
    const s = q.trim().toLowerCase();
    return mergedRows.filter((r) => {
      if (dept !== 'all' && r.dep_name !== dept) return false;
      if (camera !== 'all' && r.check_in_camera !== camera && r.check_out_camera !== camera) return false;
      if (status !== 'all') {
        if (status === 'late') {
          if (r.status !== 'late' && r.status !== 'late_and_early') return false;
        } else if (r.status !== status) return false;
      }
      if (s && !`${r.user_code} ${r.user_name} ${r.dep_name}`.toLowerCase().includes(s)) return false;
      return true;
    });
  }, [mergedRows, dept, camera, status, q]);

  const sum = sumQ.data ?? {};
  const rows = all.slice((page - 1) * pageSize, page * pageSize);
  const reset = (fn) => (v) => { fn(v); setPage(1); };

  const cards = [
    { key: 'ontime', label: 'Đúng giờ', value: sum.ontime ?? 0, border: 'border-l-emerald-500', num: 'text-emerald-600 dark:text-emerald-400' },
    { key: 'late', label: 'Đi muộn', value: (sum.late ?? 0) + (sum.late_and_early ?? 0), border: 'border-l-amber-500', num: 'text-amber-500 dark:text-amber-400' },
    { key: 'early', label: 'Về sớm', value: sum.early ?? 0, border: 'border-l-sky-600', num: 'text-[#0284c7] dark:text-sky-400' },
    { key: 'off_hours', label: 'Ngoài giờ', value: sum.off_hours ?? 0, border: 'border-l-stone-500', num: 'text-stone-600 dark:text-stone-400' },
    { key: 'absent', label: 'Vắng mặt', value: sum.absent ?? 0, border: 'border-l-rose-500', num: 'text-rose-500 dark:text-rose-400' },
  ];

  const exportCsv = () => downloadCsv(
    `bang-cong-${apiParams.view}-${DEMO_DAY}.csv`,
    ['STT', 'Mã nhân viên', 'Họ và tên', 'Phòng ban', 'Ngày', 'Giờ vào', 'Giờ ra', 'Tổng giờ', 'Trạng thái'],
    all.map((r, i) => [
      i + 1, r.user_code, r.user_name, r.dep_name, r.rec_date,
      fmtTime(r.check_in), fmtTime(r.check_out), r.hours === '-' ? '-' : r.hours,
      STATUS_META[r.status]?.label ?? r.status,
    ]),
  );

  const openEdit = (r) => setEditing({
    row: r,
    check_in: r.check_in && r.check_in !== '-' ? fmtTime(r.check_in).slice(0, 5) : '',
    check_out: r.check_out && r.check_out !== '-' ? fmtTime(r.check_out).slice(0, 5) : '',
    status: r.status || '',
    reason: '',
  });

  const saveManual = (e) => {
    e.preventDefault();
    if (!editing.reason.trim()) { notify('Vui lòng nhập lý do sửa công thủ công.', 'error'); return; }
    const { row, check_in, check_out, status: st } = editing;
    const key = `${row.user_code}|${row.rec_date}`;
    let hours = row.hours;
    if (check_in && check_out) {
      const [h1, m1] = check_in.split(':').map(Number);
      const [h2, m2] = check_out.split(':').map(Number);
      const diff = Math.max(0, (h2 * 60 + m2) - (h1 * 60 + m1));
      hours = `${String(Math.floor(diff / 60)).padStart(2, '0')}:${String(diff % 60).padStart(2, '0')}:00`;
    }
    setEdits((prev) => ({
      ...prev,
      [key]: {
        check_in: check_in ? `${check_in}:00` : '-',
        check_out: check_out ? `${check_out}:00` : '-',
        hours,
        status: st || (check_in ? 'ontime' : 'absent'),
      },
    }));
    notify(`Đã cập nhật công thủ công cho ${row.user_name}.`);
    setEditing(null);
  };

  return (
    <div className="flex flex-col gap-4">
      {notice}

      {/* Card 1: Tiêu đề + Bộ lọc + Khung thời gian (khớp hrm.atin.vn/cham-cong?tab=attendance) */}
      <Panel>
        <PanelTitle icon={CalendarCheck} title="Bảng công ngày" iconClass="text-[#0284c7] dark:text-sky-400" />

        <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <FilterField icon={Search} label="Tìm kiếm nhân viên" iconClass="text-[#0284c7]">
            <KInput value={q} onChange={reset(setQ)} placeholder="Tìm theo mã, họ tên nhân viên..." />
          </FilterField>
          <FilterField icon={Building2} label="Phòng ban" iconClass="text-[#0284c7]">
            <KSelect value={dept} onChange={reset(setDept)}
              options={[{ value: 'all', label: 'Tất cả phòng ban' }, ...depts.map((d) => ({ value: d.name, label: d.name }))]} />
          </FilterField>
          <FilterField icon={Filter} label="Trạng thái chấm công" iconClass="text-[#0284c7]">
            <KSelect value={status} onChange={reset(setStatus)} options={STATUS_OPTS} />
          </FilterField>
          <FilterField icon={Camera} label="Camera chấm công" iconClass="text-[#0284c7]">
            <KSelect value={camera} onChange={reset(setCamera)}
              options={[{ value: 'all', label: 'Tất cả camera' }, ...cameras]} />
          </FilterField>
        </div>

        <RangeRow state={rs} onChange={() => setPage(1)} withTime={false}>
          <Btn icon={Download} onClick={exportCsv} disabled={!all.length}>Xuất Excel</Btn>
          <Btn icon={RefreshCw} onClick={() => { attQ.refetch(); sumQ.refetch(); }} loading={attQ.isFetching}>Tải lại</Btn>
        </RangeRow>
      </Panel>

      {/* 5 KPI Cards với viền trái màu (click để lọc) */}
      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-5">
        {cards.map((c) => {
          const active = status === c.key;
          return (
            <button key={c.key} type="button" title={`Bấm để lọc danh sách nhân viên ${c.label.toLowerCase()}`}
              onClick={() => reset(setStatus)(active ? 'all' : c.key)}
              className={`flex cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-l-4 ${c.border} bg-white px-4 py-4 shadow-xs transition-all hover:-translate-y-0.5 hover:shadow-md dark:bg-bg-card ${active
                ? 'border-sky-400 ring-2 ring-sky-500/20 dark:border-sky-500'
                : 'border-slate-200 dark:border-line'}`}>
              <span className={`text-2xl font-extrabold tabular-nums leading-tight ${c.num}`}>{c.value}</span>
              <span className="text-xs font-semibold text-slate-600 dark:text-ink-soft">{c.label}</span>
            </button>
          );
        })}
      </div>

      {/* Bảng công + Phân trang chung 1 khung card */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-[#0f172a]">
        <div className="w-full overflow-x-auto">
          <table className="w-full min-w-max border-collapse whitespace-nowrap text-left text-sm text-slate-800 dark:text-slate-100">
            <thead>
              <tr>
                <Th align="center" className="w-14">STT</Th>
                <Th>Mã nhân viên</Th>
                <Th>Họ và tên</Th>
                <Th>Phòng ban</Th>
                <Th align="center">Ngày</Th>
                <Th align="center">Giờ vào</Th>
                <Th align="center">Giờ ra</Th>
                <Th align="center">Tổng giờ</Th>
                <Th align="center">Trạng thái</Th>
                <Th align="center">Hành động</Th>
              </tr>
            </thead>
            <tbody>
              {attQ.isLoading ? <LoadingRow colSpan={10} /> : !rows.length ? (
                <EmptyRow colSpan={10} icon={CalendarCheck} title="Không có bản ghi chấm công" description="Thử thay đổi khung thời gian hoặc bộ lọc trạng thái." />
              ) : rows.map((r, i) => {
                const meta = STATUS_META[r.status] ?? { label: r.status, cls: 'bg-slate-100 text-slate-600 border-slate-200' };
                return (
                  <Tr key={`${r.user_code}-${r.rec_date}`}>
                    <Td align="center" className="font-semibold text-slate-700 dark:text-slate-300">{(page - 1) * pageSize + i + 1}</Td>
                    <Td className="font-mono text-xs font-medium text-slate-600 dark:text-slate-300">{r.user_code}</Td>
                    <Td>
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-slate-400 dark:border-slate-700 dark:bg-slate-800">
                          <UserRound size={14} />
                        </span>
                        <span className="font-semibold text-slate-800 dark:text-slate-100">{r.user_name}</span>
                      </div>
                    </Td>
                    <Td className="text-slate-600 dark:text-ink-soft">{r.dep_name || '—'}</Td>
                    <Td align="center" className="font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">{r.rec_date}</Td>
                    <Td align="center" className="font-mono text-xs tabular-nums">{fmtTime(r.check_in)}</Td>
                    <Td align="center" className="font-mono text-xs tabular-nums">{fmtTime(r.check_out)}</Td>
                    <Td align="center" className="font-mono text-xs tabular-nums">{r.hours || '-'}</Td>
                    <Td align="center">
                      <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.cls}`}>
                        {meta.label}
                      </span>
                    </Td>
                    <Td align="center">
                      <button type="button" title="Sửa công thủ công" aria-label="Sửa công thủ công" onClick={() => openEdit(r)}
                        className="inline-flex cursor-pointer items-center justify-center rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-sky-50 hover:text-[#0284c7] dark:text-slate-400 dark:hover:bg-sky-500/15 dark:hover:text-sky-400">
                        <Pencil size={15} />
                      </button>
                    </Td>
                  </Tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <TablePagination page={page} pageSize={pageSize} total={all.length} onChange={setPage}
          onPageSize={(s) => { setPageSize(s); setPage(1); }} sizes={[8, 10, 20, 50, 100]} unit="mục"
          className="rounded-none border-0 border-t border-slate-200 shadow-none dark:border-slate-800" />
      </div>

      {/* Modal Sửa công thủ công (khớp hrm.atin.vn) */}
      <Modal open={!!editing} onClose={() => setEditing(null)} title="Sửa công thủ công" size="sm"
        footer={
          <>
            <Btn size="md" onClick={() => setEditing(null)}>Hủy</Btn>
            <Btn size="md" variant="primary" onClick={saveManual}>Lưu</Btn>
          </>
        }>
        {editing && (
          <form onSubmit={saveManual} className="flex flex-col gap-3">
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200">
              {editing.row.user_code} — {editing.row.user_name} · {editing.row.rec_date}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <FormField label="Giờ vào">
                <input type="time" value={editing.check_in} onChange={(e) => setEditing({ ...editing, check_in: e.target.value })} className={inputCls} />
              </FormField>
              <FormField label="Giờ ra">
                <input type="time" value={editing.check_out} onChange={(e) => setEditing({ ...editing, check_out: e.target.value })} className={inputCls} />
              </FormField>
            </div>
            <FormField label="Trạng thái (tuỳ chọn)">
              <KSelect value={editing.status} onChange={(v) => setEditing({ ...editing, status: v })} options={MANUAL_STATUS_OPTS} />
            </FormField>
            <FormField label="Lý do" required>
              <textarea rows={2} value={editing.reason} onChange={(e) => setEditing({ ...editing, reason: e.target.value })}
                placeholder="Nhập lý do điều chỉnh công..." className={`${inputCls} !h-auto py-2`} required />
            </FormField>
          </form>
        )}
      </Modal>
    </div>
  );
}
