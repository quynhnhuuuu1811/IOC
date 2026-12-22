// /can-xu-ly — Cần xử lý: duyệt đơn nghỉ phép, công tác, đi muộn · về sớm (chuyển từ public-hrm/redesign/can-xu-ly.html,
// don-modal.js, apv-config.js sang React + Tailwind).
import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import clsx from 'clsx';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Search, Download, RefreshCw, Check, X, ChevronLeft, ChevronRight, User, UserCheck } from 'lucide-react';
import { api, useApi, listOf } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import RequestModal from './shared/RequestModal';
import ApproverConfigModal from './todo/ApproverConfigModal';
import { DEPTS, TODAY, TYPE_OPTS, deptName, fromDM, norm, overlaps, rangeLabel, rangeOf, toRow } from './todo/todoData';

const RNG = [['day', 'Ngày'], ['week', 'Tuần'], ['month', 'Tháng'], ['custom', 'Khoảng thời gian']];
const PER = 10;

// Tông màu của ô loại đơn (giống .t-blue / .t-purple / .t-amber của bản thiết kế)
const TONE = {
  all: { '--tc': '#0284c7', '--td': '#0369a1' },
  leave: { '--tc': '#8b5cf6', '--td': '#6d28d9' },
  trip: { '--tc': '#0284c7', '--td': '#0369a1' },
  late: { '--tc': '#d97706', '--td': '#b45309' },
};
const TAG = {
  leave: 'bg-[#faf5ff] text-[#9333ea] dark:bg-[rgba(192,132,252,.13)] dark:text-[#c084fc]',
  trip: 'bg-[#e0f2fe] text-[#0369a1] dark:bg-[rgba(56,189,248,.13)] dark:text-[#7dd3fc]',
  late: 'bg-[#fef3c7] text-[#b45309] dark:bg-[rgba(251,191,36,.13)] dark:text-[#fbbf24]',
};

// "Phép năm còn <b>6/12 ngày</b>" → các đoạn chữ thường / đậm
const Rich = ({ text }) => String(text || '').split(/(<b>.*?<\/b>)/).map((p, i) => (p.startsWith('<b>') ? <b key={i}>{p.slice(3, -4)}</b> : <Fragment key={i}>{p}</Fragment>));

const card = 'rounded-[20px] border border-[#e4ebf5] bg-white shadow-[0_1px_2px_rgba(15,23,42,.03),0_14px_34px_-18px_rgba(15,42,80,.16)] dark:border-[#1b2740] dark:bg-[#0f1626] dark:shadow-[0_1px_2px_rgba(0,0,0,.35)]';
const fl = 'text-[12.5px] font-semibold text-[#64748b] dark:text-[#7e90b4]';
const ghostBtn = 'inline-flex h-[38px] cursor-pointer items-center gap-[6px] rounded-[10px] border border-[#e4ebf5] bg-white px-[14px] text-[length:13px] font-semibold text-[#334155] transition-colors hover:border-[#b7c6de] hover:bg-[#f4f7fc] dark:border-[#1b2740] dark:bg-[#0f1626] dark:text-[#cbd5e1] dark:hover:bg-[#131d33]';
const selCls = "h-[40px] w-full cursor-pointer appearance-none rounded-[10px] border border-[#e4ebf5] bg-white bg-[url(\"data:image/svg+xml,%3Csvg_xmlns='http://www.w3.org/2000/svg'_width='14'_height='14'_fill='none'_stroke='%2364748b'_stroke-width='2'_stroke-linecap='round'_stroke-linejoin='round'_viewBox='0_0_24_24'%3E%3Cpath_d='m6_9_6_6_6-6'/%3E%3C/svg%3E\")] bg-[right_12px_center] bg-no-repeat pl-[14px] pr-[36px] text-[13.5px] font-semibold text-[#334155] outline-none hover:border-[#b7c6de] hover:bg-[#f4f7fc] focus:border-[#0270ad] focus:shadow-[0_0_0_3px_#e0f2fe] dark:border-[#1b2740] dark:bg-[#0f1626] dark:text-[#cbd5e1]";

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
    <span className="grid min-w-[170px] max-w-[240px] gap-[3px] whitespace-normal">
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
  const all = useMemo(() => listOf(reqQ.data).map(toRow), [reqQ.data]);

  const say = (text) => { setToast({ on: true, text }); clearTimeout(toastT.current); toastT.current = setTimeout(() => setToast((t) => ({ ...t, on: false })), 2400); };
  useEffect(() => () => clearTimeout(toastT.current), []);

  // debounce ô tìm kiếm
  useEffect(() => { const t = setTimeout(() => setQ(qIn.trim()), 150); return () => clearTimeout(t); }, [qIn]);

  const R = rangeOf(rng, from, to);
  const inDept = (x) => (dept === 'all' ? inScope(x.dept) : x.dept === dept);
  const match = (...f) => !q || f.some((x) => norm(x).includes(norm(q)));
  // Đơn chờ duyệt: tính cả đơn cho các ngày sắp tới (chỉ "Khoảng thời gian" mới giới hạn ngày kết thúc); đơn quá hạn luôn hiện và đứng đầu.
  const don = all
    .filter((r) => !hidden.has(r.id) && inDept(r) && match(r.name, r.code)
      && (r.raw?.overdue || overlaps(fromDM(r.from), fromDM(r.to), rng === 'custom' ? R : [R[0], '9999-12-31'])))
    .sort((a, b) => (b.raw?.overdue ? 1 : 0) - (a.raw?.overdue ? 1 : 0));
  const items = st === 'all' ? don : don.filter((r) => r.type === st);
  const filtered = !!q || st !== 'all' || dept !== 'all';

  const sig = JSON.stringify([dept, st, q, R]);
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
    qc.invalidateQueries({ predicate: (x) => String(x.queryKey[0]).includes('leave-requests') });
    if (ok && j?.next_approver) return say(`Đã duyệt · còn chờ ${j.next_approver}`);
    say(`${ok ? 'Đã duyệt' : 'Đã từ chối'} đơn ${r.sub.toLowerCase()} của ${r.name}`);
  };
  const tryDecide = (r, ok) => decide(r, ok).catch((x) => say(x.message));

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

  const th = 'sticky top-[0px] whitespace-nowrap !border-b !border-[#eef2f8] bg-[#f1f5f9] !px-[14px] !py-[13px] text-left !text-[length:12px] !font-bold uppercase !tracking-[.05em] !text-[#64748b] first:!pl-[22px] last:!pr-[22px] dark:!border-[#162138] dark:bg-[#0c1220] dark:!text-[#7e90b4]';
  const td = 'whitespace-nowrap border-b border-[#eef2f8] px-[14px] py-[12px] align-middle text-[#334155] first:pl-[22px] last:pr-[22px] group-last:border-b-0 group-hover:bg-[#f4f7fc] dark:border-[#162138] dark:text-[#cbd5e1] dark:group-hover:bg-[#131d33]';
  const sub = 'mt-[2px] block max-w-[280px] whitespace-normal text-[length:12px] text-[#64748b] dark:text-[#7e90b4]';
  const ib = 'inline-flex h-[32px] w-[32px] cursor-pointer items-center justify-center rounded-[9px] border border-transparent bg-transparent text-[#64748b]';

  return (
    <div className="-m-[14px] !px-[28px] !pb-[40px] !pt-[24px] max-md:!px-[14px] min-h-[calc(100vh-64px)] bg-[#eef2f8] bg-[radial-gradient(900px_500px_at_100%_0%,rgba(56,189,248,.10),transparent_70%),radial-gradient(700px_500px_at_0%_100%,rgba(2,132,199,.05),transparent_70%)] text-[length:14px] leading-[20px] text-[#17233c] dark:bg-[#0a0f1a] dark:bg-none dark:text-[#e8eefb]">
      <div className="mx-auto flex max-w-[1440px] flex-col gap-[22px]">
        {/* Đầu trang */}
        <header className="flex flex-wrap items-end justify-between gap-[16px] px-[2px] pt-[4px]">
          <div>
            <div className="mb-[8px] flex items-center gap-[6px] text-[length:13px] font-medium text-[#64748b] dark:text-[#7e90b4]">
              <Link to="/dashboard" className="inline-flex items-center gap-[4px] font-semibold text-[#0270ad] no-underline hover:underline dark:text-[#7dd3fc]"><ArrowLeft size={15} />Tổng quan</Link>
              <span>/</span><span>Cần xử lý</span>
            </div>
            <h1 className="m-[0px] text-[28px] font-extrabold leading-[36px] tracking-[-.03em] text-[#0f172a] dark:text-[#f8fafc]">
              Cần xử lý{dept !== 'all' && <span className="font-semibold text-[#64748b]"> · {deptName(dept)}</span>}
            </h1>
            <p className="m-[0px] mt-[4px] text-[13.5px] font-medium text-[#64748b] dark:text-[#7e90b4]">Thứ Bảy, 19/12/2026 · Xử lý trước khi chốt công tháng 12</p>
          </div>
          {hrmRole === 'admin' && (
            <button type="button" onClick={() => setApvOpen(true)}
              className="inline-flex h-[40px] cursor-pointer items-center gap-[8px] rounded-[10px] border border-[#e4ebf5] bg-white px-[14px] text-[length:13px] font-semibold text-[#334155] hover:border-[#0270ad] hover:text-[#075985] dark:border-[#1b2740] dark:bg-[#0f1626] dark:text-[#cbd5e1]">
              <UserCheck size={16} />Người duyệt mặc định
            </button>
          )}
        </header>

        {/* Bộ lọc */}
        <section aria-label="Bộ lọc" className={clsx(card, 'flex flex-col gap-[16px] p-[22px] max-md:p-[16px]')}>
          <div className="grid grid-cols-1 gap-[14px] sm:grid-cols-2">
            <label className="flex min-w-[0px] flex-col gap-[6px]"><span className={fl}>Tìm kiếm nhân viên</span>
              <span className="relative flex items-center">
                <Search size={16} className="pointer-events-none absolute left-[12px] text-[#94a3b8]" />
                <input type="search" autoComplete="off" value={qIn} onChange={(e) => setQIn(e.target.value)} placeholder="Tìm theo mã, họ tên nhân viên…"
                  className="h-[40px] w-full rounded-[10px] border border-[#e4ebf5] bg-white pl-[36px] pr-[12px] text-[13.5px] font-medium text-[#0f172a] outline-none placeholder:text-[#94a3b8] focus:border-[#0270ad] focus:shadow-[0_0_0_3px_#e0f2fe] dark:border-[#1b2740] dark:bg-[#0f1626] dark:text-[#f8fafc]" />
              </span>
            </label>
            <label className="flex min-w-[0px] flex-col gap-[6px]"><span className={fl}>Phòng ban</span>
              <select value={dept} onChange={(e) => setDept(e.target.value)} className={selCls}>
                <option value="all">{SCOPE ? `Tất cả · ${hrmProfile.scopeName}` : 'Tất cả phòng ban'}</option>
                {deptOpts.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </label>
          </div>
          <div className="flex flex-wrap items-end justify-between gap-[14px] border-t border-[#eef2f8] pt-[14px] dark:border-[#162138]">
            <div className="flex min-w-[0px] flex-col gap-[6px]"><span className={fl}>Khung thời gian</span>
              <div className="flex flex-wrap items-center gap-[12px]">
                <div role="group" aria-label="Khung thời gian" className="inline-flex gap-[2px] rounded-[10px] bg-[#f4f7fc] p-[3px] dark:bg-[#131d33]">
                  {RNG.map(([k, l]) => (
                    <button key={k} type="button" aria-pressed={rng === k} onClick={() => setRng(k)}
                      className={clsx('h-[34px] cursor-pointer rounded-[8px] border-0 px-[14px] text-[length:13px] font-semibold',
                        rng === k ? 'bg-white text-[#0270ad] shadow-[0_1px_3px_rgba(15,23,42,.12)] dark:bg-[#0f1626] dark:text-[#7dd3fc]' : 'bg-transparent text-[#4a5d80] hover:text-[#0f172a] dark:text-[#93a7cc] dark:hover:text-white')}>{l}</button>
                  ))}
                </div>
                {rng === 'custom' ? (
                  <span className="inline-flex items-center gap-[6px] text-[#64748b]">
                    {[[from, setFrom, 'Từ ngày'], [to, setTo, 'Đến ngày']].map(([v, set, l], i) => (
                      <Fragment key={l}>
                        {i === 1 && <span>–</span>}
                        <input type="date" aria-label={l} value={v} onChange={(e) => e.target.value && set(e.target.value)}
                          className="h-[36px] rounded-[10px] border border-[#e4ebf5] bg-white px-[10px] text-[length:13px] font-medium text-[#0f172a] outline-none focus:border-[#0270ad] focus:shadow-[0_0_0_3px_#e0f2fe] dark:border-[#1b2740] dark:bg-[#0f1626] dark:text-[#f8fafc]" />
                      </Fragment>
                    ))}
                  </span>
                ) : <span className="text-[length:13px] text-[#64748b] dark:text-[#7e90b4]">{rangeLabel(R)}</span>}
              </div>
            </div>
            <div className="flex gap-[8px] max-sm:w-full">
              <button type="button" className={clsx(ghostBtn, 'max-sm:flex-1 max-sm:justify-center')} onClick={exportCsv}><Download size={16} />Xuất Excel</button>
              <button type="button" className={clsx(ghostBtn, 'max-sm:flex-1 max-sm:justify-center')} onClick={() => reqQ.refetch().then(() => say('Đã tải lại dữ liệu'))}>
                <RefreshCw size={16} className={reqQ.isFetching ? 'animate-spin' : ''} />Tải lại
              </button>
            </div>
          </div>
        </section>

        {/* Danh sách đơn */}
        <section className={clsx(card, 'flex min-w-[0px] flex-col p-[0px]')}>
          <div role="tablist" aria-label="Loại việc cần xử lý" className="flex flex-wrap items-center gap-[8px] border-b border-[#e4ebf5] px-[16px] py-[12px] dark:border-[#1b2740]">
            {TYPE_OPTS.map(([k, l], i) => {
              const n = k === 'all' ? don.length : don.filter((r) => r.type === k).length;
              const on = st === k;
              return (
                <Fragment key={k}>
                  <button type="button" role="tab" aria-selected={on} onClick={() => setSt(k)} style={TONE[k]}
                    className={clsx('inline-flex h-[40px] cursor-pointer items-center gap-[8px] rounded-[10px] border px-[14px] text-[length:14px] font-semibold leading-none transition-[background,border-color,box-shadow]',
                      on ? 'border-[var(--tc)] bg-[color:color-mix(in_srgb,var(--tc)_13%,#fff)] text-[var(--td)] shadow-[0_0_0_3px_color-mix(in_srgb,var(--tc)_14%,transparent)] dark:bg-[color:color-mix(in_srgb,var(--tc)_20%,#0f1626)] dark:text-white'
                        : 'border-[color:color-mix(in_srgb,var(--tc)_22%,transparent)] bg-[color:color-mix(in_srgb,var(--tc)_5%,#fff)] text-[#4a5d80] hover:border-[color:color-mix(in_srgb,var(--tc)_45%,transparent)] hover:bg-[color:color-mix(in_srgb,var(--tc)_9%,#fff)] hover:text-[#0f172a] dark:bg-[color:color-mix(in_srgb,var(--tc)_6%,#0f1626)] dark:text-[#93a7cc]')}>
                    {k !== 'all' && <i className="h-[8px] w-[8px] flex-none rounded-full bg-[var(--tc)]" />}
                    {k === 'all' ? 'Tất cả đơn' : l}
                    <b className={clsx('text-[17px] font-extrabold tabular-nums', on ? 'text-[var(--td)] dark:text-white' : n ? 'text-[#0f172a] dark:text-[#f8fafc]' : 'text-[#94a3b8]')}>{n}</b>
                  </button>
                  {i === 0 && <span className="mx-[4px] h-[22px] w-px bg-[#e4ebf5] dark:bg-[#1b2740]" />}
                </Fragment>
              );
            })}
          </div>

          <div className="mt-[14px] overflow-x-auto border-t border-[#eef2f8] dark:border-[#162138]">
            <table className="w-full min-w-[1040px] border-separate border-spacing-0 text-[13.5px]">
              <thead>
                <tr>
                  {['STT', 'Mã nhân viên', 'Họ và tên', 'Phòng ban', 'Loại đơn', 'Thời gian', 'Lý do', 'Người duyệt', 'Hành động'].map((h, j) => (
                    <th key={h} className={clsx(th, j === 0 && '!text-center', j === 8 && '!text-right')}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {view.length ? view.map((r, k) => {
                  const over = r.raw?.overdue;
                  return (
                    <tr key={r.id} title="Bấm để xem chi tiết đơn" className="group cursor-pointer"
                      onClick={(e) => { if (!e.target.closest('button,a')) setDetail(r.id); }}>
                      <td className={clsx(td, 'text-center', over && 'shadow-[inset_3px_0_0_#e11d48]')}>{start + k + 1}</td>
                      <td className={td}>{r.code || <span className="text-[#64748b]">—</span>}</td>
                      <td className={td}>
                        <div className="flex min-w-[0px] items-center gap-[10px]">
                          <span className="flex h-[32px] w-[32px] flex-none items-center justify-center rounded-full bg-[#f4f7fc] text-[#94a3b8] shadow-[inset_0_0_0_1px_#e4ebf5] dark:bg-[#131d33] dark:shadow-[inset_0_0_0_1px_#1b2740]"><User className="h-[55%] w-[55%]" strokeWidth={1.8} /></span>
                          <div className="min-w-[0px]"><span className="font-semibold text-[#0f172a] dark:text-[#f8fafc]">{r.name}</span><span className={sub}>Gửi {r.sent}</span></div>
                        </div>
                      </td>
                      <td className={td}>{deptName(r.dept)}</td>
                      <td className={td}>
                        <span className={clsx('inline-flex h-[22px] items-center gap-[6px] whitespace-nowrap rounded-full px-[9px] text-[11.5px] font-bold', TAG[r.type])}>
                          <i className="h-[6px] w-[6px] flex-none rounded-full bg-current" />{r.sub}
                        </span>
                      </td>
                      <td className={td}>
                        <span className="tabular-nums">{r.to && r.to !== r.from ? `${r.from} – ${r.to}` : r.from}</span>
                        {over && <span title="Đã qua ngày xin mà chưa duyệt xong" className="ml-[6px] inline-flex h-[20px] items-center rounded-full border border-[#fecdd3] bg-[#fff1f2] px-[7px] align-[1px] text-[length:11px] font-bold text-[#be123c]">Quá hạn</span>}
                        {r.days && !r.time ? <span className={sub}>{r.days} ngày</span> : null}
                        {r.time && <span className={sub}>{r.time}</span>}
                      </td>
                      <td className={td}>
                        <span title={r.why} className="block max-w-[240px] overflow-hidden text-ellipsis">{r.why}</span>
                        <span className={sub}><Rich text={r.meta} /></span>
                      </td>
                      <td className={td}><Chain steps={r.approvals} status={r.raw?.status} /></td>
                      <td className={clsx(td, 'text-right')}>
                        <span className="inline-flex justify-end gap-[6px]">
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
            <div className="flex items-center justify-between gap-[12px] border-t border-[#eef2f8] px-[22px] pb-[16px] pt-[12px] text-[length:13px] text-[#64748b] dark:border-[#162138] dark:text-[#7e90b4]">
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
