import { useMemo, useState } from 'react';
import clsx from 'clsx';
import {
  ClipboardList, Plus, Plane, RefreshCw, CalendarDays, Clock, Copy, Check, X, Eye, Search,
} from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { api, useApi, listOf } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { DEMO_NOW } from '@/mocks/hrmMock';
import { Modal } from '@/components/ui/Modal';
import {
  Panel, PanelTitle, KInput, KSelect, Btn, RowAction, TableWrap, Th, Tr, Td,
  LoadingRow, DetailList, FormField, inputCls, useNotice, errMsg,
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

export default function HrmLeaveRequests() {
  const { hrmProfile, hrmRole } = useAuth();
  const qc = useQueryClient();
  const [notice, notify] = useNotice();
  const [subTab, setSubTab] = useState('leave');
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('all');
  const [detail, setDetail] = useState(null);
  const [rejecting, setRejecting] = useState(null);
  const [rejectNote, setRejectNote] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [createMode, setCreateMode] = useState(null); // 'leave' | 'trip' | null
  const [createForm, setCreateForm] = useState({ employee_code: '', request_type: 'leave', start_date: DEMO_DAY, end_date: DEMO_DAY, reason: '' });
  const [otForm, setOtForm] = useState({ employee_code: '', ot_date: DEMO_DAY, start_time: '17:30', end_time: '20:00', break_minutes: 0, reason: '' });

  const reqQ = useApi('/smart-face/leave-requests', { limit: 500 });
  const otQ = useApi('/smart-face/ot-requests', { limit: 500 });
  const empQ = useApi('/smart-face/employees', { limit: 500 });

  const employees = listOf(empQ.data).filter((e) => !e.is_delete);
  const allReqs = listOf(reqQ.data);
  const allOts = listOf(otQ.data);
  const canApprove = !!hrmProfile?.can?.approve;

  const canActOn = (r) => {
    if (!canApprove || r.status !== 'pending') return false;
    if (hrmRole === 'admin') return true;
    const actor = hrmProfile?.actor;
    return !!r.approvals?.some((s) => s.status === 'pending' && s.approver_id === actor);
  };

  const leaveRows = useMemo(() => {
    const s = q.trim().toLowerCase();
    return allReqs.filter((r) => {
      const isTrip = r.request_type === 'business_trip';
      if (subTab === 'leave' && isTrip) return false;
      if (subTab === 'trip' && !isTrip) return false;
      if (status !== 'all' && r.status !== status) return false;
      if (s && !`${r.user_code} ${r.employee_name} ${r.department_name} ${r.reason}`.toLowerCase().includes(s)) return false;
      return true;
    });
  }, [allReqs, subTab, status, q]);

  const otRows = useMemo(() => allOts.filter((r) => status === 'all' || r.status === status), [allOts, status]);

  const balances = useMemo(() => employees.map((e) => {
    const used = allReqs.filter((r) => r.user_code === e.code && r.request_type === 'leave' && r.status === 'approved').reduce((a, r) => a + (Number(r.days_count) || 0), 0);
    const pending = allReqs.filter((r) => r.user_code === e.code && r.request_type === 'leave' && r.status === 'pending').reduce((a, r) => a + (Number(r.days_count) || 0), 0);
    const quota = 12;
    return { code: e.code, name: e.full_name, year: 2026, quota, used, pending, remaining: Math.max(0, quota - used - pending) };
  }), [employees, allReqs]);

  const invalidate = () => qc.invalidateQueries({ predicate: (qr) => /leave-requests|ot-requests|attendance/.test(String(qr.queryKey[0])) });

  const openCreate = (mode) => {
    setCreateMode(mode);
    setCreateForm({
      employee_code: employees[0]?.code || '',
      request_type: mode === 'trip' ? 'business_trip' : 'leave',
      start_date: DEMO_DAY,
      end_date: DEMO_DAY,
      reason: '',
    });
  };

  const submitCreate = async (e) => {
    e.preventDefault();
    const emp = employees.find((x) => x.code === createForm.employee_code) || employees[0];
    if (!emp || !createForm.reason.trim()) { notify('Vui lòng chọn nhân viên và nhập lý do.', 'error'); return; }
    try {
      await api.post('/smart-face/leave-requests', {
        user_code: emp.code, employee_code: emp.code, employee_name: emp.full_name, name: emp.full_name,
        department_id: emp.department_id, department_name: emp.department_name,
        request_type: createForm.request_type, start_date: createForm.start_date, end_date: createForm.end_date,
        days_count: createForm.request_type === 'late' || createForm.request_type === 'early' ? 0.5 : 1,
        reason: createForm.reason.trim(),
      });
      notify('Đã gửi đơn thành công.');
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
      notify(action === 'approve' ? `Đã duyệt đơn của ${r.employee_name}` : `Đã từ chối đơn của ${r.employee_name}`);
      invalidate();
      if (detail?.id === r.id) setDetail(null);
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
        <PanelTitle icon={ClipboardList} title="Duyệt đơn HR" iconClass="text-[#0284c7] dark:text-sky-400"
          actions={
            <>
              <Btn variant="primary" icon={Plus} onClick={() => openCreate('leave')}>Gửi đơn nghỉ / giải trình</Btn>
              <Btn icon={Plane} onClick={() => openCreate('trip')}>Gửi đơn công tác</Btn>
              <Btn icon={RefreshCw} onClick={() => { reqQ.refetch(); otQ.refetch(); }} loading={reqQ.isFetching || otQ.isFetching}>Tải lại</Btn>
            </>
          }
        />

        <div className="flex flex-wrap items-center gap-2">
          {SUB_TABS.map((t) => {
            const on = subTab === t.key;
            return (
              <button key={t.key} type="button" onClick={() => setSubTab(t.key)}
                className={clsx(
                  'inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold transition-all',
                  on
                    ? 'bg-[#0284c7] text-white shadow-xs'
                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-line dark:bg-bg-card dark:text-ink-soft',
                )}>
                <t.icon size={13} aria-hidden />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {(subTab === 'leave' || subTab === 'trip' || subTab === 'ot') && (
          <div className="flex flex-wrap items-center gap-3">
            {(subTab === 'leave' || subTab === 'trip') && (
              <div className="w-[240px]">
                <KInput value={q} onChange={setQ} placeholder="Tìm theo mã, họ tên nhân viên..." icon={Search} />
              </div>
            )}
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-600 dark:text-ink-soft">Trạng thái</span>
              <div className="w-[140px]">
                <KSelect value={status} onChange={setStatus} options={ST_OPTS} />
              </div>
            </div>
          </div>
        )}
      </Panel>

      {/* Public Form Banner (chỉ hiển thị ở tab Nghỉ / Muộn / Sớm và Công tác) */}
      {(subTab === 'leave' || subTab === 'trip') && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sky-200/80 bg-sky-50/60 px-4 py-2.5 dark:border-sky-500/25 dark:bg-sky-500/10">
          <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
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
        <TableWrap>
          <thead>
            <tr>
              <Th>Nhân viên</Th>
              <Th>Loại đơn</Th>
              <Th>Thời gian</Th>
              <Th>Chi tiết</Th>
              <Th>Người xác nhận</Th>
              <Th align="center">Trạng thái</Th>
              <Th align="center">Thao tác</Th>
            </tr>
          </thead>
          <tbody>
            {reqQ.isLoading ? <LoadingRow colSpan={7} /> : !leaveRows.length ? (
              <tr>
                <td colSpan={7} className="px-4 py-12 text-center">
                  <div className="mx-auto flex flex-col items-center gap-3">
                    <p className="m-0 text-sm text-slate-500">
                      {subTab === 'trip' ? 'Chưa có đơn công tác.' : 'Chưa có đơn nghỉ / giải trình.'}
                    </p>
                    <Btn variant="primary" size="md" icon={Plus} onClick={() => openCreate(subTab)}>
                      {subTab === 'trip' ? 'Gửi đơn công tác ngay' : 'Gửi đơn nghỉ / giải trình ngay'}
                    </Btn>
                  </div>
                </td>
              </tr>
            ) : leaveRows.map((r) => {
              const tm = TYPE_META[r.request_type] ?? { label: r.request_type, cls: 'bg-slate-100 text-slate-600 border-slate-200' };
              const sm = ST_META[r.status] ?? ST_META.pending;
              const approvers = (r.approvals || []).map((a) => a.approver_name).join(', ') || '—';
              const act = canActOn(r);
              return (
                <Tr key={r.id} onClick={() => setDetail(r)}>
                  <Td>
                    <div className="font-semibold">{r.employee_name}</div>
                    <div className="font-mono text-[11px] text-slate-400">{r.user_code} · {r.department_name}</div>
                  </Td>
                  <Td><span className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${tm.cls}`}>{tm.label}</span></Td>
                  <Td className="font-mono text-xs tabular-nums">
                    {r.start_date === r.end_date ? r.start_date : `${r.start_date} → ${r.end_date}`}
                  </Td>
                  <Td className="max-w-[260px] truncate text-xs" title={r.reason}>{r.reason || '—'}</Td>
                  <Td className="text-xs text-slate-600 dark:text-ink-soft">{approvers}</Td>
                  <Td align="center"><span className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${sm.cls}`}>{sm.label}</span></Td>
                  <Td align="center">
                    <div className="flex items-center justify-center gap-1.5">
                      <RowAction icon={Eye} title="Xem chi tiết" onClick={() => setDetail(r)} />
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
        </TableWrap>
      )}

      {/* TAB 3: Số dư phép */}
      {subTab === 'balance' && (
        <TableWrap>
          <thead>
            <tr>
              <Th>Mã NV</Th>
              <Th>Họ tên</Th>
              <Th align="center">Năm</Th>
              <Th align="center">Định mức</Th>
              <Th align="center">Đã dùng</Th>
              <Th align="center">Chờ duyệt</Th>
              <Th align="center">Còn lại</Th>
            </tr>
          </thead>
          <tbody>
            {!balances.length ? (
              <tr><td colSpan={7} className="px-4 py-12 text-center text-sm text-slate-500">Chưa có số dư phép.</td></tr>
            ) : balances.map((b) => (
              <Tr key={b.code}>
                <Td className="font-mono text-xs font-semibold">{b.code}</Td>
                <Td className="font-semibold">{b.name}</Td>
                <Td align="center" className="tabular-nums">{b.year}</Td>
                <Td align="center" className="tabular-nums">{b.quota}</Td>
                <Td align="center" className="tabular-nums text-amber-600">{b.used}</Td>
                <Td align="center" className="tabular-nums text-sky-600">{b.pending}</Td>
                <Td align="center" className="font-bold tabular-nums text-emerald-600">{b.remaining}</Td>
              </Tr>
            ))}
          </tbody>
        </TableWrap>
      )}

      {/* TAB 4: Đăng ký OT */}
      {subTab === 'ot' && (
        <div className="flex flex-col gap-4">
          <Panel>
            <h3 className="m-0 text-sm font-bold text-slate-800 dark:text-slate-100">Đăng ký làm thêm giờ</h3>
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

          <TableWrap>
            <thead>
              <tr>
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
              {!otRows.length ? (
                <tr><td colSpan={7} className="px-4 py-12 text-center text-sm text-slate-500">Chưa có đơn OT.</td></tr>
              ) : otRows.map((r) => {
                const sm = ST_META[r.status] ?? ST_META.pending;
                return (
                  <Tr key={r.id}>
                    <Td>
                      <div className="font-semibold">{r.employee_name}</div>
                      <div className="font-mono text-[11px] text-slate-400">{r.user_code} · {r.department_name}</div>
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
                      ) : <span className="text-xs text-slate-400">—</span>}
                    </Td>
                  </Tr>
                );
              })}
            </tbody>
          </TableWrap>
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
              <input type="date" value={createForm.start_date} onChange={(e) => setCreateForm({ ...createForm, start_date: e.target.value })} className={inputCls} required />
            </FormField>
            <FormField label="Đến ngày" required>
              <input type="date" value={createForm.end_date} onChange={(e) => setCreateForm({ ...createForm, end_date: e.target.value })} className={inputCls} required />
            </FormField>
          </div>
          <FormField label="Lý do / Chi tiết" required>
            <textarea rows={3} value={createForm.reason} onChange={(e) => setCreateForm({ ...createForm, reason: e.target.value })} placeholder="Nhập lý do chi tiết..." className={`${inputCls} !h-auto py-2`} required />
          </FormField>
        </form>
      </Modal>

      {/* Modal chi tiết */}
      <Modal open={!!detail} onClose={() => setDetail(null)} title="Chi tiết đơn" size="md"
        footer={detail && canActOn(detail) ? (
          <>
            <Btn size="md" variant="dangerSoft" icon={X} onClick={() => { setRejecting({ endpoint: 'leave-requests', row: detail }); setRejectNote(''); }}>Từ chối</Btn>
            <Btn size="md" variant="primary" icon={Check} onClick={() => handleAction('leave-requests', detail, 'approve')}>Phê duyệt</Btn>
          </>
        ) : <Btn size="md" onClick={() => setDetail(null)}>Đóng</Btn>}>
        {detail && (
          <DetailList items={[
            ['Nhân viên', `${detail.employee_name} (${detail.user_code})`],
            ['Phòng ban', detail.department_name],
            ['Loại đơn', TYPE_META[detail.request_type]?.label ?? detail.request_type],
            ['Thời gian', `${detail.start_date} → ${detail.end_date}`],
            ['Lý do', detail.reason],
            ['Trạng thái', ST_META[detail.status]?.label ?? detail.status],
          ]} />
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
