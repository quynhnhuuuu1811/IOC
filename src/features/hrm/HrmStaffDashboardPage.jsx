// /tong-quan-ca-nhan (và /dashboard khi vai trò là CBNV) — Tổng quan cá nhân nhân viên.
// Đồng bộ layout .hd với HrmDashboardPage; tinh chỉnh font gọn, semi-bold trên hero & KPI.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import {
  Clock, CalendarCheck, CalendarDays, ClipboardList, ChartPie, ChevronRight,
  Plus, RefreshCw, BriefcaseBusiness, CalendarOff, ClockAlert, ScanFace, FileText,
  Check, CheckCircle2, History, X,
} from 'lucide-react';
import { api, useApi, listOf } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { Ring } from './dashboard/Ring';
import { HeroArt, IconGradients } from './dashboard/HeroArt';
import { TODAY, dmy, wd, hm, ST } from './personal/util';
import { DayModal, RequestModal, splitReason } from './personal/Dialogs';
import { CreateRequestDialog } from './personal/CreateRequestDialog';
import './dashboard/dashboard.css';
import './dashboard/staffDashboard.css';
import './personal/personal.css';

const MONTHS = [
  ['2026-12', 'Tháng 12'],
  ['2026-11', 'Tháng 11'],
  ['2026-10', 'Tháng 10'],
];

const ST_COLOR = {
  ontime: 'var(--cat-ontime)',
  late: 'var(--cat-late)',
  late_and_early: 'var(--cat-late)',
  early: 'var(--cat-early)',
  business_trip: 'var(--cat-trip)',
  leave: 'var(--cat-leave)',
  absent: 'var(--cat-absent)',
  holiday: '#6366f1',
  weekoff: '#94a3b8',
  off_hours: '#64748b',
};

const WD_SHORT = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
const dowOf = (s) => new Date(`${s}T00:00:00Z`).getUTCDay();
const toMins = (t) => {
  if (!t || t === '-' || t === '—') return null;
  const s = /\d{2}:\d{2}/.exec(t)?.[0];
  if (!s) return null;
  const [h, m] = s.split(':').map(Number);
  return h * 60 + m;
};
const fmtPct = (n, d) => (d ? `${((n / d) * 100).toFixed(1).replace('.', ',')}%` : '0%');

export default function HrmStaffDashboardPage() {
  const { user, hrmProfile, hrmRole } = useAuth();
  const qc = useQueryClient();

  const [month, setMonth] = useState('2026-12');
  const [focusDay, setFocusDay] = useState(TODAY);
  const [recordMode, setRecordMode] = useState('days'); // 'days' | 'punches'
  const [tableFilter, setTableFilter] = useState('all');
  const [punchFilter, setPunchFilter] = useState('all');
  const [hoverG, setHoverG] = useState(null);
  const [dayModal, setDayModal] = useState(null);
  const [reqModal, setReqModal] = useState(null);
  const [createType, setCreateType] = useState(null);
  const [toast, setToast] = useState({ on: false, msg: '' });

  const tipRef = useRef(null);
  const toastT = useRef(0);
  useEffect(() => () => clearTimeout(toastT.current), []);

  const showToast = (msg) => {
    setToast({ on: true, msg });
    clearTimeout(toastT.current);
    toastT.current = setTimeout(() => setToast((t) => ({ ...t, on: false })), 2600);
  };

  const isPersonalAccount = !!hrmProfile?.me;
  const attQ = useApi('/smart-face/attendance', {
    ...(isPersonalAccount ? { mine: 1 } : {}),
    view: 'month',
    date_str: `${month}-01`,
  });
  const reqQ = useApi('/smart-face/leave-requests', {
    ...(isPersonalAccount ? { mine: 1 } : {}),
    limit: 500,
  });
  const weeklyQ = useApi('/smart-face/weekly-reports', { week: '2026-W52' });
  const weeklySt = weeklyQ.data?.my_report?.status || 'empty';
  const weeklyLabel = weeklySt === 'submitted' ? 'Đã gửi' : weeklySt === 'draft' ? 'Bản nháp' : 'Chưa viết';

  const myRows = useMemo(() => {
    const raw = listOf(attQ.data);
    if (isPersonalAccount) return [...raw].sort((a, b) => b.rec_date.localeCompare(a.rec_date));
    const firstCode = raw[0]?.user_code;
    return raw.filter((r) => r.user_code === firstCode).sort((a, b) => b.rec_date.localeCompare(a.rec_date));
  }, [attQ.data, isPersonalAccount]);

  const myReqs = useMemo(() => {
    const raw = listOf(reqQ.data);
    if (isPersonalAccount) return raw;
    const code = myRows[0]?.user_code;
    return code ? raw.filter((r) => r.user_code === code) : raw.slice(0, 8);
  }, [reqQ.data, isPersonalAccount, myRows]);

  const displayName = user?.full_name || myRows[0]?.user_name || hrmProfile?.user || 'Nhân viên';
  const displayDept = user?.department_name || myRows[0]?.dep_name || hrmProfile?.scopeName || 'Phòng ban';
  const empCode = user?.employee_code || myRows[0]?.user_code || '';

  const todayRec = useMemo(
    () => myRows.find((r) => r.rec_date === focusDay) || myRows.find((r) => r.rec_date === TODAY) || myRows[0] || null,
    [myRows, focusDay],
  );

  const workRows = useMemo(() => myRows.filter((r) => r.status !== 'weekoff' && r.status !== 'holiday'), [myRows]);

  const summary = useMemo(() => {
    let ontime = 0, late = 0, early = 0, trip = 0, leave = 0, absent = 0, workDays = 0, totalMins = 0, otMins = 0;
    for (const r of workRows) {
      if (r.status === 'ontime') ontime++;
      else if (r.status === 'late' || r.status === 'late_and_early') late++;
      else if (r.status === 'early') early++;
      else if (r.status === 'business_trip') trip++;
      else if (r.status === 'leave') leave++;
      else if (r.status === 'absent') absent++;
      if (r.check_in && r.check_in !== '-') {
        workDays++;
        const a = toMins(hm(r.check_in));
        const b = toMins(hm(r.check_out));
        if (a != null && b != null && b > a) {
          totalMins += Math.max(0, b - a - 60);
          otMins += Math.max(0, b - (17 * 60 + 30));
        } else if (a != null) {
          totalMins += Math.max(0, (16 * 60 + 5) - a - 60);
        }
      }
    }
    const present = ontime + late + early;
    const away = trip + leave + absent;
    return {
      total: workRows.length,
      present,
      away,
      ontime,
      late,
      early,
      trip,
      leave,
      absent,
      workDays,
      totalHours: Math.round((totalMins / 60) * 10) / 10,
      otHours: Math.round((otMins / 60) * 10) / 10,
    };
  }, [workRows]);

  const leaveStats = useMemo(() => {
    const quota = 12;
    const used = myReqs.filter((r) => r.request_type === 'leave' && r.status === 'approved').reduce((s, r) => s + (Number(r.days_count) || 0), 0);
    const pending = myReqs.filter((r) => r.request_type === 'leave' && r.status === 'pending').reduce((s, r) => s + (Number(r.days_count) || 0), 0);
    return { quota, used, pending, remaining: Math.max(0, quota - used - pending) };
  }, [myReqs]);

  const pendingReqs = useMemo(() => myReqs.filter((r) => r.status === 'pending'), [myReqs]);

  const recent14 = useMemo(() => workRows.slice(0, 14), [workRows]);
  const filteredRecent = useMemo(() => recent14.filter((r) => {
    if (tableFilter === 'ontime') return r.status === 'ontime';
    if (tableFilter === 'late') return r.status === 'late' || r.status === 'late_and_early' || r.status === 'early';
    if (tableFilter === 'away') return r.status === 'absent' || r.status === 'leave' || r.status === 'business_trip';
    return true;
  }), [recent14, tableFilter]);

  const recentPunches = useMemo(() => {
    const out = [];
    for (const r of myRows) {
      for (const p of (r.punches || [])) {
        out.push({ ...p, rec_date: r.rec_date, status: r.status, rec: r });
      }
    }
    return out.sort((a, b) => (b.time || '').localeCompare(a.time || ''));
  }, [myRows]);

  const filteredPunches = useMemo(() => {
    const base = punchFilter === 'all' ? recentPunches
      : punchFilter === 'IN' || punchFilter === 'OUT' ? recentPunches.filter((p) => p.direction === punchFilter)
      : recentPunches.filter((p) => p.source === punchFilter);
    return base.slice(0, 24);
  }, [recentPunches, punchFilter]);

  const groups = useMemo(() => [
    { k: 'ontime', label: 'Đúng giờ', c: 'var(--cat-ontime)', n: summary.ontime, sub: 'Vào và ra đúng ca' },
    { k: 'late', label: 'Đi muộn', c: 'var(--cat-late)', n: summary.late, sub: 'Chấm vào sau giờ quy định' },
    { k: 'early', label: 'Về sớm', c: 'var(--cat-early)', n: summary.early, sub: 'Chấm ra trước giờ tan ca' },
    { k: 'trip', label: 'Công tác', c: 'var(--cat-trip)', n: summary.trip, sub: 'Tính đủ công theo đơn duyệt' },
    { k: 'leave', label: 'Nghỉ phép', c: 'var(--cat-leave)', n: summary.leave, sub: 'Nghỉ có đơn được duyệt' },
    { k: 'absent', label: 'Vắng mặt', c: 'var(--cat-absent)', n: summary.absent, sub: 'Chưa có chấm công / đơn' },
  ], [summary]);

  const hg = groups.find((g) => g.k === hoverG);
  const ringCenter = hg
    ? { label: hg.label, c: hg.c, v: fmtPct(hg.n, summary.total), sub: `${hg.n}/${summary.total} ngày` }
    : { label: 'Có mặt', v: fmtPct(summary.present, summary.total), sub: `${summary.present}/${summary.total} ngày` };

  const todayMeta = useMemo(() => {
    if (!todayRec) return { tone: 'rose', label: 'Chưa có dữ liệu', sub: 'Ca 08:00–17:00', bar: 0, barColor: 'var(--cat-absent)' };
    const st = todayRec.status === 'late_and_early' ? 'late' : todayRec.status;
    const cin = /\d/.test(hm(todayRec.check_in)) ? hm(todayRec.check_in) : '—';
    const cout = /\d/.test(hm(todayRec.check_out)) ? hm(todayRec.check_out) : '—';
    const tone = st === 'ontime' ? 'green' : st === 'late' || st === 'early' ? 'amber' : st === 'business_trip' || st === 'leave' ? 'blue' : 'rose';
    const inM = toMins(cin);
    const outM = toMins(cout) ?? (inM != null ? 16 * 60 + 5 : null);
    const bar = inM != null && outM != null ? Math.min(100, Math.round((Math.max(0, outM - inM - 60) / (8 * 60)) * 100)) : st === 'business_trip' || st === 'leave' ? 100 : 0;
    return {
      tone,
      label: ST[st] || st,
      sub: `Vào ${cin} · Ra ${cout} · Ca ${todayRec.shift_start || '08:00'}–${todayRec.shift_end || '17:00'}`,
      bar,
      barColor: ST_COLOR[st] || 'var(--cat-work)',
      cin,
    };
  }, [todayRec]);

  const reqsOn = (d) => myReqs.filter((q) => q.status !== 'cancelled' && q.start_date <= d && d <= q.end_date);
  const invalidateReqs = () => qc.invalidateQueries({ predicate: (q) => /leave-requests|attendance/.test(String(q.queryKey[0])) });

  const cancelReq = async (r) => {
    await api.post(`/smart-face/leave-requests/${r.id}/cancel`, {});
    invalidateReqs();
    showToast('Đã hủy đơn của bạn.');
  };

  const onMouseMove = (e) => {
    const tip = tipRef.current;
    const t = e.target.closest?.('[data-tip]');
    if (tip) {
      if (t) {
        tip.innerHTML = t.getAttribute('data-tip');
        tip.style.opacity = 1;
        const w = tip.offsetWidth, h = tip.offsetHeight;
        let x = e.clientX + 14, y = e.clientY - h - 12;
        if (x + w > window.innerWidth - 8) x = e.clientX - w - 14;
        if (y < 70) y = e.clientY + 16;
        tip.style.left = `${x}px`; tip.style.top = `${y}px`;
      } else tip.style.opacity = 0;
    }
    const g = e.target.closest?.('[data-g]')?.dataset.g || null;
    if (g !== hoverG) setHoverG(g);
  };

  const monthNum = Number(month.split('-')[1]);
  const canWeeklyReport = true;

  const li = (g) => (
    <li key={g.k} data-g={g.k} data-tip={`<b>${g.label}</b><br>${g.n} ngày · ${fmtPct(g.n, summary.total)}`}
      className={hoverG && hoverG !== g.k ? 'dim' : hoverG === g.k ? 'on' : undefined}>
      <i style={{ background: g.c }} />
      <span className="nm" title={g.sub}>{g.label}</span>
      <b className="tnum">{g.n}<em>ngày</em></b>
      <span className="pc tnum">{fmtPct(g.n, summary.total)}</span>
    </li>
  );

  return (
    <div className="-m-4 max-md:-m-2">
      <div className="hd hd-staff" onMouseMove={onMouseMove} onMouseLeave={() => { if (tipRef.current) tipRef.current.style.opacity = 0; setHoverG(null); }}>
        <IconGradients />
        <div className="wrap">
          {/* HERO CARD — chữ gọn & semi-bold */}
          <section className="hero" aria-labelledby="staffPgTitle">
            <div className="hero-top">
              <div className="hero-txt">
                <div className="ph-eye">
                  <span className="live">
                    <i style={{ background: todayMeta.tone === 'rose' ? '#e11d48' : undefined }} />
                    {todayMeta.cin && todayMeta.cin !== '—' ? `Đã chấm công lúc ${todayMeta.cin}` : todayMeta.label}
                  </span>
                  <span>{wd(focusDay)}, {dmy(focusDay)} · cập nhật 16:05</span>
                  {empCode && <span>· {empCode}</span>}
                </div>
                <p className="hello">Chào buổi chiều, {displayName}</p>
                <h1 id="staffPgTitle">Tổng quan cá nhân<span> · {displayDept}</span></h1>
                <div className="ph-r">
                  <div className="seg" role="group" aria-label="Chọn tháng">
                    {MONTHS.map(([ym, label]) => (
                      <button key={ym} type="button" aria-pressed={month === ym} onClick={() => setMonth(ym)}>{label}</button>
                    ))}
                  </div>
                  <input type="date" className="hd-date" aria-label="Chọn ngày xem nhanh" value={focusDay}
                    onChange={(e) => {
                      if (!e.target.value) return;
                      setFocusDay(e.target.value);
                      const ym = e.target.value.slice(0, 7);
                      if (MONTHS.some(([m]) => m === ym)) setMonth(ym);
                    }} />
                  <button type="button" className="btn" onClick={() => setCreateType('leave')}>
                    <Plus className="i" aria-hidden="true" />Tạo đơn nghỉ phép
                  </button>
                  <button type="button" className="btn-ghost" onClick={() => setCreateType('business_trip')}>
                    <Plus className="i" aria-hidden="true" />Tạo đơn công tác
                  </button>
                  <button type="button" className="btn-ghost icon-only" title="Làm mới dữ liệu" aria-label="Làm mới"
                    onClick={() => { attQ.refetch(); reqQ.refetch(); showToast('Đã làm mới tổng quan cá nhân.'); }}>
                    <RefreshCw className={`i ${attQ.isFetching ? 'animate-spin' : ''}`} aria-hidden="true" />
                  </button>
                </div>
              </div>
              <HeroArt />
            </div>

            {/* 4 KPI CARDS */}
            <div className="kpis" role="group" aria-label="Chỉ số cá nhân">
              <a href="#recent-14" onClick={(e) => { e.preventDefault(); if (todayRec) setDayModal({ rec: todayRec, reqs: reqsOn(todayRec.rec_date) }); }}
                className={`kpi t-${todayMeta.tone}`} title="Xem chi tiết công hôm nay">
                <div className="kpi-h">
                  <span className="kpi-l">Hôm nay ({dmy(focusDay).slice(0, 5)})</span>
                  <span className="kpi-ic gi"><Clock className="i" aria-hidden="true" /></span>
                </div>
                <div className="kpi-v"><b>{todayMeta.label}</b></div>
                <div className="kpi-s">{todayMeta.sub}</div>
                <div className="pbar"><i style={{ width: `${todayMeta.bar}%`, background: todayMeta.barColor }} /></div>
              </a>

              <Link to="/cong-cua-toi" className="kpi t-blue" title="Mở bảng công chi tiết của tôi">
                <div className="kpi-h">
                  <span className="kpi-l">Công tháng {monthNum}</span>
                  <span className="kpi-ic gi"><CalendarCheck className="i" aria-hidden="true" /></span>
                </div>
                <div className="kpi-v">
                  <b className="tnum">{summary.workDays}</b>
                  <small className="tnum">/{summary.total} công · {summary.totalHours}h</small>
                </div>
                <div className="kpi-s"><b>{summary.ontime}</b> đúng giờ · <b>{summary.late}</b> muộn · <b>{summary.otHours}h</b> OT</div>
                <div className="pbar"><i style={{ width: `${summary.total ? (summary.workDays / summary.total) * 100 : 0}%`, background: 'var(--cat-work)' }} /></div>
              </Link>

              <Link to="/don-nghi-phep" className="kpi t-green" title="Xem đơn và quỹ phép năm">
                <div className="kpi-h">
                  <span className="kpi-l">Phép năm 2026</span>
                  <span className="kpi-ic gi"><CalendarDays className="i" aria-hidden="true" /></span>
                </div>
                <div className="kpi-v">
                  <b className="tnum">{leaveStats.remaining}</b>
                  <small className="tnum">/{leaveStats.quota} ngày</small>
                </div>
                <div className="kpi-s">Đã dùng <b>{leaveStats.used}</b> ngày · Chờ duyệt <b>{leaveStats.pending}</b> ngày</div>
                <div className="pbar"><i style={{ width: `${(leaveStats.remaining / leaveStats.quota) * 100}%`, background: 'var(--cat-ontime)' }} /></div>
              </Link>

              <Link to="/don-nghi-phep" className="kpi t-amber" title="Theo dõi đơn chờ duyệt & báo cáo">
                <div className="kpi-h">
                  <span className="kpi-l">Đơn & Báo cáo</span>
                  <span className="kpi-ic gi"><ClipboardList className="i" aria-hidden="true" /></span>
                </div>
                <div className="kpi-v">
                  <b className="tnum">{pendingReqs.length}</b>
                  <small>đơn chờ</small>
                </div>
                <div className="kpi-s">Khuôn mặt: <b>Đã đăng ký</b> · BC tuần: <b>{weeklyLabel}</b></div>
                <div className="pbar"><i style={{ width: pendingReqs.length ? '65%' : '100%', background: 'var(--cat-late)' }} /></div>
              </Link>
            </div>
          </section>

          {/* HÀNG 2 BENTO (7:5): Tổng hợp trong tháng (Ring) | Đơn đang chờ */}
          <div className="bento">
            <section className="card c-7">
              <div className="ch">
                <div className="ch-t">
                  <span className="h-ic"><ChartPie className="i" aria-hidden="true" /></span>
                  <div>
                    <h3>Tổng hợp trong tháng {monthNum}</h3>
                    <p>{summary.total} ngày làm việc · {summary.present} có mặt · {summary.away} nghỉ/vắng</p>
                  </div>
                </div>
                <Link to="/cong-cua-toi" className="lnk">Bảng công tháng<ChevronRight className="i" aria-hidden="true" /></Link>
              </div>

              <div className="lv">
                <Ring groups={groups} tot={Math.max(1, summary.total)} hover={hoverG} center={ringCenter}
                  ariaLabel={`Cơ cấu công tháng ${monthNum}`} />
                <div className="lv-r">
                  <div className="lv-h first"><span>Có mặt</span><b className="tnum">{summary.present} ngày · {fmtPct(summary.present, summary.total)}</b></div>
                  <ul className="lv-list">{groups.slice(0, 3).map(li)}</ul>
                  <div className="lv-h"><span>Không có mặt</span><b className="tnum">{summary.away} ngày · {fmtPct(summary.away, summary.total)}</b></div>
                  <ul className="lv-list">{groups.slice(3).map(li)}</ul>
                </div>
              </div>
            </section>

            <section className="card c-5">
              <div className="ch">
                <div className="ch-t">
                  <span className="h-ic"><ClipboardList className="i" aria-hidden="true" /></span>
                  <div>
                    <h3>Đơn đang chờ {pendingReqs.length > 0 && <span className="cnt-pill tnum">{pendingReqs.length}</span>}</h3>
                    <p>Các đơn bạn đã gửi và đang chờ phê duyệt</p>
                  </div>
                </div>
                <button type="button" className="lnk" style={{ border: 0, cursor: 'pointer' }} onClick={() => setCreateType('leave')}>
                  Tạo đơn<ChevronRight className="i" aria-hidden="true" />
                </button>
              </div>

              {pendingReqs.length > 0 ? (
                <div className="todo">
                  {pendingReqs.slice(0, 5).map((r) => {
                    const { kind, why } = splitReason(r);
                    const isTrip = r.request_type === 'business_trip';
                    const isLate = r.request_type === 'late' || r.request_type === 'early';
                    const Icon = isTrip ? BriefcaseBusiness : isLate ? ClockAlert : CalendarOff;
                    const tone = isTrip ? 'tone-blue' : isLate ? 'tone-amber' : 'tone-purple';
                    const steps = r.approvals || [];
                    const done = steps.filter((s) => s.status === 'approved').length;
                    return (
                      <button key={r.id} type="button" className="todo-i" style={{ width: '100%', background: 'transparent', textAlign: 'left', cursor: 'pointer' }}
                        onClick={() => setReqModal(r)}>
                        <span className={`todo-ic ${tone}`}><Icon className="i" aria-hidden="true" /></span>
                        <span className="todo-t">
                          <span className="todo-l">{kind} · {dmy(r.start_date).slice(0, 5)}{r.end_date !== r.start_date ? `–${dmy(r.end_date).slice(0, 5)}` : ''}</span>
                          <span className="todo-s">{why || 'Đang chờ phê duyệt'}</span>
                        </span>
                        <span className="todo-n tnum">{done}/{steps.length || 1}</span>
                        <ChevronRight className="i chev" aria-hidden="true" />
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="staff-empty">
                  <CheckCircle2 className="i" aria-hidden="true" />
                  <div style={{ fontWeight: 600, color: 'var(--ink-strong)', marginBottom: 3 }}>Không có đơn đang chờ duyệt</div>
                  <div>Mọi đơn từ của bạn đều đã được xử lý xong.</div>
                  <div className="quick-grid">
                    <button type="button" className="quick-btn primary" onClick={() => setCreateType('leave')}>
                      <Plus className="i" aria-hidden="true" />Tạo đơn nghỉ phép
                    </button>
                    <button type="button" className="quick-btn" onClick={() => setCreateType('business_trip')}>
                      <Plus className="i" aria-hidden="true" />Tạo đơn công tác
                    </button>
                  </div>
                </div>
              )}

              <div className="ready-list">
                <div className="ready-item">
                  <span className="todo-ic tone-green" style={{ width: 32, height: 32 }}><ScanFace className="i" aria-hidden="true" /></span>
                  <div style={{ minWidth: 0 }}>
                    <b>Khuôn mặt FaceID</b>
                    <small style={{ color: 'var(--on-green)' }}>Đã đăng ký</small>
                  </div>
                </div>
                {canWeeklyReport ? (
                  <Link to="/bao-cao-tuan" className="ready-item" title="Mở Báo cáo tuần">
                    <span className={`todo-ic ${weeklySt === 'submitted' ? 'tone-green' : 'tone-amber'}`} style={{ width: 32, height: 32 }}><FileText className="i" aria-hidden="true" /></span>
                    <div style={{ minWidth: 0 }}>
                      <b>Báo cáo tuần W52</b>
                      <small style={{ color: weeklySt === 'submitted' ? 'var(--on-green)' : 'var(--on-amber)' }}>
                        {weeklySt === 'submitted' ? 'Đã gửi Trưởng phòng' : `${weeklyLabel} · Mở ngay`}
                      </small>
                    </div>
                  </Link>
                ) : (
                  <Link to="/cong-cua-toi" className="ready-item" title="Mở Công của tôi">
                    <span className="todo-ic tone-blue" style={{ width: 32, height: 32 }}><History className="i" aria-hidden="true" /></span>
                    <div style={{ minWidth: 0 }}>
                      <b>Lịch công tháng</b>
                      <small style={{ color: 'var(--on-blue)' }}>Xem lịch biểu</small>
                    </div>
                  </Link>
                )}
              </div>
            </section>
          </div>

          {/* HÀNG 3: 14 NGÀY GẦN NHẤT & LƯỢT ĐIỂM DANH CÁ NHÂN */}
          <section className="card" id="recent-14">
            <div className="ch">
              <div className="ch-t">
                <span className="h-ic">{recordMode === 'days' ? <CalendarCheck className="i" aria-hidden="true" /> : <ScanFace className="i" aria-hidden="true" />}</span>
                <div>
                  <h3>{recordMode === 'days' ? '14 ngày gần nhất' : 'Lượt điểm danh gần đây'}</h3>
                  <p>{recordMode === 'days'
                    ? 'Lịch sử chấm công 14 ngày làm việc gần nhất · bấm vào dòng để xem chi tiết lượt điểm danh'
                    : `Chi tiết các lượt nhận diện khuôn mặt / FaceID tháng ${monthNum} (${recentPunches.length} lượt)`}</p>
                </div>
              </div>
              <div className="ch-r" style={{ flexWrap: 'wrap' }}>
                <div className="p-pills" role="tablist" aria-label="Chế độ xem lịch sử điểm danh">
                  <button type="button" role="tab" className="p-pill" aria-pressed={recordMode === 'days'} onClick={() => setRecordMode('days')}>
                    14 ngày ({recent14.length})
                  </button>
                  <button type="button" role="tab" className="p-pill" aria-pressed={recordMode === 'punches'} onClick={() => setRecordMode('punches')}>
                    Lượt điểm danh ({recentPunches.length})
                  </button>
                </div>
                {recordMode === 'days' ? (
                  <div className="p-pills" role="group" aria-label="Lọc nhanh 14 ngày">
                    {[
                      ['all', 'Tất cả'],
                      ['ontime', 'Đúng giờ'],
                      ['late', 'Muộn / Sớm'],
                      ['away', 'Nghỉ / Vắng'],
                    ].map(([k, l]) => (
                      <button key={k} type="button" className="p-pill" aria-pressed={tableFilter === k} onClick={() => setTableFilter(k)}>{l}</button>
                    ))}
                  </div>
                ) : (
                  <div className="p-pills" role="group" aria-label="Lọc lượt điểm danh">
                    {[
                      ['all', 'Tất cả'],
                      ['IN', 'Chấm vào'],
                      ['OUT', 'Chấm ra'],
                      ['faceid', 'FaceID'],
                      ['camera', 'Camera AI'],
                    ].map(([k, l]) => (
                      <button key={k} type="button" className="p-pill" aria-pressed={punchFilter === k} onClick={() => setPunchFilter(k)}>{l}</button>
                    ))}
                  </div>
                )}
                <Link to="/cong-cua-toi" className="lnk">Bảng công tháng<ChevronRight className="i" aria-hidden="true" /></Link>
              </div>
            </div>

            <div className="p-tbl-wrap">
              {recordMode === 'days' ? (
                <table className="p-tbl">
                  <thead>
                    <tr>
                      <th>Ngày</th>
                      <th>Ca</th>
                      <th>Trạng thái</th>
                      <th>Vào</th>
                      <th>Ra</th>
                      <th>Thiết bị</th>
                      <th style={{ textAlign: 'right' }}>Giờ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredRecent.length === 0 ? (
                      <tr><td colSpan={7} className="empty">Không có ngày công nào khớp bộ lọc.</td></tr>
                    ) : filteredRecent.map((r) => {
                      const st = r.status === 'late_and_early' ? 'late' : r.status;
                      const color = ST_COLOR[st] || '#94a3b8';
                      const cin = /\d/.test(hm(r.check_in)) ? hm(r.check_in) : '—';
                      const cout = /\d/.test(hm(r.check_out)) ? hm(r.check_out) : '—';
                      const dev = r.check_in_camera || r.check_out_camera || '';
                      return (
                        <tr key={r.rec_date} onClick={() => setDayModal({ rec: r, reqs: reqsOn(r.rec_date) })}>
                          <td className="tnum" style={{ fontWeight: 600 }}>
                            {dmy(r.rec_date)} <span style={{ fontWeight: 500, color: 'var(--ink-muted)', marginLeft: 4 }}>({WD_SHORT[dowOf(r.rec_date)]})</span>
                          </td>
                          <td className="tnum" style={{ color: 'var(--ink-muted)' }}>{r.shift_start || '08:00'}–{r.shift_end || '17:00'}</td>
                          <td>
                            <span className="st-badge" style={{ '--sc': color }}><i />{ST[st] || st}</span>
                          </td>
                          <td className="tnum" style={{ fontWeight: 600 }} title={r.check_in_camera || undefined}>{cin}</td>
                          <td className="tnum" style={{ fontWeight: 600 }} title={r.check_out_camera || undefined}>{cout}</td>
                          <td style={{ color: 'var(--ink-muted)', fontSize: 12.5 }}>
                            {dev ? `${dev}${r.event_count ? ` · ${r.event_count} lượt` : ''}` : '—'}
                          </td>
                          <td className="tnum" style={{ textAlign: 'right', fontWeight: 600, color: 'var(--ink-strong)' }}>
                            {r.hours && r.hours !== '-' ? r.hours.slice(0, 5) : '—'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              ) : (
                <table className="p-tbl">
                  <thead>
                    <tr>
                      <th>Thời gian</th>
                      <th>Ngày</th>
                      <th>Chiều</th>
                      <th>Thiết bị điểm danh</th>
                      <th>Nguồn</th>
                      <th style={{ textAlign: 'right' }}>Độ khớp</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredPunches.length === 0 ? (
                      <tr><td colSpan={6} className="empty">Không có lượt điểm danh nào khớp bộ lọc.</td></tr>
                    ) : filteredPunches.map((p, idx) => {
                      const isIn = p.direction === 'IN';
                      return (
                        <tr key={`${p.time}-${idx}`} onClick={() => setDayModal({ rec: p.rec, reqs: reqsOn(p.rec_date) })}>
                          <td className="tnum" style={{ fontWeight: 600, color: 'var(--ink-strong)' }}>{p.time?.slice(11, 19) || '—'}</td>
                          <td className="tnum">
                            {dmy(p.rec_date)} <span style={{ color: 'var(--ink-muted)', marginLeft: 4 }}>({WD_SHORT[dowOf(p.rec_date)]})</span>
                          </td>
                          <td>
                            <span className="st-badge" style={{ '--sc': isIn ? 'var(--cat-ontime)' : 'var(--cat-trip)' }}>
                              <i />{isIn ? 'Vào' : 'Ra'}
                            </span>
                          </td>
                          <td style={{ fontWeight: 500 }}>{p.camera}</td>
                          <td style={{ color: 'var(--ink-muted)', fontSize: 12.5 }}>{p.source === 'faceid' ? 'Máy FaceID' : 'Camera AI'}</td>
                          <td className="tnum" style={{ textAlign: 'right', fontWeight: 600, color: 'var(--brand-ink)' }}>{p.score_match ?? 95}%</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </section>
        </div>

        <div className="hd-tip" role="tooltip" ref={tipRef} />
        <div className={`hd-toast${toast.on ? ' on' : ''}`} role="status" aria-live="polite"><Check className="i" aria-hidden="true" /><span>{toast.msg}</span></div>
      </div>

      {/* Host .hp riêng để DayModal / RequestModal / CreateRequestDialog ăn đầy đủ CSS của personal.css */}
      <div className="hp hp-modal-host">
        <DayModal rec={dayModal?.rec} reqs={dayModal?.reqs} onClose={() => setDayModal(null)}
          onOpenReq={(r) => { setDayModal(null); setReqModal(r); }} />
        <RequestModal req={reqModal} onClose={() => setReqModal(null)}
          actions={reqModal?.status === 'pending' ? [{ label: 'Hủy đơn', kind: 'no', icon: <X size={15} />, run: () => cancelReq(reqModal) }] : []} />
        <CreateRequestDialog open={!!createType} type={createType || 'leave'} onClose={() => setCreateType(null)}
          onSent={() => { invalidateReqs(); showToast('Đã gửi đơn thành công.'); }} />
      </div>
    </div>
  );
}
