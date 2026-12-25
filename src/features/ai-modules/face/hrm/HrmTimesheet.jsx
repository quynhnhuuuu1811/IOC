import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  CalendarRange, Search, AlertTriangle, Download, RefreshCw, ClipboardList,
  Lock, ShieldAlert, CheckCircle2, History, FileDiff, ArrowRight, Eye,
} from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { api, useApi, listOf } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { hrmScopeFor } from '@/lib/hrmRoles';
import { DEMO_NOW, hrmMock } from '@/mocks/hrmMock';
import { Modal } from '@/components/ui/Modal';
import EmployeeMonthlyModal from './EmployeeMonthlyModal';
import {
  Panel, PanelTitle, KInput, KSelect, Btn, TableWrap, Th, Tr, Td,
  EmptyRow, LoadingRow, TablePagination, FormField, inputCls, useNotice, errMsg, downloadCsv,
} from '../ui';

const DEMO_DATE = new Date(DEMO_NOW + 7 * 3600e3);

const YEAR_OPTS = [
  { value: '2026', label: '2026' },
  { value: '2025', label: '2025' },
  { value: '2027', label: '2027' },
];
const MONTH_OPTS = Array.from({ length: 12 }, (_, i) => ({ value: String(i + 1), label: `Tháng ${i + 1}` }));

const CLOSURE_META = {
  open: { label: 'Đang mở kỳ công', cls: 'border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-500/30 dark:bg-sky-500/15 dark:text-sky-300' },
  overdue: { label: 'Quá hạn chốt', cls: 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300' },
  closed: { label: 'Đã chốt công', cls: 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300' },
  closed_with_exceptions: { label: 'Đã chốt có ngoại lệ', cls: 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300' },
};

const ADJ_TYPE_META = {
  credit_workday: { label: 'Bù công / truy lĩnh', cls: 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300' },
  waive_violation: { label: 'Gỡ vi phạm', cls: 'border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-500/30 dark:bg-sky-500/15 dark:text-sky-300' },
  finalize_unexcused: { label: 'Chốt nghỉ không phép', cls: 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300' },
};

const REQ_TYPE_LABEL = { leave: 'Nghỉ phép', business_trip: 'Công tác', late: 'Đi muộn', early: 'Về sớm' };
const fmtDt = (iso) => (iso ? `${iso.slice(11, 16)} · ${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : '—');

export default function HrmTimesheet() {
  const { hrmRole, hrmProfile } = useAuth();
  const roleKey = hrmRole || 'admin';
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [notice, notify] = useNotice();
  const [sp, setSp] = useSearchParams();
  const [year, setYear] = useState(String(DEMO_DATE.getUTCFullYear()));
  const [month, setMonth] = useState(String(DEMO_DATE.getUTCMonth() + 1));
  const [dept, setDept] = useState('all');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [closeOpen, setCloseOpen] = useState(false);
  const [auditOpen, setAuditOpen] = useState(false);
  const [lateReason, setLateReason] = useState('');
  const [closeNote, setCloseNote] = useState('');
  const [closing, setClosing] = useState(false);
  const [viewEmpCode, setViewEmpCode] = useState(null);

  const canClose = !!hrmProfile?.can?.closeTimesheet;
  const tsQ = useApi('/smart-face/attendance/timesheet', { year: Number(year), month: Number(month), role: roleKey });
  const fallbackTs = useMemo(
    () => hrmMock('GET', '/api/v1/smart-face/attendance/timesheet', new URLSearchParams({ year, month }), {}, hrmScopeFor(roleKey)),
    [year, month, roleKey],
  );
  const tsData = tsQ.data?.data?.length ? tsQ.data : fallbackTs;

  const closure = tsData?.closure || null;
  const adjustments = tsData?.adjustments || [];
  const rawRows = listOf(tsData);
  const deptOpts = useMemo(() => {
    const names = [...new Set(rawRows.map((r) => r.dep_name).filter(Boolean))];
    return [{ value: 'all', label: 'Tất cả phòng ban' }, ...names.map((n) => ({ value: n, label: n }))];
  }, [rawRows]);
  const all = useMemo(() => {
    const s = q.trim().toLowerCase();
    return rawRows.filter((r) => {
      if (dept !== 'all' && r.dep_name !== dept) return false;
      if (s && !`${r.user_code} ${r.user_name} ${r.dep_name}`.toLowerCase().includes(s)) return false;
      return true;
    });
  }, [rawRows, dept, q]);

  const totalPages = Math.max(1, Math.ceil(all.length / pageSize));
  const curPage = Math.min(page, totalPages);
  const rows = all.slice((curPage - 1) * pageSize, curPage * pageSize);

  const exportTimesheet = () => downloadCsv(
    `bang-cong-thang-${year}-${String(month).padStart(2, '0')}.csv`,
    ['STT', 'Mã nhân viên', 'Họ và tên', 'Phòng ban', 'Đúng giờ', 'Đi muộn', 'Về sớm', 'Vắng mặt', 'Treo công', 'Nghỉ phép', 'Công tác', 'Nghỉ lễ', 'Ngày công', 'Tổng giờ', 'OT (giờ)'],
    all.map((r, i) => [
      i + 1, r.user_code, r.user_name, r.dep_name,
      r.ontime, r.late, r.early, r.absent, r.pending_hold || 0, r.leave, r.business_trip, r.holiday,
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

  const openCloseModal = () => {
    setLateReason('');
    setCloseNote('');
    setCloseOpen(true);
  };

  const submitClose = async (mode) => {
    if (closure?.is_overdue && !lateReason.trim()) {
      notify('Kỳ công đã quá hạn chốt — bắt buộc nhập lý do chốt muộn.', 'error');
      return;
    }
    setClosing(true);
    try {
      const res = await api.post('/smart-face/attendance/timesheet/close', {
        year: Number(year),
        month: Number(month),
        mode,
        late_reason: lateReason.trim() || undefined,
        note: closeNote.trim() || undefined,
      });
      if (res?.success === false) {
        notify(res.message || 'Không thể chốt công kỳ này.', 'error');
        return;
      }
      qc.invalidateQueries({ predicate: (qr) => /attendance|leave-requests|notifications/.test(String(qr.queryKey[0])) });
      setCloseOpen(false);
      notify(mode === 'with_exceptions'
        ? `Đã chốt công tháng ${month}/${year} có ngoại lệ. Dữ liệu bảng công đã được khóa bất biến.`
        : `Đã chốt công tháng ${month}/${year} và khóa dữ liệu bảng công.`);
    } catch (err) {
      notify(errMsg(err), 'error');
    } finally {
      setClosing(false);
    }
  };

  const cm = CLOSURE_META[closure?.status] || CLOSURE_META.open;
  const pendingReqs = closure?.pending_requests || [];
  const hasPending = (closure?.total_pending_count || 0) > 0;

  return (
    <div className="flex flex-col gap-4">
      {notice}

      <Panel>
        <PanelTitle icon={CalendarRange} title="Bảng công tháng" iconClass="text-sky-700 dark:text-sky-400"
          actions={
            <>
              <Btn icon={History} onClick={() => setAuditOpen(true)}>Lịch sử chốt công</Btn>
              <Btn icon={AlertTriangle} onClick={exportViolations} disabled={!all.length} className="[&_svg]:text-amber-700">Xuất vi phạm</Btn>
              <Btn icon={Download} onClick={exportTimesheet} disabled={!all.length}>Xuất bảng công</Btn>
              <Btn icon={RefreshCw} onClick={() => tsQ.refetch()} loading={tsQ.isFetching}>Tải lại</Btn>
              {canClose && closure && !closure.locked && (
                <Btn variant="primary" icon={Lock} onClick={openCloseModal}>
                  Chốt công tháng {month}
                </Btn>
              )}
            </>
          }
        />

        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="flex flex-wrap items-end gap-3">
            <div className="flex w-[240px] flex-col gap-1.5">
              <label className="text-xs font-semibold text-slate-600 dark:text-ink-soft">Tìm kiếm nhân viên</label>
              <KInput value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Tìm theo mã, họ tên nhân viên..." icon={Search} />
            </div>
            <div className="flex w-[200px] flex-col gap-1.5">
              <label className="text-xs font-semibold text-slate-600 dark:text-ink-soft">Phòng ban</label>
              <KSelect value={dept} onChange={(v) => { setDept(v); setPage(1); }} options={deptOpts} />
            </div>
            <div className="flex w-[110px] flex-col gap-1.5">
              <label className="text-xs font-semibold text-slate-600 dark:text-ink-soft">Năm</label>
              <KSelect value={year} onChange={(v) => { setYear(v); setPage(1); }} options={YEAR_OPTS} />
            </div>
            <div className="flex w-[130px] flex-col gap-1.5">
              <label className="text-xs font-semibold text-slate-600 dark:text-ink-soft">Tháng</label>
              <KSelect value={month} onChange={(v) => { setMonth(v); setPage(1); }} options={MONTH_OPTS} />
            </div>
          </div>

          <button type="button" onClick={goLeaveRequests}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg px-2 text-xs font-bold text-sky-700 transition-colors hover:bg-sky-50 dark:text-sky-400 dark:hover:bg-sky-500/10">
            <ClipboardList size={14} aria-hidden />
            <span>Quản lý đơn nghỉ / công tác</span>
          </button>
        </div>

        {/* Thanh trạng thái chốt công & cảnh báo thời hạn */}
        {closure && (
          <div className={`mt-1 flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 ${
            closure.status === 'overdue'
              ? 'border-rose-200 bg-rose-50/75 dark:border-rose-500/30 dark:bg-rose-500/10'
              : closure.status === 'closed'
                ? 'border-emerald-200 bg-emerald-50/70 dark:border-emerald-500/30 dark:bg-emerald-500/10'
                : closure.status === 'closed_with_exceptions'
                  ? 'border-amber-200 bg-amber-50/75 dark:border-amber-500/30 dark:bg-amber-500/10'
                  : 'border-slate-200 bg-slate-50/75 dark:border-line dark:bg-bg-muted/40'
          }`}>
            <div className="flex min-w-0 flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-bold ${cm.cls}`}>
                  {closure.locked ? <Lock size={12} /> : closure.status === 'overdue' ? <ShieldAlert size={12} /> : <CheckCircle2 size={12} />}
                  {cm.label}
                </span>
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-100">
                  Hạn duyệt: <b className="tabular-nums">{fmtDt(closure.approval_deadline_at)}</b> · Hạn chốt công: <b className="tabular-nums">{fmtDt(closure.close_deadline_at)}</b>
                </span>
                {closure.is_late_close && (
                  <span className="inline-flex rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-2xs font-bold text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300">
                    Chốt muộn
                  </span>
                )}
              </div>
              <div className="text-xs text-slate-600 dark:text-ink-soft">
                {closure.locked ? (
                  <>
                    Đã khóa lúc <b className="tabular-nums">{fmtDt(closure.closed_at)}</b> bởi <b>{closure.closed_by?.name} ({closure.closed_by?.role_label})</b>
                    {closure.exception_count > 0 && <> · <b>{closure.exception_count} ngoại lệ chờ duyệt</b> (ghi nhận Treo công, 0 công kỳ này)</>}
                    {closure.late_close_reason && <> · Lý do chốt muộn: <b>{closure.late_close_reason}</b></>}.
                    {' '}Dữ liệu đã chốt được bảo toàn bất biến — đơn xử lý sau chốt sẽ tạo Bản ghi điều chỉnh công.
                  </>
                ) : closure.status === 'overdue' ? (
                  <>
                    Kỳ công tháng {month}/{year} đã quá hạn chốt và hệ thống đã gửi thông báo tới <b>HR và Ban Giám đốc</b>.
                    {hasPending && <> Hiện còn <b>{closure.total_pending_count} đơn chưa duyệt</b> (không tính nghỉ không phép).</>}
                    {' '}Khi thực hiện chốt muộn bắt buộc nhập lý do.
                  </>
                ) : hasPending ? (
                  <>
                    Hiện còn <b>{closure.total_pending_count} đơn chưa duyệt</b> trong tháng {month}/{year}. Các ngày có đơn chờ duyệt không mặc định tính là nghỉ không phép; khi chốt công có thể xử lý trước hoặc chốt công có ngoại lệ.
                  </>
                ) : (
                  <>Toàn bộ đơn từ trong kỳ đã được xử lý xong — sẵn sàng chốt công đúng hạn.</>
                )}
              </div>
            </div>

            {!closure.locked && hasPending && (
              <div className="flex shrink-0 items-center gap-2">
                <Btn icon={ArrowRight} onClick={() => navigate('/can-xu-ly')}>Xử lý đơn trước ({closure.pending_count})</Btn>
              </div>
            )}
          </div>
        )}
      </Panel>

      <div className="overflow-hidden rounded-[20px] border-[1.5px] border-[#d7e2f0] bg-white shadow-[0_1px_2px_rgba(15,23,42,.04),0_14px_34px_-18px_rgba(15,42,80,.16)] dark:border-[#243454] dark:bg-[#0f1626] dark:shadow-[0_1px_2px_rgba(0,0,0,.35)]">
        <div className="w-full overflow-x-auto">
          <table className="w-full min-w-max border-collapse whitespace-nowrap text-left text-sm text-slate-900 dark:text-slate-100">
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
                <Th align="center">Treo công</Th>
                <Th align="center">Nghỉ phép</Th>
                <Th align="center">Công tác</Th>
                <Th align="center">Nghỉ lễ</Th>
                <Th align="center">Ngày công</Th>
                <Th align="center">Tổng giờ</Th>
                <Th align="center">OT (giờ)</Th>
                <Th align="center">Chi tiết</Th>
              </tr>
            </thead>
            <tbody>
              {!rows.length ? (
                <EmptyRow colSpan={16} icon={CalendarRange} title="Không có dữ liệu bảng công tháng" />
              ) : rows.map((r, i) => (
                <Tr key={r.user_code} onClick={() => setViewEmpCode(r.user_code)}>
                  <Td align="center" className="tabular-nums text-slate-500 dark:text-slate-400">{(curPage - 1) * pageSize + i + 1}</Td>
                  <Td className="font-mono text-xs text-slate-600 dark:text-slate-300">{r.user_code}</Td>
                  <Td className="font-bold text-slate-900 hover:text-sky-700 dark:text-slate-100">{r.user_name}</Td>
                  <Td className="text-slate-600 dark:text-ink-soft">{r.dep_name}</Td>
                  <Td align="center" className="tabular-nums">{r.ontime}</Td>
                  <Td align="center" className="tabular-nums">{r.late}</Td>
                  <Td align="center" className="tabular-nums">{r.early}</Td>
                  <Td align="center" className="tabular-nums">{r.absent}</Td>
                  <Td align="center" className="tabular-nums">
                    {r.pending_hold > 0 ? (
                      <span title="Ngày có đơn chờ duyệt — không tính nghỉ không phép, tạm tính 0 công kỳ này nếu chốt có ngoại lệ"
                        className="inline-flex rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-xs font-bold text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300">
                        {r.pending_hold}
                      </span>
                    ) : <span className="text-slate-500 dark:text-slate-400">0</span>}
                  </Td>
                  <Td align="center" className="tabular-nums">{r.leave}</Td>
                  <Td align="center" className="tabular-nums">{r.business_trip}</Td>
                  <Td align="center" className="tabular-nums">{r.holiday}</Td>
                  <Td align="center" className="font-bold tabular-nums">{r.work_days}</Td>
                  <Td align="center" className="tabular-nums">{r.total_work_hours}</Td>
                  <Td align="center" className="tabular-nums">{r.ot_hours ? r.ot_hours : '—'}</Td>
                  <Td align="center">
                    <button type="button" title={`Xem chi tiết công tháng của ${r.user_name}`}
                      onClick={(e) => { e.stopPropagation(); setViewEmpCode(r.user_code); }}
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border-0 bg-transparent text-slate-500 transition-colors hover:bg-sky-50 hover:text-sky-700 dark:text-slate-400 dark:hover:bg-sky-500/15 dark:hover:text-sky-300">
                      <Eye size={15} />
                    </button>
                  </Td>
                </Tr>
              ))}
            </tbody>
          </table>
        </div>

        <TablePagination page={curPage} pageSize={pageSize} total={all.length} onChange={setPage}
          onPageSize={(s) => { setPageSize(s); setPage(1); }} sizes={[10, 20, 50, 100]} unit="nhân viên"
          className="rounded-none border-0 border-t border-[#eef2f8] shadow-none dark:border-[#162138]" />
      </div>

      {/* Khu vực Bản ghi điều chỉnh công phát sinh sau khi chốt công */}
      <Panel>
        <PanelTitle icon={FileDiff} title={`Bản ghi điều chỉnh công liên quan tháng ${month}/${year} (${adjustments.length})`} iconClass="text-sky-700 dark:text-sky-400" />
        <p className="m-0 -mt-2 text-xs text-slate-500 dark:text-ink-soft">
          Mọi đơn được duyệt, từ chối hoặc hủy sau khi kỳ công đã chốt sẽ sinh bản ghi điều chỉnh riêng tại đây để bù công/truy lĩnh sang kỳ kế tiếp — tuyệt đối không ghi đè dữ liệu bảng công đã chốt.
        </p>
        <TableWrap>
          <thead>
            <tr>
              <Th align="center" className="w-14">STT</Th>
              <Th>Mã điều chỉnh</Th>
              <Th>Nhân viên</Th>
              <Th>Ngày phát sinh</Th>
              <Th align="center">Kỳ gốc → Áp dụng</Th>
              <Th align="center">Loại điều chỉnh</Th>
              <Th align="center">Biến động công</Th>
              <Th>Diễn giải &amp; Người xử lý</Th>
            </tr>
          </thead>
          <tbody>
            {!adjustments.length ? (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                  Chưa có bản ghi điều chỉnh công nào cho kỳ {String(month).padStart(2, '0')}/{year}.
                </td>
              </tr>
            ) : adjustments.map((a, idx) => {
              const am = ADJ_TYPE_META[a.adjustment_type] || ADJ_TYPE_META.credit_workday;
              return (
                <Tr key={a.id}>
                  <Td align="center" className="tabular-nums text-slate-500 dark:text-slate-400">{idx + 1}</Td>
                  <Td className="font-mono text-xs font-bold text-sky-700 dark:text-sky-400">{a.id}</Td>
                  <Td>
                    <div className="font-semibold">{a.employee_name}</div>
                    <div className="font-mono text-2xs text-slate-500 dark:text-slate-400">{a.user_code} · {a.department_name}</div>
                  </Td>
                  <Td className="font-mono text-xs tabular-nums">{a.target_dates}</Td>
                  <Td align="center" className="font-mono text-xs tabular-nums">{a.source_period} → {a.apply_to_period}</Td>
                  <Td align="center">
                    <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${am.cls}`}>{am.label}</span>
                  </Td>
                  <Td align="center" className="font-bold tabular-nums">
                    {a.delta_work_days > 0 ? <span className="text-emerald-700 dark:text-emerald-400">+{a.delta_work_days} công</span> : '0 công'}
                  </Td>
                  <Td className="max-w-[320px] whitespace-normal text-xs">
                    <div className="font-medium text-slate-900 dark:text-slate-100">{a.summary}</div>
                    <div className="mt-0.5 text-2xs text-slate-500 dark:text-slate-400">
                      {a.actor_name} ({a.actor_role}) · {fmtDt(a.created_at)}
                    </div>
                  </Td>
                </Tr>
              );
            })}
          </tbody>
        </TableWrap>
      </Panel>

      {/* Modal Chốt công tháng (cảnh báo đơn chưa duyệt + chốt có ngoại lệ + lý do chốt muộn) */}
      <Modal open={closeOpen} onClose={() => setCloseOpen(false)} title={`Chốt công tháng ${month}/${year}`} size="md"
        footer={
          <>
            <Btn size="md" onClick={() => setCloseOpen(false)}>Đóng</Btn>
            {hasPending ? (
              <>
                <Btn size="md" icon={ArrowRight} onClick={() => { setCloseOpen(false); navigate('/can-xu-ly'); }}>
                  Xử lý đơn trước
                </Btn>
                <Btn size="md" variant="primary" icon={Lock} loading={closing} onClick={() => submitClose('with_exceptions')}>
                  Chốt công có ngoại lệ
                </Btn>
              </>
            ) : (
              <Btn size="md" variant="primary" icon={Lock} loading={closing} onClick={() => submitClose('normal')}>
                Xác nhận chốt công
              </Btn>
            )}
          </>
        }>
        {closure && (
          <div className="flex flex-col gap-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600 dark:border-line dark:bg-bg-muted/40 dark:text-slate-100">
              Kỳ công <b>Tháng {month}/{year}</b> · Hạn duyệt: <b className="tabular-nums">{fmtDt(closure.approval_deadline_at)}</b> · Hạn chốt: <b className="tabular-nums">{fmtDt(closure.close_deadline_at)}</b>
            </div>

            {closure.is_overdue && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200">
                <b>Cảnh báo quá hạn chốt công:</b> Kỳ công này đã vượt hạn chốt ({fmtDt(closure.close_deadline_at)}). Hệ thống đã thông báo tới <b>HR và Ban Giám đốc</b>; vui lòng nhập rõ lý do chốt muộn bên dưới để lưu vào lịch sử xử lý.
              </div>
            )}

            {hasPending && (
              <div className="flex flex-col gap-2 rounded-xl border border-amber-200 bg-amber-50/80 p-3.5 text-xs text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
                <div className="font-bold">
                  Còn {closure.total_pending_count} đơn chưa được duyệt trong tháng {month}/{year}
                </div>
                <p className="m-0 leading-relaxed">
                  Bạn có thể chọn <b>Xử lý đơn trước</b> hoặc <b>Chốt công có ngoại lệ</b>:
                  <br />• Đơn nghỉ phép / công tác chưa duyệt sẽ ghi nhận trạng thái <b>Treo công (0 công kỳ này)</b> — tách riêng khỏi nghỉ không phép và chưa trừ phép năm.
                  <br />• Sau khi chốt, nếu đơn được duyệt hoặc từ chối sẽ tự động sinh <b>Bản ghi điều chỉnh công</b> sang kỳ sau mà không ghi đè bảng công đã chốt.
                </p>
                {pendingReqs.length > 0 && (
                  <div className="mt-1 flex max-h-[150px] flex-col gap-1 overflow-y-auto rounded-lg border border-amber-200/80 bg-white/80 p-2 dark:border-amber-500/20 dark:bg-slate-900/40">
                    {pendingReqs.map((p) => (
                      <div key={p.id} className="flex items-center justify-between gap-2 text-xs">
                        <span className="truncate font-semibold text-slate-900 dark:text-slate-100">
                          {p.employee_name} <span className="font-normal text-slate-500 dark:text-slate-400">({p.department_name})</span>
                        </span>
                        <span className="shrink-0 font-mono text-slate-600 dark:text-slate-300">
                          {REQ_TYPE_LABEL[p.request_type] || p.request_type} · {p.start_date}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {closure.is_overdue && (
              <FormField label="Lý do chốt muộn" required>
                <textarea rows={2} value={lateReason} onChange={(e) => setLateReason(e.target.value)}
                  placeholder="Ví dụ: Chờ đối soát dữ liệu chấm công từ chi nhánh và xác nhận đơn bổ sung..."
                  className={`${inputCls} !h-auto py-2`} required />
              </FormField>
            )}

            <FormField label="Ghi chú chốt công">
              <textarea rows={2} value={closeNote} onChange={(e) => setCloseNote(e.target.value)}
                placeholder="Ghi chú thêm lưu trong lịch sử chốt công (không bắt buộc)..."
                className={`${inputCls} !h-auto py-2`} />
            </FormField>
          </div>
        )}
      </Modal>

      {/* Modal Lịch sử chốt công & Audit Log */}
      <Modal open={auditOpen} onClose={() => setAuditOpen(false)} title={`Lịch sử chốt công · Tháng ${month}/${year}`} size="md"
        footer={<Btn size="md" onClick={() => setAuditOpen(false)}>Đóng</Btn>}>
        {closure?.audit_logs?.length ? (
          <div className="flex flex-col gap-2">
            {closure.audit_logs.map((a, idx) => (
              <div key={a.id || idx} className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs dark:border-line dark:bg-bg-muted/40">
                <div className="font-semibold text-slate-900 dark:text-slate-100">{a.detail}</div>
                <div className="mt-0.5 text-2xs text-slate-500 dark:text-slate-400">
                  {a.actor_name} ({a.actor_role}) · {fmtDt(a.at)}
                </div>
                {a.note && <div className="mt-1 text-xs text-slate-600 dark:text-slate-300">{a.note}</div>}
              </div>
            ))}
          </div>
        ) : (
          <p className="m-0 py-6 text-center text-xs text-slate-500 dark:text-slate-400">Chưa có lịch sử chốt công cho kỳ này.</p>
        )}
      </Modal>
      {/* Modal Chi tiết công tháng theo nhân viên */}
      <EmployeeMonthlyModal open={!!viewEmpCode} userCode={viewEmpCode}
        initialYear={Number(year)} initialMonth={Number(month)} onClose={() => setViewEmpCode(null)} />
    </div>
  );
}
