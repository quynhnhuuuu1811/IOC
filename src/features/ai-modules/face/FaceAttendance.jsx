import { useMemo, useState } from 'react';
import { CalendarCheck, Search, Building2, Download, RefreshCw, Calendar, Users, CheckCircle2, AlertTriangle, LogOut, UserX } from 'lucide-react';
import { useApi, listOf } from '@/lib/api';
import {
  Panel, PanelTitle, FilterField, KInput, KSelect, Btn, TableWrap, Th, Tr, Td,
  EmptyRow, LoadingRow, TablePagination, downloadCsv, fmtHms,
} from './ui';

const DEFAULT_DAY = '2026-12-18';

const STATUS_META = {
  ontime: { label: 'Đúng giờ', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30' },
  late: { label: 'Đi muộn', cls: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30' },
  early: { label: 'Về sớm', cls: 'bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-500/15 dark:text-teal-300 dark:border-teal-500/30' },
  late_and_early: { label: 'Muộn & về sớm', cls: 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-500/15 dark:text-orange-300 dark:border-orange-500/30' },
  absent: { label: 'Vắng mặt', cls: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30' },
  off_hours: { label: 'Ngoài giờ', cls: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700' },
};

const fmtDate = (s) => (s && s.length >= 10 ? `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}` : '—');
const fmtTime = (v) => (!v || v === '-' ? '—' : fmtHms(v));

export default function FaceAttendance() {
  const [view, setView] = useState('day');
  const [dateStr, setDateStr] = useState(DEFAULT_DAY);
  const [dept, setDept] = useState('all');
  const [status, setStatus] = useState('all');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  const attQ = useApi('/smart-face/attendance', { view, view_mode: view, date_str: dateStr, limit: 2000 });
  const sumQ = useApi('/smart-face/attendance/summary', { view, view_mode: view, date_str: dateStr });
  const depQ = useApi('/smart-face/departments');

  const depts = listOf(depQ.data);
  const sum = sumQ.data ?? {};

  const all = useMemo(() => {
    const s = q.trim().toLowerCase();
    return listOf(attQ.data).filter((r) => {
      if (dept !== 'all' && r.dep_name !== dept) return false;
      if (status !== 'all' && r.status !== status) return false;
      if (s && !`${r.user_code} ${r.user_name} ${r.dep_name}`.toLowerCase().includes(s)) return false;
      return true;
    });
  }, [attQ.data, dept, status, q]);

  const rows = all.slice((page - 1) * pageSize, page * pageSize);
  const reset = (fn) => (v) => { fn(v); setPage(1); };

  const cards = [
    { key: 'all', label: 'Tổng nhân viên', value: sum.total_employees ?? 0, icon: Users, tone: 'text-slate-600 dark:text-slate-100', bg: 'bg-slate-100 dark:bg-slate-800' },
    { key: 'ontime', label: 'Đúng giờ', value: sum.ontime ?? 0, icon: CheckCircle2, tone: 'text-emerald-700 dark:text-emerald-400', bg: 'bg-emerald-50 dark:bg-emerald-500/15' },
    { key: 'late', label: 'Đi muộn', value: (sum.late ?? 0) + (sum.late_and_early ?? 0), icon: AlertTriangle, tone: 'text-amber-700 dark:text-amber-400', bg: 'bg-amber-50 dark:bg-amber-500/15' },
    { key: 'early', label: 'Về sớm', value: sum.early ?? 0, icon: LogOut, tone: 'text-teal-700 dark:text-teal-400', bg: 'bg-teal-50 dark:bg-teal-500/15' },
    { key: 'absent', label: 'Vắng mặt', value: sum.absent ?? 0, icon: UserX, tone: 'text-rose-700 dark:text-rose-400', bg: 'bg-rose-50 dark:bg-rose-500/15' },
  ];

  const exportCsv = () => downloadCsv(
    `cham-cong-${view}-${dateStr}.csv`,
    ['STT', 'Mã NV', 'Họ tên', 'Phòng ban', 'Ngày', 'Ca làm', 'Giờ vào', 'Giờ ra', 'Thời lượng', 'Trạng thái'],
    all.map((r, i) => [
      i + 1, r.user_code, r.user_name, r.dep_name, fmtDate(r.rec_date), r.shift_name,
      fmtTime(r.check_in), fmtTime(r.check_out), r.hours === '-' ? '' : r.hours, STATUS_META[r.status]?.label ?? r.status,
    ]),
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {cards.map((c) => (
          <button key={c.key} type="button" onClick={() => reset(setStatus)(status === c.key ? 'all' : c.key)}
            className={`flex flex-col gap-1.5 rounded-2xl border p-3.5 text-left transition-all ${status === c.key
              ? 'border-blue-500 bg-blue-50/50 shadow-sm dark:border-blue-400 dark:bg-blue-500/10'
              : 'border-slate-200 bg-white hover:border-slate-300 dark:border-line dark:bg-bg-card'}`}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 dark:text-ink-soft">{c.label}</span>
              <span className={`flex h-7 w-7 items-center justify-center rounded-lg ${c.bg} ${c.tone}`}><c.icon size={15} /></span>
            </div>
            <div className={`text-xl font-bold tabular-nums ${c.tone}`}>{c.value}</div>
          </button>
        ))}
      </div>

      <Panel>
        <PanelTitle icon={CalendarCheck} title="Bảng chấm công"
          actions={
            <>
              <Btn icon={Download} onClick={exportCsv} disabled={!all.length}>Xuất CSV</Btn>
              <Btn icon={RefreshCw} onClick={() => { attQ.refetch(); sumQ.refetch(); }} loading={attQ.isFetching}>Làm mới</Btn>
            </>
          }
        />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <FilterField icon={Calendar} label="Chế độ xem">
            <KSelect value={view} onChange={reset(setView)} options={[
              { value: 'day', label: 'Theo ngày' },
              { value: 'week', label: 'Theo tuần' },
              { value: 'month', label: 'Theo tháng' },
            ]} />
          </FilterField>
          <FilterField icon={Calendar} label="Ngày">
            <input type="date" value={dateStr} onChange={(e) => reset(setDateStr)(e.target.value)}
              className="h-[31px] w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-900 shadow-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 dark:border-line dark:bg-bg-card dark:text-ink" />
          </FilterField>
          <FilterField icon={Building2} label="Phòng ban">
            <KSelect value={dept} onChange={reset(setDept)}
              options={[{ value: 'all', label: 'Tất cả phòng ban' }, ...depts.map((d) => ({ value: d.name, label: d.name }))]} />
          </FilterField>
          <FilterField icon={CalendarCheck} label="Trạng thái">
            <KSelect value={status} onChange={reset(setStatus)} options={[
              { value: 'all', label: 'Tất cả trạng thái' },
              ...Object.entries(STATUS_META).map(([value, m]) => ({ value, label: m.label })),
            ]} />
          </FilterField>
          <FilterField icon={Search} label="Tìm kiếm">
            <KInput value={q} onChange={reset(setQ)} placeholder="Mã NV, họ tên..." />
          </FilterField>
        </div>

        <TableWrap>
          <thead>
            <tr>
              <Th align="center">STT</Th>
              <Th>Mã NV</Th>
              <Th>Họ tên</Th>
              <Th>Phòng ban</Th>
              <Th>Ngày</Th>
              <Th>Ca làm</Th>
              <Th>Giờ vào</Th>
              <Th>Giờ ra</Th>
              <Th>Thời lượng</Th>
              <Th align="center">Trạng thái</Th>
            </tr>
          </thead>
          <tbody>
            {attQ.isLoading ? <LoadingRow colSpan={10} /> : !rows.length ? (
              <EmptyRow colSpan={10} icon={CalendarCheck} title="Không có dữ liệu chấm công" />
            ) : rows.map((r, i) => {
              const meta = STATUS_META[r.status] ?? { label: r.status, cls: 'bg-slate-100 text-slate-600 border-slate-200' };
              return (
                <Tr key={`${r.user_code}-${r.rec_date}-${i}`}>
                  <Td align="center" className="text-slate-500 dark:text-slate-400">{(page - 1) * pageSize + i + 1}</Td>
                  <Td className="font-mono text-xs font-semibold text-blue-700 dark:text-blue-400">{r.user_code}</Td>
                  <Td className="font-semibold">{r.user_name}</Td>
                  <Td className="text-slate-600 dark:text-ink-soft">{r.dep_name || '—'}</Td>
                  <Td className="tabular-nums">{fmtDate(r.rec_date)}</Td>
                  <Td className="text-xs text-slate-500 dark:text-slate-400">{r.shift_name}</Td>
                  <Td>
                    <div className="font-mono text-xs font-semibold">{fmtTime(r.check_in)}</div>
                    {r.check_in_camera && <div className="text-2xs text-slate-500 dark:text-slate-400">{r.check_in_camera}</div>}
                  </Td>
                  <Td>
                    <div className="font-mono text-xs font-semibold">{fmtTime(r.check_out)}</div>
                    {r.check_out_camera && <div className="text-2xs text-slate-500 dark:text-slate-400">{r.check_out_camera}</div>}
                  </Td>
                  <Td className="font-mono text-xs tabular-nums">{r.hours && r.hours !== '-' ? r.hours : '—'}</Td>
                  <Td align="center">
                    <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.cls}`}>{meta.label}</span>
                  </Td>
                </Tr>
              );
            })}
          </tbody>
        </TableWrap>

        <TablePagination page={page} pageSize={pageSize} total={all.length} onChange={setPage}
          onPageSize={(s) => { setPageSize(s); setPage(1); }} unit="bản ghi" />
      </Panel>
    </div>
  );
}
