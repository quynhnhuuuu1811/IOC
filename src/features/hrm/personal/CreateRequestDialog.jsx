// Hộp thoại "Tạo đơn công tác / Tạo đơn nghỉ phép" (form #dlg trong ca-nhan.html).
import { useEffect, useMemo, useRef, useState } from 'react';
import { Send } from 'lucide-react';
import { api, useApi } from '@/lib/api';
import { NativeDialog } from './Dialogs';
import { TODAY, fold } from './util';

const LEAVE_KINDS = ['Nghỉ phép năm', 'Nghỉ ốm', 'Việc riêng có lương', 'Nghỉ không lương'];
const NEXT = '2026-12-21';

function workdays(a, b) {
  let n = 0;
  for (let d = new Date(`${a}T00:00:00Z`); d <= new Date(`${b}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + 1)) if (d.getUTCDay() !== 0) n++;
  return n;
}

export function CreateRequestDialog({ open, type, onClose, onSent }) {
  const trip = type === 'business_trip';
  const apvQ = useApi('/smart-face/approvers', { mine: 1 }, { staleTime: 60_000 });
  const APV = useMemo(() => apvQ.data?.data || [], [apvQ.data]);
  const DEF = apvQ.data?.default || [];
  const LV = apvQ.data?.levels || {};

  const [kind, setKind] = useState('');
  const [from, setFrom] = useState(NEXT);
  const [to, setTo] = useState(NEXT);
  const [why, setWhy] = useState('');
  const [lateReason, setLateReason] = useState('');
  const [chain, setChain] = useState([]);
  const [q, setQ] = useState('');
  const [act, setAct] = useState(0);
  const [err, setErr] = useState('');
  const [sending, setSending] = useState(false);
  const kindRef = useRef(null);
  const qRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    setKind(trip ? '' : LEAVE_KINDS[0]); setFrom(NEXT); setTo(NEXT); setWhy(''); setLateReason(''); setErr(''); setQ(''); setChain([...DEF]);
    const t = setTimeout(() => kindRef.current?.focus(), 30);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, trip, apvQ.data]);

  const by = (id) => APV.find((a) => a.id === id);
  const none = !APV.length; // Giám đốc: không có cấp trên → quản trị hệ thống xác nhận
  const sug = APV.filter((a) => !chain.includes(a.id));
  const fq = fold(q.trim());
  const hits = fq ? APV.filter((a) => !chain.includes(a.id) && (fold(a.name).includes(fq) || fold(a.id).includes(fq) || fold(a.title).includes(fq))).slice(0, 8) : [];
  const add = (id) => { if (id && !chain.includes(id)) setChain((c) => [...c, id]); setQ(''); setAct(0); qRef.current?.focus(); };
  const days = from && to && to >= from ? `${workdays(from, to)} ngày làm việc` : '';
  const isLateSub = Boolean(from && from < TODAY);

  const onKey = (e) => {
    if (!fq) return;
    if (e.key === 'Enter') { e.preventDefault(); if (hits[act]) add(hits[act].id); }
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (hits.length) setAct((i) => (i + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % hits.length); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); setQ(''); }
  };

  const submit = async (e) => {
    e.preventDefault();
    const k = kind.trim(); const w = why.trim(); const lr = lateReason.trim();
    const msg = !k ? (trip ? 'Nhập mục đích công tác' : 'Chọn loại nghỉ') : !from || !to ? 'Chọn ngày bắt đầu và kết thúc'
      : to < from ? 'Ngày kết thúc phải sau hoặc bằng ngày bắt đầu'
        : isLateSub && !lr ? 'Đơn gửi muộn bắt buộc nhập lý do gửi muộn'
          : !trip && !w ? 'Nhập lý do nghỉ' : !chain.length && APV.length ? 'Chọn ít nhất một người duyệt' : '';
    if (msg) { setErr(msg); return; }
    setSending(true);
    try {
      const res = await api.post('/smart-face/leave-requests?mine=1', {
        request_type: type, start_date: from, end_date: to, days_count: workdays(from, to),
        reason: w ? `${k} · ${w}` : k, approver_ids: chain,
        ...(isLateSub ? { is_late_submission: true, late_reason: lr } : {}),
      });
      if (res?.success === false) { setErr(res.message || 'Không gửi được đơn'); setSending(false); return; }
      onSent(isLateSub);
    } catch (x) { setErr(x.message); } finally { setSending(false); }
  };

  return (
    <NativeDialog open={open} onClose={onClose} className="dlg" labelledBy="dlgT">
      <form noValidate onSubmit={submit}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <h3 id="dlgT">{trip ? 'Tạo đơn công tác' : 'Tạo đơn nghỉ phép'}</h3>
          {isLateSub && <span className="late-tag">Gửi muộn</span>}
        </div>
        <p className="sub2">Đơn được gửi tới người duyệt theo quy trình. Hạn duyệt tính trước ngày chốt công của kỳ công tương ứng.</p>
        {trip ? (
          <label>Mục đích công tác<input ref={kindRef} maxLength={120} placeholder="Ví dụ: Gặp khách hàng tại Hà Nội" value={kind} onChange={(e) => setKind(e.target.value)} required /></label>
        ) : (
          <label>Loại nghỉ<select ref={kindRef} value={kind} onChange={(e) => setKind(e.target.value)}>{LEAVE_KINDS.map((k) => <option key={k}>{k}</option>)}</select></label>
        )}
        <div className="row2">
          <label>Từ ngày<input type="date" value={from} required onChange={(e) => { const v = e.target.value; setFrom(v); if (to < v) setTo(v); }} /></label>
          <label>Đến ngày<input type="date" min={from || undefined} value={to} required onChange={(e) => setTo(e.target.value)} /></label>
        </div>
        {isLateSub && (
          <div className="rq-warn" role="note">
            <b>Đơn gửi muộn:</b> Ngày bắt đầu đã qua ({from}). Đơn vẫn được tiếp nhận và gắn nhãn <b>Gửi muộn</b> — vui lòng bổ sung lý do gửi muộn bên dưới để Người duyệt và HR đối chiếu.
          </div>
        )}
        <label><span>{trip ? 'Địa điểm / ghi chú' : 'Lý do'}</span>
          <textarea maxLength={300} required value={why} onChange={(e) => setWhy(e.target.value)} placeholder={trip ? 'Ví dụ: Văn phòng đối tác, quận 1' : 'Ví dụ: Về quê có việc gia đình'} />
        </label>
        {isLateSub && (
          <label>
            <span>Lý do gửi muộn <b style={{ color: '#be123c' }}>*</b></span>
            <textarea maxLength={250} required value={lateReason} onChange={(e) => setLateReason(e.target.value)}
              placeholder="Ví dụ: Đi công tác đột xuất / nhập viện gấp nên bổ sung đơn sau" />
          </label>
        )}
        <div className="apv-l" role="group" aria-labelledby="apvT">
          <span id="apvT" className="apv-t">Người duyệt <span>· mặc định Trưởng phòng; có thể thêm người cùng phòng cấp bằng hoặc cao hơn, hoặc Giám đốc · cần tất cả đồng ý</span></span>
          {none ? (
            <div className="apv-top">Bạn là cấp cao nhất nên đơn sẽ do quản trị hệ thống xác nhận.</div>
          ) : (
            <div className="apv-box">
              <div className="apv-chips">
                {chain.length ? chain.map((id) => {
                  const a = by(id); if (!a) return null;
                  return (
                    <span key={id} className="apv-chip" title={a.title}>
                      <b>{a.name}</b><small>{a.title.split(' · ')[0]}</small>
                      <button type="button" aria-label={`Bỏ ${a.name}`} onClick={() => setChain((c) => c.filter((x) => x !== id))}>×</button>
                    </span>
                  );
                }) : <span className="apv-none">Chưa có người duyệt</span>}
              </div>
              <div className="apv-s">
                <input ref={qRef} type="search" autoComplete="off" placeholder="Tìm người duyệt theo tên hoặc mã…" aria-label="Tìm người duyệt" role="combobox"
                  aria-expanded={!!fq} aria-controls="apvR" value={q} onChange={(e) => { setQ(e.target.value); setAct(0); }} onKeyDown={onKey} />
                {fq && (
                  <div className="apv-r" id="apvR" role="listbox">
                    {hits.length ? hits.map((a, i) => (
                      <button key={a.id} type="button" role="option" aria-selected={i === act} className={i === act ? 'act' : ''} onClick={() => add(a.id)}>
                        <b>{a.name}</b><small>{a.title}</small>
                      </button>
                    )) : <div className="no">Không tìm thấy nhân viên phù hợp</div>}
                  </div>
                )}
              </div>
              {sug.length > 0 && (
                <div className="apv-sug">Có thể chọn: {sug.map((a) => (
                  <button key={a.id} type="button" title={a.title} onClick={() => add(a.id)}>+ {a.name} <span>· {LV[a.level] || ''}</span></button>
                ))}</div>
              )}
            </div>
          )}
        </div>
        <p className="err" role="alert">{err}</p>
        <div className="foot">
          <span>{days}</span>
          <div>
            <button type="button" className="b-big b-ghost" onClick={onClose}>Hủy</button>
            <button type="submit" className="b-big b-pri" disabled={sending}><Send className="i" />Gửi đơn</button>
          </div>
        </div>
      </form>
    </NativeDialog>
  );
}
