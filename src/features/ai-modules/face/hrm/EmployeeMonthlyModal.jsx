import { useEffect, useMemo, useState } from 'react';
import clsx from 'clsx';
import {
  Calendar, List, FileText, Download, ChevronLeft, ChevronRight, Lock, UserRound, Camera,
} from 'lucide-react';
import { useApi } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { hrmScopeFor } from '@/lib/hrmRoles';
import { DEMO_NOW, hrmMock } from '@/mocks/hrmMock';
import { Modal } from '@/components/ui/Modal';
import { Btn, downloadCsv } from '../ui';

const DEMO_DATE = new Date(DEMO_NOW + 7 * 3600e3);
const DEMO_Y = DEMO_DATE.getUTCFullYear();
const DEMO_M = DEMO_DATE.getUTCMonth() + 1;
const pad = (n) => String(n).padStart(2, '0');
const dmy = (s) => (s ? `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}` : '—');
const hm = (s) => (!s || s === '-' ? '--:--' : s.slice(11, 16));
const WD = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
const wd = (s) => WD[new Date(`${s}T00:00:00Z`).getUTCDay()];

const ST_META = {
  ontime: { label: 'Đúng giờ', color: '#16a34a', cls: 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300' },
  late: { label: 'Đi muộn', color: '#d97706', cls: 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300' },
  late_and_early: { label: 'Muộn & về sớm', color: '#ea580c', cls: 'border-orange-200 bg-orange-50 text-orange-700 dark:border-orange-500/30 dark:bg-orange-500/15 dark:text-orange-300' },
  early: { label: 'Về sớm', color: '#0d9488', cls: 'border-teal-200 bg-teal-50 text-teal-700 dark:border-teal-500/30 dark:bg-teal-500/15 dark:text-teal-300' },
  leave: { label: 'Nghỉ phép', color: '#8b5cf6', cls: 'border-purple-200 bg-purple-50 text-purple-700 dark:border-purple-500/30 dark:bg-purple-500/15 dark:text-purple-300' },
  business_trip: { label: 'Công tác', color: '#0284c7', cls: 'border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-500/30 dark:bg-sky-500/15 dark:text-sky-300' },
  pending_request: { label: 'Chờ duyệt đơn', color: '#6366f1', cls: 'border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300' },
  suspended_pending: { label: 'Treo công', color: '#6366f1', cls: 'border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300' },
  absent: { label: 'Vắng mặt', color: '#e11d48', cls: 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300' },
  holiday: { label: 'Nghỉ lễ', color: '#64748b', cls: 'border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400' },
  weekoff: { label: 'Nghỉ tuần', color: '#94a3b8', cls: 'border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400' },
};
const REQ_TYPE = { leave: 'Nghỉ phép', business_trip: 'Công tác', late: 'Đi muộn', early: 'Về sớm' };
const REQ_ST = {
  pending: { label: 'Chờ duyệt', cls: 'border-amber-200 bg-amber-50 text-amber-700' },
  approved: { label: 'Đã duyệt', cls: 'border-emerald-200 bg-emerald-50 text-emerald-700' },
  rejected: { label: 'Từ chối', cls: 'border-rose-200 bg-rose-50 text-rose-700' },
  cancelled: { label: 'Đã hủy', cls: 'border-slate-200 bg-slate-100 text-slate-600' },
};
const SLA_ST = {
  on_time: { label: 'Trong hạn', cls: 'border-emerald-200 bg-emerald-50 text-emerald-700' },
  due_soon: { label: 'Sắp quá hạn', cls: 'border-amber-200 bg-amber-50 text-amber-700' },
  overdue: { label: 'Quá hạn', cls: 'border-rose-200 bg-rose-50 text-rose-700' },
};

export default function EmployeeMonthlyModal({ open, userCode, initialYear = DEMO_Y, initialMonth = DEMO_M, onClose }) {
  const { hrmRole } = useAuth();
  const roleKey = hrmRole || 'admin';
  const [year, setYear] = useState(Number(initialYear) || DEMO_Y);
  const [month, setMonth] = useState(Number(initialMonth) || DEMO_M);
  const [tab, setTab] = useState('cal'); // 'cal' | 'tbl' | 'reqs'
  const [stFilter, setStFilter] = useState('all');

  useEffect(() => {
    if (!open) return;
    setYear(Number(initialYear) || DEMO_Y);
    setMonth(Number(initialMonth) || DEMO_M);
    setTab('cal');
    setStFilter('all');
  }, [open, userCode, initialYear, initialMonth]);

  const q = useApi(
    open && userCode ? '/smart-face/attendance/employee-monthly' : null,
    { user_code: userCode, year, month, role: roleKey },
  );
  const fallback = useMemo(() => {
    if (!open || !userCode) return null;
    return hrmMock(
      'GET',
      '/api/v1/smart-face/attendance/employee-monthly',
      new URLSearchParams({ user_code: userCode, year: String(year), month: String(month) }),
      {},
      hrmScopeFor(roleKey),
    );
  }, [open, userCode, year, month, roleKey]);

  const data = q.data?.success ? q.data : fallback;
  const emp = data?.employee;
  const sum = data?.summary || {};
  const closure = data?.closure;
  const daily = data?.daily_records || [];
  const requests = data?.requests || [];
  const adjustments = data?.adjustments || [];

  const moveMonth = (dx) => {
    const d = new Date(Date.UTC(year, month - 1 + dx, 1));
    setYear(d.getUTCFullYear());
    setMonth(d.getUTCMonth() + 1);
  };
  const canNext = year < DEMO_Y || (year === DEMO_Y && month < DEMO_M);

  const presentTotal = (sum.ontime || 0) + (sum.late || 0) + (sum.early || 0);
  const ontimeRate = presentTotal ? Math.round(((sum.ontime || 0) / presentTotal) * 1000) / 10 : 0;

  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const leadBlank = (new Date(Date.UTC(year, month - 1, 1)).getUTCDay() + 6) % 7;
  const byDay = useMemo(() => Object.fromEntries(daily.map((r) => [r.rec_date, r])), [daily]);
  const filteredDaily = useMemo(() => {
    const work = [...daily].reverse();
    if (stFilter === 'all') return work;
    if (stFilter === 'late') return work.filter((r) => r.status === 'late' || r.status === 'late_and_early');
    if (stFilter === 'pending') return work.filter((r) => r.status === 'pending_request' || r.status === 'suspended_pending');
    return work.filter((r) => r.status === stFilter);
  }, [daily, stFilter]);

  const exportPersonal = () => {
    if (!emp) return;
    downloadCsv(
      `cong-ca-nhan-${emp.code}-${year}-${pad(month)}.csv`,
      ['STT', 'Ngày', 'Thứ', 'Ca làm việc', 'Giờ vào', 'Giờ ra', 'Tổng giờ', 'Thiết bị', 'Số lượt', 'Trạng thái'],
      daily.map((r, i) => [
        i + 1, dmy(r.rec_date), wd(r.rec_date), r.shift_name,
        hm(r.check_in), hm(r.check_out), r.hours === '-' ? '—' : r.hours.slice(0, 5),
        [r.check_in_camera, r.check_out_camera].filter(Boolean).filter((v, idx, a) => a.indexOf(v) === idx).join(' · ') || '—',
        r.event_count || 0, ST_META[r.status]?.label || r.status,
      ]),
    );
  };

  return (
    <Modal open={open && !!userCode} onClose={onClose} title="Thống kê công tháng theo nhân viên" size="xl"
      footer={
        <>
          <Btn size="md" icon={Download} onClick={exportPersonal} disabled={!daily.length}>Xuất Excel nhân viên</Btn>
          <Btn size="md" variant="primary" onClick={onClose}>Đóng</Btn>
        </>
      }>
      {!data || data.success === false ? (
        <div className="py-10 text-center text-sm text-rose-700 dark:text-rose-300">{data?.message || 'Không thể tải dữ liệu nhân viên.'}</div>
      ) : (
        <div className="flex flex-col gap-4">
          {/* Header nhân viên + chuyển tháng */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 dark:border-line dark:bg-bg-muted/40">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-500/30 dark:bg-sky-500/15 dark:text-sky-300">
                <UserRound size={20} />
              </span>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <b className="text-base text-slate-900 dark:text-slate-100">{emp.full_name}</b>
                  <span className="rounded-md bg-white px-2 py-0.5 font-mono text-xs font-semibold text-slate-600 shadow-2xs ring-1 ring-slate-200 dark:bg-bg-card dark:text-slate-300 dark:ring-line">
                    {emp.code}
                  </span>
                  {closure?.locked && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-2xs font-bold text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300">
                      <Lock size={11} /> Kỳ đã chốt
                    </span>
                  )}
                </div>
                <div className="mt-0.5 text-xs text-slate-500 dark:text-ink-soft">
                  {emp.position || 'Nhân viên'} · {emp.department_name}
                </div>
              </div>
            </div>

            <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1 dark:border-line dark:bg-bg-card">
              <button type="button" onClick={() => moveMonth(-1)} aria-label="Tháng trước"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border-0 bg-transparent text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800">
                <ChevronLeft size={16} />
              </button>
              <span className="min-w-[116px] text-center text-xs font-bold tabular-nums text-slate-900 dark:text-slate-100">
                Tháng {pad(month)}/{year}
              </span>
              <button type="button" onClick={() => moveMonth(1)} disabled={!canNext} aria-label="Tháng sau"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border-0 bg-transparent text-slate-600 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-35 dark:text-slate-300 dark:hover:bg-slate-800">
                <ChevronRight size={16} />
              </button>
            </div>
          </div>

          {/* 5 KPI tổng hợp tháng */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
            <div className="rounded-xl border border-sky-200 bg-sky-50/50 px-3.5 py-2.5 dark:border-sky-500/30 dark:bg-sky-500/10">
              <div className="text-xs font-semibold text-sky-800 dark:text-sky-300">Ngày công</div>
              <div className="mt-1 text-xl font-bold tabular-nums text-slate-900 dark:text-white">{sum.work_days ?? 0}</div>
              <div className="text-2xs text-slate-500 dark:text-ink-soft">{sum.total_work_hours ?? 0} giờ · OT {sum.ot_hours || 0}h</div>
            </div>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 px-3.5 py-2.5 dark:border-emerald-500/30 dark:bg-emerald-500/10">
              <div className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">Đúng giờ</div>
              <div className="mt-1 text-xl font-bold tabular-nums text-emerald-700 dark:text-emerald-300">{sum.ontime ?? 0}</div>
              <div className="text-2xs text-slate-500 dark:text-ink-soft">Tỷ lệ {ontimeRate}% ngày làm</div>
            </div>
            <div className="rounded-xl border border-amber-200 bg-amber-50/50 px-3.5 py-2.5 dark:border-amber-500/30 dark:bg-amber-500/10">
              <div className="text-xs font-semibold text-amber-800 dark:text-amber-300">Đi muộn · Về sớm</div>
              <div className="mt-1 text-xl font-bold tabular-nums text-amber-700 dark:text-amber-300">{(sum.late || 0) + (sum.early || 0)}</div>
              <div className="text-2xs text-slate-500 dark:text-ink-soft">{sum.late || 0} muộn · {sum.early || 0} về sớm</div>
            </div>
            <div className="rounded-xl border border-purple-200 bg-purple-50/50 px-3.5 py-2.5 dark:border-purple-500/30 dark:bg-purple-500/10">
              <div className="text-xs font-semibold text-purple-800 dark:text-purple-300">Nghỉ · CT · Treo công</div>
              <div className="mt-1 text-xl font-bold tabular-nums text-purple-700 dark:text-purple-300">
                {(sum.leave || 0) + (sum.business_trip || 0) + (sum.pending_hold || 0)}
              </div>
              <div className="text-2xs text-slate-500 dark:text-ink-soft">
                {sum.leave || 0} phép · {sum.business_trip || 0} CT{sum.pending_hold ? ` · ${sum.pending_hold} treo` : ''}
              </div>
            </div>
            <div className="rounded-xl border border-rose-200 bg-rose-50/50 px-3.5 py-2.5 dark:border-rose-500/30 dark:bg-rose-500/10">
              <div className="text-xs font-semibold text-rose-800 dark:text-rose-300">Vắng mặt</div>
              <div className="mt-1 text-xl font-bold tabular-nums text-rose-700 dark:text-rose-300">{sum.absent ?? 0}</div>
              <div className="text-2xs text-slate-500 dark:text-ink-soft">Không gồm đơn chờ duyệt</div>
            </div>
          </div>

          {/* Thanh chuyển 3 chế độ xem */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex gap-1 rounded-xl border border-slate-200 bg-slate-100/70 p-1 dark:border-line dark:bg-bg-muted/50">
              {[
                ['cal', 'Lịch tháng', Calendar],
                ['tbl', `Chi tiết từng ngày (${daily.length})`, List],
                ['reqs', `Đơn từ & Điều chỉnh (${requests.length + adjustments.length})`, FileText],
              ].map(([k, label, Icon]) => (
                <button key={k} type="button" onClick={() => setTab(k)}
                  className={clsx(
                    'inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border-0 px-3 text-xs font-semibold transition-all',
                    tab === k
                      ? 'bg-white text-sky-700 shadow-xs dark:bg-bg-card dark:text-sky-400'
                      : 'bg-transparent text-slate-600 hover:text-slate-900 dark:text-ink-soft dark:hover:text-white',
                  )}>
                  <Icon size={14} />{label}
                </button>
              ))}
            </div>

            {tab === 'tbl' && (
              <div className="flex flex-wrap items-center gap-1">
                {[['all', 'Tất cả'], ['ontime', 'Đúng giờ'], ['late', 'Đi muộn'], ['early', 'Về sớm'], ['leave', 'Nghỉ phép'], ['business_trip', 'Công tác'], ['pending', 'Chờ duyệt/Treo'], ['absent', 'Vắng']].map(([k, l]) => (
                  <button key={k} type="button" onClick={() => setStFilter(k)}
                    className={clsx('h-7 cursor-pointer rounded-lg border px-2.5 text-xs font-semibold transition-colors',
                      stFilter === k
                        ? 'border-[#0284c7] bg-sky-50 text-sky-700 dark:border-sky-400 dark:bg-sky-500/15 dark:text-sky-300'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-line dark:bg-bg-card dark:text-ink-soft')}>
                    {l}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* TAB 1: Lịch tháng T2-CN */}
          {tab === 'cal' && (
            <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-line dark:bg-bg-card">
              <div className="mb-2 grid grid-cols-7 gap-1.5 text-center text-2xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                {['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((w) => <span key={w}>{w}</span>)}
              </div>
              <div className="grid grid-cols-7 gap-1.5">
                {Array.from({ length: leadBlank }, (_, i) => <span key={`b-${i}`} className="h-[68px]" />)}
                {Array.from({ length: daysInMonth }, (_, idx) => {
                  const d = `${year}-${pad(month)}-${pad(idx + 1)}`;
                  const r = byDay[d];
                  if (!r) {
                    return (
                      <div key={d} className="flex h-[68px] flex-col rounded-lg border border-dashed border-slate-200 bg-slate-50/40 p-1.5 text-slate-500 dark:text-slate-400 dark:border-line dark:bg-bg-muted/20">
                        <span className="text-xs font-bold tabular-nums">{idx + 1}</span>
                      </div>
                    );
                  }
                  const m = ST_META[r.status] || ST_META.weekoff;
                  const hasIo = r.check_in && r.check_in !== '-';
                  return (
                    <div key={d} style={{ '--c': m.color }}
                      className="flex h-[68px] flex-col justify-between rounded-lg border border-[color:color-mix(in_srgb,var(--c)_28%,transparent)] bg-[color:color-mix(in_srgb,var(--c)_7%,white)] p-1.5 dark:bg-[color:color-mix(in_srgb,var(--c)_12%,#0f1626)]">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-bold tabular-nums text-slate-900 dark:text-slate-100">{idx + 1}</span>
                        <span className="h-2 w-2 rounded-full" style={{ background: m.color }} />
                      </div>
                      <div className="truncate text-2xs font-bold" style={{ color: m.color }}>{m.label}</div>
                      <div className="truncate font-mono text-2xs tabular-nums text-slate-600 dark:text-slate-300">
                        {hasIo ? `${hm(r.check_in)}–${hm(r.check_out)}` : (r.status === 'weekoff' || r.status === 'holiday' ? '—' : 'Không chấm')}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 2: Bảng chi tiết từng ngày */}
          {tab === 'tbl' && (
            <div className="max-h-[340px] overflow-auto rounded-xl border border-slate-200 dark:border-line">
              <table className="w-full min-w-[680px] border-collapse text-left text-xs">
                <thead className="sticky top-0 bg-slate-100 text-2xs font-bold uppercase text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  <tr>
                    <th className="px-3 py-2.5 text-center">STT</th>
                    <th className="px-3 py-2.5">Ngày</th>
                    <th className="px-3 py-2.5 text-center">Thứ</th>
                    <th className="px-3 py-2.5 text-center">Giờ vào</th>
                    <th className="px-3 py-2.5 text-center">Giờ ra</th>
                    <th className="px-3 py-2.5 text-center">Tổng giờ</th>
                    <th className="px-3 py-2.5">Thiết bị</th>
                    <th className="px-3 py-2.5 text-center">Trạng thái</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-line">
                  {!filteredDaily.length ? (
                    <tr><td colSpan={8} className="px-4 py-8 text-center text-slate-500 dark:text-slate-400">Không có ngày công phù hợp.</td></tr>
                  ) : filteredDaily.map((r, i) => {
                    const m = ST_META[r.status] || ST_META.weekoff;
                    const cams = [r.check_in_camera, r.check_out_camera].filter(Boolean).filter((v, idx, a) => a.indexOf(v) === idx).join(' · ');
                    return (
                      <tr key={r.rec_date} className="hover:bg-slate-50 dark:hover:bg-bg-muted/30">
                        <td className="px-3 py-2 text-center tabular-nums text-slate-500 dark:text-slate-400">{i + 1}</td>
                        <td className="px-3 py-2 font-mono font-semibold tabular-nums">{dmy(r.rec_date)}</td>
                        <td className="px-3 py-2 text-center text-slate-500 dark:text-slate-400">{wd(r.rec_date)}</td>
                        <td className="px-3 py-2 text-center font-mono font-semibold tabular-nums">{hm(r.check_in)}</td>
                        <td className="px-3 py-2 text-center font-mono font-semibold tabular-nums">{hm(r.check_out)}</td>
                        <td className="px-3 py-2 text-center font-mono tabular-nums">{r.hours && r.hours !== '-' ? r.hours.slice(0, 5) : '—'}</td>
                        <td className="px-3 py-2 text-slate-600 dark:text-ink-soft">
                          {cams ? <span className="inline-flex items-center gap-1"><Camera size={12} className="text-slate-500 dark:text-slate-400" />{cams}{r.event_count ? ` (${r.event_count} lượt)` : ''}</span> : '—'}
                        </td>
                        <td className="px-3 py-2 text-center">
                          <span className={clsx('inline-flex rounded-full border px-2 py-0.5 text-2xs font-semibold', m.cls)}>{m.label}</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* TAB 3: Đơn từ & Bản ghi điều chỉnh công trong tháng */}
          {tab === 'reqs' && (
            <div className="flex flex-col gap-3">
              <div>
                <div className="mb-1.5 text-xs font-bold text-slate-600 dark:text-slate-100">Đơn từ trong tháng {pad(month)}/{year} ({requests.length})</div>
                {!requests.length ? (
                  <div className="rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-5 text-center text-xs text-slate-500 dark:text-slate-400 dark:border-line dark:bg-bg-muted/30">
                    Không có đơn nghỉ phép, công tác hoặc đi muộn/về sớm trong tháng này.
                  </div>
                ) : (
                  <div className="flex flex-col gap-2">
                    {requests.map((r) => {
                      const sm = REQ_ST[r.status] || REQ_ST.pending;
                      const dm = SLA_ST[r.sla_status] || SLA_ST.on_time;
                      return (
                        <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs dark:border-line dark:bg-bg-card">
                          <div>
                            <div className="flex flex-wrap items-center gap-1.5 font-bold text-slate-900 dark:text-slate-100">
                              <span>{REQ_TYPE[r.request_type] || r.request_type}</span>
                              <span className="font-mono font-normal text-slate-500 dark:text-slate-400">· {dmy(r.start_date)}{r.end_date !== r.start_date ? ` – ${dmy(r.end_date)}` : ''}</span>
                              {r.is_late_submission && <span className="rounded-full border border-orange-200 bg-orange-50 px-2 py-0.5 text-2xs font-bold text-orange-700">Gửi muộn</span>}
                            </div>
                            <div className="mt-0.5 text-slate-600 dark:text-ink-soft">{r.reason}</div>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <span className={clsx('rounded-full border px-2 py-0.5 text-2xs font-semibold', sm.cls)}>{sm.label}</span>
                            <span className={clsx('rounded-full border px-2 py-0.5 text-2xs font-semibold', dm.cls)}>{dm.label}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div>
                <div className="mb-1.5 text-xs font-bold text-slate-600 dark:text-slate-100">Bản ghi điều chỉnh công liên quan ({adjustments.length})</div>
                {!adjustments.length ? (
                  <div className="rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-4 text-center text-xs text-slate-500 dark:text-slate-400 dark:border-line dark:bg-bg-muted/30">
                    Không có bản ghi điều chỉnh công phát sinh cho tháng này.
                  </div>
                ) : (
                  <div className="flex flex-col gap-2">
                    {adjustments.map((a) => (
                      <div key={a.id} className="rounded-xl border border-sky-200 bg-sky-50/50 px-3.5 py-2.5 text-xs dark:border-sky-500/30 dark:bg-sky-500/10">
                        <div className="flex items-center justify-between gap-2 font-bold text-sky-900 dark:text-sky-200">
                          <span>{a.id} · {a.target_dates} ({a.source_period} → {a.apply_to_period})</span>
                          <span>{a.delta_work_days > 0 ? `+${a.delta_work_days} công` : '0 công'}</span>
                        </div>
                        <div className="mt-0.5 text-slate-600 dark:text-slate-300">{a.summary}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
