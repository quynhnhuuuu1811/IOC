import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CalendarRange, Search, AlertTriangle, Download, RefreshCw, ClipboardList } from 'lucide-react';
import { useApi, listOf } from '@/lib/api';
import { DEMO_NOW } from '@/mocks/hrmMock';
import {
  Panel, PanelTitle, KInput, KSelect, Btn, TableWrap, Th, Tr, Td,
  EmptyRow, LoadingRow, downloadCsv,
} from '../ui';

const DEMO_DATE = new Date(DEMO_NOW + 7 * 3600e3);

const YEAR_OPTS = [
  { value: '2026', label: '2026' },
  { value: '2025', label: '2025' },
  { value: '2027', label: '2027' },
];
const MONTH_OPTS = Array.from({ length: 12 }, (_, i) => ({ value: String(i + 1), label: `Tháng ${i + 1}` }));

export default function HrmTimesheet() {
  const [sp, setSp] = useSearchParams();
  const [year, setYear] = useState(String(DEMO_DATE.getUTCFullYear()));
  const [month, setMonth] = useState(String(DEMO_DATE.getUTCMonth() + 1));
  const [q, setQ] = useState('');

  const tsQ = useApi('/smart-face/attendance/timesheet', { year: Number(year), month: Number(month) });

  const all = useMemo(() => {
    const s = q.trim().toLowerCase();
    return listOf(tsQ.data).filter((r) => !s || `${r.user_code} ${r.user_name} ${r.dep_name}`.toLowerCase().includes(s));
  }, [tsQ.data, q]);

  const exportTimesheet = () => downloadCsv(
    `bang-cong-thang-${year}-${String(month).padStart(2, '0')}.csv`,
    ['STT', 'Mã nhân viên', 'Họ và tên', 'Phòng ban', 'Đúng giờ', 'Đi muộn', 'Về sớm', 'Vắng mặt', 'Nghỉ phép', 'Công tác', 'Nghỉ lễ', 'Ngày công', 'Tổng giờ', 'OT (giờ)'],
    all.map((r, i) => [
      i + 1, r.user_code, r.user_name, r.dep_name,
      r.ontime, r.late, r.early, r.absent, r.leave, r.business_trip, r.holiday,
      r.work_days, r.total_work_hours, r.ot_hours || 0,
    ]),
  );

  const exportViolations = () => {
    const viol = all.filter((r) => (r.late || 0) > 0 || (r.early || 0) > 0 || (r.absent || 0) > 0);
    downloadCsv(
      `vi-pham-cham-cong-${year}-${String(month).padStart(2, '0')}.csv`,
      ['STT', 'Mã nhân viên', 'Họ và tên', 'Phòng ban', 'Đi muộn', 'Về sớm', 'Vắng mặt'],
      viol.map((r, i) => [i + 1, r.user_code, r.user_name, r.dep_name, r.late, r.early, r.absent]),
    );
  };

  const goLeaveRequests = () => {
    const next = new URLSearchParams(sp);
    next.set('tab', 'leave-requests');
    setSp(next, { replace: true });
  };

  return (
    <div className="flex flex-col gap-4">
      <Panel>
        <PanelTitle icon={CalendarRange} title="Bảng công tháng" iconClass="text-[#0284c7] dark:text-sky-400"
          actions={
            <>
              <Btn icon={AlertTriangle} onClick={exportViolations} disabled={!all.length} className="[&_svg]:text-amber-500">Xuất vi phạm</Btn>
              <Btn icon={Download} onClick={exportTimesheet} disabled={!all.length}>Xuất bảng công</Btn>
              <Btn icon={RefreshCw} onClick={() => tsQ.refetch()} loading={tsQ.isFetching}>Tải lại</Btn>
            </>
          }
        />

        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="flex flex-wrap items-end gap-3">
            <div className="flex w-[240px] flex-col gap-1.5">
              <label className="text-xs font-semibold text-slate-600 dark:text-ink-soft">Tìm kiếm nhân viên</label>
              <KInput value={q} onChange={setQ} placeholder="Tìm theo mã, họ tên nhân viên..." icon={Search} />
            </div>
            <div className="flex w-[110px] flex-col gap-1.5">
              <label className="text-xs font-semibold text-slate-600 dark:text-ink-soft">Năm</label>
              <KSelect value={year} onChange={setYear} options={YEAR_OPTS} />
            </div>
            <div className="flex w-[130px] flex-col gap-1.5">
              <label className="text-xs font-semibold text-slate-600 dark:text-ink-soft">Tháng</label>
              <KSelect value={month} onChange={setMonth} options={MONTH_OPTS} />
            </div>
          </div>

          <button type="button" onClick={goLeaveRequests}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg px-2 text-xs font-bold text-[#0284c7] transition-colors hover:bg-sky-50 dark:text-sky-400 dark:hover:bg-sky-500/10">
            <ClipboardList size={14} aria-hidden />
            <span>Quản lý đơn nghỉ / công tác</span>
          </button>
        </div>
      </Panel>

      <TableWrap>
        <thead>
          <tr>
            <Th align="center" className="w-14">STT</Th>
            <Th>Mã nhân viên</Th>
            <Th>Họ và tên</Th>
            <Th>Phòng ban</Th>
            <Th align="center">Đúng giờ</Th>
            <Th align="center">Đi muộn</Th>
            <Th align="center">Về sớm</Th>
            <Th align="center">Vắng mặt</Th>
            <Th align="center">Nghỉ phép</Th>
            <Th align="center">Công tác</Th>
            <Th align="center">Nghỉ lễ</Th>
            <Th align="center">Ngày công</Th>
            <Th align="center">Tổng giờ</Th>
            <Th align="center">OT (giờ)</Th>
          </tr>
        </thead>
        <tbody>
          {tsQ.isLoading ? <LoadingRow colSpan={14} /> : !all.length ? (
            <EmptyRow colSpan={14} icon={CalendarRange} title="Không có dữ liệu bảng công tháng" />
          ) : all.map((r, i) => (
            <Tr key={r.user_code}>
              <Td align="center" className="text-slate-500">{i + 1}</Td>
              <Td className="font-mono text-xs text-slate-600 dark:text-slate-300">{r.user_code}</Td>
              <Td className="font-bold text-slate-800 dark:text-slate-100">{r.user_name}</Td>
              <Td className="text-slate-600 dark:text-ink-soft">{r.dep_name}</Td>
              <Td align="center" className="tabular-nums">{r.ontime}</Td>
              <Td align="center" className="tabular-nums">{r.late}</Td>
              <Td align="center" className="tabular-nums">{r.early}</Td>
              <Td align="center" className="tabular-nums">{r.absent}</Td>
              <Td align="center" className="tabular-nums">{r.leave}</Td>
              <Td align="center" className="tabular-nums">{r.business_trip}</Td>
              <Td align="center" className="tabular-nums">{r.holiday}</Td>
              <Td align="center" className="font-bold tabular-nums">{r.work_days}</Td>
              <Td align="center" className="tabular-nums">{r.total_work_hours}</Td>
              <Td align="center" className="tabular-nums">{r.ot_hours ? r.ot_hours : '—'}</Td>
            </Tr>
          ))}
        </tbody>
      </TableWrap>
    </div>
  );
}
