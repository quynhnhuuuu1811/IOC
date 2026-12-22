// Tiện ích dùng chung cho trang cá nhân CBNV (chuyển từ ca-nhan.html).
import { useCallback, useRef, useState } from 'react';
import { Check, ChevronLeft, ChevronRight } from 'lucide-react';

export const TODAY = '2026-12-19'; // giờ demo cố định: Thứ Bảy 19/12/2026
export const pad = (n) => String(n).padStart(2, '0');
export const dmy = (s) => (s ? `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}` : '—');
const WD = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
export const dow = (s) => new Date(`${s}T00:00:00Z`).getUTCDay();
export const wd = (s) => WD[dow(s)];
export const hm = (s) => (!s || s === '-' ? '--:--' : s.slice(11, 16)); // chưa có giờ → --:--
export const fold = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();

export const ST = { ontime: 'Đúng giờ', late: 'Đi muộn', early: 'Về sớm', off_hours: 'Ngoài giờ', absent: 'Vắng mặt', leave: 'Nghỉ phép', business_trip: 'Công tác', pending_request: 'Chờ duyệt đơn', suspended_pending: 'Treo công', weekoff: 'Nghỉ tuần', holiday: 'Ngày lễ' };
export const RS = { pending: 'Chờ duyệt', approved: 'Đã duyệt', rejected: 'Từ chối', cancelled: 'Đã hủy' };
export const SLA = { on_time: 'Trong hạn', due_soon: 'Sắp quá hạn', overdue: 'Quá hạn' };
export const TONE = { all: 't-blue', ontime: 't-green', late: 't-amber', early: 't-rose', absent: 't-rose', leave: 't-purple', business_trip: 't-blue', pending_request: 't-indigo', suspended_pending: 't-indigo', pending: 't-amber', approved: 't-green', rejected: 't-rose', cancelled: 't-slate' };

export function Tag({ k, children }) {
  return <span className={`st s-${k}`}><i />{children}</span>;
}

/** Hàng ô lọc (Ngày làm việc · Đúng giờ … / Tất cả đơn · Chờ duyệt …) */
export function Pills({ keys, count, label, value, onChange, right = null }) {
  return (
    <div className="ctabs" role="tablist">
      {keys.map((k, i) => {
        const n = count(k);
        return [
          <button key={k} type="button" role="tab" aria-selected={value === k} data-f={k}
            className={`cpill ${TONE[k] || 't-slate'} ${k === 'all' ? 'all' : ''}`} onClick={() => onChange(k)}>
            <i />{label(k)}<b className={`tnum ${n ? '' : 'zero'}`}>{n}</b>
          </button>,
          i === 0 ? <span key="sep" className="csep" /> : null,
        ];
      })}
      {right && <div className="ct-r">{right}</div>}
    </div>
  );
}

export function Empty({ children }) {
  return <div className="empty"><Check className="i" strokeWidth={2} />{children}</div>;
}

export function Pager({ total, page, per, shown, onPage }) {
  if (!total) return null;
  const pages = Math.max(1, Math.ceil(total / per));
  const s0 = (page - 1) * per;
  return (
    <div className="pager">
      <span>Hiển thị <b>{s0 + 1}–{s0 + shown}</b> / {total} dòng</span>
      <div className="pg">
        <button type="button" disabled={page <= 1} aria-label="Trang trước" onClick={() => onPage(page - 1)}><ChevronLeft className="i" /></button>
        {Array.from({ length: pages }, (_, i) => (
          <button key={i} type="button" aria-current={i + 1 === page ? 'page' : undefined} onClick={() => onPage(i + 1)}>{i + 1}</button>
        ))}
        <button type="button" disabled={page >= pages} aria-label="Trang sau" onClick={() => onPage(page + 1)}><ChevronRight className="i" /></button>
      </div>
    </div>
  );
}

/** Thông báo nhỏ ở cuối màn hình (#toast trong bản thiết kế). */
export function useToast() {
  const [msg, setMsg] = useState('');
  const [on, setOn] = useState(false);
  const t = useRef();
  const show = useCallback((m) => {
    setMsg(m); setOn(true); clearTimeout(t.current);
    t.current = setTimeout(() => setOn(false), 2400);
  }, []);
  const node = (
    <div className={`toast ${on ? 'on' : ''}`} role="status" aria-live="polite"><Check className="i" /><span>{msg}</span></div>
  );
  return [show, node];
}
