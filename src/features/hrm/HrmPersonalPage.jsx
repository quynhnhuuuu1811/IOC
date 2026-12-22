// /cong-cua-toi, /don-cong-tac, /don-nghi-phep — Trang cá nhân CBNV.
// Đồng bộ giao diện thẻ tổng quan + KPI + bảng lọc gọn với HrmTodoPage & HrmAttendance.
import { useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import clsx from 'clsx';
import {
  ArrowLeft, Calendar, List, ScanFace, ChevronLeft, ChevronRight, Plus, X, Search, RotateCcw,
  ClipboardList, ClockAlert, CheckCircle2, XCircle, Ban, UserCheck, LogOut, BriefcaseBusiness, UserX,
} from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { api, useApi, listOf } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { TODAY, pad, dmy, wd, hm, ST, RS, SLA, Tag, Pills, Pager, Empty, useToast } from './personal/util';
import { RequestModal, DayModal, splitReason } from './personal/Dialogs';
import { CreateRequestDialog } from './personal/CreateRequestDialog';
import './personal/personal.css';

const PER = 10;
const VIEWS = { '/cong-cua-toi': 'mine', '/don-cong-tac': 'business_trip', '/don-nghi-phep': 'leave' };
const MONTHS = Array.from({ length: 12 }, (_, i) => {
  const d = new Date(Date.UTC(2026, 11 - i, 1));
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}`;
});
const SC = {
  ontime: '#16a34a', late: '#d97706', late_and_early: '#d97706', early: '#0d9488',
  absent: '#e11d48', leave: '#8b5cf6', business_trip: '#0284c7',
  pending_request: '#6366f1', suspended_pending: '#6366f1',
  weekoff: '#94a3b8', holiday: '#64748b', off_hours: '#64748b',
};
const isLate = (r) => r.status === 'late' || r.status === 'late_and_early';
const fmtRange = (s, e) => {
  if (!s) return '—';
  if (!e || s === e) return dmy(s);
  return s.slice(0, 4) === e.slice(0, 4) ? `${s.slice(8, 10)}/${s.slice(5, 7)} – ${dmy(e)}` : `${dmy(s)} – ${dmy(e)}`;
};
const invalidateReqs = (qc) => qc.invalidateQueries({ predicate: (q) => /leave-requests|attendance|notifications/.test(String(q.queryKey[0])) });

const CARD = 'rounded-[20px] border-[1.5px] border-[#d7e2f0] bg-white shadow-[0_1px_2px_rgba(15,23,42,.04),0_14px_34px_-18px_rgba(15,42,80,.16)] dark:border-[#243454] dark:bg-[#0f1626] dark:shadow-[0_1px_2px_rgba(0,0,0,.35)]';
const TH = 'sticky top-0 whitespace-nowrap border-b border-[#eef2f8] bg-[#f1f5f9] px-[12px] py-[11px] text-left text-[11.5px] font-bold uppercase tracking-[.05em] text-[#64748b] first:pl-[18px] last:pr-[18px] dark:border-[#162138] dark:bg-[#0c1220] dark:text-[#7e90b4]';
const TD = 'whitespace-nowrap border-b border-[#eef2f8] px-[12px] py-[11px] align-middle text-[13.5px] text-[#334155] first:pl-[18px] last:pr-[18px] group-last:border-b-0 group-hover:bg-[#f4f7fc] dark:border-[#162138] dark:text-[#cbd5e1] dark:group-hover:bg-[#131d33]';

const KPI_TONE = {
  blue: {
    idle: 'border-[1.5px] border-[#93c5fd] bg-[#f8fbff] hover:border-[#38bdf8] hover:bg-[#eff8ff] dark:border-sky-500/35 dark:bg-sky-500/[0.06] dark:hover:border-sky-400/60',
    active: 'border-2 border-[#0284c7] bg-[#eff8ff] ring-2 ring-[#0284c7]/15 dark:border-sky-400 dark:bg-sky-500/[0.14] dark:ring-sky-400/25',
    iconIdle: 'border-[1.5px] border-[#7dd3fc] bg-[#e0f2fe]/80 text-[#0284c7] dark:border-sky-500/45 dark:bg-sky-500/15 dark:text-sky-400',
    iconOn: 'border-[1.5px] border-[#0284c7] bg-[#bae6fd]/80 text-[#0369a1] dark:border-sky-400 dark:bg-sky-500/25 dark:text-sky-200',
    labelOn: 'text-[#0369a1] dark:text-sky-300',
  },
  green: {
    idle: 'border-[1.5px] border-[#86efac] bg-[#f7fef9] hover:border-[#22c55e] hover:bg-[#ecfdf5] dark:border-emerald-500/35 dark:bg-emerald-500/[0.06] dark:hover:border-emerald-400/60',
    active: 'border-2 border-[#059669] bg-[#ecfdf5] ring-2 ring-[#059669]/15 dark:border-emerald-400 dark:bg-emerald-500/[0.14] dark:ring-emerald-400/25',
    iconIdle: 'border-[1.5px] border-[#86efac] bg-[#dcfce7]/80 text-[#059669] dark:border-emerald-500/45 dark:bg-emerald-500/15 dark:text-emerald-400',
    iconOn: 'border-[1.5px] border-[#059669] bg-[#bbf7d0]/80 text-[#047857] dark:border-emerald-400 dark:bg-emerald-500/25 dark:text-emerald-200',
    labelOn: 'text-[#047857] dark:text-emerald-300',
  },
  amber: {
    idle: 'border-[1.5px] border-[#fcd34d] bg-[#fffcf5] hover:border-[#f59e0b] hover:bg-[#fffbeb] dark:border-amber-500/35 dark:bg-amber-500/[0.06] dark:hover:border-amber-400/60',
    active: 'border-2 border-[#d97706] bg-[#fffbeb] ring-2 ring-[#d97706]/15 dark:border-amber-400 dark:bg-amber-500/[0.14] dark:ring-amber-400/25',
    iconIdle: 'border-[1.5px] border-[#fbbf24] bg-[#fef3c7]/80 text-[#d97706] dark:border-amber-500/45 dark:bg-amber-500/15 dark:text-amber-400',
    iconOn: 'border-[1.5px] border-[#d97706] bg-[#fde68a]/80 text-[#b45309] dark:border-amber-400 dark:bg-amber-500/25 dark:text-amber-200',
    labelOn: 'text-[#b45309] dark:text-amber-300',
  },
  purple: {
    idle: 'border-[1.5px] border-[#c4b5fd] bg-[#fcfaff] hover:border-[#a78bfa] hover:bg-[#f5f0ff] dark:border-purple-500/35 dark:bg-purple-500/[0.06] dark:hover:border-purple-400/60',
    active: 'border-2 border-[#7c3aed] bg-[#f5f0ff] ring-2 ring-[#7c3aed]/15 dark:border-purple-400 dark:bg-purple-500/[0.14] dark:ring-purple-400/25',
    iconIdle: 'border-[1.5px] border-[#c4b5fd] bg-[#f3e8ff]/80 text-[#7c3aed] dark:border-purple-500/45 dark:bg-purple-500/15 dark:text-purple-400',
    iconOn: 'border-[1.5px] border-[#7c3aed] bg-[#ede9fe] text-[#6d28d9] dark:border-purple-400 dark:bg-purple-500/25 dark:text-purple-200',
    labelOn: 'text-[#6d28d9] dark:text-purple-300',
  },
  rose: {
    idle: 'border-[1.5px] border-[#fda4af] bg-[#fff8f9] hover:border-[#fb7185] hover:bg-[#fff1f2] dark:border-rose-500/35 dark:bg-rose-500/[0.06] dark:hover:border-rose-400/60',
    active: 'border-2 border-[#e11d48] bg-[#fff1f2] ring-2 ring-[#e11d48]/15 dark:border-rose-400 dark:bg-rose-500/[0.14] dark:ring-rose-400/25',
    iconIdle: 'border-[1.5px] border-[#fda4af] bg-[#ffe4e6]/80 text-[#e11d48] dark:border-rose-500/45 dark:bg-rose-500/15 dark:text-rose-400',
    iconOn: 'border-[1.5px] border-[#e11d48] bg-[#fecdd3]/80 text-[#be123c] dark:border-rose-400 dark:bg-rose-500/25 dark:text-rose-200',
    labelOn: 'text-[#be123c] dark:text-rose-300',
  },
  slate: {
    idle: 'border-[1.5px] border-[#cbd5e1] bg-[#f8fafc] hover:border-[#94a3b8] hover:bg-[#f1f5f9] dark:border-slate-600/50 dark:bg-slate-800/40 dark:hover:border-slate-500',
    active: 'border-2 border-[#475569] bg-[#f1f5f9] ring-2 ring-[#475569]/15 dark:border-slate-400 dark:bg-slate-800/80 dark:ring-slate-400/25',
    iconIdle: 'border-[1.5px] border-[#cbd5e1] bg-[#e2e8f0]/70 text-[#475569] dark:border-slate-600 dark:bg-slate-700/60 dark:text-slate-300',
    iconOn: 'border-[1.5px] border-[#475569] bg-[#cbd5e1]/80 text-[#1e293b] dark:border-slate-400 dark:bg-slate-700 dark:text-white',
    labelOn: 'text-[#334155] dark:text-slate-200',
  },
};

const SLA_CHIPS = [
  ['all', 'Tất cả thời hạn'],
  ['overdue', 'Quá hạn'],
  ['due_soon', 'Sắp quá hạn'],
  ['on_time', 'Trong hạn'],
  ['late_sub', 'Gửi muộn'],
];

function KpiCard({ tone, Icon, label, value, total, sub, active, onClick }) {
  const m = KPI_TONE[tone] || KPI_TONE.blue;
  return (
    <button type="button" role="tab" aria-selected={active} onClick={onClick}
      className={clsx(
        'flex min-w-0 cursor-pointer flex-col justify-between rounded-[14px] px-[14px] py-[12px] text-left transition-all duration-150',
        active ? m.active : m.idle,
      )}>
      <div className="flex w-full items-start justify-between gap-[10px]">
        <div className="min-w-0">
          <span className={clsx('block truncate text-[12.5px] font-semibold leading-[17px]', active ? m.labelOn : 'text-[#334155] dark:text-[#cbd5e1]')}>
            {label}
          </span>
          <div className="mt-[4px] flex items-baseline gap-[4px]">
            <b className={clsx('text-[28px] font-extrabold leading-[32px] tracking-[-.03em] tabular-nums',
              value ? 'text-[#0f172a] dark:text-[#f8fafc]' : 'text-[#94a3b8] dark:text-[#5d6f94]')}>
              {value}
            </b>
            {total != null && total > 0 && (
              <small className="text-[13.5px] font-semibold tabular-nums text-[#64748b] dark:text-[#7e90b4]">/{total}</small>
            )}
          </div>
          <span className="mt-[3px] block truncate text-[11.5px] font-medium leading-[15px] text-[#64748b] dark:text-[#7e90b4]">
            {sub}
          </span>
        </div>
        <span className={clsx('flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-[11px] transition-colors', active ? m.iconOn : m.iconIdle)}>
          <Icon size={19} strokeWidth={2} aria-hidden />
        </span>
      </div>
    </button>
  );
}

function Chain({ r }) {
  const st = r.approvals || [];
  if (!st.length) return <span className="text-[#64748b]">—</span>;
  const done = st.filter((x) => x.status === 'approved').length;
  const head = r.status === 'rejected' || st.some((x) => x.status === 'rejected') ? 'Từ chối'
    : r.status === 'cancelled' ? 'Đã hủy' : r.status === 'approved' ? 'Đã đủ người duyệt' : r.status === 'pending' ? 'Chờ duyệt' : '—';
  const headCls = r.status === 'approved' ? 'text-[#0c7237] dark:text-[#4ade80]'
    : r.status === 'rejected' ? 'text-[#be123c] dark:text-[#fb7185]'
      : r.status === 'pending' ? 'text-[#b45309] dark:text-[#fbbf24]' : 'text-[#64748b]';
  return (
    <span className="grid min-w-[115px] gap-[2px] whitespace-normal">
      <span className={clsx('text-[12.5px] font-bold', headCls)}>{head}</span>
      <span className="text-[11.5px] text-[#64748b] dark:text-[#7e90b4]">{done}/{st.length} đã duyệt</span>
    </span>
  );
}

/* ---------------- Công của tôi ---------------- */
function MyAttendanceView({ month, setMonth, view, setView, who, onOpenDay }) {
  const [f, setF] = useState('all');
  const [logFilter, setLogFilter] = useState('all');
  const [page, setPage] = useState(1);

  const attQ = useApi('/smart-face/attendance', { mine: 1, view: 'month', date_str: `${month}-01` });
  const reqQ = useApi('/smart-face/leave-requests', { mine: 1, limit: 500 });
  const rows = useMemo(() => [...listOf(attQ.data)].sort((a, b) => b.rec_date.localeCompare(a.rec_date)), [attQ.data]);
  const myReq = listOf(reqQ.data);
  const allPunches = useMemo(() => {
    const out = [];
    for (const r of rows) {
      for (const p of (r.punches || [])) out.push({ ...p, rec_date: r.rec_date, status: r.status, rec: r });
    }
    return out.sort((a, b) => (b.time || '').localeCompare(a.time || ''));
  }, [rows]);

  const work = rows.filter((r) => r.status !== 'weekoff' && r.status !== 'holiday');
  const ontimeCnt = work.filter((r) => r.status === 'ontime').length;
  const lateCnt = work.filter(isLate).length;
  const earlyCnt = work.filter((r) => r.status === 'early').length;
  const awayCnt = work.filter((r) => ['leave', 'business_trip', 'pending_request', 'suspended_pending'].includes(r.status)).length;
  const absentCnt = work.filter((r) => r.status === 'absent').length;

  const hit = (r) => {
    if (f === 'all') return r.status !== 'weekoff' && r.status !== 'holiday';
    if (f === 'late') return isLate(r);
    if (f === 'away') return ['leave', 'business_trip', 'pending_request', 'suspended_pending'].includes(r.status);
    return r.status === f;
  };
  const reqsOn = (d) => myReq.filter((q) => q.status !== 'cancelled' && q.start_date <= d && d <= q.end_date);
  const open = (d) => { const r = rows.find((x) => x.rec_date === d); if (r) onOpenDay(r, reqsOn(d)); };
  const move = (dx) => {
    const [y, m] = month.split('-').map(Number);
    const d = new Date(Date.UTC(y, m - 1 + dx, 1));
    setMonth(`${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}`);
    setPage(1);
  };
  const toggleKpi = (k) => { setF((cur) => (cur === k ? 'all' : k)); setPage(1); };

  const kpiCards = [
    { key: 'ontime', tone: 'green', Icon: UserCheck, label: 'Đúng giờ', value: ontimeCnt, total: work.length, sub: `${work.length ? Math.round((ontimeCnt / work.length) * 100) : 0}% ngày làm việc` },
    { key: 'late', tone: 'amber', Icon: ClockAlert, label: 'Đi muộn', value: lateCnt, total: work.length, sub: lateCnt ? 'Chấm vào sau giờ ca' : 'Không đi muộn' },
    { key: 'early', tone: 'blue', Icon: LogOut, label: 'Về sớm', value: earlyCnt, total: work.length, sub: earlyCnt ? 'Ra trước giờ tan ca' : 'Không về sớm' },
    { key: 'away', tone: 'purple', Icon: BriefcaseBusiness, label: 'Nghỉ · Công tác', value: awayCnt, total: work.length, sub: 'Phép, công tác, chờ duyệt' },
    { key: 'absent', tone: 'rose', Icon: UserX, label: 'Vắng mặt', value: absentCnt, total: work.length, sub: 'Không gồm đơn chờ duyệt' },
  ];

  const renderContent = () => {
    if (view === 'cal') {
      const [y, m] = month.split('-').map(Number);
      const n = new Date(Date.UTC(y, m, 0)).getUTCDate();
      const lead = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7;
      const by = Object.fromEntries(rows.map((r) => [r.rec_date, r]));
      const cells = Array.from({ length: lead }, (_, i) => <span key={`b${i}`} className="cd blank" />);
      for (let i = 1; i <= n; i++) {
        const d = `${month}-${pad(i)}`; const r = by[d]; const rq = reqsOn(d).some((q) => q.status === 'pending');
        const reqDot = rq ? <span className="req" title="Có đơn đang chờ duyệt" /> : null;
        if (!r) {
          cells.push(<span key={d} className={`cd none ${d === TODAY ? 'today' : ''}`} title={d > TODAY ? 'Chưa đến ngày' : 'Không có dữ liệu'}><span className="n">{i}</span>{reqDot}</span>);
          continue;
        }
        const st = r.status === 'late_and_early' ? 'late' : r.status;
        const cin = /\d/.test(hm(r.check_in)) ? hm(r.check_in) : '';
        const cout = /\d/.test(hm(r.check_out)) ? hm(r.check_out) : '';
        const io = cin ? `${cin} – ${cout || '--:--'}` : r.status === 'leave' || r.status === 'business_trip' ? 'Có đơn đã duyệt' : r.status === 'pending_request' ? 'Đơn chờ duyệt' : r.status === 'suspended_pending' ? 'Treo công · 0 công' : r.status === 'absent' ? 'Không chấm công' : '';
        cells.push(
          <button key={d} type="button" className={`cd ${d === TODAY ? 'today' : ''} ${f !== 'all' && !hit(r) ? 'dim' : ''}`} style={{ '--sc': SC[r.status] || '#94a3b8' }}
            data-day={d} aria-label={`${dmy(d)}: ${ST[r.status] || r.status}`} onClick={() => open(d)}>
            <span className="n">{i}</span><span className="l"><i />{ST[st] || st}</span>{io && <span className="t">{io}</span>}{reqDot}
          </button>,
        );
      }
      return (
        <div className="cal">
          <div className="cal-w">{['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((w) => <span key={w}>{w}</span>)}</div>
          <div className="cal-g">{cells}</div>
        </div>
      );
    }

    if (view === 'logs') {
      const logCount = (k) => (k === 'all' ? allPunches.length
        : k === 'IN' || k === 'OUT' ? allPunches.filter((p) => p.direction === k).length
          : allPunches.filter((p) => p.source === k).length);
      const filteredLogs = logFilter === 'all' ? allPunches
        : logFilter === 'IN' || logFilter === 'OUT' ? allPunches.filter((p) => p.direction === logFilter)
          : allPunches.filter((p) => p.source === logFilter);
      const logPages = Math.max(1, Math.ceil(filteredLogs.length / PER));
      const pg = Math.min(page, logPages);
      const shown = filteredLogs.slice((pg - 1) * PER, pg * PER);
      const logCols = ['STT', 'Thời gian', 'Chiều', 'Thiết bị điểm danh', 'Độ khớp', 'Trạng thái ngày'];
      return (
        <>
          <Pills keys={['all', 'IN', 'OUT', 'camera', 'faceid']} count={logCount}
            label={(k) => ({ all: 'Tất cả lượt', IN: 'Chấm vào', OUT: 'Chấm ra', camera: 'Camera AI', faceid: 'Máy FaceID' }[k])}
            value={logFilter} onChange={(k) => { setLogFilter(k); setPage(1); }} />
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] border-separate border-spacing-0 text-left">
              <thead><tr>{logCols.map((c, j) => <th key={c} className={clsx(TH, j === 0 && 'w-[52px] text-center')}>{c}</th>)}</tr></thead>
              <tbody>
                {shown.length ? shown.map((p, idx) => (
                  <tr key={`${p.time}-${idx}`} title="Bấm để xem chi tiết ngày công" className="group cursor-pointer" onClick={() => open(p.rec_date)}>
                    <td className={clsx(TD, 'w-[52px] text-center tabular-nums text-[#64748b]')}>{(pg - 1) * PER + idx + 1}</td>
                    <td className={TD}>
                      <div className="font-mono text-[13px] font-bold tabular-nums text-[#0f172a] dark:text-[#f8fafc]">{p.time?.slice(11, 19) || '--:--:--'}</div>
                      <div className="mt-[2px] text-[11.5px] tabular-nums text-[#64748b] dark:text-[#7e90b4]">{dmy(p.rec_date)} · {wd(p.rec_date)}</div>
                    </td>
                    <td className={TD}><Tag k={p.direction === 'IN' ? 'ontime' : 'business_trip'}>{p.direction === 'IN' ? 'Vào' : 'Ra'}</Tag></td>
                    <td className={TD}>
                      <div className="font-medium text-[#0f172a] dark:text-[#f8fafc]">{p.camera}</div>
                      <div className="mt-[2px] text-[11.5px] text-[#64748b] dark:text-[#7e90b4]">{p.source === 'faceid' ? 'Máy FaceID' : 'Camera AI'}</div>
                    </td>
                    <td className={clsx(TD, 'font-bold tabular-nums text-[#0369a1] dark:text-[#7dd3fc]')}>{p.score_match ?? 95}%</td>
                    <td className={TD}><Tag k={p.status === 'late_and_early' ? 'late' : p.status}>{ST[p.status] || p.status}</Tag></td>
                  </tr>
                )) : <tr><td colSpan={logCols.length}><Empty>Không có lượt điểm danh nào trong tháng này</Empty></td></tr>}
              </tbody>
            </table>
          </div>
          <Pager total={filteredLogs.length} page={pg} per={PER} shown={shown.length} onPage={setPage} />
        </>
      );
    }

    const list = f === 'all' ? rows : work.filter(hit);
    const pages = Math.max(1, Math.ceil(list.length / PER));
    const pg = Math.min(page, pages);
    const shown = list.slice((pg - 1) * PER, pg * PER);
    const cols = ['STT', 'Ngày', 'Ca làm việc', 'Giờ vào', 'Giờ ra', 'Tổng giờ', 'Trạng thái', 'Thiết bị chấm công'];
    return (
      <>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-separate border-spacing-0 text-left">
            <thead><tr>{cols.map((c, j) => <th key={c} className={clsx(TH, j === 0 && 'w-[52px] text-center')}>{c}</th>)}</tr></thead>
            <tbody>
              {shown.length ? shown.map((r, idx) => (
                <tr key={r.rec_date} data-day={r.rec_date} title="Bấm để xem chi tiết ngày"
                  className={clsx('group cursor-pointer', (r.status === 'weekoff' || r.status === 'holiday') && 'opacity-70')}
                  onClick={() => open(r.rec_date)}>
                  <td className={clsx(TD, 'w-[52px] text-center tabular-nums text-[#64748b]')}>{(pg - 1) * PER + idx + 1}</td>
                  <td className={TD}>
                    <div className="font-mono text-[13px] font-semibold tabular-nums text-[#0f172a] dark:text-[#f8fafc]">{dmy(r.rec_date)}</div>
                    <div className="mt-[2px] text-[11.5px] text-[#64748b] dark:text-[#7e90b4]">{wd(r.rec_date)}</div>
                  </td>
                  <td className={TD}>
                    <div className="font-medium text-[#0f172a] dark:text-[#f8fafc]">{r.shift_name}</div>
                    <div className="mt-[2px] font-mono text-[11.5px] tabular-nums text-[#64748b] dark:text-[#7e90b4]">{r.shift_start}–{r.shift_end}</div>
                  </td>
                  <td className={clsx(TD, 'font-mono font-semibold tabular-nums')}>{hm(r.check_in)}</td>
                  <td className={clsx(TD, 'font-mono font-semibold tabular-nums')}>{hm(r.check_out)}</td>
                  <td className={clsx(TD, 'font-mono tabular-nums')}>{r.hours && r.hours !== '-' ? r.hours.slice(0, 5) : '--:--'}</td>
                  <td className={TD}><Tag k={r.status === 'late_and_early' ? 'late' : r.status}>{ST[r.status] || r.status}</Tag></td>
                  <td className={clsx(TD, 'whitespace-normal text-[12.5px] text-[#64748b] dark:text-[#7e90b4]')}>{[r.check_in_camera, r.check_out_camera].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join(' · ') || '—'}</td>
                </tr>
              )) : <tr><td colSpan={cols.length}><Empty>Không có dữ liệu chấm công trong tháng này</Empty></td></tr>}
            </tbody>
          </table>
        </div>
        <Pager total={list.length} page={pg} per={PER} shown={shown.length} onPage={setPage} />
      </>
    );
  };

  return (
    <>
      <section className={clsx(CARD, 'px-[20px] py-[16px] max-md:p-[14px]')}>
        <header className="flex flex-wrap items-center justify-between gap-[12px]">
          <div className="min-w-0">
            <div className="mb-[3px] flex items-center gap-[6px] text-[12px] font-medium text-[#64748b] dark:text-[#7e90b4]">
              <Link to="/tong-quan-ca-nhan" className="inline-flex items-center gap-[4px] font-semibold text-[#0270ad] no-underline hover:underline dark:text-[#7dd3fc]">
                <ArrowLeft size={13} />Tổng quan cá nhân
              </Link>
              <span>/</span><span>Công của tôi</span>
            </div>
            <div className="flex flex-wrap items-baseline gap-x-[10px] gap-y-[2px]">
              <h1 className="m-0 text-[21px] font-bold leading-[27px] tracking-[-.02em] text-[#0f172a] dark:text-[#f8fafc]">Công của tôi</h1>
              <p className="m-0 text-[12.5px] font-medium text-[#64748b] dark:text-[#7e90b4]">{who}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-[8px]">
            <div className="inline-flex gap-[2px] rounded-[10px] border border-[#e4ebf5] bg-[#f4f7fc] p-[3px] dark:border-[#1b2740] dark:bg-[#131d33]" role="group" aria-label="Cách xem">
              {[['cal', 'Lịch', Calendar], ['tbl', 'Bảng', List], ['logs', 'Lượt điểm danh', ScanFace]].map(([k, l, Icon]) => (
                <button key={k} type="button" aria-pressed={view === k} onClick={() => { setView(k); setPage(1); }}
                  className={clsx('inline-flex h-[30px] cursor-pointer items-center gap-[6px] rounded-[7px] border-0 px-[11px] text-[12.5px] font-semibold transition-colors',
                    view === k ? 'bg-white text-[#0270ad] shadow-[0_1px_3px_rgba(15,23,42,.12)] dark:bg-[#0f1626] dark:text-[#7dd3fc]'
                      : 'bg-transparent text-[#4a5d80] hover:text-[#0f172a] dark:text-[#93a7cc] dark:hover:text-white')}>
                  <Icon size={14} />{l}
                </button>
              ))}
            </div>
            <div className="inline-flex h-[36px] items-center gap-[2px] rounded-[10px] border border-[#e4ebf5] bg-white px-[4px] dark:border-[#1b2740] dark:bg-[#0f1626]">
              <button type="button" title="Tháng trước" aria-label="Tháng trước" disabled={month <= MONTHS[11]} onClick={() => move(-1)}
                className="flex h-[28px] w-[28px] cursor-pointer items-center justify-center rounded-[7px] border-0 bg-transparent text-[#4a5d80] hover:bg-[#f4f7fc] disabled:cursor-not-allowed disabled:opacity-35">
                <ChevronLeft size={15} />
              </button>
              <select aria-label="Chọn tháng" value={month} onChange={(e) => { setMonth(e.target.value); setPage(1); }}
                className="cursor-pointer border-0 bg-transparent px-[4px] text-[12.5px] font-bold text-[#0f172a] outline-none dark:text-[#f8fafc]">
                {MONTHS.map((v) => <option key={v} value={v}>Tháng {+v.slice(5)}/{v.slice(0, 4)}</option>)}
              </select>
              <button type="button" title="Tháng sau" aria-label="Tháng sau" disabled={month >= TODAY.slice(0, 7)} onClick={() => move(1)}
                className="flex h-[28px] w-[28px] cursor-pointer items-center justify-center rounded-[7px] border-0 bg-transparent text-[#4a5d80] hover:bg-[#f4f7fc] disabled:cursor-not-allowed disabled:opacity-35">
                <ChevronRight size={15} />
              </button>
            </div>
          </div>
        </header>

        <div role="tablist" aria-label="Thống kê công trong tháng" className="mt-[14px] grid grid-cols-2 gap-[12px] md:grid-cols-3 xl:grid-cols-5">
          {kpiCards.map((c) => (
            <KpiCard key={c.key} {...c} active={f === c.key} onClick={() => toggleKpi(c.key)} />
          ))}
        </div>
      </section>

      <section className={clsx(CARD, 'flex min-w-0 flex-col overflow-hidden')}>
        {renderContent()}
      </section>
    </>
  );
}

/* ---------------- Đơn công tác / Đơn nghỉ phép ---------------- */
function MyRequestsView({ type, who, onCreate, onOpenReq, onCancel }) {
  const trip = type === 'business_trip';
  const [f, setF] = useState('all');
  const [slaFilter, setSlaFilter] = useState('all');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);

  const reqQ = useApi('/smart-face/leave-requests', { mine: 1, request_type: type, limit: 500 });
  const rows = useMemo(() => [...listOf(reqQ.data)].sort((a, b) => (b.created_at || '').localeCompare(a.created_at || '')), [reqQ.data]);

  const count = (k) => (k === 'all' ? rows.length : rows.filter((r) => r.status === k).length);
  const pendingOverdue = rows.filter((r) => r.status === 'pending' && r.sla_status === 'overdue').length;
  const pendingSoon = rows.filter((r) => r.status === 'pending' && r.sla_status === 'due_soon').length;

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return rows.filter((r) => {
      if (f !== 'all' && r.status !== f) return false;
      if (slaFilter === 'late_sub' && !r.is_late_submission) return false;
      if (slaFilter !== 'all' && slaFilter !== 'late_sub' && (r.sla_status || 'on_time') !== slaFilter) return false;
      if (s && !`${r.reason || ''} ${r.late_reason || ''} ${r.start_date || ''}`.toLowerCase().includes(s)) return false;
      return true;
    });
  }, [rows, f, slaFilter, q]);

  const pages = Math.max(1, Math.ceil(list.length / PER));
  const pg = Math.min(page, pages);
  const s0 = (pg - 1) * PER;
  const shown = list.slice(s0, s0 + PER);
  const hasFilter = f !== 'all' || slaFilter !== 'all' || !!q.trim();
  const clearFilters = () => { setF('all'); setSlaFilter('all'); setQ(''); setPage(1); };

  const kpiCards = [
    { key: 'all', tone: 'blue', Icon: ClipboardList, label: 'Tất cả đơn', value: count('all'), total: null, sub: rows.length ? 'Tổng đơn đã tạo' : 'Chưa có đơn' },
    {
      key: 'pending', tone: 'amber', Icon: ClockAlert, label: 'Chờ duyệt', value: count('pending'), total: rows.length,
      sub: pendingOverdue ? `${pendingOverdue} quá hạn` : pendingSoon ? `${pendingSoon} sắp quá hạn` : count('pending') ? 'Đang chờ xác nhận' : 'Không có đơn chờ',
    },
    { key: 'approved', tone: 'green', Icon: CheckCircle2, label: 'Đã duyệt', value: count('approved'), total: rows.length, sub: 'Đủ người phê duyệt' },
    { key: 'rejected', tone: 'rose', Icon: XCircle, label: 'Từ chối', value: count('rejected'), total: rows.length, sub: 'Không được phê duyệt' },
    { key: 'cancelled', tone: 'slate', Icon: Ban, label: 'Đã hủy', value: count('cancelled'), total: rows.length, sub: 'Người gửi tự hủy' },
  ];

  const cols = [
    { label: 'STT', cls: 'w-[52px] text-center' },
    { label: trip ? 'Mục đích & ghi chú' : 'Loại nghỉ & lý do', cls: 'min-w-[260px]' },
    { label: 'Thời gian', cls: 'w-[180px]' },
    { label: 'Người duyệt', cls: 'w-[148px]' },
    { label: 'Phê duyệt', cls: 'w-[122px]' },
    { label: 'Thời hạn', cls: 'w-[116px]' },
    { label: 'Thao tác', cls: 'w-[104px] text-right' },
  ];

  return (
    <>
      <section className={clsx(CARD, 'px-[20px] py-[16px] max-md:p-[14px]')}>
        <header className="flex flex-wrap items-center justify-between gap-[12px]">
          <div className="min-w-0">
            <div className="mb-[3px] flex items-center gap-[6px] text-[12px] font-medium text-[#64748b] dark:text-[#7e90b4]">
              <Link to="/tong-quan-ca-nhan" className="inline-flex items-center gap-[4px] font-semibold text-[#0270ad] no-underline hover:underline dark:text-[#7dd3fc]">
                <ArrowLeft size={13} />Tổng quan cá nhân
              </Link>
              <span>/</span><span>{trip ? 'Đơn công tác' : 'Đơn nghỉ phép'}</span>
            </div>
            <div className="flex flex-wrap items-baseline gap-x-[10px] gap-y-[2px]">
              <h1 className="m-0 text-[21px] font-bold leading-[27px] tracking-[-.02em] text-[#0f172a] dark:text-[#f8fafc]">
                {trip ? 'Đơn công tác' : 'Đơn nghỉ phép'}
              </h1>
              <p className="m-0 text-[12.5px] font-medium text-[#64748b] dark:text-[#7e90b4]">
                Tạo đơn và theo dõi tiến độ phê duyệt · {who}
              </p>
            </div>
          </div>

          <button type="button" onClick={onCreate}
            className="inline-flex h-[36px] cursor-pointer items-center gap-[7px] rounded-[10px] border-0 bg-[#0270ad] px-[14px] text-[12.5px] font-semibold text-white transition-colors hover:bg-[#0369a1]">
            <Plus size={15} />{trip ? 'Tạo đơn công tác' : 'Tạo đơn nghỉ phép'}
          </button>
        </header>

        <div role="tablist" aria-label="Lọc theo trạng thái phê duyệt" className="mt-[14px] grid grid-cols-2 gap-[12px] md:grid-cols-3 xl:grid-cols-5">
          {kpiCards.map((c) => (
            <KpiCard key={c.key} {...c} active={f === c.key} onClick={() => { setF(c.key); setPage(1); }} />
          ))}
        </div>
      </section>

      <section className={clsx(CARD, 'flex min-w-0 flex-col overflow-hidden')}>
        <div className="flex flex-wrap items-center gap-[10px] border-b border-[#eef2f8] px-[18px] py-[12px] dark:border-[#162138]">
          <label className="relative flex w-full items-center sm:w-[250px]">
            <span className="sr-only">Tìm kiếm đơn</span>
            <Search size={15} className="pointer-events-none absolute left-[11px] text-[#94a3b8]" />
            <input type="search" autoComplete="off" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }}
              placeholder={trip ? 'Tìm mục đích, địa điểm…' : 'Tìm loại nghỉ, lý do…'}
              className="h-[36px] w-full rounded-[10px] border border-[#e4ebf5] bg-white pl-[34px] pr-[30px] text-[13px] font-medium text-[#0f172a] outline-none placeholder:text-[#94a3b8] hover:border-[#b7c6de] focus:border-[#0270ad] focus:shadow-[0_0_0_3px_#e0f2fe] dark:border-[#1b2740] dark:bg-[#0f1626] dark:text-[#f8fafc]" />
            {q && (
              <button type="button" aria-label="Xóa tìm kiếm" onClick={() => { setQ(''); setPage(1); }}
                className="absolute right-[8px] flex h-[20px] w-[20px] cursor-pointer items-center justify-center rounded-full border-0 bg-transparent text-[#94a3b8] hover:bg-[#f1f5f9] hover:text-[#334155]">
                <X size={13} />
              </button>
            )}
          </label>

          <div role="group" aria-label="Lọc trạng thái thời hạn" className="inline-flex flex-wrap items-center gap-[4px]">
            {SLA_CHIPS.map(([k, l]) => {
              const active = slaFilter === k;
              return (
                <button key={k} type="button" onClick={() => { setSlaFilter(k); setPage(1); }}
                  className={clsx('h-[32px] cursor-pointer rounded-[9px] border px-[10px] text-[12px] font-semibold transition-colors',
                    active
                      ? 'border-[#0284c7] bg-[#e0f2fe] text-[#0369a1] dark:border-[#38bdf8] dark:bg-[rgba(56,189,248,.18)] dark:text-[#7dd3fc]'
                      : 'border-[#e4ebf5] bg-white text-[#4a5d80] hover:bg-[#f4f7fc] dark:border-[#1b2740] dark:bg-[#0f1626] dark:text-[#93a7cc]')}>
                  {l}
                </button>
              );
            })}
          </div>

          {hasFilter && (
            <button type="button" onClick={clearFilters}
              className="inline-flex h-[32px] cursor-pointer items-center gap-[5px] rounded-[8px] border-0 bg-transparent px-[8px] text-[12px] font-semibold text-[#0270ad] transition-colors hover:bg-[#e0f2fe] lg:ml-auto dark:text-[#7dd3fc] dark:hover:bg-[rgba(56,189,248,.13)]">
              <RotateCcw size={13} />Xóa lọc
            </button>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] border-separate border-spacing-0 text-left">
            <thead>
              <tr>
                {cols.map((c) => (
                  <th key={c.label} className={clsx(TH, c.cls)}>{c.label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {shown.length ? shown.map((r, i) => {
                const { kind, why } = splitReason(r);
                const over = r.status === 'pending' && r.sla_status === 'overdue';
                const soon = r.status === 'pending' && r.sla_status === 'due_soon';
                const sentDate = r.created_at ? dmy(r.created_at.slice(0, 10)) : '';
                return (
                  <tr key={r.id} data-req={r.id} title="Bấm để xem chi tiết đơn" className="group cursor-pointer"
                    onClick={(e) => { if (!e.target.closest('button,a')) onOpenReq(r); }}>
                    <td className={clsx(TD, 'w-[52px] text-center tabular-nums text-[#64748b]', over ? 'shadow-[inset_3px_0_0_#e11d48]' : soon && 'shadow-[inset_3px_0_0_#f59e0b]')}>{s0 + i + 1}</td>
                    <td className={clsx(TD, 'whitespace-normal')}>
                      <div className="flex flex-wrap items-center gap-[6px]">
                        <b className="text-[13.5px] font-semibold leading-[19px] text-[#0f172a] dark:text-[#f8fafc]">{kind}</b>
                        {r.is_late_submission && <span className="late-tag" title={r.late_reason || 'Đơn gửi sau ngày phát sinh'}>Gửi muộn</span>}
                      </div>
                      {why && (
                        <div className="mt-[2px] line-clamp-2 text-[12.5px] leading-[18px] text-[#64748b] dark:text-[#93a7cc]" title={why}>{why}</div>
                      )}
                      {r.is_late_submission && r.late_reason && (
                        <div className="mt-[3px] text-[12px] leading-[17px] text-[#c2410c] dark:text-[#fdba74]">Lý do gửi muộn: {r.late_reason}</div>
                      )}
                      {r.status === 'rejected' && r.note && (
                        <div className="mt-[3px] text-[12px] leading-[17px] text-[#be123c] dark:text-[#fda4af]">Lý do từ chối: {r.note}</div>
                      )}
                    </td>
                    <td className={clsx(TD, 'w-[180px]')}>
                      <div className="font-mono text-[13px] font-semibold tabular-nums text-[#0f172a] dark:text-[#f8fafc]">{fmtRange(r.start_date, r.end_date)}</div>
                      <div className="mt-[2px] text-[11.5px] tabular-nums text-[#64748b] dark:text-[#7e90b4]">
                        <span className="font-semibold text-[#334155] dark:text-[#cbd5e1]">{r.days_count ?? '—'} ngày</span>
                        {sentDate && <> · Gửi {sentDate}</>}
                      </div>
                    </td>
                    <td className={clsx(TD, 'w-[148px]')}><Chain r={r} /></td>
                    <td className={clsx(TD, 'w-[122px]')}><Tag k={r.status}>{RS[r.status] || r.status}</Tag></td>
                    <td className={clsx(TD, 'w-[116px]')}>
                      <span className={`sla sla-${r.sla_status || 'on_time'}`} title={r.approval_deadline_at ? `Hạn duyệt: ${r.approval_deadline_at.slice(0, 16).replace('T', ' ')}` : ''}>
                        {SLA[r.sla_status] || 'Trong hạn'}
                      </span>
                    </td>
                    <td className={clsx(TD, 'w-[104px] text-right')}>
                      {r.status === 'pending' ? (
                        <button type="button" onClick={() => onCancel(r)}
                          className="inline-flex h-[30px] cursor-pointer items-center gap-[5px] rounded-[9px] border border-[#fecdd3] bg-white px-[10px] text-[12px] font-semibold text-[#be123c] transition-colors hover:bg-[#fff1f2] dark:border-rose-500/35 dark:bg-[#0f1626] dark:text-rose-300">
                          <X size={13} />Hủy đơn
                        </button>
                      ) : <span className="text-[#94a3b8]">—</span>}
                    </td>
                  </tr>
                );
              }) : (
                <tr><td colSpan={cols.length}><Empty>{hasFilter ? 'Không có đơn phù hợp với bộ lọc' : `Bạn chưa có ${trip ? 'đơn công tác' : 'đơn nghỉ phép'} nào`}</Empty></td></tr>
              )}
            </tbody>
          </table>
        </div>

        <Pager total={list.length} page={pg} per={PER} shown={shown.length} onPage={setPage} />
      </section>
    </>
  );
}

export default function HrmPersonalPage() {
  const { hrmProfile, user } = useAuth();
  const { pathname } = useLocation();
  const qc = useQueryClient();
  const VIEW = VIEWS[pathname.replace(/\/+$/, '')] || 'mine';
  const [month, setMonth] = useState(TODAY.slice(0, 7));
  const [view, setView] = useState('cal');
  const [creating, setCreating] = useState(false);
  const [day, setDay] = useState(null);
  const [req, setReq] = useState(null);
  const [toast, toastNode] = useToast();

  const who = [hrmProfile?.user || user?.full_name, user?.employee_code || hrmProfile?.me, user?.department_name].filter(Boolean).join(' · ');

  const cancel = async (r) => {
    await api.post(`/smart-face/leave-requests/${r.id}/cancel?mine=1`, {});
    await invalidateReqs(qc);
    toast('Đã hủy đơn');
  };
  const cancelFromRow = async (r) => {
    if (!window.confirm('Hủy đơn này? Đơn đã hủy không thể khôi phục.')) return;
    try { await cancel(r); } catch (x) { toast(x.message, 'error'); }
  };
  const pendingNames = req?.status === 'pending' ? (req.approvals || []).filter((x) => x.status === 'pending').map((x) => x.approver_name) : [];

  return (
    <div className="hp">
      <div className="mx-auto flex max-w-[1440px] flex-col gap-[18px]">
        {VIEW === 'mine' ? (
          <MyAttendanceView key={month} month={month} setMonth={setMonth} view={view} setView={setView} who={who}
            onOpenDay={(rec, reqs) => setDay({ rec, reqs })} />
        ) : (
          <MyRequestsView key={VIEW} type={VIEW} who={who} onCreate={() => setCreating(true)} onOpenReq={setReq} onCancel={cancelFromRow} />
        )}
      </div>

      <DayModal rec={day?.rec} reqs={day?.reqs} onClose={() => setDay(null)} onOpenReq={(q) => { setDay(null); setReq(q); }} />
      <RequestModal req={req} onClose={() => setReq(null)}
        hint={pendingNames.length ? `Đang chờ ${pendingNames.join(', ')} duyệt` : ''}
        actions={VIEW !== 'mine' && req?.status === 'pending' ? [{ label: 'Hủy đơn', kind: 'no', icon: <X size={16} />, run: () => cancel(req) }] : []} />
      {VIEW !== 'mine' && (
        <CreateRequestDialog open={creating} type={VIEW} onClose={() => setCreating(false)}
          onSent={async (isLate) => { setCreating(false); await invalidateReqs(qc); toast(isLate ? 'Đã gửi đơn (Gửi muộn) · đang chờ duyệt' : 'Đã gửi đơn · đang chờ duyệt'); }} />
      )}
      {toastNode}
    </div>
  );
}
