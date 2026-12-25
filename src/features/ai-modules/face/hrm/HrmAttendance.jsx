import { useMemo, useState } from 'react';
import clsx from 'clsx';
import {
  CalendarCheck, Search, Download, RefreshCw, Pencil, UserRound,
  UserCheck, ClockAlert, LogOut, BriefcaseBusiness, UserX, RotateCcw, Camera, X, Eye,
} from 'lucide-react';
import { useApi, listOf } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { hrmScopeFor } from '@/lib/hrmRoles';
import { DEMO_NOW, hrmMock } from '@/mocks/hrmMock';
import { Modal } from '@/components/ui/Modal';
import EmployeeMonthlyModal from './EmployeeMonthlyModal';
import {
  KSelect, Btn, TablePagination, FormField, inputCls, useNotice, downloadCsv, fmtHms,
} from '../ui';

const DEMO_DAY = new Date(DEMO_NOW + 7 * 3600e3).toISOString().slice(0, 10);
const RNG_OPTS = [
  ['day', 'Ngày'],
  ['week', 'Tuần'],
  ['month', 'Tháng'],
  ['custom', 'Khoảng thời gian'],
];

const STATUS_META = {
  ontime: { label: 'Đúng giờ', dot: 'bg-[#16a34a]', cls: 'border-[#bbf7d0] bg-[#ecfdf5] text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300' },
  late: { label: 'Đi muộn', dot: 'bg-[#d97706]', cls: 'border-[#fde68a] bg-[#fffbeb] text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300' },
  early: { label: 'Về sớm', dot: 'bg-[#0d9488]', cls: 'border-[#99f6e4] bg-[#f0fdfa] text-[#0f766e] dark:border-teal-500/30 dark:bg-teal-500/15 dark:text-teal-300' },
  late_and_early: { label: 'Muộn & về sớm', dot: 'bg-[#ea580c]', cls: 'border-[#fed7aa] bg-[#fff7ed] text-orange-700 dark:border-orange-500/30 dark:bg-orange-500/15 dark:text-orange-300' },
  off_hours: { label: 'Ngoài giờ', dot: 'bg-[#64748b]', cls: 'border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300' },
  leave: { label: 'Nghỉ phép', dot: 'bg-[#8b5cf6]', cls: 'border-[#ddd6fe] bg-[#faf5ff] text-violet-700 dark:border-purple-500/30 dark:bg-purple-500/15 dark:text-purple-300' },
  business_trip: { label: 'Công tác', dot: 'bg-[#0284c7]', cls: 'border-[#bae6fd] bg-[#f0f9ff] text-sky-700 dark:border-sky-500/30 dark:bg-sky-500/15 dark:text-sky-300' },
  pending_request: { label: 'Chờ duyệt đơn', dot: 'bg-[#6366f1]', cls: 'border-[#c7d2fe] bg-[#eef2ff] text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300' },
  suspended_pending: { label: 'Treo công', dot: 'bg-[#6366f1]', cls: 'border-[#c7d2fe] bg-[#eef2ff] text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300' },
  absent: { label: 'Vắng mặt', dot: 'bg-[#e11d48]', cls: 'border-[#fecdd3] bg-[#fff1f2] text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300' },
  holiday: { label: 'Nghỉ lễ', dot: 'bg-[#64748b]', cls: 'border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400' },
  weekoff: { label: 'Nghỉ tuần', dot: 'bg-[#94a3b8]', cls: 'border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400' },
};

const STATUS_OPTS = [
  { value: 'all', label: 'Tất cả trạng thái' },
  { value: 'ontime', label: 'Đúng giờ' },
  { value: 'late', label: 'Đi muộn' },
  { value: 'early', label: 'Về sớm' },
  { value: 'away', label: 'Nghỉ · Công tác · Chờ duyệt' },
  { value: 'leave', label: 'Nghỉ phép' },
  { value: 'business_trip', label: 'Công tác' },
  { value: 'pending_request', label: 'Chờ duyệt đơn' },
  { value: 'absent', label: 'Vắng mặt' },
];

const MANUAL_STATUS_OPTS = [
  { value: '', label: 'Tự tính theo giờ vào / ra' },
  { value: 'ontime', label: 'Đúng giờ' },
  { value: 'late', label: 'Đi muộn' },
  { value: 'early', label: 'Về sớm' },
  { value: 'off_hours', label: 'Ngoài giờ' },
  { value: 'leave', label: 'Nghỉ phép' },
  { value: 'business_trip', label: 'Công tác' },
  { value: 'pending_request', label: 'Chờ duyệt đơn' },
  { value: 'absent', label: 'Vắng mặt' },
];

const KPI_STYLE = {
  ontime: {
    Icon: UserCheck,
    idle: 'border-[1.5px] border-[#86efac] bg-[#f7fef9] hover:border-[#22c55e] hover:bg-[#ecfdf5] dark:border-emerald-500/35 dark:bg-emerald-500/[0.06] dark:hover:border-emerald-400/60',
    active: 'border-2 border-[#059669] bg-[#ecfdf5] ring-2 ring-[#059669]/15 dark:border-emerald-400 dark:bg-emerald-500/[0.14] dark:ring-emerald-400/25',
    iconIdle: 'border-[1.5px] border-[#86efac] bg-[#dcfce7]/80 text-emerald-700 dark:border-emerald-500/45 dark:bg-emerald-500/15 dark:text-emerald-400',
    iconOn: 'border-[1.5px] border-[#059669] bg-[#bbf7d0]/80 text-emerald-700 dark:border-emerald-400 dark:bg-emerald-500/25 dark:text-emerald-300',
    bar: 'bg-[#10b981] dark:bg-emerald-400',
    labelOn: 'text-emerald-700 dark:text-emerald-300',
  },
  late: {
    Icon: ClockAlert,
    idle: 'border-[1.5px] border-[#fcd34d] bg-[#fffcf5] hover:border-[#f59e0b] hover:bg-[#fffbeb] dark:border-amber-500/35 dark:bg-amber-500/[0.06] dark:hover:border-amber-400/60',
    active: 'border-2 border-[#d97706] bg-[#fffbeb] ring-2 ring-[#d97706]/15 dark:border-amber-400 dark:bg-amber-500/[0.14] dark:ring-amber-400/25',
    iconIdle: 'border-[1.5px] border-[#fbbf24] bg-[#fef3c7]/80 text-amber-700 dark:border-amber-500/45 dark:bg-amber-500/15 dark:text-amber-400',
    iconOn: 'border-[1.5px] border-[#d97706] bg-[#fde68a]/80 text-amber-700 dark:border-amber-400 dark:bg-amber-500/25 dark:text-amber-200',
    bar: 'bg-[#f59e0b] dark:bg-amber-400',
    labelOn: 'text-amber-700 dark:text-amber-300',
  },
  early: {
    Icon: LogOut,
    idle: 'border-[1.5px] border-[#7dd3fc] bg-[#f7fcff] hover:border-[#38bdf8] hover:bg-[#ecf8ff] dark:border-sky-500/35 dark:bg-sky-500/[0.06] dark:hover:border-sky-400/60',
    active: 'border-2 border-[#0284c7] bg-[#ecf8ff] ring-2 ring-[#0284c7]/15 dark:border-sky-400 dark:bg-sky-500/[0.14] dark:ring-sky-400/25',
    iconIdle: 'border-[1.5px] border-[#7dd3fc] bg-[#e0f2fe]/80 text-sky-700 dark:border-sky-500/45 dark:bg-sky-500/15 dark:text-sky-400',
    iconOn: 'border-[1.5px] border-[#0284c7] bg-[#bae6fd]/80 text-sky-700 dark:border-sky-400 dark:bg-sky-500/25 dark:text-sky-200',
    bar: 'bg-[#0ea5e9] dark:bg-sky-400',
    labelOn: 'text-sky-700 dark:text-sky-300',
  },
  away: {
    Icon: BriefcaseBusiness,
    idle: 'border-[1.5px] border-[#c4b5fd] bg-[#fcfaff] hover:border-[#a78bfa] hover:bg-[#f5f0ff] dark:border-purple-500/35 dark:bg-purple-500/[0.06] dark:hover:border-purple-400/60',
    active: 'border-2 border-[#7c3aed] bg-[#f5f0ff] ring-2 ring-[#7c3aed]/15 dark:border-purple-400 dark:bg-purple-500/[0.14] dark:ring-purple-400/25',
    iconIdle: 'border-[1.5px] border-[#c4b5fd] bg-[#f3e8ff]/80 text-violet-700 dark:border-purple-500/45 dark:bg-purple-500/15 dark:text-purple-400',
    iconOn: 'border-[1.5px] border-[#7c3aed] bg-[#ede9fe] text-violet-700 dark:border-purple-400 dark:bg-purple-500/25 dark:text-purple-200',
    bar: 'bg-[#8b5cf6] dark:bg-purple-400',
    labelOn: 'text-violet-700 dark:text-purple-300',
  },
  absent: {
    Icon: UserX,
    idle: 'border-[1.5px] border-[#fda4af] bg-[#fff8f9] hover:border-[#fb7185] hover:bg-[#fff1f2] dark:border-rose-500/35 dark:bg-rose-500/[0.06] dark:hover:border-rose-400/60',
    active: 'border-2 border-[#e11d48] bg-[#fff1f2] ring-2 ring-[#e11d48]/15 dark:border-rose-400 dark:bg-rose-500/[0.14] dark:ring-rose-400/25',
    iconIdle: 'border-[1.5px] border-[#fda4af] bg-[#ffe4e6]/80 text-rose-700 dark:border-rose-500/45 dark:bg-rose-500/15 dark:text-rose-400',
    iconOn: 'border-[1.5px] border-[#e11d48] bg-[#fecdd3]/80 text-rose-700 dark:border-rose-400 dark:bg-rose-500/25 dark:text-rose-200',
    bar: 'bg-[#f43f5e] dark:bg-rose-400',
    labelOn: 'text-rose-700 dark:text-rose-300',
  },
};

const cardCls = 'rounded-[20px] border-[1.5px] border-[#d7e2f0] bg-white shadow-[0_1px_2px_rgba(15,23,42,.04),0_14px_34px_-18px_rgba(15,42,80,.16)] dark:border-[#243454] dark:bg-[#0f1626] dark:shadow-[0_1px_2px_rgba(0,0,0,.35)]';
const ghostBtn = 'inline-flex h-[36px] cursor-pointer items-center gap-[6px] rounded-[10px] border border-[#e4ebf5] bg-white px-[12px] text-sm font-semibold text-slate-600 transition-colors hover:border-[#b7c6de] hover:bg-[#f4f7fc] disabled:cursor-not-allowed disabled:opacity-50 dark:border-[#1b2740] dark:bg-[#0f1626] dark:text-slate-300 dark:hover:bg-[#131d33]';
const thCls = 'sticky top-0 whitespace-nowrap border-b border-[#eef2f8] bg-[#f1f5f9] px-[12px] py-[11px] text-left text-xs font-bold uppercase tracking-[.05em] text-slate-500 first:pl-[18px] last:pr-[18px] dark:border-[#162138] dark:bg-[#0c1220] dark:text-slate-400';
const tdCls = 'whitespace-nowrap border-b border-[#eef2f8] px-[12px] py-[11px] align-middle text-sm text-slate-600 first:pl-[18px] last:pr-[18px] group-last:border-b-0 group-hover:bg-[#f4f7fc] dark:border-[#162138] dark:text-slate-300 dark:group-hover:bg-[#131d33]';

const fmtTime = (v) => (!v || v === '-' ? '—' : /^\d{2}:\d{2}/.test(v) ? v : fmtHms(v));
const dmy = (s) => (s ? `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}` : '—');
const pct = (n, d) => (d ? Math.round((n / d) * 1000) / 10 : 0);

export default function HrmAttendance() {
  const { hrmRole, hrmProfile } = useAuth();
  const roleKey = hrmRole || 'admin';
  const canEdit = !hrmProfile || !!hrmProfile.can?.edit;
  const [notice, notify] = useNotice();

  const [rng, setRng] = useState('day');
  const [from, setFrom] = useState('2026-12-14');
  const [to, setTo] = useState(DEMO_DAY);
  const [dept, setDept] = useState('all');
  const [status, setStatus] = useState('all');
  const [camera, setCamera] = useState('all');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [edits, setEdits] = useState({});
  const [editing, setEditing] = useState(null);
  const [viewEmpCode, setViewEmpCode] = useState(null);

  const apiParams = useMemo(() => {
    if (rng === 'week') return { view: 'week', view_mode: 'week', date_str: DEMO_DAY, role: roleKey };
    if (rng === 'month') return { view: 'month', view_mode: 'month', date_str: DEMO_DAY, role: roleKey };
    if (rng === 'custom') {
      const f = from <= to ? from : to;
      const t = from <= to ? to : from;
      return { view: 'custom', view_mode: 'custom', from: f, to: t, role: roleKey };
    }
    return { view: 'day', view_mode: 'day', date_str: DEMO_DAY, role: roleKey };
  }, [rng, from, to, roleKey]);

  const attQ = useApi('/smart-face/attendance', apiParams);
  const depQ = useApi('/smart-face/departments', { role: roleKey });
  const devQ = useApi('/smart-face/devices', { role: roleKey });

  // Dữ liệu đồng bộ tức thì từ hrmMock theo đúng vai trò RBAC (dự phòng khi MSW đang khởi động/HMR)
  const fallback = useMemo(() => {
    const sc = hrmScopeFor(roleKey);
    const sp = new URLSearchParams(
      Object.entries(apiParams).filter(([, v]) => v != null && v !== '').map(([k, v]) => [k, String(v)]),
    );
    return {
      att: hrmMock('GET', '/api/v1/smart-face/attendance', sp, {}, sc),
      deps: hrmMock('GET', '/api/v1/smart-face/departments', new URLSearchParams(), {}, sc),
      devs: hrmMock('GET', '/api/v1/smart-face/devices', new URLSearchParams(), {}, sc),
    };
  }, [apiParams, roleKey]);

  const liveRows = listOf(attQ.data);
  const baseRows = liveRows.length ? liveRows : listOf(fallback.att);
  const liveDeps = listOf(depQ.data);
  const depts = liveDeps.length ? liveDeps : (Array.isArray(fallback.deps) ? fallback.deps : listOf(fallback.deps));
  const devData = devQ.data?.cameras?.length ? devQ.data : fallback.devs;

  const cameras = useMemo(() => [
    ...(devData?.cameras ?? []).map((c) => ({ value: c.name || c.camera_name, label: c.name || c.camera_name })),
    ...(devData?.faceid_devices ?? []).map((d) => ({ value: d.code || d.device_name, label: d.name || d.code })),
  ], [devData]);

  const mergedRows = useMemo(() => baseRows.map((r) => {
    const key = `${r.user_code}|${r.rec_date}`;
    return edits[key] ? { ...r, ...edits[key] } : r;
  }), [baseRows, edits]);

  // Tổng hợp KPI trực tiếp từ tập bản ghi hiện tại (lọc theo phòng ban để KPI khớp 100% với bảng)
  const kpiScope = useMemo(() => mergedRows.filter((r) => {
    if (r.status === 'weekoff' || r.status === 'holiday') return false;
    if (dept !== 'all' && r.dep_name !== dept) return false;
    return true;
  }), [mergedRows, dept]);

  const stats = useMemo(() => {
    const s = { total: kpiScope.length, present: 0, ontime: 0, late: 0, early: 0, leave: 0, business_trip: 0, pending_hold: 0, absent: 0 };
    for (const r of kpiScope) {
      if (r.status === 'ontime') { s.ontime++; s.present++; }
      else if (r.status === 'late' || r.status === 'late_and_early') { s.late++; s.present++; }
      else if (r.status === 'early') { s.early++; s.present++; }
      else if (r.status === 'leave') s.leave++;
      else if (r.status === 'business_trip') s.business_trip++;
      else if (r.status === 'pending_request' || r.status === 'suspended_pending') s.pending_hold++;
      else if (r.status === 'absent') s.absent++;
      else if (r.check_in && r.check_in !== '-') s.present++;
    }
    s.away = s.leave + s.business_trip + s.pending_hold;
    return s;
  }, [kpiScope]);

  const all = useMemo(() => {
    const s = q.trim().toLowerCase();
    return mergedRows.filter((r) => {
      if (r.status === 'weekoff' || r.status === 'holiday') return false;
      if (dept !== 'all' && r.dep_name !== dept) return false;
      if (camera !== 'all' && r.check_in_camera !== camera && r.check_out_camera !== camera) return false;
      if (status !== 'all') {
        if (status === 'late') {
          if (r.status !== 'late' && r.status !== 'late_and_early') return false;
        } else if (status === 'away') {
          if (!['leave', 'business_trip', 'pending_request', 'suspended_pending'].includes(r.status)) return false;
        } else if (status === 'pending_request') {
          if (r.status !== 'pending_request' && r.status !== 'suspended_pending') return false;
        } else if (r.status !== status) return false;
      }
      if (s && !`${r.user_code} ${r.user_name} ${r.dep_name}`.toLowerCase().includes(s)) return false;
      return true;
    });
  }, [mergedRows, dept, camera, status, q]);

  const rows = all.slice((page - 1) * pageSize, page * pageSize);
  const reset = (fn) => (v) => { fn(v); setPage(1); };
  const hasFilter = !!q.trim() || dept !== 'all' || status !== 'all' || camera !== 'all' || rng !== 'day';
  const clearFilters = () => { setQ(''); setDept('all'); setStatus('all'); setCamera('all'); setRng('day'); setPage(1); };

  const cards = [
    {
      key: 'ontime', label: 'Đúng giờ', value: stats.ontime,
      sub: `${pct(stats.ontime, stats.present)}% lượt có mặt · ${stats.present}/${stats.total}`,
    },
    {
      key: 'late', label: 'Đi muộn', value: stats.late,
      sub: `${pct(stats.late, stats.present)}% lượt có mặt`,
    },
    {
      key: 'early', label: 'Về sớm', value: stats.early,
      sub: `${pct(stats.early, stats.present)}% lượt có mặt`,
    },
    {
      key: 'away', label: 'Nghỉ · Công tác', value: stats.away,
      sub: `${stats.leave} phép · ${stats.business_trip} CT${stats.pending_hold ? ` · ${stats.pending_hold} chờ duyệt` : ''}`,
    },
    {
      key: 'absent', label: 'Vắng mặt', value: stats.absent,
      sub: stats.pending_hold ? 'Không gồm đơn chờ duyệt' : `${pct(stats.absent, stats.total)}% tổng lượt`,
    },
  ];

  const periodSubtitle = rng === 'day'
    ? 'Thứ Bảy, 19/12/2026'
    : rng === 'week'
      ? 'Tuần 14/12 – 19/12/2026'
      : rng === 'month'
        ? 'Tháng 12/2026 (01/12 – 19/12)'
        : `${dmy(from <= to ? from : to)} – ${dmy(from <= to ? to : from)}`;

  const exportCsv = () => downloadCsv(
    `bang-cong-${apiParams.view}-${DEMO_DAY}.csv`,
    ['STT', 'Mã nhân viên', 'Họ và tên', 'Phòng ban', 'Ngày', 'Giờ vào', 'Giờ ra', 'Tổng giờ', 'Thiết bị', 'Trạng thái'],
    all.map((r, i) => [
      i + 1, r.user_code, r.user_name, r.dep_name, r.rec_date,
      fmtTime(r.check_in), fmtTime(r.check_out), r.hours === '-' ? '-' : r.hours,
      [r.check_in_camera, r.check_out_camera].filter(Boolean).filter((v, idx, arr) => arr.indexOf(v) === idx).join(' · ') || '—',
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
    <div className="flex flex-col gap-[18px]">
      {notice}

      {/* Khối đầu trang + 5 thẻ KPI đồng bộ phong cách Cần xử lý & Thống kê */}
      <section className={clsx(cardCls, 'px-[20px] py-[16px] max-md:p-[14px]')}>
        <header className="flex flex-wrap items-center justify-between gap-[12px]">
          <div className="min-w-0">
            <div className="mb-[4px] flex flex-wrap items-center gap-[8px] text-xs font-medium text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-[6px] rounded-full border border-[#bbf7d0] bg-[#ecfdf5] px-[8px] py-[2px] text-2xs font-semibold text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300">
                <i className="h-[6px] w-[6px] rounded-full bg-[#16a34a]" />
                Smart Face · Đồng bộ trực tuyến
              </span>
              <span>{periodSubtitle}</span>
              <span>· {stats.total} bản ghi chấm công</span>
            </div>
            <h1 className="m-0 text-xl font-bold tracking-[-.02em] text-slate-900 dark:text-slate-100">
              Bảng công ngày{dept !== 'all' && <span className="font-semibold text-slate-500 dark:text-slate-400"> · {dept}</span>}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-[8px]">
            <div role="group" aria-label="Khung thời gian"
              className="inline-flex gap-[2px] rounded-[10px] border border-[#e4ebf5] bg-[#f4f7fc] p-[3px] dark:border-[#1b2740] dark:bg-[#131d33]">
              {RNG_OPTS.map(([k, l]) => (
                <button key={k} type="button" aria-pressed={rng === k} onClick={() => { setRng(k); setPage(1); }}
                  className={clsx('h-[28px] cursor-pointer rounded-[7px] border-0 px-[11px] text-sm font-semibold transition-colors',
                    rng === k
                      ? 'bg-white text-sky-700 shadow-[0_1px_3px_rgba(15,23,42,.12)] dark:bg-[#0f1626] dark:text-sky-300'
                      : 'bg-transparent text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white')}>
                  {l}
                </button>
              ))}
            </div>
            {rng === 'custom' && (
              <span className="inline-flex items-center gap-[6px] text-slate-500 dark:text-slate-400">
                <input type="date" aria-label="Từ ngày" value={from} onChange={(e) => { if (e.target.value) { setFrom(e.target.value); setPage(1); } }}
                  className="h-[36px] rounded-[10px] border border-[#e4ebf5] bg-white px-[10px] text-sm font-medium text-slate-900 outline-none focus:border-[#0270ad] dark:border-[#1b2740] dark:bg-[#0f1626] dark:text-slate-100" />
                <span>–</span>
                <input type="date" aria-label="Đến ngày" value={to} onChange={(e) => { if (e.target.value) { setTo(e.target.value); setPage(1); } }}
                  className="h-[36px] rounded-[10px] border border-[#e4ebf5] bg-white px-[10px] text-sm font-medium text-slate-900 outline-none focus:border-[#0270ad] dark:border-[#1b2740] dark:bg-[#0f1626] dark:text-slate-100" />
              </span>
            )}
            <button type="button" className={ghostBtn} onClick={exportCsv} disabled={!all.length}>
              <Download size={15} />Xuất Excel
            </button>
            <button type="button" className={ghostBtn} onClick={() => attQ.refetch().then(() => notify('Đã tải lại dữ liệu bảng công.'))}>
              <RefreshCw size={15} className={attQ.isFetching ? 'animate-spin' : ''} />Tải lại
            </button>
          </div>
        </header>

        {/* 5 ô KPI lọc nhanh đồng nhất thiết kế trang Cần xử lý */}
        <div role="tablist" aria-label="Lọc nhanh trạng thái chấm công" className="mt-[14px] grid grid-cols-2 gap-[12px] md:grid-cols-3 xl:grid-cols-5">
          {cards.map((c) => {
            const meta = KPI_STYLE[c.key];
            const Icon = meta.Icon;
            const on = status === c.key;
            const ratio = stats.total ? Math.round((c.value / stats.total) * 100) : 0;
            return (
              <button key={c.key} type="button" role="tab" aria-selected={on}
                title={`Bấm để lọc ${c.label.toLowerCase()}`}
                onClick={() => reset(setStatus)(on ? 'all' : c.key)}
                className={clsx(
                  'flex min-w-0 cursor-pointer flex-col justify-between rounded-[14px] px-[14px] py-[12px] text-left transition-all duration-150',
                  on ? meta.active : meta.idle,
                )}>
                <div className="flex w-full items-start justify-between gap-[10px]">
                  <div className="min-w-0">
                    <span className={clsx('block truncate text-sm font-semibold leading-[17px]', on ? meta.labelOn : 'text-slate-600 dark:text-slate-300')}>
                      {c.label}
                    </span>
                    <div className="mt-[4px] flex items-baseline gap-[4px]">
                      <b className={clsx('text-xl font-bold leading-[32px] tracking-[-.03em] tabular-nums',
                        c.value ? 'text-slate-900 dark:text-slate-100' : 'text-slate-500 dark:text-slate-400')}>
                        {c.value}
                      </b>
                      {stats.total > 0 && (
                        <small className="text-sm font-semibold tabular-nums text-slate-500 dark:text-slate-400">/{stats.total}</small>
                      )}
                    </div>
                    <span className="mt-[3px] block truncate text-xs font-medium leading-[15px] text-slate-500 dark:text-slate-400">
                      {c.sub}
                    </span>
                  </div>
                  <span className={clsx('flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-[11px] transition-colors', on ? meta.iconOn : meta.iconIdle)}>
                    <Icon size={19} strokeWidth={2} aria-hidden />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Khối danh sách chấm công + bộ lọc tích hợp 1 dòng */}
      <section className={clsx(cardCls, 'flex min-w-0 flex-col overflow-hidden')}>
        <div className="flex flex-wrap items-center gap-[10px] border-b border-[#eef2f8] px-[18px] py-[12px] dark:border-[#162138]">
          <label className="relative flex w-full items-center sm:w-[240px] lg:w-[260px]">
            <span className="sr-only">Tìm kiếm nhân viên</span>
            <Search size={15} className="pointer-events-none absolute left-[11px] text-slate-500 dark:text-slate-400" />
            <input type="search" autoComplete="off" value={q} onChange={(e) => reset(setQ)(e.target.value)}
              placeholder="Tìm mã, họ tên nhân viên…"
              className="h-[36px] w-full rounded-[10px] border border-[#e4ebf5] bg-white pl-[34px] pr-[30px] text-sm font-medium text-slate-900 outline-none placeholder:text-slate-500 hover:border-[#b7c6de] focus:border-[#0270ad] focus:shadow-[0_0_0_3px_#e0f2fe] dark:border-[#1b2740] dark:bg-[#0f1626] dark:text-slate-100" />
            {q && (
              <button type="button" aria-label="Xóa tìm kiếm" onClick={() => reset(setQ)('')}
                className="absolute right-[8px] flex h-[20px] w-[20px] cursor-pointer items-center justify-center rounded-full border-0 bg-transparent text-slate-500 dark:text-slate-400 hover:bg-[#f1f5f9] hover:text-slate-900">
                <X size={13} />
              </button>
            )}
          </label>

          <div className="w-full sm:w-[195px]">
            <KSelect value={dept} onChange={reset(setDept)}
              options={[{ value: 'all', label: 'Tất cả phòng ban' }, ...depts.map((d) => ({ value: d.name, label: d.name }))]} />
          </div>
          <div className="w-full sm:w-[195px]">
            <KSelect value={status} onChange={reset(setStatus)} options={STATUS_OPTS} />
          </div>
          <div className="w-full sm:w-[195px]">
            <KSelect value={camera} onChange={reset(setCamera)}
              options={[{ value: 'all', label: 'Tất cả thiết bị' }, ...cameras]} />
          </div>

          {hasFilter && (
            <button type="button" onClick={clearFilters}
              className="inline-flex h-[34px] cursor-pointer items-center gap-[5px] rounded-[9px] border-0 bg-transparent px-[10px] text-xs font-semibold text-sky-700 transition-colors hover:bg-[#e0f2fe] lg:ml-auto dark:text-sky-300 dark:hover:bg-sky-500/15">
              <RotateCcw size={13} />Xóa lọc
            </button>
          )}
        </div>

        <div className="w-full overflow-x-auto">
          <table className="w-full min-w-[960px] border-separate border-spacing-0 text-left">
            <thead>
              <tr>
                <th className={clsx(thCls, 'w-14 text-center')}>STT</th>
                <th className={thCls}>Mã NV</th>
                <th className={thCls}>Họ và tên</th>
                <th className={thCls}>Phòng ban</th>
                <th className={clsx(thCls, 'text-center')}>Ngày</th>
                <th className={clsx(thCls, 'text-center')}>Giờ vào</th>
                <th className={clsx(thCls, 'text-center')}>Giờ ra</th>
                <th className={clsx(thCls, 'text-center')}>Tổng giờ</th>
                <th className={thCls}>Thiết bị chấm công</th>
                <th className={clsx(thCls, 'text-center')}>Trạng thái</th>
                <th className={clsx(thCls, 'text-right')}>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {!rows.length ? (
                <tr>
                  <td colSpan={11} className="px-4 py-12 text-center text-sm text-slate-500 dark:text-slate-400">
                    <CalendarCheck className="mx-auto mb-2 h-6 w-6 text-[#0284c7]" />
                    Không có bản ghi chấm công phù hợp với bộ lọc.
                  </td>
                </tr>
              ) : rows.map((r, i) => {
                const meta = STATUS_META[r.status] ?? { label: r.status, dot: 'bg-slate-400', cls: 'border-slate-200 bg-slate-100 text-slate-600' };
                const cams = [r.check_in_camera, r.check_out_camera].filter(Boolean).filter((v, idx, arr) => arr.indexOf(v) === idx);
                return (
                  <tr key={`${r.user_code}-${r.rec_date}`} className="group">
                    <td className={clsx(tdCls, 'text-center tabular-nums text-slate-500 dark:text-slate-400')}>{(page - 1) * pageSize + i + 1}</td>
                    <td className={clsx(tdCls, 'font-mono text-sm font-medium text-slate-600 dark:text-slate-400')}>{r.user_code}</td>
                    <td className={tdCls}>
                      <button type="button" onClick={() => setViewEmpCode(r.user_code)} title="Xem thống kê công tháng của nhân viên này"
                        className="flex cursor-pointer items-center gap-[10px] border-0 bg-transparent p-0 text-left">
                        <span className="flex h-[32px] w-[32px] shrink-0 items-center justify-center rounded-full bg-[#f4f7fc] text-slate-500 dark:text-slate-400 shadow-[inset_0_0_0_1px_#e4ebf5] dark:bg-[#131d33] dark:shadow-[inset_0_0_0_1px_#1b2740]">
                          <UserRound size={15} />
                        </span>
                        <span className="font-semibold text-slate-900 hover:text-sky-700 dark:text-slate-100 dark:hover:text-sky-400">{r.user_name}</span>
                      </button>
                    </td>
                    <td className={clsx(tdCls, 'text-slate-600 dark:text-slate-400')}>{r.dep_name || '—'}</td>
                    <td className={clsx(tdCls, 'text-center font-mono text-sm tabular-nums text-slate-600 dark:text-slate-400')}>{dmy(r.rec_date)}</td>
                    <td className={clsx(tdCls, 'text-center font-mono text-sm font-semibold tabular-nums')}>{fmtTime(r.check_in)}</td>
                    <td className={clsx(tdCls, 'text-center font-mono text-sm font-semibold tabular-nums')}>{fmtTime(r.check_out)}</td>
                    <td className={clsx(tdCls, 'text-center font-mono text-sm tabular-nums text-slate-600 dark:text-slate-300')}>{r.hours && r.hours !== '-' ? r.hours.slice(0, 5) : '—'}</td>
                    <td className={tdCls}>
                      {cams.length ? (
                        <div className="flex items-center gap-[6px]">
                          <Camera size={13} className="shrink-0 text-slate-500 dark:text-slate-400" />
                          <span className="max-w-[175px] truncate text-sm text-slate-600 dark:text-slate-400" title={cams.join(' · ')}>
                            {cams.join(' · ')}
                          </span>
                          {r.event_count > 0 && (
                            <span className="rounded-full bg-[#f1f5f9] px-[6px] py-[1px] text-2xs font-bold tabular-nums text-slate-600 dark:bg-[#1b2740] dark:text-slate-400">
                              {r.event_count} lượt
                            </span>
                          )}
                        </div>
                      ) : <span className="text-sm text-slate-500 dark:text-slate-400">—</span>}
                    </td>
                    <td className={clsx(tdCls, 'text-center')}>
                      <span className={clsx('inline-flex h-[24px] items-center gap-[6px] rounded-full border px-[10px] text-xs font-semibold', meta.cls)}>
                        <i className={clsx('h-[6px] w-[6px] rounded-full', meta.dot)} />
                        {meta.label}
                      </span>
                    </td>
                    <td className={clsx(tdCls, 'text-right')}>
                      <div className="inline-flex items-center justify-end gap-[4px]">
                        <button type="button" title={`Xem thống kê công tháng của ${r.user_name}`} aria-label={`Xem công tháng ${r.user_name}`}
                          onClick={() => setViewEmpCode(r.user_code)}
                          className="inline-flex h-[32px] w-[32px] cursor-pointer items-center justify-center rounded-[9px] border-0 bg-transparent text-slate-500 transition-colors hover:bg-[#e0f2fe] hover:text-sky-700 dark:text-slate-400 dark:hover:bg-sky-500/15 dark:hover:text-sky-300">
                          <Eye size={15} />
                        </button>
                        {canEdit && (
                          <button type="button" title="Sửa công thủ công" aria-label={`Sửa công ${r.user_name}`} onClick={() => openEdit(r)}
                            className="inline-flex h-[32px] w-[32px] cursor-pointer items-center justify-center rounded-[9px] border-0 bg-transparent text-slate-500 transition-colors hover:bg-[#e0f2fe] hover:text-sky-700 dark:text-slate-400 dark:hover:bg-sky-500/15 dark:hover:text-sky-300">
                            <Pencil size={15} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <TablePagination page={page} pageSize={pageSize} total={all.length} onChange={setPage}
          onPageSize={(s) => { setPageSize(s); setPage(1); }} sizes={[10, 20, 50, 100]} unit="bản ghi"
          className="rounded-none border-0 border-t border-[#eef2f8] shadow-none dark:border-[#162138]" />
      </section>

      {/* Modal Sửa công thủ công */}
      <Modal open={!!editing} onClose={() => setEditing(null)} title="Sửa công thủ công" size="sm"
        footer={
          <>
            <Btn size="md" onClick={() => setEditing(null)}>Hủy</Btn>
            <Btn size="md" variant="primary" onClick={saveManual}>Lưu</Btn>
          </>
        }>
        {editing && (
          <form onSubmit={saveManual} className="flex flex-col gap-3">
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-100">
              {editing.row.user_code} — {editing.row.user_name} · {dmy(editing.row.rec_date)}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <FormField label="Giờ vào">
                <input type="time" value={editing.check_in} onChange={(e) => setEditing({ ...editing, check_in: e.target.value })} className={inputCls} />
              </FormField>
              <FormField label="Giờ ra">
                <input type="time" value={editing.check_out} onChange={(e) => setEditing({ ...editing, check_out: e.target.value })} className={inputCls} />
              </FormField>
            </div>
            <FormField label="Trạng thái (tùy chọn)">
              <KSelect value={editing.status} onChange={(v) => setEditing({ ...editing, status: v })} options={MANUAL_STATUS_OPTS} />
            </FormField>
            <FormField label="Lý do điều chỉnh" required>
              <textarea rows={2} value={editing.reason} onChange={(e) => setEditing({ ...editing, reason: e.target.value })}
                placeholder="Nhập lý do điều chỉnh công..." className={`${inputCls} !h-auto py-2`} required />
            </FormField>
          </form>
        )}
      </Modal>
      <EmployeeMonthlyModal open={!!viewEmpCode} userCode={viewEmpCode} onClose={() => setViewEmpCode(null)} />
    </div>
  );
}
