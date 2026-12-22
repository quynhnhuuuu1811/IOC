// Modal chi tiết đơn (don-modal.js) và chi tiết một ngày công (openDay trong ca-nhan.html).
import { useEffect, useRef, useState } from 'react';
import { Tag, ST, RS, SLA, dmy, hm, dow } from './util';

/** <dialog> mở bằng showModal khi open = true; bấm nền hoặc Esc để đóng. */
export function NativeDialog({ open, onClose, className, children, labelledBy }) {
  const ref = useRef(null);
  useEffect(() => {
    const d = ref.current; if (!d) return;
    if (open && !d.open) d.showModal(); else if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} className={className} aria-labelledby={labelledBy}
      onClose={onClose} onCancel={(e) => { e.preventDefault(); onClose(); }}
      onClick={(e) => e.target === ref.current && onClose()}>
      {open && children}
    </dialog>
  );
}

const when = (iso) => (iso ? `${iso.slice(11, 16)} · ${dmy(iso.slice(0, 10))}` : '');
const TYPE = { leave: ['Đơn nghỉ phép', '#8b5cf6'], business_trip: ['Đơn công tác', '#0284c7'], late: ['Đơn đi muộn', '#d97706'], early: ['Đơn về sớm', '#0d9488'] };
const RST = { pending: ['Chờ duyệt', '#d97706'], approved: ['Đã duyệt', '#16a34a'], rejected: ['Từ chối', '#e11d48'], cancelled: ['Đã hủy', '#64748b'] };
const SLA_TAG = { on_time: ['Trong hạn', '#16a34a'], due_soon: ['Sắp quá hạn', '#d97706'], overdue: ['Quá hạn', '#e11d48'] };
const RqTag = ([l, c]) => <span className="rq-tag" style={{ '--sc': c }}><i />{l}</span>;
const CK = <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>;
const XX = <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"><path d="M18 6 6 18M6 6l12 12" /></svg>;
const CL = <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>;
const USER = <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="8" r="4" /><path d="M6 20v-1a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5v1" /></svg>;

/** Tách "Loại · lý do" như don-modal.js */
export function splitReason(r) {
  const [k, ...rest] = String(r.reason || '').split(' · ');
  const trip = r.request_type === 'business_trip';
  return {
    trip,
    kind: trip ? k : rest.length ? k : 'Nghỉ phép',
    why: trip ? rest.join(' · ') : rest.length ? rest.join(' · ') : k,
  };
}

/** Chi tiết đơn. actions: [{label, kind:'ok'|'no'|'ghost', icon, run: () => Promise}] */
export function RequestModal({ req: r, onClose, hint = '', actions = [] }) {
  const [msg, setMsg] = useState({ text: hint, err: false });
  const [busy, setBusy] = useState(false);
  useEffect(() => setMsg({ text: hint, err: false }), [r, hint]);
  if (!r) return <NativeDialog open={false} onClose={onClose} className="rq" />;
  const [k, ...rest] = String(r.reason || '').split(' · ');
  const trip = r.request_type === 'business_trip';
  const kind = trip ? 'Công tác' : rest.length ? k : (TYPE[r.request_type] || ['Đơn'])[0].replace('Đơn ', '');
  const why = trip ? [k, ...rest].join(' · ') : rest.length ? rest.join(' · ') : k;
  const steps = r.approvals || [];
  const stepTxt = (s) => (s.status === 'approved' ? `Đã duyệt${s.acted_at ? ` · ${when(s.acted_at)}` : ''}${s.by_admin ? ' · quản trị xử lý thay' : ''}`
    : s.status === 'rejected' ? `Từ chối${s.acted_at ? ` · ${when(s.acted_at)}` : ''}` : r.status === 'pending' ? 'Chờ duyệt' : '—');
  const run = async (a) => {
    setBusy(true);
    try { await a.run(); onClose(); } catch (x) { setMsg({ text: x.message || 'Không thực hiện được', err: true }); } finally { setBusy(false); }
  };
  return (
    <NativeDialog open onClose={onClose} className="rq" labelledBy="rqT">
      <div className="rq-in">
        <div className="rq-h">
          <div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
              {RqTag(TYPE[r.request_type] || ['Đơn', '#64748b'])}
              {r.is_late_submission && <span className="late-tag">Gửi muộn</span>}
              {r.adjustment_id && <span className="rq-tag" style={{ '--sc': '#0284c7' }}><i />Điều chỉnh {r.adjustment_id}</span>}
            </div>
            <h3 id="rqT">{kind}</h3>
          </div>
          <button className="rq-x" type="button" aria-label="Đóng" onClick={onClose}>×</button>
        </div>
        <div className="rq-b">
          <div className="rq-who">
            <span className="rq-av">{USER}</span>
            <div><b>{r.employee_name}</b><span>{r.employee_code || r.user_code || ''}{r.department_name ? ` · ${r.department_name}` : ''}</span></div>
            <div className="rq-sent"><span className="rq-l">Ngày gửi</span><span>{when(r.created_at) || '—'}</span></div>
          </div>
          <div className="rq-g" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
            <div><span className="rq-l">Thời gian</span><b>{dmy(r.start_date)}{r.end_date && r.end_date !== r.start_date ? ` – ${dmy(r.end_date)}` : ''}</b><small style={{ display: 'block', color: 'var(--ink-muted)', fontSize: 11.5 }}>{r.days_count ?? '—'} ngày</small></div>
            <div><span className="rq-l">Trạng thái duyệt</span>{RqTag(RST[r.status] || [r.status, '#64748b'])}</div>
            <div>
              <span className="rq-l">Trạng thái thời hạn</span>
              {RqTag(SLA_TAG[r.sla_status] || [SLA[r.sla_status] || 'Trong hạn', '#16a34a'])}
              {r.approval_deadline_at && <small style={{ display: 'block', color: 'var(--ink-muted)', fontSize: 11, marginTop: 3 }}>Hạn: {when(r.approval_deadline_at)}</small>}
            </div>
          </div>
          {r.status === 'pending' && r.sla_status === 'overdue' && (
            <div className="rq-over">
              <b>Đơn quá hạn duyệt trước chốt công</b> (hạn duyệt {when(r.approval_deadline_at)}). Đơn vẫn giữ trạng thái <b>Chờ duyệt</b> — không tự động duyệt, từ chối hay hủy; hệ thống đã nhắc Người duyệt &amp; HR. Ngày chưa duyệt <b>không mặc định tính là nghỉ không phép</b>.
            </div>
          )}
          {r.status === 'pending' && r.sla_status === 'due_soon' && (
            <div className="rq-warn">
              <b>Sắp quá hạn duyệt:</b> cần xử lý trước {when(r.approval_deadline_at)} (trước ngày chốt công kỳ {r.timesheet_period}).
            </div>
          )}
          {r.period_locked && r.status === 'pending' && (
            <div className="rq-info">
              Kỳ công <b>{r.timesheet_period}</b> đã chốt. Khi đơn này được duyệt/từ chối/hủy, hệ thống sẽ tự động tạo <b>Bản ghi điều chỉnh công</b> sang kỳ sau và không ghi đè dữ liệu đã chốt.
            </div>
          )}
          {r.is_late_submission && (
            <div>
              <span className="rq-l">Lý do gửi muộn</span>
              <div className="rq-warn">{r.late_reason || 'Đơn được nộp bổ sung sau ngày phát sinh'}</div>
            </div>
          )}
          <div><span className="rq-l">{trip ? 'Mục đích / địa điểm' : 'Lý do'}</span><div className="rq-why">{why || '—'}</div></div>
          <div>
            <span className="rq-l">Người duyệt · {steps.filter((s) => s.status === 'approved').length}/{steps.length} đã duyệt · cần tất cả đồng ý, ai duyệt trước cũng được</span>
            <ol className="rq-tl">
              {steps.length ? steps.map((s, i) => (
                <li key={i} className={s.status}>
                  <span className="rq-dot">{s.status === 'approved' ? CK : s.status === 'rejected' ? XX : CL}</span>
                  <div><b>{s.approver_name}</b><small>{s.approver_title} · {stepTxt(s)}</small>{s.note && <div className="nt">{s.note}</div>}</div>
                </li>
              )) : <li><span /><small>Không có thông tin người duyệt</small></li>}
            </ol>
          </div>
          {r.audit_logs?.length > 0 && (
            <div>
              <span className="rq-l">Lịch sử xử lý ({r.audit_logs.length})</span>
              <ul className="rq-aud">
                {r.audit_logs.map((a, idx) => (
                  <li key={a.id || idx}>
                    <b>{a.detail}</b>
                    <small>{a.actor_name} ({a.actor_role}) · {when(a.at)}</small>
                    {a.note && <small style={{ color: 'var(--ink-th)' }}>Ghi chú: {a.note}</small>}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {r.status === 'cancelled' && <div className="rq-why">Người gửi đã hủy đơn.</div>}
        </div>
        <div className="rq-f">
          <span className={`msg ${msg.err ? 'err' : ''}`}>{msg.text}</span>
          <button type="button" className="ghost" onClick={onClose}>Đóng</button>
          {actions.map((a, i) => (
            <button key={i} type="button" className={a.kind || 'ghost'} disabled={busy} onClick={() => run(a)}>{a.icon}{a.label}</button>
          ))}
        </div>
      </div>
    </NativeDialog>
  );
}

const DAY_NAME = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
const RT = { leave: 'Nghỉ phép', business_trip: 'Công tác', late: 'Đi muộn', early: 'Về sớm' };
const mins = (t) => { const [a, b] = t.split(':').map(Number); return a * 60 + b; };

/** Chi tiết một ngày công: ca, giờ vào/ra, thiết bị, đơn liên quan. */
export function DayModal({ rec: r, reqs = [], onClose, onOpenReq }) {
  if (!r) return <NativeDialog open={false} onClose={onClose} className="rq" />;
  const d = r.rec_date;
  const st = r.status === 'late_and_early' ? 'late' : r.status;
  const cams = [r.check_in_camera, r.check_out_camera].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join(' · ');
  const late = r.check_in !== '-' && hm(r.check_in) > r.shift_start ? mins(hm(r.check_in)) - mins(r.shift_start) : 0;
  const early = r.check_out !== '-' && hm(r.check_out) < r.shift_end ? mins(r.shift_end) - mins(hm(r.check_out)) : 0;
  return (
    <NativeDialog open onClose={onClose} className="rq">
      <div className="rq-in">
        <div className="rq-h">
          <div><Tag k={st}>{ST[st] || st}</Tag><h3>{DAY_NAME[dow(d)]}, {dmy(d)}</h3></div>
          <button className="rq-x" type="button" aria-label="Đóng" onClick={onClose}>×</button>
        </div>
        <div className="rq-b">
          <div className="rq-g">
            <div><span className="rq-l">Ca làm việc</span><b>{r.shift_start} – {r.shift_end}</b></div>
            <div><span className="rq-l">Giờ vào</span><b>{hm(r.check_in)}</b>{late > 0 && <small style={{ display: 'block', color: '#b45309', fontSize: 12 }}>muộn {late} phút</small>}</div>
            <div><span className="rq-l">Giờ ra</span><b>{hm(r.check_out)}</b>{early > 0 && <small style={{ display: 'block', color: '#0f766e', fontSize: 12 }}>sớm {early} phút</small>}</div>
            <div><span className="rq-l">Tổng giờ</span><b>{r.hours && r.hours !== '-' ? r.hours.slice(0, 5) : '—'}</b></div>
          </div>
          <div>
            <span className="rq-l">Lượt điểm danh trong ngày{r.punches?.length ? ` (${r.punches.length} lượt)` : ''}</span>
            {r.punches?.length ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 4 }}>
                {r.punches.map((p, idx) => {
                  const isIn = p.direction === 'IN';
                  return (
                    <div key={idx} className="rq-why" style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 12px', marginTop: 0 }}>
                      <b className="tnum" style={{ minWidth: 64 }}>{p.time?.slice(11, 19) || '—'}</b>
                      <span className="rq-tag" style={{ '--sc': isIn ? '#16a34a' : '#0284c7', padding: '2px 8px', fontSize: 11.5 }}>
                        <i />{isIn ? 'Vào' : 'Ra'}
                      </span>
                      <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.camera}</span>
                      <span style={{ fontSize: 11.5, color: 'var(--ink-muted)', whiteSpace: 'nowrap' }}>{p.source === 'faceid' ? 'FaceID' : 'Camera'}</span>
                      {p.score_match != null && (
                        <b className="tnum" style={{ fontSize: 12, color: '#0369a1', whiteSpace: 'nowrap' }}>{p.score_match}%</b>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="rq-why">{cams || 'Không có lượt chấm công'}</div>
            )}
          </div>
          {(st === 'pending_request' || st === 'suspended_pending') && (
            <div className="rq-info">
              {st === 'suspended_pending'
                ? 'Ngày công đang ở trạng thái Treo công (tạm tính 0 công kỳ đã chốt, không tính nghỉ không phép và chưa trừ phép năm). Khi đơn được duyệt, hệ thống sẽ tạo Bản ghi điều chỉnh bù công sang kỳ sau.'
                : 'Ngày này đang có đơn chờ phê duyệt — không mặc định tính là nghỉ không phép.'}
            </div>
          )}
          <div>
            <span className="rq-l">Đơn liên quan</span>
            {reqs.length ? reqs.map((q) => (
              <button key={q.id} type="button" className="rq-why" onClick={() => onOpenReq(q)}>
                <b>{RT[q.request_type] || 'Đơn'}</b> · {dmy(q.start_date)}{q.end_date !== q.start_date ? ` – ${dmy(q.end_date)}` : ''}
                <span style={{ marginLeft: 'auto' }}><Tag k={q.status}>{RS[q.status] || q.status}</Tag></span>
              </button>
            )) : <div className="rq-why">Không có đơn cho ngày này</div>}
          </div>
        </div>
        <div className="rq-f"><span className="msg" /><button type="button" className="ghost" onClick={onClose}>Đóng</button></div>
      </div>
    </NativeDialog>
  );
}
