import { useMemo, useState } from 'react';
import clsx from 'clsx';
import {
  ClipboardList, Plus, Plane, RefreshCw, CalendarDays, Clock, Copy, Check, X, Eye, Search, BellRing, RotateCcw,
} from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { api, useApi, listOf } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { DEMO_NOW } from '@/mocks/hrmMock';
import { Modal } from '@/components/ui/Modal';
import {
  Panel, PanelTitle, KInput, KSelect, Btn, RowAction, Th, Tr, Td,
  LoadingRow, TablePagination, DetailList, FormField, inputCls, useNotice, errMsg,
} from '../ui';

const DEMO_DAY = new Date(DEMO_NOW + 7 * 3600e3).toISOString().slice(0, 10);

const TYPE_META = {
  leave: { label: 'Nghỉ phép', cls: 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-500/15 dark:text-purple-300 dark:border-purple-500/30' },
  business_trip: { label: 'Công tác', cls: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/30' },
  late: { label: 'Đi muộn', cls: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30' },
  early: { label: 'Về sớm', cls: 'bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-500/15 dark:text-teal-300 dark:border-teal-500/30' },
};

const ST_META = {
  pending: { label: 'Chờ duyệt', cls: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30' },
  approved: { label: 'Đã duyệt', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30' },
  rejected: { label: 'Từ chối', cls: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30' },
  cancelled: { label: 'Đã hủy', cls: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700' },
};
const SLA_META = {
  on_time: { label: 'Trong hạn', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30' },
  due_soon: { label: 'Sắp quá hạn', cls: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30' },
  overdue: { label: 'Quá hạn', cls: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30' },
};
const SLA_OPTS = [
  { value: 'all', label: 'Tất cả hạn' },
  { value: 'overdue', label: 'Quá hạn' },
  { value: 'due_soon', label: 'Sắp quá hạn' },
  { value: 'on_time', label: 'Trong hạn' },
  { value: 'late_sub', label: 'Gửi muộn' },
];

const SUB_TABS = [
  { key: 'leave', label: 'Nghỉ / Muộn / Sớm', icon: CalendarDays },
  { key: 'trip', label: 'Công tác', icon: Plane },
  { key: 'balance', label: 'Số dư phép', icon: Clock },
  { key: 'ot', label: 'Đăng ký OT', icon: Clock },
];

const ST_OPTS = [
  { value: 'all', label: 'Tất cả' },
  { value: 'pending', label: 'Chờ duyệt' },
  { value: 'approved', label: 'Đã duyệt' },
  { value: 'rejected', label: 'Từ chối' },
  { value: 'cancelled', label: 'Đã hủy' },
];
const BALANCE_OPTS = [
  { value: 'all', label: 'Tất cả tình trạng' },
  { value: 'has_pending', label: 'Có đơn chờ duyệt' },
  { value: 'used', label: 'Đã dùng phép' },
  { value: 'unused', label: 'Chưa dùng phép' },
  { value: 'low', label: 'Còn ít phép (≤ 3 ngày)' },
];
const tableCardCls = 'overflow-hidden rounded-[20px] border-[1.5px] border-[#d7e2f0] bg-white shadow-[0_1px_2px_rgba(15,23,42,.04),0_14px_34px_-18px_rgba(15,42,80,.16)] dark:border-[#243454] dark:bg-[#0f1626] dark:shadow-[0_1px_2px_rgba(0,0,0,.35)]';

export default function HrmLeaveRequests() {
  const { hrmProfile, hrmRole } = useAuth();
  const qc = useQueryClient();
  const [notice, notify] = useNotice();
  const [subTab, setSubTab] = useState('leave');
  const [q, setQ] = useState('');
  const [dept, setDept] = useState('all');
  const [status, setStatus] = useState('all');
  const [slaFilter, setSlaFilter] = useState('all');
  const [balFilter, setBalFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [detail, setDetail] = useState(null);
  const [rejecting, setRejecting] = useState(null);
  const [rejectNote, setRejectNote] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [createMode, setCreateMode] = useState(null); // 'leave' | 'trip' | null
  const [createForm, setCreateForm] = useState({ employee_code: '', request_type: 'leave', start_date: DEMO_DAY, end_date: DEMO_DAY, reason: '', late_reason: '' });
  const [otForm, setOtForm] = useState({ employee_code: '', ot_date: DEMO_DAY, start_time: '17:30', end_time: '20:00', break_minutes: 0, reason: '' });

  const reqQ = useApi('/smart-face/leave-requests', { limit: 500 });
  const otQ = useApi('/smart-face/ot-requests', { limit: 500 });
  const empQ = useApi('/smart-face/employees', { limit: 500 });

  const employees = listOf(empQ.data).filter((e) => !e.is_delete);
  const allReqs = listOf(reqQ.data);
  const allOts = listOf(otQ.data);
  const canApprove = !!hrmProfile?.can?.approve;
  const canRemind = !!hrmProfile?.can?.remind;
  const canCreate = hrmRole === 'admin' || hrmRole === 'hr';

  const canActOn = (r) => {
    if (!canApprove || r.status !== 'pending') return false;
    if (hrmRole === 'admin') return true;
    const actor = hrmProfile?.actor;
    return !!r.approvals?.some((s) => s.status === 'pending' && s.approver_id === actor);
  };

  const deptOpts = useMemo(() => {
    const names = [...new Set(employees.map((e) => e.department_name).filter(Boolean))];
    return [{ value: 'all', label: 'Tất cả phòng ban' }, ...names.map((n) => ({ value: n, label: n }))];
  }, [employees]);

  const leaveRows = useMemo(() => {
    const s = q.trim().toLowerCase();
    return allReqs.filter((r) => {
      const isTrip = r.request_type === 'business_trip';
      if (subTab === 'leave' && isTrip) return false;
      if (subTab === 'trip' && !isTrip) return false;
      if (dept !== 'all' && r.department_name !== dept) return false;
      if (status !== 'all' && r.status !== status) return false;
      if (slaFilter === 'late_sub' && !r.is_late_submission) return false;
      if (slaFilter !== 'all' && slaFilter !== 'late_sub' && (r.sla_status || 'on_time') !== slaFilter) return false;
      if (s && !`${r.user_code} ${r.employee_name} ${r.department_name} ${r.reason}`.toLowerCase().includes(s)) return false;
      return true;
    });
  }, [allReqs, subTab, dept, status, slaFilter, q]);

  const otRows = useMemo(() => {
    const s = q.trim().toLowerCase();
    return allOts.filter((r) => {
      if (dept !== 'all' && r.department_name !== dept) return false;
      if (status !== 'all' && r.status !== status) return false;
      if (s && !`${r.user_code} ${r.employee_name} ${r.department_name} ${r.reason}`.toLowerCase().includes(s)) return false;
      return true;
    });
  }, [allOts, dept, status, q]);

  const balances = useMemo(() => {
    const s = q.trim().toLowerCase();
    return employees.map((e) => {
      const used = allReqs.filter((r) => r.user_code === e.code && r.request_type === 'leave' && r.status === 'approved').reduce((a, r) => a + (Number(r.days_count) || 0), 0);
      const pending = allReqs.filter((r) => r.user_code === e.code && r.request_type === 'leave' && r.status === 'pending').reduce((a, r) => a + (Number(r.days_count) || 0), 0);
      const quota = 12;
      return { code: e.code, name: e.full_name, dep_name: e.department_name || '—', year: 2026, quota, used, pending, remaining: Math.max(0, quota - used) };
    }).filter((b) => {
      if (dept !== 'all' && b.dep_name !== dept) return false;
      if (balFilter === 'has_pending' && b.pending <= 0) return false;
      if (balFilter === 'used' && b.used <= 0) return false;
      if (balFilter === 'unused' && b.used > 0) return false;
      if (balFilter === 'low' && b.remaining > 3) return false;
      if (s && !`${b.code} ${b.name} ${b.dep_name}`.toLowerCase().includes(s)) return false;
      return true;
    });
  }, [employees, allReqs, dept, balFilter, q]);

  const activeTotal = subTab === 'balance' ? balances.length : subTab === 'ot' ? otRows.length : leaveRows.length;
  const totalPages = Math.max(1, Math.ceil(activeTotal / pageSize));
  const curPage = Math.min(page, totalPages);
  const startIdx = (curPage - 1) * pageSize;
  const pagedLeaveRows = leaveRows.slice(startIdx, startIdx + pageSize);
  const pagedBalances = balances.slice(startIdx, startIdx + pageSize);
  const pagedOtRows = otRows.slice(startIdx, startIdx + pageSize);
  const hasFilter = !!q.trim() || dept !== 'all' || status !== 'all' || slaFilter !== 'all' || balFilter !== 'all';
  const resetFilters = () => { setQ(''); setDept('all'); setStatus('all'); setSlaFilter('all'); setBalFilter('all'); setPage(1); };

  const invalidate = () => qc.invalidateQueries({ predicate: (qr) => /leave-requests|ot-requests|attendance|notifications/.test(String(qr.queryKey[0])) });

  const openCreate = (mode) => {
    setCreateMode(mode);
    setCreateForm({
      employee_code: employees[0]?.code || '',
      request_type: mode === 'trip' ? 'business_trip' : 'leave',
      start_date: DEMO_DAY,
      end_date: DEMO_DAY,
      reason: '',
      late_reason: '',
    });
  };

  const isCreateLate = Boolean(createForm.start_date && createForm.start_date < DEMO_DAY);

  const submitCreate = async (e) => {
    e.preventDefault();
    const emp = employees.find((x) => x.code === createForm.employee_code) || employees[0];
    if (!emp || !createForm.reason.trim()) { notify('Vui lòng chọn nhân viên và nhập lý do.', 'error'); return; }
    if (isCreateLate && !createForm.late_reason.trim()) { notify('Đơn gửi muộn bắt buộc nhập lý do gửi muộn.', 'error'); return; }
    try {
      const res = await api.post('/smart-face/leave-requests', {
        user_code: emp.code, employee_code: emp.code, employee_name: emp.full_name, name: emp.full_name,
        department_id: emp.department_id, department_name: emp.department_name,
        request_type: createForm.request_type, start_date: createForm.start_date, end_date: createForm.end_date,
        days_count: createForm.request_type === 'late' || createForm.request_type === 'early' ? 0.5 : 1,
        reason: createForm.reason.trim(),
        ...(isCreateLate ? { is_late_submission: true, late_reason: createForm.late_reason.trim() } : {}),
      });
      if (res?.success === false) { notify(res.message || 'Không gửi được đơn.', 'error'); return; }
      notify(isCreateLate ? 'Đã gửi đơn bổ sung (Gửi muộn) thành công.' : 'Đã gửi đơn thành công.');
      setCreateMode(null);
      invalidate();
    } catch (err) { notify(errMsg(err), 'error'); }
  };

  const submitOt = async (e) => {
    e.preventDefault();
    const emp = employees.find((x) => x.code === otForm.employee_code) || employees[0];
    if (!emp) { notify('Vui lòng chọn nhân viên.', 'error'); return; }
    const [h1, m1] = otForm.start_time.split(':').map(Number);
    const [h2, m2] = otForm.end_time.split(':').map(Number);
    const hrs = Math.max(0.5, Math.round((((h2 * 60 + m2) - (h1 * 60 + m1) - (Number(otForm.break_minutes) || 0)) / 60) * 10) / 10);
    try {
      await api.post('/smart-face/ot-requests', {
        user_code: emp.code, employee_code: emp.code, employee_name: emp.full_name, name: emp.full_name,
        department_id: emp.department_id, department_name: emp.department_name,
        ot_date: otForm.ot_date, start_date: otForm.ot_date, end_date: otForm.ot_date,
        start_time: otForm.start_time, end_time: otForm.end_time, hours: hrs, reason: otForm.reason.trim() || 'Làm thêm giờ',
      });
      notify('Đã gửi đăng ký OT.');
      setOtForm((f) => ({ ...f, reason: '' }));
      invalidate();
    } catch (err) { notify(errMsg(err), 'error'); }
  };

  const handleAction = async (endpoint, r, action, note) => {
    setBusyId(`${endpoint}:${r.id}`);
    try {
      const res = await api.post(`/smart-face/${endpoint}/${r.id}/${action}`, note ? { note } : {});
      if (res?.success === false) { notify(res.message || 'Thao tác thất bại', 'error'); return; }
      if (action === 'remind') {
        notify(`Đã gửi nhắc duyệt tới ${res?.reminded_to?.join(', ') || 'Người duyệt & HR'}.`);
      } else if (res?.adjustments?.length) {
        notify(`${action === 'approve' ? 'Đã duyệt' : 'Đã từ chối'} sau chốt công · tạo bản ghi điều chỉnh ${res.adjustments[0].id}.`);
      } else {
        notify(action === 'approve' ? `Đã duyệt đơn của ${r.employee_name}` : `Đã từ chối đơn của ${r.employee_name}`);
      }
      invalidate();
      if (detail?.id === r.id) setDetail(action === 'remind' ? (res.data || res) : null);
      setRejecting(null);
      setRejectNote('');
    } catch (err) { notify(errMsg(err), 'error'); } finally { setBusyId(null); }
  };

  const copyPublicLink = async (kind) => {
    const url = `${window.location.origin}/cham-cong?tab=leave-requests&public=${kind}`;
    try { await navigator.clipboard.writeText(url); } catch { /* ignore */ }
    notify(kind === 'leave' ? 'Đã sao chép link form nghỉ phép công khai.' : 'Đã sao chép link form công tác công khai.');
  };

  return (
    <div className="flex flex-col gap-4">
      {notice}

      {/* Card 1: Header + 4 sub-tabs + Filter */}
      <Panel>
        <PanelTitle icon={ClipboardList} title="Duyệt đơn HR" iconClass="text-sky-700 dark:text-sky-400"
          actions={
            <>
              {canCreate && <Btn variant="primary" icon={Plus} onClick={() => openCreate('leave')}>Gửi đơn nghỉ / giải trình</Btn>}
              {canCreate && <Btn icon={Plane} onClick={() => openCreate('trip')}>Gửi đơn công tác</Btn>}
              <Btn icon={RefreshCw} onClick={() => { reqQ.refetch(); otQ.refetch(); }} loading={reqQ.isFetching || otQ.isFetching}>Tải lại</Btn>
            </>
          }
        />

        <div className="flex flex-wrap items-center gap-2">
          {SUB_TABS.map((t) => {
            const on = subTab === t.key;
            return (
              <button key={t.key} type="button" onClick={() => { setSubTab(t.key); setPage(1); }}
                className={clsx(
                  'inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold transition-all',
                  on
                    ? 'bg-[#0284c7] text-white shadow-xs'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-line dark:bg-bg-card dark:text-ink-soft',
                )}>
                <t.icon size={13} aria-hidden />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="w-[240px]">
            <KInput value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Tìm theo mã, họ tên nhân viên..." icon={Search} />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-600 dark:text-ink-soft">Phòng ban</span>
            <div className="w-[190px]">
              <KSelect value={dept} onChange={(v) => { setDept(v); setPage(1); }} options={deptOpts} />
            </div>
          </div>
          {(subTab === 'leave' || subTab === 'trip' || subTab === 'ot') && (
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-600 dark:text-ink-soft">Phê duyệt</span>
              <div className="w-[140px]">
                <KSelect value={status} onChange={(v) => { setStatus(v); setPage(1); }} options={ST_OPTS} />
              </div>
            </div>
          )}
          {(subTab === 'leave' || subTab === 'trip') && (
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-600 dark:text-ink-soft">Thời hạn</span>
              <div className="w-[148px]">
                <KSelect value={slaFilter} onChange={(v) => { setSlaFilter(v); setPage(1); }} options={SLA_OPTS} />
              </div>
            </div>
          )}
          {subTab === 'balance' && (
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-600 dark:text-ink-soft">Tình trạng</span>
              <div className="w-[185px]">
                <KSelect value={balFilter} onChange={(v) => { setBalFilter(v); setPage(1); }} options={BALANCE_OPTS} />
              </div>
            </div>
          )}
          {hasFilter && (
            <button type="button" onClick={resetFilters}
              className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border-0 bg-transparent px-2.5 text-xs font-semibold text-sky-700 transition-colors hover:bg-sky-50 dark:text-sky-400 dark:hover:bg-sky-500/15">
              <RotateCcw size={13} />Xóa lọc
            </button>
          )}
        </div>
      </Panel>

      {/* Public Form Banner (chỉ hiển thị ở tab Nghỉ / Muộn / Sớm và Công tác) */}
      {(subTab === 'leave' || subTab === 'trip') && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sky-200/80 bg-sky-50/60 px-4 py-2.5 dark:border-sky-500/25 dark:bg-sky-500/10">
          <span className="text-xs font-semibold text-slate-600 dark:text-slate-100">
            Link form công khai (gửi cho nhân sự chưa có tài khoản):
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <Btn icon={Copy} onClick={() => copyPublicLink('leave')}>Copy link nghỉ phép</Btn>
            <Btn icon={Copy} onClick={() => copyPublicLink('trip')}>Copy link công tác</Btn>
          </div>
        </div>
      )}

      {/* TAB 1 & 2: Nghỉ / Muộn / Sớm & Công tác */}
      {(subTab === 'leave' || subTab === 'trip') && (
        <div className={tableCardCls}>
          <div className="w-full overflow-x-auto">
            <table className="w-full min-w-max border-collapse whitespace-nowrap text-left text-sm text-slate-900 dark:text-slate-100">
              <thead>
                <tr>
                  <Th align="center" className="w-14">STT</Th>
                  <Th>Nhân viên</Th>
                  <Th>Loại đơn</Th>
                  <Th>Thời gian</Th>
                  <Th>Chi tiết</Th>
                  <Th>Người xác nhận</Th>
                  <Th align="center">Phê duyệt</Th>
                  <Th align="center">Thời hạn</Th>
                  <Th align="center">Thao tác</Th>
                </tr>
              </thead>
              <tbody>
                {reqQ.isLoading ? <LoadingRow colSpan={9} /> : !pagedLeaveRows.length ? (
                  <tr>
                    <td colSpan={9} className="px-4 py-12 text-center">
                      <div className="mx-auto flex flex-col items-center gap-3">
                        <p className="m-0 text-sm text-slate-500 dark:text-slate-400">
                          {subTab === 'trip' ? 'Chưa có đơn công tác phù hợp.' : 'Chưa có đơn nghỉ / giải trình phù hợp.'}
                        </p>
                        {canCreate && !hasFilter && (
                          <Btn variant="primary" size="md" icon={Plus} onClick={() => openCreate(subTab)}>
                            {subTab === 'trip' ? 'Gửi đơn công tác ngay' : 'Gửi đơn nghỉ / giải trình ngay'}
                          </Btn>
                        )}
                      </div>
                    </td>
                  </tr>
                ) : pagedLeaveRows.map((r, i) => {
                  const tm = TYPE_META[r.request_type] ?? { label: r.request_type, cls: 'bg-slate-100 text-slate-600 border-slate-200' };
                  const sm = ST_META[r.status] ?? ST_META.pending;
                  const dm = SLA_META[r.sla_status] ?? SLA_META.on_time;
                  const approvers = (r.approvals || []).map((a) => a.approver_name).join(', ') || '—';
                  const act = canActOn(r);
                  return (
                    <Tr key={r.id} onClick={() => setDetail(r)}>
                      <Td align="center" className="tabular-nums text-slate-500 dark:text-slate-400">{startIdx + i + 1}</Td>
                      <Td>
                        <div className="font-semibold">{r.employee_name}</div>
                        <div className="font-mono text-2xs text-slate-500 dark:text-slate-400">{r.user_code} · {r.department_name}</div>
                      </Td>
                      <Td>
                        <div className="flex flex-wrap items-center gap-1">
                          <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${tm.cls}`}>{tm.label}</span>
                          {r.is_late_submission && (
                            <span title={r.late_reason || 'Gửi sau ngày phát sinh'} className="inline-flex rounded-full border border-orange-200 bg-orange-50 px-2 py-0.5 text-2xs font-bold text-orange-700 dark:border-orange-500/30 dark:bg-orange-500/15 dark:text-orange-300">
                              Gửi muộn
                            </span>
                          )}
                        </div>
                      </Td>
                      <Td className="font-mono text-xs tabular-nums">
                        {r.start_date === r.end_date ? r.start_date : `${r.start_date} → ${r.end_date}`}
                      </Td>
                      <Td className="max-w-[240px] truncate text-xs" title={r.reason}>
                        <div>{r.reason || '—'}</div>
                        {r.adjustment_id && <div className="text-2xs font-semibold text-sky-700 dark:text-sky-400">Điều chỉnh: {r.adjustment_id}</div>}
                      </Td>
                      <Td className="text-xs text-slate-600 dark:text-ink-soft">{approvers}</Td>
                      <Td align="center"><span className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${sm.cls}`}>{sm.label}</span></Td>
                      <Td align="center">
                        <span title={r.approval_deadline_at ? `Hạn duyệt: ${r.approval_deadline_at.slice(0, 16).replace('T', ' ')}` : ''}
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${dm.cls}`}>
                          {dm.label}
                        </span>
                      </Td>
                      <Td align="center">
                        <div className="flex items-center justify-center gap-1">
                          <RowAction icon={Eye} title="Xem chi tiết & lịch sử" onClick={() => setDetail(r)} />
                          {canRemind && r.status === 'pending' && (
                            <RowAction icon={BellRing} title="Nhắc duyệt tới Người duyệt & HR" onClick={() => handleAction('leave-requests', r, 'remind')} />
                          )}
                          {act && (
                            <>
                              <RowAction icon={Check} title="Phê duyệt" onClick={() => busyId !== `leave-requests:${r.id}` && handleAction('leave-requests', r, 'approve')} />
                              <RowAction icon={X} title="Từ chối" tone="red" onClick={() => { setRejecting({ endpoint: 'leave-requests', row: r }); setRejectNote(''); }} />
                            </>
                          )}
                        </div>
                      </Td>
                    </Tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <TablePagination page={curPage} pageSize={pageSize} total={leaveRows.length} onChange={setPage}
            onPageSize={(s) => { setPageSize(s); setPage(1); }} sizes={[10, 20, 50, 100]} unit="đơn"
            className="rounded-none border-0 border-t border-[#eef2f8] shadow-none dark:border-[#162138]" />
        </div>
      )}

      {/* TAB 3: Số dư phép */}
      {subTab === 'balance' && (
        <div className={tableCardCls}>
          <div className="w-full overflow-x-auto">
            <table className="w-full min-w-max border-collapse whitespace-nowrap text-left text-sm text-slate-900 dark:text-slate-100">
              <thead>
                <tr>
                  <Th align="center" className="w-14">STT</Th>
                  <Th>Mã NV</Th>
                  <Th>Họ tên</Th>
                  <Th>Phòng ban</Th>
                  <Th align="center">Năm</Th>
                  <Th align="center">Định mức</Th>
                  <Th align="center">Đã dùng</Th>
                  <Th align="center">Chờ duyệt</Th>
                  <Th align="center">Còn lại</Th>
                </tr>
              </thead>
              <tbody>
                {!pagedBalances.length ? (
                  <tr><td colSpan={9} className="px-4 py-12 text-center text-sm text-slate-500 dark:text-slate-400">Không tìm thấy nhân viên phù hợp với bộ lọc.</td></tr>
                ) : pagedBalances.map((b, i) => (
                  <Tr key={b.code}>
                    <Td align="center" className="tabular-nums text-slate-500 dark:text-slate-400">{startIdx + i + 1}</Td>
                    <Td className="font-mono text-xs font-semibold text-slate-600 dark:text-slate-300">{b.code}</Td>
                    <Td className="font-semibold">{b.name}</Td>
                    <Td className="text-xs text-slate-600 dark:text-ink-soft">{b.dep_name}</Td>
                    <Td align="center" className="tabular-nums">{b.year}</Td>
                    <Td align="center" className="tabular-nums">{b.quota}</Td>
                    <Td align="center" className="tabular-nums text-amber-700 dark:text-amber-300">{b.used}</Td>
                    <Td align="center" className="tabular-nums text-sky-700 dark:text-sky-300">{b.pending}</Td>
                    <Td align="center" className="font-bold tabular-nums text-emerald-700 dark:text-emerald-300">{b.remaining}</Td>
                  </Tr>
                ))}
              </tbody>
            </table>
          </div>
          <TablePagination page={curPage} pageSize={pageSize} total={balances.length} onChange={setPage}
            onPageSize={(s) => { setPageSize(s); setPage(1); }} sizes={[10, 20, 50, 100]} unit="nhân viên"
            className="rounded-none border-0 border-t border-[#eef2f8] shadow-none dark:border-[#162138]" />
        </div>
      )}

      {/* TAB 4: Đăng ký OT */}
      {subTab === 'ot' && (
        <div className="flex flex-col gap-4">
          <Panel>
            <h3 className="m-0 text-base font-bold text-slate-900 dark:text-slate-100">Đăng ký làm thêm giờ</h3>
            <form onSubmit={submitOt} className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2 lg:grid-cols-6">
              <FormField label="Họ và tên" required className="lg:col-span-2">
                <KSelect value={otForm.employee_code || employees[0]?.code || ''} onChange={(v) => setOtForm({ ...otForm, employee_code: v })}
                  options={employees.map((e) => ({ value: e.code, label: `${e.code} — ${e.full_name}` }))} />
              </FormField>
              <FormField label="Ngày">
                <input type="date" value={otForm.ot_date} onChange={(e) => setOtForm({ ...otForm, ot_date: e.target.value })} className={inputCls} />
              </FormField>
              <FormField label="Từ giờ">
                <input type="time" value={otForm.start_time} onChange={(e) => setOtForm({ ...otForm, start_time: e.target.value })} className={inputCls} />
              </FormField>
              <FormField label="Đến giờ">
                <input type="time" value={otForm.end_time} onChange={(e) => setOtForm({ ...otForm, end_time: e.target.value })} className={inputCls} />
              </FormField>
              <FormField label="Nghỉ giữa (phút)">
                <input type="number" min={0} value={otForm.break_minutes} onChange={(e) => setOtForm({ ...otForm, break_minutes: Number(e.target.value) })} className={inputCls} />
              </FormField>
              <FormField label="Ghi chú" className="sm:col-span-2 lg:col-span-5">
                <input value={otForm.reason} onChange={(e) => setOtForm({ ...otForm, reason: e.target.value })} placeholder="Nội dung công việc làm thêm giờ..." className={inputCls} />
              </FormField>
              <Btn type="submit" variant="primary" size="md" className="w-full">Gửi đăng ký OT</Btn>
            </form>
          </Panel>

          <div className={tableCardCls}>
            <div className="w-full overflow-x-auto">
              <table className="w-full min-w-max border-collapse whitespace-nowrap text-left text-sm text-slate-900 dark:text-slate-100">
                <thead>
                  <tr>
                    <Th align="center" className="w-14">STT</Th>
                    <Th>Nhân viên</Th>
                    <Th align="center">Ngày</Th>
                    <Th align="center">Khung giờ</Th>
                    <Th align="center">Số giờ ĐK</Th>
                    <Th>Ghi chú</Th>
                    <Th align="center">Trạng thái</Th>
                    <Th align="center">Thao tác</Th>
                  </tr>
                </thead>
                <tbody>
                  {!pagedOtRows.length ? (
                    <tr><td colSpan={8} className="px-4 py-12 text-center text-sm text-slate-500 dark:text-slate-400">Chưa có đơn OT phù hợp.</td></tr>
                  ) : pagedOtRows.map((r, i) => {
                    const sm = ST_META[r.status] ?? ST_META.pending;
                    return (
                      <Tr key={r.id}>
                        <Td align="center" className="tabular-nums text-slate-500 dark:text-slate-400">{startIdx + i + 1}</Td>
                        <Td>
                          <div className="font-semibold">{r.employee_name}</div>
                          <div className="font-mono text-2xs text-slate-500 dark:text-slate-400">{r.user_code} · {r.department_name}</div>
                        </Td>
                        <Td align="center" className="font-mono text-xs">{r.ot_date || r.start_date}</Td>
                        <Td align="center" className="font-mono text-xs">{r.start_time} – {r.end_time}</Td>
                        <Td align="center" className="font-bold tabular-nums">{r.hours}h</Td>
                        <Td className="text-xs">{r.reason || '—'}</Td>
                        <Td align="center"><span className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${sm.cls}`}>{sm.label}</span></Td>
                        <Td align="center">
                          {canApprove && r.status === 'pending' ? (
                            <div className="flex items-center justify-center gap-1.5">
                              <RowAction icon={Check} title="Phê duyệt" onClick={() => handleAction('ot-requests', r, 'approve')} />
                              <RowAction icon={X} title="Từ chối" tone="red" onClick={() => { setRejecting({ endpoint: 'ot-requests', row: r }); setRejectNote(''); }} />
                            </div>
                          ) : <span className="text-xs text-slate-500 dark:text-slate-400">—</span>}
                        </Td>
                      </Tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <TablePagination page={curPage} pageSize={pageSize} total={otRows.length} onChange={setPage}
              onPageSize={(s) => { setPageSize(s); setPage(1); }} sizes={[10, 20, 50, 100]} unit="đơn OT"
              className="rounded-none border-0 border-t border-[#eef2f8] shadow-none dark:border-[#162138]" />
          </div>
        </div>
      )}

      {/* Modal tạo đơn nghỉ / công tác */}
      <Modal open={!!createMode} onClose={() => setCreateMode(null)} title={createMode === 'trip' ? 'Gửi đơn công tác' : 'Gửi đơn nghỉ / giải trình'} size="sm"
        footer={<><Btn size="md" onClick={() => setCreateMode(null)}>Hủy</Btn><Btn size="md" variant="primary" onClick={submitCreate}>Gửi đơn</Btn></>}>
        <form onSubmit={submitCreate} className="flex flex-col gap-3">
          <FormField label="Nhân viên" required>
            <KSelect value={createForm.employee_code} onChange={(v) => setCreateForm({ ...createForm, employee_code: v })}
              options={employees.map((e) => ({ value: e.code, label: `${e.code} — ${e.full_name}` }))} />
          </FormField>
          {createMode === 'leave' && (
            <FormField label="Loại đơn">
              <KSelect value={createForm.request_type} onChange={(v) => setCreateForm({ ...createForm, request_type: v })}
                options={[{ value: 'leave', label: 'Nghỉ phép' }, { value: 'late', label: 'Xin đi muộn' }, { value: 'early', label: 'Xin về sớm' }]} />
            </FormField>
          )}
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Từ ngày" required>
              <input type="date" value={createForm.start_date} onChange={(e) => setCreateForm({ ...createForm, start_date: e.target.value, end_date: createForm.end_date < e.target.value ? e.target.value : createForm.end_date })} className={inputCls} required />
            </FormField>
            <FormField label="Đến ngày" required>
              <input type="date" min={createForm.start_date || undefined} value={createForm.end_date} onChange={(e) => setCreateForm({ ...createForm, end_date: e.target.value })} className={inputCls} required />
            </FormField>
          </div>
          {isCreateLate && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
              <b>Đơn gửi muộn:</b> Ngày bắt đầu đã qua ({createForm.start_date}). Đơn sẽ được gắn nhãn <b>Gửi muộn</b> và bắt buộc bổ sung lý do gửi muộn.
            </div>
          )}
          <FormField label="Lý do / Chi tiết" required>
            <textarea rows={3} value={createForm.reason} onChange={(e) => setCreateForm({ ...createForm, reason: e.target.value })} placeholder="Nhập lý do chi tiết..." className={`${inputCls} !h-auto py-2`} required />
          </FormField>
          {isCreateLate && (
            <FormField label="Lý do gửi muộn" required>
              <textarea rows={2} value={createForm.late_reason} onChange={(e) => setCreateForm({ ...createForm, late_reason: e.target.value })} placeholder="Nhập lý do nộp đơn sau ngày phát sinh..." className={`${inputCls} !h-auto py-2`} required />
            </FormField>
          )}
        </form>
      </Modal>

      {/* Modal chi tiết */}
      <Modal open={!!detail} onClose={() => setDetail(null)} title="Chi tiết đơn & lịch sử xử lý" size="md"
        footer={detail ? (
          <>
            {canRemind && detail.status === 'pending' && (
              <Btn size="md" icon={BellRing} onClick={() => handleAction('leave-requests', detail, 'remind')}>Nhắc duyệt + HR</Btn>
            )}
            {canActOn(detail) ? (
              <>
                <Btn size="md" variant="dangerSoft" icon={X} onClick={() => { setRejecting({ endpoint: 'leave-requests', row: detail }); setRejectNote(''); }}>Từ chối</Btn>
                <Btn size="md" variant="primary" icon={Check} onClick={() => handleAction('leave-requests', detail, 'approve')}>Phê duyệt</Btn>
              </>
            ) : <Btn size="md" onClick={() => setDetail(null)}>Đóng</Btn>}
          </>
        ) : null}>
        {detail && (
          <div className="flex flex-col gap-3">
            <DetailList items={[
              ['Nhân viên', `${detail.employee_name} (${detail.user_code})`],
              ['Phòng ban', detail.department_name],
              ['Loại đơn', `${TYPE_META[detail.request_type]?.label ?? detail.request_type}${detail.is_late_submission ? ' · Gửi muộn' : ''}`],
              ['Thời gian', `${detail.start_date} → ${detail.end_date} (Kỳ ${detail.timesheet_period || '—'})`],
              ['Trạng thái duyệt', ST_META[detail.status]?.label ?? detail.status],
              ['Trạng thái thời hạn', `${SLA_META[detail.sla_status]?.label ?? 'Trong hạn'}${detail.approval_deadline_at ? ` · Hạn ${detail.approval_deadline_at.slice(0, 16).replace('T', ' ')}` : ''}`],
              ['Lý do', detail.reason],
              ...(detail.is_late_submission ? [['Lý do gửi muộn', detail.late_reason || '—']] : []),
              ...(detail.adjustment_id ? [['Bản ghi điều chỉnh công', detail.adjustment_id]] : []),
            ]} />
            {detail.period_locked && detail.status === 'pending' && (
              <div className="rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-xs text-sky-800 dark:border-sky-500/30 dark:bg-sky-500/10 dark:text-sky-200">
                Kỳ công {detail.timesheet_period} đã chốt. Khi xử lý đơn này, hệ thống sẽ tạo <b>Bản ghi điều chỉnh công</b> và không ghi đè dữ liệu đã chốt.
              </div>
            )}
            {detail.audit_logs?.length > 0 && (
              <div className="flex flex-col gap-1.5">
                <div className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">Lịch sử xử lý ({detail.audit_logs.length})</div>
                <div className="flex max-h-[190px] flex-col gap-1.5 overflow-y-auto">
                  {detail.audit_logs.map((a, idx) => (
                    <div key={a.id || idx} className="rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs dark:border-line dark:bg-bg-muted/40">
                      <div className="font-semibold text-slate-900 dark:text-slate-100">{a.detail}</div>
                      <div className="mt-0.5 text-2xs text-slate-500 dark:text-slate-400">{a.actor_name} ({a.actor_role}) · {String(a.at || '').slice(0, 16).replace('T', ' ')}</div>
                      {a.note && <div className="mt-0.5 text-2xs text-slate-600 dark:text-slate-300">Ghi chú: {a.note}</div>}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Modal từ chối */}
      <Modal open={!!rejecting} onClose={() => setRejecting(null)} title="Từ chối đơn" size="sm"
        footer={<><Btn size="md" onClick={() => setRejecting(null)}>Hủy</Btn><Btn size="md" variant="danger" onClick={() => handleAction(rejecting.endpoint, rejecting.row, 'reject', rejectNote.trim() || 'Không được phê duyệt')}>Xác nhận</Btn></>}>
        <FormField label="Lý do từ chối">
          <textarea rows={3} value={rejectNote} onChange={(e) => setRejectNote(e.target.value)} placeholder="Nhập lý do từ chối..." className={`${inputCls} !h-auto py-2`} />
        </FormField>
      </Modal>
    </div>
  );
}
