// /cong-cua-toi, /don-cong-tac, /don-nghi-phep — Trang cá nhân CBNV.
// Chuyển từ thiết kế public-hrm/redesign/ca-nhan.html (+ theme.css, don-modal.js) sang React.
// Trang cá nhân luôn chỉ lấy công / đơn của chính người dùng (mine=1), kể cả Giám đốc, Trưởng phòng, HR.
import { useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Calendar, List, ScanFace, ChevronLeft, ChevronRight, Plus, X } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { api, useApi, listOf } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { TODAY, pad, dmy, wd, hm, ST, RS, SLA, Tag, Pills, Pager, Empty, useToast } from './personal/util';
import { RequestModal, DayModal, splitReason } from './personal/Dialogs';
import { CreateRequestDialog } from './personal/CreateRequestDialog';
import './personal/personal.css';

const PER = 15;
const VIEWS = { '/cong-cua-toi': 'mine', '/don-cong-tac': 'business_trip', '/don-nghi-phep': 'leave' };
// 12 tháng gần nhất tính từ tháng demo
const MONTHS = Array.from({ length: 12 }, (_, i) => { const d = new Date(Date.UTC(2026, 11 - i, 1)); return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}`; });
const SC = { ontime: '#16a34a', late: '#d97706', late_and_early: '#d97706', early: '#0d9488', absent: '#e11d48', leave: '#8b5cf6', business_trip: '#0284c7', pending_request: '#6366f1', suspended_pending: '#6366f1', weekoff: '#94a3b8', holiday: '#64748b', off_hours: '#64748b' };
const isLate = (r) => r.status === 'late' || r.status === 'late_and_early';
const invalidateReqs = (qc) => qc.invalidateQueries({ predicate: (q) => /leave-requests|attendance|notifications/.test(String(q.queryKey[0])) });

// Cột "Người duyệt": chỉ trạng thái hiện tại + số người đã duyệt; tên người duyệt xem trong modal chi tiết.
function Chain({ r }) {
  const st = r.approvals || [];
  if (!st.length) return <span className="mut">—</span>;
  const done = st.filter((x) => x.status === 'approved').length;
  const head = r.status === 'rejected' || st.some((x) => x.status === 'rejected') ? 'Từ chối'
    : r.status === 'cancelled' ? 'Đã hủy' : r.status === 'approved' ? 'Đã đủ người duyệt' : r.status === 'pending' ? 'Chờ duyệt' : '—';
  return (
    <div className="chain">
      <span className="c1">{head}</span>
      <span className="c2">{done}/{st.length} đã duyệt</span>
    </div>
  );
}

/* ---------------- Công của tôi ---------------- */
function MyAttendance({ month, view, onOpenDay }) {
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
      for (const p of (r.punches || [])) {
        out.push({ ...p, rec_date: r.rec_date, status: r.status, rec: r });
      }
    }
    return out.sort((a, b) => (b.time || '').localeCompare(a.time || ''));
  }, [rows]);
  const work = rows.filter((r) => r.status !== 'weekoff' && r.status !== 'holiday');
  const count = (k) => (k === 'all' ? work.length : k === 'late' ? work.filter(isLate).length : work.filter((r) => r.status === k).length);
  const hit = (r) => (f === 'all' ? r.status !== 'weekoff' && r.status !== 'holiday' : f === 'late' ? isLate(r) : r.status === f);
  const reqsOn = (d) => myReq.filter((q) => q.status !== 'cancelled' && q.start_date <= d && d <= q.end_date);
  const pick = (k) => { setF(k); setPage(1); };

  const pills = (
    <Pills keys={['all', 'ontime', 'late', 'early', 'leave', 'business_trip', 'pending_request', 'absent']} count={count}
      label={(k) => (k === 'all' ? 'Ngày làm việc' : ST[k])} value={f} onChange={pick} />
  );
  const open = (d) => { const r = rows.find((x) => x.rec_date === d); if (r) onOpenDay(r, reqsOn(d)); };

  if (view === 'cal') {
    const [y, m] = month.split('-').map(Number);
    const n = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const lead = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7; // tuần bắt đầu thứ Hai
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
      <>
        {pills}
        <div className="cal">
          <div className="cal-w">{['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((w) => <span key={w}>{w}</span>)}</div>
          <div className="cal-g">{cells}</div>
        </div>
      </>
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
    const logCols = ['Thời gian', 'Ngày', 'Thứ', 'Chiều', 'Thiết bị điểm danh', 'Nguồn', 'Độ khớp', 'Trạng thái ngày'];
    return (
      <>
        <Pills
          keys={['all', 'IN', 'OUT', 'camera', 'faceid']}
          count={logCount}
          label={(k) => ({ all: 'Tất cả lượt', IN: 'Chấm vào', OUT: 'Chấm ra', camera: 'Camera AI', faceid: 'Máy FaceID' }[k])}
          value={logFilter}
          onChange={(k) => { setLogFilter(k); setPage(1); }}
        />
        <div className="tw">
          <table className="tbl">
            <thead><tr>{logCols.map((c) => <th key={c}>{c}</th>)}</tr></thead>
            <tbody>
              {shown.length ? shown.map((p, idx) => (
                <tr key={`${p.time}-${idx}`} title="Bấm để xem chi tiết ngày công" onClick={() => open(p.rec_date)}>
                  <td className="tnum"><b>{p.time?.slice(11, 19) || '--:--:--'}</b></td>
                  <td className="tnum">{dmy(p.rec_date)}</td>
                  <td>{wd(p.rec_date)}</td>
                  <td><Tag k={p.direction === 'IN' ? 'ontime' : 'business_trip'}>{p.direction === 'IN' ? 'Vào' : 'Ra'}</Tag></td>
                  <td>{p.camera}</td>
                  <td className="mut">{p.source === 'faceid' ? 'FaceID' : 'Camera AI'}</td>
                  <td className="tnum"><b>{p.score_match ?? 95}%</b></td>
                  <td><Tag k={p.status === 'late_and_early' ? 'late' : p.status}>{ST[p.status] || p.status}</Tag></td>
                </tr>
              )) : <tr><td colSpan={logCols.length}><Empty>Không có lượt điểm danh nào trong tháng này</Empty></td></tr>}
            </tbody>
          </table>
        </div>
        <Pager total={filteredLogs.length} page={pg} per={PER} shown={shown.length} onPage={setPage} />
      </>
    );
  }

  const list = f === 'all' ? rows : work.filter((r) => (f === 'late' ? isLate(r) : r.status === f));
  const pages = Math.max(1, Math.ceil(list.length / PER)); const pg = Math.min(page, pages);
  const shown = list.slice((pg - 1) * PER, pg * PER);
  const cols = ['Ngày', 'Thứ', 'Ca làm việc', 'Giờ vào', 'Giờ ra', 'Tổng giờ', 'Trạng thái', 'Thiết bị chấm công'];
  return (
    <>
      {pills}
      <div className="tw">
        <table className="tbl">
          <thead><tr>{cols.map((c) => <th key={c}>{c}</th>)}</tr></thead>
          <tbody>
            {shown.length ? shown.map((r) => (
              <tr key={r.rec_date} data-day={r.rec_date} title="Bấm để xem chi tiết ngày" className={r.status === 'weekoff' || r.status === 'holiday' ? 'sun' : ''} onClick={() => open(r.rec_date)}>
                <td className="tnum">{dmy(r.rec_date)}</td>
                <td>{wd(r.rec_date)}</td>
                <td>{r.shift_name} <span className="mut">{r.shift_start}–{r.shift_end}</span></td>
                <td className="tnum">{hm(r.check_in)}</td>
                <td className="tnum">{hm(r.check_out)}</td>
                <td className="tnum">{r.hours && r.hours !== '-' ? r.hours.slice(0, 5) : '--:--'}</td>
                <td><Tag k={r.status === 'late_and_early' ? 'late' : r.status}>{ST[r.status] || r.status}</Tag></td>
                <td className="mut">{[r.check_in_camera, r.check_out_camera].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join(' · ') || '—'}</td>
              </tr>
            )) : <tr><td colSpan={cols.length}><Empty>Không có dữ liệu chấm công trong tháng này</Empty></td></tr>}
          </tbody>
        </table>
      </div>
      <Pager total={list.length} page={pg} per={PER} shown={shown.length} onPage={setPage} />
    </>
  );
}

/* ---------------- Đơn công tác / Đơn nghỉ phép ---------------- */
function MyRequests({ type, onOpenReq, onCancel }) {
  const trip = type === 'business_trip';
  const [f, setF] = useState('all');
  const [page, setPage] = useState(1);
  const q = useApi('/smart-face/leave-requests', { mine: 1, request_type: type, limit: 500 });
  const rows = useMemo(() => [...listOf(q.data)].sort((a, b) => (b.created_at || '').localeCompare(a.created_at || '')), [q.data]);
  const count = (k) => (k === 'all' ? rows.length : rows.filter((r) => r.status === k).length);
  const list = f === 'all' ? rows : rows.filter((r) => r.status === f);
  const pages = Math.max(1, Math.ceil(list.length / PER)); const pg = Math.min(page, pages);
  const s0 = (pg - 1) * PER; const shown = list.slice(s0, s0 + PER);
  const cols = ['STT', trip ? 'Mục đích' : 'Loại nghỉ', 'Từ ngày', 'Đến ngày', 'Số ngày', trip ? 'Địa điểm / ghi chú' : 'Lý do', 'Ngày gửi', 'Người duyệt', 'Phê duyệt', 'Thời hạn', 'Thao tác'];
  return (
    <>
      <Pills keys={['all', 'pending', 'approved', 'rejected', 'cancelled']} count={count} label={(k) => (k === 'all' ? 'Tất cả đơn' : RS[k])}
        value={f} onChange={(k) => { setF(k); setPage(1); }} />
      <div className="tw">
        <table className="tbl">
          <thead><tr>{cols.map((c) => <th key={c}>{c}</th>)}</tr></thead>
          <tbody>
            {shown.length ? shown.map((r, i) => {
              const { kind, why } = splitReason(r);
              return (
                <tr key={r.id} data-req={r.id} title="Bấm để xem chi tiết đơn" onClick={(e) => { if (!e.target.closest('button,a')) onOpenReq(r); }}>
                  <td className="mut">{s0 + i + 1}</td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <b>{kind}</b>
                      {r.is_late_submission && <span className="late-tag" title={r.late_reason || 'Đơn gửi sau ngày phát sinh'}>Gửi muộn</span>}
                    </div>
                  </td>
                  <td className="tnum">{dmy(r.start_date)}</td>
                  <td className="tnum">{dmy(r.end_date)}</td>
                  <td className="tnum">{r.days_count ?? '—'}</td>
                  <td>
                    <div className="why2" title={why}>{why || <span className="mut">—</span>}</div>
                    {r.is_late_submission && r.late_reason && <span className="note" style={{ color: '#c2410c' }}>Lý do gửi muộn: {r.late_reason}</span>}
                    {r.status === 'rejected' && r.note && <span className="note">Lý do từ chối: {r.note}</span>}
                  </td>
                  <td className="mut tnum">{r.created_at ? dmy(r.created_at.slice(0, 10)) : '—'}</td>
                  <td><Chain r={r} /></td>
                  <td><Tag k={r.status}>{RS[r.status] || r.status}</Tag></td>
                  <td>
                    <span className={`sla sla-${r.sla_status || 'on_time'}`} title={r.approval_deadline_at ? `Hạn duyệt: ${r.approval_deadline_at.slice(0, 16).replace('T', ' ')}` : ''}>
                      {SLA[r.sla_status] || 'Trong hạn'}
                    </span>
                  </td>
                  <td>{r.status === 'pending'
                    ? <div className="row-act"><button type="button" className="b-no" onClick={() => onCancel(r)}><X className="i" />Hủy đơn</button></div>
                    : <span className="mut">—</span>}</td>
                </tr>
              );
            }) : (
              <tr><td colSpan={cols.length}><Empty>{f === 'all' ? `Bạn chưa có ${trip ? 'đơn công tác' : 'đơn nghỉ phép'} nào` : 'Không có đơn ở trạng thái này'}</Empty></td></tr>
            )}
          </tbody>
        </table>
      </div>
      <Pager total={list.length} page={pg} per={PER} shown={shown.length} onPage={setPage} />
    </>
  );
}

export default function HrmPersonalPage() {
  const { hrmProfile, user } = useAuth();
  const { pathname } = useLocation();
  const qc = useQueryClient();
  const VIEW = VIEWS[pathname.replace(/\/+$/, '')] || 'mine';
  const trip = VIEW === 'business_trip';
  const [month, setMonth] = useState(TODAY.slice(0, 7));
  const [view, setView] = useState('cal');
  const [creating, setCreating] = useState(false);
  const [day, setDay] = useState(null); // { rec, reqs }
  const [req, setReq] = useState(null);
  const [toast, toastNode] = useToast();

  const who = `${hrmProfile?.user || user?.full_name || ''} · ${user?.employee_code || hrmProfile?.me || ''} · ${user?.department_name || ''}`;
  const move = (dx) => { const [y, m] = month.split('-').map(Number); const d = new Date(Date.UTC(y, m - 1 + dx, 1)); setMonth(`${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}`); };

  const cancel = async (r) => {
    await api.post(`/smart-face/leave-requests/${r.id}/cancel?mine=1`, {});
    await invalidateReqs(qc);
    toast('Đã hủy đơn');
  };
  const cancelFromRow = async (r) => {
    if (!window.confirm('Hủy đơn này? Đơn đã hủy không thể khôi phục.')) return;
    try { await cancel(r); } catch (x) { toast(x.message); }
  };
  const pendingNames = req?.status === 'pending' ? (req.approvals || []).filter((x) => x.status === 'pending').map((x) => x.approver_name) : [];

  return (
    <div className="hp">
      <div className="hp-wrap">
        <header className="pg-head">
          <div className="pg-t">
            <h1>{VIEW === 'mine' ? 'Công của tôi' : trip ? 'Đơn công tác' : 'Đơn nghỉ phép'}</h1>
            <p className="sub">{VIEW === 'mine' ? who : `Tạo đơn và theo dõi đơn của bạn · ${who}`}</p>
          </div>
          <div className="pg-r">
            {VIEW === 'mine' ? (
              <>
                <div className="seg" role="group" aria-label="Cách xem">
                  <button type="button" aria-pressed={view === 'cal'} onClick={() => setView('cal')}><Calendar className="i" />Lịch</button>
                  <button type="button" aria-pressed={view === 'tbl'} onClick={() => setView('tbl')}><List className="i" />Bảng</button>
                  <button type="button" aria-pressed={view === 'logs'} onClick={() => setView('logs')}><ScanFace className="i" />Lượt điểm danh</button>
                </div>
                <div className="mnav">
                  <button type="button" title="Tháng trước" aria-label="Tháng trước" disabled={month <= MONTHS[11]} onClick={() => move(-1)}><ChevronLeft className="i" /></button>
                  <select aria-label="Chọn tháng" value={month} onChange={(e) => setMonth(e.target.value)}>
                    {MONTHS.map((v) => <option key={v} value={v}>Tháng {+v.slice(5)}/{v.slice(0, 4)}</option>)}
                  </select>
                  <button type="button" title="Tháng sau" aria-label="Tháng sau" disabled={month >= TODAY.slice(0, 7)} onClick={() => move(1)}><ChevronRight className="i" /></button>
                </div>
              </>
            ) : (
              <button type="button" className="b-big b-pri" onClick={() => setCreating(true)}><Plus className="i" />{trip ? 'Tạo đơn công tác' : 'Tạo đơn nghỉ phép'}</button>
            )}
          </div>
        </header>

        <section className="card list">
          {VIEW === 'mine'
            ? <MyAttendance key={month} month={month} view={view} onOpenDay={(rec, reqs) => setDay({ rec, reqs })} />
            : <MyRequests key={VIEW} type={VIEW} onOpenReq={setReq} onCancel={cancelFromRow} />}
        </section>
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
