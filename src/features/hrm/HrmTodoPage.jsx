// /can-xu-ly — Cần xử lý: duyệt đơn nghỉ phép, công tác, đi muộn · về sớm (chuyển từ public-hrm/redesign/can-xu-ly.html,
// don-modal.js, apv-config.js sang React + Tailwind).
import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import clsx from 'clsx';
import { useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft, Search, Download, RefreshCw, Check, X, ChevronLeft, ChevronRight, ChevronDown,
  User, UserCheck, ClipboardList, CalendarOff, BriefcaseBusiness, ClockAlert, Calendar, RotateCcw, BellRing,
} from 'lucide-react';
import { api, useApi, listOf } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import RequestModal from './shared/RequestModal';
import ApproverConfigModal from './todo/ApproverConfigModal';
import { DEPTS, TODAY, TYPE_OPTS, deptName, fromDM, norm, overlaps, rangeLabel, rangeOf, toRow } from './todo/todoData';

const RNG = [['day', 'Ngày'], ['week', 'Tuần'], ['month', 'Tháng'], ['custom', 'Khoảng thời gian']];
const PER = 10;

// 4 ô chia mục gọn, viền dày rõ nét hơn và hộp icon nổi bật theo màu ngữ nghĩa
const CAT_META = {
  all: {
    label: 'Tất cả đơn',
    Icon: ClipboardList,
    idle: 'border-[1.5px] border-[#93c5fd] bg-[#f8fbff] hover:border-[#38bdf8] hover:bg-[#eff8ff] dark:border-[rgba(56,189,248,.35)] dark:bg-[rgba(56,189,248,.06)] dark:hover:border-[rgba(56,189,248,.6)]',
    active: 'border-2 border-[#0284c7] bg-[#eff8ff] ring-2 ring-[#0284c7]/15 dark:border-[#38bdf8] dark:bg-[rgba(56,189,248,.14)] dark:ring-[#38bdf8]/25',
    iconBoxIdle: 'border-[1.5px] border-[#7dd3fc] bg-[#e0f2fe]/80 text-[#0284c7] dark:border-[rgba(56,189,248,.45)] dark:bg-[rgba(56,189,248,.14)] dark:text-[#38bdf8]',
    iconBoxOn: 'border-[1.5px] border-[#0284c7] bg-[#e0f2fe] text-[#0369a1] dark:border-[#38bdf8] dark:bg-[rgba(56,189,248,.22)] dark:text-[#7dd3fc]',
    bar: 'bg-[#0284c7] dark:bg-[#38bdf8]',
    labelOn: 'text-[#0369a1] dark:text-[#7dd3fc]',
  },
  leave: {
    label: 'Nghỉ phép',
    Icon: CalendarOff,
    idle: 'border-[1.5px] border-[#c4b5fd] bg-[#fcfaff] hover:border-[#a78bfa] hover:bg-[#f5f0ff] dark:border-[rgba(167,139,250,.35)] dark:bg-[rgba(167,139,250,.06)] dark:hover:border-[rgba(167,139,250,.6)]',
    active: 'border-2 border-[#7c3aed] bg-[#f5f0ff] ring-2 ring-[#7c3aed]/15 dark:border-[#a78bfa] dark:bg-[rgba(167,139,250,.14)] dark:ring-[#a78bfa]/25',
    iconBoxIdle: 'border-[1.5px] border-[#c4b5fd] bg-[#f3e8ff]/80 text-[#7c3aed] dark:border-[rgba(167,139,250,.45)] dark:bg-[rgba(167,139,250,.14)] dark:text-[#c084fc]',
    iconBoxOn: 'border-[1.5px] border-[#7c3aed] bg-[#ede9fe] text-[#6d28d9] dark:border-[#a78bfa] dark:bg-[rgba(167,139,250,.22)] dark:text-[#ddd6fe]',
    bar: 'bg-[#8b5cf6] dark:bg-[#a78bfa]',
    labelOn: 'text-[#6d28d9] dark:text-[#c4b5fd]',
  },
  trip: {
    label: 'Công tác',
    Icon: BriefcaseBusiness,
    idle: 'border-[1.5px] border-[#7dd3fc] bg-[#f7fcff] hover:border-[#38bdf8] hover:bg-[#ecf8ff] dark:border-[rgba(14,165,233,.35)] dark:bg-[rgba(14,165,233,.06)] dark:hover:border-[rgba(14,165,233,.6)]',
    active: 'border-2 border-[#0284c7] bg-[#ecf8ff] ring-2 ring-[#0284c7]/15 dark:border-[#38bdf8] dark:bg-[rgba(14,165,233,.14)] dark:ring-[#38bdf8]/25',
    iconBoxIdle: 'border-[1.5px] border-[#7dd3fc] bg-[#e0f2fe]/80 text-[#0284c7] dark:border-[rgba(14,165,233,.45)] dark:bg-[rgba(14,165,233,.14)] dark:text-[#38bdf8]',
    iconBoxOn: 'border-[1.5px] border-[#0284c7] bg-[#bae6fd]/75 text-[#0369a1] dark:border-[#38bdf8] dark:bg-[rgba(14,165,233,.22)] dark:text-[#7dd3fc]',
    bar: 'bg-[#0ea5e9] dark:bg-[#38bdf8]',
    labelOn: 'text-[#0369a1] dark:text-[#7dd3fc]',
  },
  late: {
    label: 'Đi muộn · về sớm',
    Icon: ClockAlert,
    idle: 'border-[1.5px] border-[#fcd34d] bg-[#fffcf7] hover:border-[#f59e0b] hover:bg-[#fff6e6] dark:border-[rgba(251,191,36,.35)] dark:bg-[rgba(251,191,36,.06)] dark:hover:border-[rgba(251,191,36,.6)]',
    active: 'border-2 border-[#d97706] bg-[#fff6e6] ring-2 ring-[#d97706]/15 dark:border-[#fbbf24] dark:bg-[rgba(251,191,36,.14)] dark:ring-[#fbbf24]/25',
    iconBoxIdle: 'border-[1.5px] border-[#fbbf24] bg-[#fef3c7]/80 text-[#d97706] dark:border-[rgba(251,191,36,.45)] dark:bg-[rgba(251,191,36,.14)] dark:text-[#fbbf24]',
    iconBoxOn: 'border-[1.5px] border-[#d97706] bg-[#fde68a]/75 text-[#b45309] dark:border-[#fbbf24] dark:bg-[rgba(251,191,36,.22)] dark:text-[#fde68a]',
    bar: 'bg-[#f59e0b] dark:bg-[#fbbf24]',
    labelOn: 'text-[#b45309] dark:text-[#fbbf24]',
  },
};
const SLA_META = {
  on_time: { label: 'Trong hạn', cls: 'border-[#bbf7d0] bg-[#ecfdf5] text-[#0c7237] dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300' },
  due_soon: { label: 'Sắp quá hạn', cls: 'border-[#fde68a] bg-[#fffbeb] text-[#b45309] dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300' },
  overdue: { label: 'Quá hạn', cls: 'border-[#fecdd3] bg-[#fff1f2] text-[#be123c] dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300' },
};
const SLA_OPTS = [
  ['all', 'Tất cả thời hạn'],
  ['overdue', 'Quá hạn'],
  ['due_soon', 'Sắp quá hạn'],
  ['on_time', 'Trong hạn'],
  ['late_sub', 'Gửi muộn'],
];
const SLA_RANK = { overdue: 0, due_soon: 1, on_time: 2 };

const TAG = {
  leave: 'bg-[#faf5ff] text-[#9333ea] dark:bg-[rgba(192,132,252,.13)] dark:text-[#c084fc]',
  trip: 'bg-[#e0f2fe] text-[#0369a1] dark:bg-[rgba(56,189,248,.13)] dark:text-[#7dd3fc]',
  late: 'bg-[#fef3c7] text-[#b45309] dark:bg-[rgba(251,191,36,.13)] dark:text-[#fbbf24]',
};

// "Phép năm còn <b>6/12 ngày</b>" → các đoạn chữ thường / đậm
const Rich = ({ text }) => String(text || '').split(/(<b>.*?<\/b>)/).map((p, i) => (p.startsWith('<b>') ? <b key={i}>{p.slice(3, -4)}</b> : <Fragment key={i}>{p}</Fragment>));

const card = 'rounded-[20px] border-[1.5px] border-[#d7e2f0] bg-white shadow-[0_1px_2px_rgba(15,23,42,.04),0_14px_34px_-18px_rgba(15,42,80,.16)] dark:border-[#243454] dark:bg-[#0f1626] dark:shadow-[0_1px_2px_rgba(0,0,0,.35)]';
const ghostBtn = 'inline-flex h-[36px] cursor-pointer items-center gap-[6px] rounded-[10px] border border-[#e4ebf5] bg-white px-[12px] text-[length:12.5px] font-semibold text-[#334155] transition-colors hover:border-[#b7c6de] hover:bg-[#f4f7fc] dark:border-[#1b2740] dark:bg-[#0f1626] dark:text-[#cbd5e1] dark:hover:bg-[#131d33]';

function DeptSelect({ value, onChange, allLabel, options }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); window.removeEventListener('keydown', onKey); };
  }, [open]);
  const activeLabel = value === 'all' ? allLabel : (options.find((d) => d.id === value)?.name || allLabel);
  return (
    <div ref={ref} className="relative w-full sm:w-[205px]">
      <button type="button" aria-label="Phòng ban" aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen((o) => !o)}
        className={clsx(
          'flex h-[36px] w-full cursor-pointer items-center justify-between gap-[8px] rounded-[10px] border bg-white px-[12px] text-left text-[length:13px] font-semibold text-[#334155] outline-none transition-colors dark:bg-[#0f1626] dark:text-[#cbd5e1]',
          open ? 'border-[#0270ad] shadow-[0_0_0_3px_#e0f2fe] dark:border-[#38bdf8] dark:shadow-[0_0_0_3px_rgba(56,189,248,.18)]'
            : 'border-[#e4ebf5] hover:border-[#b7c6de] hover:bg-[#f4f7fc] dark:border-[#1b2740] dark:hover:bg-[#131d33]',
        )}>
        <span className="truncate">{activeLabel}</span>
        <ChevronDown size={15} className={clsx('shrink-0 text-[#64748b] transition-transform dark:text-[#7e90b4]', open && 'rotate-180 text-[#0270ad] dark:text-[#7dd3fc]')} aria-hidden />
      </button>
      {open && (
        <ul role="listbox" aria-label="Phòng ban"
          className="absolute left-0 right-0 top-[calc(100%+5px)] z-[30] m-0 max-h-[260px] list-none overflow-y-auto rounded-[12px] border border-[#e4ebf5] bg-white p-[4px] shadow-[0_14px_30px_-14px_rgba(15,23,42,.32)] dark:border-[#1b2740] dark:bg-[#0f1626]">
          {[{ id: 'all', name: allLabel }, ...options].map((opt) => {
            const selected = value === opt.id;
            return (
              <li key={opt.id} role="option" aria-selected={selected}>
                <button type="button" onClick={() => { onChange(opt.id); setOpen(false); }}
                  className={clsx('flex w-full cursor-pointer items-center justify-between gap-[8px] rounded-[8px] border-0 px-[10px] py-[7px] text-left text-[length:13px] transition-colors',
                    selected ? 'bg-[#e0f2fe] font-bold text-[#0369a1] dark:bg-[rgba(56,189,248,.16)] dark:text-[#7dd3fc]'
                      : 'bg-transparent font-medium text-[#334155] hover:bg-[#f4f7fc] dark:text-[#cbd5e1] dark:hover:bg-[#131d33]')}>
                  <span className="truncate">{opt.name}</span>
                  {selected && <Check size={14} className="shrink-0" aria-hidden />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

// Cột Người duyệt: chỉ trạng thái hiện tại + số đã duyệt, không thanh tiến độ (không ghi tên người duyệt; xem chi tiết đơn để thấy chuỗi duyệt).
const CHAIN_ST = {
  pending: ['Chờ duyệt', 'text-[#b45309] dark:text-[#fbbf24]'],
  approved: ['Đã duyệt', 'text-[#0c7237] dark:text-[#4ade80]'],
  rejected: ['Từ chối', 'text-[#be123c] dark:text-[#fb7185]'],
  cancelled: ['Đã hủy', 'text-[#64748b]'],
};
function Chain({ steps, status }) {
  if (!steps?.length) return '—';
  const done = steps.filter((x) => x.status === 'approved').length;
  const [label, cls] = CHAIN_ST[status] || CHAIN_ST.pending;
  return (
    <span className="grid min-w-[104px] max-w-[140px] gap-[2px] whitespace-normal">
      <span className={clsx('text-[length:13px] font-bold', cls)}>{label}</span>
      <span className="text-[length:12px] text-[#64748b] dark:text-[#7e90b4]">{done}/{steps.length} đã duyệt</span>
    </span>
  );
}

export default function HrmTodoPage() {
  const { hrmRole, hrmProfile } = useAuth();
  const qc = useQueryClient();
  const [sp, setSp] = useSearchParams();
  const SCOPE = hrmProfile?.scope?.deps || null;
  const inScope = (id) => !SCOPE || SCOPE.includes(id);

  const [dept, setDept] = useState(() => (DEPTS.some((d) => d.id === sp.get('pb') && inScope(d.id)) ? sp.get('pb') : 'all'));
  const [st, setSt] = useState(() => (TYPE_OPTS.some(([k]) => k === sp.get('tt')) ? sp.get('tt') : 'all'));
  const [slaFilter, setSlaFilter] = useState('all');
  const [qIn, setQIn] = useState(sp.get('q') || '');
  const [q, setQ] = useState(sp.get('q') || '');
  const [rng, setRng] = useState(() => (RNG.some(([k]) => k === sp.get('kt')) ? sp.get('kt') : 'day'));
  const [from, setFrom] = useState(sp.get('tu') || '2026-12-01');
  const [to, setTo] = useState(sp.get('den') || TODAY);
  const [pg, setPg] = useState({ sig: '', page: 1 });
  const [hidden, setHidden] = useState(() => new Set()); // đơn đã xử lý trong phiên
  const [detail, setDetail] = useState(null);
  const [apvOpen, setApvOpen] = useState(false);
  const [toast, setToast] = useState({ on: false, text: '' });
  const toastT = useRef();

  const reqQ = useApi('/smart-face/leave-requests', { awaiting: 'me', limit: 500 });
  const cfgQ = useApi('/smart-face/attendance/config', {}, { staleTime: 30_000 });
  const cfg = cfgQ.data?.settings || {};
  const canRemind = !!hrmProfile?.can?.remind;
  const all = useMemo(() => listOf(reqQ.data).map(toRow), [reqQ.data]);

  const say = (text) => { setToast({ on: true, text }); clearTimeout(toastT.current); toastT.current = setTimeout(() => setToast((t) => ({ ...t, on: false })), 2800); };
  useEffect(() => () => clearTimeout(toastT.current), []);

  // debounce ô tìm kiếm
  useEffect(() => { const t = setTimeout(() => setQ(qIn.trim()), 150); return () => clearTimeout(t); }, [qIn]);

  const R = rangeOf(rng, from, to);
  const inDept = (x) => (dept === 'all' ? inScope(x.dept) : x.dept === dept);
  const match = (...f) => !q || f.some((x) => norm(x).includes(norm(q)));
  // Đơn chờ duyệt: đơn quá hạn / sắp quá hạn luôn hiển thị ưu tiên trên cùng; không tự hủy/từ chối đơn quá hạn.
  const don = all
    .filter((r) => !hidden.has(r.id) && inDept(r) && match(r.name, r.code)
      && (r.slaStatus === 'overdue' || r.isLateSubmission || overlaps(r.startDate || fromDM(r.from), r.endDate || fromDM(r.to), rng === 'custom' ? R : [R[0], '9999-12-31'])))
    .sort((a, b) => (SLA_RANK[a.slaStatus] ?? 2) - (SLA_RANK[b.slaStatus] ?? 2) || (a.startDate || '').localeCompare(b.startDate || ''));
  const items = don.filter((r) => {
    if (st !== 'all' && r.type !== st) return false;
    if (slaFilter === 'late_sub') return r.isLateSubmission;
    if (slaFilter !== 'all' && r.slaStatus !== slaFilter) return false;
    return true;
  });
  const filtered = !!q || st !== 'all' || dept !== 'all' || slaFilter !== 'all';

  const sig = JSON.stringify([dept, st, slaFilter, q, R]);
  const setPage = (page) => setPg({ sig, page });
  let curPage = pg.sig === sig ? pg.page : 1;
  const pages = Math.max(1, Math.ceil(items.length / PER));
  curPage = Math.min(curPage, pages);
  const start = (curPage - 1) * PER;
  const view = items.slice(start, start + PER);
  const nums = [];
  for (let k = 1; k <= pages; k++) if (k === 1 || k === pages || Math.abs(k - curPage) <= 1) nums.push(k); else if (nums[nums.length - 1] !== '…') nums.push('…');

  // đồng bộ URL
  useEffect(() => {
    const p = new URLSearchParams();
    if (dept !== 'all') p.set('pb', dept);
    if (st !== 'all') p.set('tt', st);
    if (q) p.set('q', q);
    if (rng !== 'day') p.set('kt', rng);
    if (rng === 'custom') { p.set('tu', from); p.set('den', to); }
    setSp(p, { replace: true });
  }, [dept, st, q, rng, from, to, setSp]);

  const decide = async (r, ok, note = '') => {
    let j;
    try { j = await api.post(`/smart-face/leave-requests/${r.id}/${ok ? 'approve' : 'reject'}`, { note }); }
    catch (e) { throw new Error(e?.body?.message || e.message || 'Không thực hiện được'); }
    if (j?.success === false) throw new Error(j.message || 'Không thực hiện được');
    setHidden((h) => new Set(h).add(r.id));
    qc.invalidateQueries({ predicate: (x) => /leave-requests|attendance|notifications/.test(String(x.queryKey[0])) });
    if (j?.adjustments?.length) {
      return say(`${ok ? 'Đã duyệt' : 'Đã từ chối'} sau chốt công · tạo bản ghi điều chỉnh ${j.adjustments[0].id}`);
    }
    if (ok && j?.next_approver) return say(`Đã duyệt · còn chờ ${j.next_approver}`);
    say(`${ok ? 'Đã duyệt' : 'Đã từ chối'} đơn ${r.sub.toLowerCase()} của ${r.name}`);
  };
  const tryDecide = (r, ok) => decide(r, ok).catch((x) => say(x.message));

  const remind = async (r) => {
    try {
      const j = await api.post(`/smart-face/leave-requests/${r.id}/remind`, {});
      if (j?.success === false) throw new Error(j.message || 'Không gửi được nhắc nhở');
      qc.invalidateQueries({ predicate: (x) => /leave-requests|notifications/.test(String(x.queryKey[0])) });
      say(`Đã gửi nhắc duyệt tới ${j?.reminded_to?.join(', ') || 'Người duyệt & HR'}`);
    } catch (e) {
      say(e?.body?.message || e.message || 'Không gửi được nhắc nhở');
    }
  };

  const exportCsv = () => {
    const cols = [['Họ tên', (r) => r.name], ['Phòng ban', (r) => deptName(r.dept)], ['Loại đơn', (r) => r.sub], ['Từ ngày', (r) => r.from], ['Đến ngày', (r) => r.to || r.from],
      ['Thời lượng', (r) => (r.days && !r.time ? `${r.days} ngày` : r.time || '')], ['Lý do', (r) => r.why], ['Gửi lúc', (r) => r.sent]];
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const csv = `\ufeff${[cols.map((c) => esc(c[0])).join(','), ...items.map((x) => cols.map((c) => esc(c[1](x))).join(','))].join('\r\n')}`;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = `can-xu-ly_don_${R[0]}_${R[1]}.csv`; a.click(); URL.revokeObjectURL(a.href);
    say(`Đã xuất ${items.length} dòng ra file Excel`);
  };

  const deptOpts = DEPTS.filter((d) => inScope(d.id) && SCOPE?.length !== 1);
  const cur = detail && all.find((r) => r.id === detail);
  const hasFilter = !!qIn.trim() || dept !== 'all' || st !== 'all' || slaFilter !== 'all' || rng !== 'day';
  const resetFilters = () => { setQIn(''); setQ(''); setDept('all'); setSt('all'); setSlaFilter('all'); setRng('day'); };
  const closeDay = cfg.timesheet_close_day ?? 21;
  const closeTime = cfg.timesheet_close_time ?? '17:00';
  const leadDays = cfg.approval_deadline_days_before_close ?? 1;

  const th = 'sticky top-[0px] whitespace-nowrap !border-b !border-[#eef2f8] bg-[#f1f5f9] !px-[11px] !py-[11px] text-left !text-[length:11.5px] !font-bold uppercase !tracking-[.05em] !text-[#64748b] first:!pl-[16px] last:!pr-[16px] dark:!border-[#162138] dark:bg-[#0c1220] dark:!text-[#7e90b4]';
  const td = 'whitespace-nowrap border-b border-[#eef2f8] px-[11px] py-[10px] align-middle text-[#334155] first:pl-[16px] last:pr-[16px] group-last:border-b-0 group-hover:bg-[#f4f7fc] dark:border-[#162138] dark:text-[#cbd5e1] dark:group-hover:bg-[#131d33]';
  const sub = 'mt-[2px] block max-w-[215px] whitespace-normal text-[length:12px] text-[#64748b] dark:text-[#7e90b4]';
  const ib = 'inline-flex h-[32px] w-[32px] cursor-pointer items-center justify-center rounded-[9px] border border-transparent bg-transparent text-[#64748b] transition-colors';

  return (
    <div className="-m-[14px] !px-[24px] !pb-[28px] !pt-[20px] max-md:!px-[14px] min-h-[calc(100vh-64px)] bg-[#eef2f8] bg-[radial-gradient(900px_500px_at_100%_0%,rgba(56,189,248,.10),transparent_70%),radial-gradient(700px_500px_at_0%_100%,rgba(2,132,199,.05),transparent_70%)] text-[length:14px] leading-[20px] text-[#17233c] dark:bg-[#0a0f1a] dark:bg-none dark:text-[#e8eefb]">
      <div className="mx-auto flex max-w-[1440px] flex-col gap-[18px]">
        {/* Khối tổng quan đầu trang: tiêu đề + 4 ô chia mục gọn theo phong cách KPI HRM */}
        <section className={clsx(card, 'px-[18px] py-[14px] max-md:p-[14px]')}>
          <header className="flex flex-wrap items-center justify-between gap-[10px]">
            <div className="min-w-0">
              <div className="mb-[3px] flex items-center gap-[6px] text-[12px] font-medium text-[#64748b] dark:text-[#7e90b4]">
                <Link to="/dashboard" className="inline-flex items-center gap-[4px] font-semibold text-[#0270ad] no-underline hover:underline dark:text-[#7dd3fc]"><ArrowLeft size={13} />Tổng quan</Link>
                <span>/</span><span>Cần xử lý</span>
              </div>
              <div className="flex flex-wrap items-baseline gap-x-[10px] gap-y-[2px]">
                <h1 className="m-[0px] text-[21px] font-bold leading-[26px] tracking-[-.02em] text-[#0f172a] dark:text-[#f8fafc]">
                  Cần xử lý{dept !== 'all' && <span className="font-semibold text-[#64748b]"> · {deptName(dept)}</span>}
                </h1>
                <p className="m-[0px] text-[12.5px] font-medium text-[#64748b] dark:text-[#7e90b4]">
                  Thứ Bảy, 19/12/2026 · Chốt công ngày {closeDay} ({closeTime}) · Hạn duyệt trước {leadDays} ngày
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-[8px]">
              <button type="button" className={ghostBtn} onClick={exportCsv}><Download size={15} />Xuất Excel</button>
              <button type="button" className={ghostBtn} onClick={() => reqQ.refetch().then(() => say('Đã tải lại dữ liệu'))}>
                <RefreshCw size={15} className={reqQ.isFetching ? 'animate-spin' : ''} />Tải lại
              </button>
              {hrmRole === 'admin' && (
                <button type="button" onClick={() => setApvOpen(true)}
                  className="inline-flex h-[36px] cursor-pointer items-center gap-[7px] rounded-[10px] border-0 bg-[#0270ad] px-[13px] text-[length:12.5px] font-semibold text-white transition-colors hover:bg-[#0369a1]">
                  <UserCheck size={15} />Người duyệt mặc định
                </button>
              )}
            </div>
          </header>

          {/* 4 ô chia mục gọn: viền dày rõ nét, hộp icon có viền nổi bật, thanh tỷ lệ trực quan */}
          <div role="tablist" aria-label="Loại việc cần xử lý" className="mt-[14px] grid grid-cols-2 gap-[12px] lg:grid-cols-4">
            {TYPE_OPTS.map(([k]) => {
              const meta = CAT_META[k];
              const Icon = meta.Icon;
              const list = k === 'all' ? don : don.filter((r) => r.type === k);
              const n = list.length;
              const over = list.filter((r) => r.slaStatus === 'overdue').length;
              const soon = list.filter((r) => r.slaStatus === 'due_soon').length;
              const on = st === k;
              const pct = don.length ? Math.round((n / don.length) * 100) : 0;
              return (
                <button key={k} type="button" role="tab" aria-selected={on} onClick={() => setSt(k)}
                  className={clsx(
                    'flex min-w-0 cursor-pointer flex-col justify-between rounded-[14px] px-[14px] py-[12px] text-left transition-all duration-150',
                    on ? meta.active : meta.idle,
                  )}>
                  <div className="flex w-full items-start justify-between gap-[10px]">
                    <div className="min-w-0">
                      <span className={clsx('block truncate text-[12.5px] font-semibold leading-[17px]', on ? meta.labelOn : 'text-[#334155] dark:text-[#cbd5e1]')}>
                        {meta.label}
                      </span>
                      <div className="mt-[4px] flex items-baseline gap-[4px]">
                        <b className={clsx('text-[28px] font-extrabold leading-[32px] tracking-[-.03em] tabular-nums',
                          n ? 'text-[#0f172a] dark:text-[#f8fafc]' : 'text-[#94a3b8] dark:text-[#5d6f94]')}>
                          {n}
                        </b>
                        {k !== 'all' && don.length > 0 && (
                          <small className="text-[14px] font-semibold tabular-nums text-[#64748b] dark:text-[#7e90b4]">/{don.length}</small>
                        )}
                      </div>
                      <span className="mt-[3px] block truncate text-[11.5px] font-medium leading-[15px] text-[#64748b] dark:text-[#7e90b4]">
                        {over > 0 ? (
                          <>
                            <b className="font-semibold text-[#be123c] dark:text-[#fb7185]">{over} quá hạn</b>
                            {soon > 0 ? <> · <b className="font-semibold text-[#b45309] dark:text-[#fbbf24]">{soon} sắp hạn</b></> : n > over ? <> · {n - over} trong hạn</> : null}
                          </>
                        ) : soon > 0 ? (
                          <><b className="font-semibold text-[#b45309] dark:text-[#fbbf24]">{soon} sắp quá hạn</b>{n > soon ? <> · {n - soon} trong hạn</> : null}</>
                        ) : n === 0 ? 'Không có đơn' : k === 'all' ? 'Trong hạn duyệt' : `${pct}% tổng đơn`}
                      </span>
                    </div>
                    <span className={clsx('flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-[11px] transition-colors', on ? meta.iconBoxOn : meta.iconBoxIdle)}>
                      <Icon size={19} strokeWidth={2} aria-hidden />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Khung danh sách đơn + thanh lọc tích hợp 1 dòng */}
        <section className={clsx(card, 'flex min-w-[0px] flex-col p-[0px]')}>
          <div aria-label="Bộ lọc" className="flex flex-wrap items-center gap-[10px] border-b border-[#eef2f8] px-[18px] py-[12px] dark:border-[#162138]">
            <label className="relative flex w-full items-center sm:w-[240px] lg:w-[260px]">
              <span className="sr-only">Tìm kiếm nhân viên</span>
              <Search size={15} className="pointer-events-none absolute left-[11px] text-[#94a3b8]" />
              <input type="search" autoComplete="off" value={qIn} onChange={(e) => setQIn(e.target.value)} placeholder="Tìm mã, họ tên nhân viên…"
                className="h-[36px] w-full rounded-[10px] border border-[#e4ebf5] bg-white pl-[34px] pr-[30px] text-[length:13px] font-medium text-[#0f172a] outline-none placeholder:text-[#94a3b8] hover:border-[#b7c6de] focus:border-[#0270ad] focus:shadow-[0_0_0_3px_#e0f2fe] dark:border-[#1b2740] dark:bg-[#0f1626] dark:text-[#f8fafc]" />
              {qIn && (
                <button type="button" aria-label="Xóa tìm kiếm" onClick={() => { setQIn(''); setQ(''); }}
                  className="absolute right-[8px] flex h-[20px] w-[20px] cursor-pointer items-center justify-center rounded-full border-0 bg-transparent text-[#94a3b8] hover:bg-[#f1f5f9] hover:text-[#334155] dark:hover:bg-[#1b2740] dark:hover:text-white">
                  <X size={13} />
                </button>
              )}
            </label>

            <DeptSelect value={dept} onChange={setDept} allLabel={SCOPE ? `Tất cả · ${hrmProfile.scopeName}` : 'Tất cả phòng ban'} options={deptOpts} />

            <div role="group" aria-label="Lọc trạng thái thời hạn" className="inline-flex flex-wrap items-center gap-[4px]">
              {SLA_OPTS.map(([k, l]) => {
                const active = slaFilter === k;
                return (
                  <button key={k} type="button" onClick={() => setSlaFilter(k)}
                    className={clsx('h-[32px] cursor-pointer rounded-[9px] border px-[10px] text-[12px] font-semibold transition-colors',
                      active
                        ? 'border-[#0284c7] bg-[#e0f2fe] text-[#0369a1] dark:border-[#38bdf8] dark:bg-[rgba(56,189,248,.18)] dark:text-[#7dd3fc]'
                        : 'border-[#e4ebf5] bg-white text-[#4a5d80] hover:bg-[#f4f7fc] dark:border-[#1b2740] dark:bg-[#0f1626] dark:text-[#93a7cc]')}>
                    {l}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-[8px] lg:ml-auto">
              <div role="group" aria-label="Khung thời gian" className="inline-flex gap-[2px] rounded-[10px] border border-[#e4ebf5] bg-[#f4f7fc] p-[3px] dark:border-[#1b2740] dark:bg-[#131d33]">
                {RNG.map(([k, l]) => (
                  <button key={k} type="button" aria-pressed={rng === k} onClick={() => setRng(k)}
                    className={clsx('h-[28px] cursor-pointer rounded-[7px] border-0 px-[11px] text-[12.5px] font-semibold transition-colors',
                      rng === k ? 'bg-white text-[#0270ad] shadow-[0_1px_3px_rgba(15,23,42,.12)] dark:bg-[#0f1626] dark:text-[#7dd3fc]' : 'bg-transparent text-[#4a5d80] hover:text-[#0f172a] dark:text-[#93a7cc] dark:hover:text-white')}>{l}</button>
                ))}
              </div>
              {rng === 'custom' ? (
                <span className="inline-flex items-center gap-[6px] text-[#64748b]">
                  {[[from, setFrom, 'Từ ngày'], [to, setTo, 'Đến ngày']].map(([v, set, l], i) => (
                    <Fragment key={l}>
                      {i === 1 && <span>–</span>}
                      <input type="date" aria-label={l} value={v} onChange={(e) => e.target.value && set(e.target.value)}
                        className="h-[36px] rounded-[10px] border border-[#e4ebf5] bg-white px-[10px] text-[12.5px] font-medium text-[#0f172a] outline-none focus:border-[#0270ad] focus:shadow-[0_0_0_3px_#e0f2fe] dark:border-[#1b2740] dark:bg-[#0f1626] dark:text-[#f8fafc]" />
                    </Fragment>
                  ))}
                </span>
              ) : (
                <span className="inline-flex h-[32px] items-center gap-[6px] rounded-[8px] bg-[#f4f7fc] px-[10px] text-[12.5px] font-medium text-[#4a5d80] dark:bg-[#131d33] dark:text-[#93a7cc]">
                  <Calendar size={13} className="text-[#64748b] dark:text-[#7e90b4]" aria-hidden />{rangeLabel(R)}
                </span>
              )}
              {hasFilter && (
                <button type="button" onClick={resetFilters} title="Đặt lại bộ lọc"
                  className="inline-flex h-[32px] cursor-pointer items-center gap-[5px] rounded-[8px] border border-transparent bg-transparent px-[8px] text-[12px] font-semibold text-[#0270ad] transition-colors hover:bg-[#e0f2fe] dark:text-[#7dd3fc] dark:hover:bg-[rgba(56,189,248,.13)]">
                  <RotateCcw size={13} />Xóa lọc
                </button>
              )}
            </div>
          </div>

          <div className={clsx('overflow-x-auto', items.length === 0 && 'rounded-b-[18px]')}>
            <table className="w-full min-w-[960px] border-separate border-spacing-0 text-[13.5px]">
              <thead>
                <tr>
                  {['STT', 'Mã nhân viên', 'Họ và tên', 'Phòng ban', 'Loại đơn', 'Thời gian', 'Lý do', 'Phê duyệt & Hạn', 'Hành động'].map((h, j) => (
                    <th key={h} className={clsx(th, j === 0 && '!text-center', j === 8 && '!text-right')}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {view.length ? view.map((r, k) => {
                  const over = r.slaStatus === 'overdue';
                  const soon = r.slaStatus === 'due_soon';
                  const sm = SLA_META[r.slaStatus] || SLA_META.on_time;
                  return (
                    <tr key={r.id} title="Bấm để xem chi tiết đơn" className="group cursor-pointer"
                      onClick={(e) => { if (!e.target.closest('button,a')) setDetail(r.id); }}>
                      <td className={clsx(td, 'text-center', over ? 'shadow-[inset_3px_0_0_#e11d48]' : soon && 'shadow-[inset_3px_0_0_#f59e0b]')}>{start + k + 1}</td>
                      <td className={td}>{r.code || <span className="text-[#64748b]">—</span>}</td>
                      <td className={td}>
                        <div className="flex min-w-[0px] items-center gap-[10px]">
                          <span className="flex h-[32px] w-[32px] flex-none items-center justify-center rounded-full bg-[#f4f7fc] text-[#94a3b8] shadow-[inset_0_0_0_1px_#e4ebf5] dark:bg-[#131d33] dark:shadow-[inset_0_0_0_1px_#1b2740]"><User className="h-[55%] w-[55%]" strokeWidth={1.8} /></span>
                          <div className="min-w-[0px]"><span className="font-semibold text-[#0f172a] dark:text-[#f8fafc]">{r.name}</span><span className={sub}>Gửi {r.sent}</span></div>
                        </div>
                      </td>
                      <td className={td}>{deptName(r.dept)}</td>
                      <td className={td}>
                        <div className="flex flex-wrap items-center gap-[5px]">
                          <span className={clsx('inline-flex h-[22px] items-center gap-[6px] whitespace-nowrap rounded-full px-[9px] text-[11.5px] font-bold', TAG[r.type])}>
                            <i className="h-[6px] w-[6px] flex-none rounded-full bg-current" />{r.sub}
                          </span>
                          {r.isLateSubmission && (
                            <span title={r.raw?.late_reason || 'Đơn gửi sau ngày phát sinh'} className="inline-flex h-[20px] items-center rounded-full border border-[#fed7aa] bg-[#fff7ed] px-[7px] text-[10.5px] font-bold text-[#c2410c] dark:border-orange-500/35 dark:bg-orange-500/15 dark:text-orange-300">
                              Gửi muộn
                            </span>
                          )}
                        </div>
                      </td>
                      <td className={td}>
                        <span className="tabular-nums">{r.to && r.to !== r.from ? `${r.from} – ${r.to}` : r.from}</span>
                        {r.raw?.timesheet_period && r.raw.timesheet_period !== '2026-12' && (
                          <span className="ml-[5px] rounded bg-[#f1f5f9] px-[5px] py-[1px] text-[10.5px] font-semibold text-[#475569] dark:bg-[#1b2740] dark:text-[#93a7cc]">{r.raw.timesheet_period}</span>
                        )}
                        {r.days && !r.time ? <span className={sub}>{r.days} ngày</span> : null}
                        {r.time && <span className={sub}>{r.time}</span>}
                      </td>
                      <td className={td}>
                        <span title={r.why} className="block max-w-[205px] overflow-hidden text-ellipsis">{r.why}</span>
                        <span className={sub}><Rich text={r.meta} /></span>
                      </td>
                      <td className={td}>
                        <div className="flex flex-col gap-[4px]">
                          <Chain steps={r.approvals} status={r.raw?.status} />
                          <div className="flex flex-wrap items-center gap-[4px]">
                            <span title={r.raw?.approval_deadline_at ? `Hạn duyệt: ${r.raw.approval_deadline_at.slice(0, 16).replace('T', ' ')}` : ''}
                              className={clsx('inline-flex h-[20px] items-center rounded-full border px-[7px] text-[10.5px] font-bold', sm.cls)}>
                              {sm.label}
                            </span>
                            {r.raw?.period_locked && (
                              <span title="Kỳ công đã chốt · duyệt sẽ tạo bản ghi điều chỉnh công" className="inline-flex h-[20px] items-center rounded-full border border-[#bae6fd] bg-[#f0f9ff] px-[7px] text-[10.5px] font-bold text-[#0369a1]">
                                Sau chốt công
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className={clsx(td, 'text-right')}>
                        <span className="inline-flex justify-end gap-[4px]">
                          {canRemind && (over || soon) && (
                            <button type="button" title="Gửi nhắc duyệt tới Người duyệt và HR" aria-label={`Nhắc duyệt đơn của ${r.name}`} onClick={() => remind(r)}
                              className={clsx(ib, 'hover:bg-[#fef3c7] hover:text-[#b45309] dark:hover:bg-amber-500/15 dark:hover:text-amber-300')}><BellRing size={15} /></button>
                          )}
                          <button type="button" title="Duyệt" aria-label={`Duyệt đơn của ${r.name}`} onClick={() => tryDecide(r, true)}
                            className={clsx(ib, 'hover:bg-[#dcfce7] hover:text-[#0c7237] dark:hover:bg-[rgba(74,222,128,.13)] dark:hover:text-[#4ade80]')}><Check size={16} /></button>
                          <button type="button" title="Từ chối" aria-label={`Từ chối đơn của ${r.name}`} onClick={() => setDetail(r.id)}
                            className={clsx(ib, 'hover:bg-[#ffe4e6] hover:text-[#be123c] dark:hover:bg-[rgba(251,113,133,.13)] dark:hover:text-[#fb7185]')}><X size={16} /></button>
                        </span>
                      </td>
                    </tr>
                  );
                }) : (
                  <tr>
                    <td colSpan={9} className="px-[12px] py-[36px] text-center text-[length:13px] text-[#64748b]">
                      <Check className="mx-auto mb-[8px] box-content block h-[22px] w-[22px] rounded-full bg-[#dcfce7] p-[8px] text-[#0c7237]" />
                      {reqQ.isLoading ? 'Đang tải…' : filtered ? 'Không có kết quả phù hợp với bộ lọc' : 'Không còn đơn nào chờ duyệt'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {items.length > 0 && (
            <div className="flex items-center justify-between gap-[12px] border-t border-[#eef2f8] px-[18px] py-[11px] text-[length:13px] text-[#64748b] dark:border-[#162138] dark:text-[#7e90b4]">
              <span>Hiển thị <b className="tabular-nums">{start + 1}–{start + view.length}</b> / <b className="tabular-nums">{items.length}</b> dòng</span>
              <div className="flex gap-[4px]">
                {[['prev', curPage - 1, curPage === 1], ...nums.map((n) => [n, n, n === '…']), ['next', curPage + 1, curPage === pages]].map(([key, to, dis], i) => (
                  <button key={i} type="button" disabled={dis} aria-current={key === curPage ? 'page' : undefined}
                    aria-label={key === 'prev' ? 'Trang trước' : key === 'next' ? 'Trang sau' : undefined}
                    onClick={() => setPage(to)}
                    className={clsx('inline-flex h-[32px] min-w-[32px] cursor-pointer items-center justify-center rounded-[9px] border px-[8px] text-[length:13px] font-semibold disabled:cursor-default disabled:opacity-45',
                      key === curPage ? 'border-transparent bg-[#e0f2fe] text-[#0270ad] dark:bg-[rgba(56,189,248,.13)] dark:text-[#7dd3fc]'
                        : 'border-[#e4ebf5] bg-white text-[#4a5d80] enabled:hover:bg-[#f4f7fc] dark:border-[#1b2740] dark:bg-[#0f1626] dark:text-[#93a7cc]')}>
                    {key === 'prev' ? <ChevronLeft size={15} /> : key === 'next' ? <ChevronRight size={15} /> : key}
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>

      <RequestModal open={!!cur} req={cur?.raw} onClose={() => setDetail(null)}
        hint={cur?.approvals?.length > 1 ? `Cần ${cur.approvals.length} người đồng ý · ai duyệt trước cũng được` : ''}
        actions={cur ? [
          ...(canRemind ? [{ label: 'Nhắc duyệt + HR', kind: 'ghost', icon: <BellRing size={15} />, run: () => remind(cur) }] : []),
          { label: 'Từ chối', kind: 'no', note: true, icon: <X size={16} />, run: (note) => decide(cur, false, note) },
          { label: 'Duyệt', kind: 'ok', note: true, icon: <Check size={16} />, run: (note) => decide(cur, true, note) },
        ] : []} />
      {hrmRole === 'admin' && <ApproverConfigModal open={apvOpen} onClose={() => setApvOpen(false)} />}

      <div role="status" aria-live="polite"
        className={clsx('pointer-events-none fixed bottom-[24px] left-1/2 z-[300001] flex -translate-x-1/2 items-center gap-[8px] rounded-full bg-[#0f172a] px-[16px] py-[10px] text-[length:13px] font-semibold text-white shadow-[0_10px_15px_-3px_rgba(0,0,0,.1),0_4px_6px_-4px_rgba(0,0,0,.1)] transition-all duration-200',
          toast.on ? 'translate-y-[0px] opacity-100' : 'translate-y-[20px] opacity-0')}>
        <Check size={16} className="text-[#4ade80]" /><span>{toast.text}</span>
      </div>
    </div>
  );
}
