// Modal chi tiết đơn (nghỉ phép, công tác, đi muộn / về sớm) — dùng chung cho trang Cần xử lý và trang đơn của CBNV.
// Chuyển từ public-hrm/redesign/don-modal.js.
//   <RequestModal open req={đơn API} onClose hint="" actions={[{ label, kind: 'ok'|'no'|'ghost', icon, note: bool, run: (note) => Promise }]} />
// req: employee_name, employee_code, department_name, request_type, reason, start_date, end_date, days_count, created_at,
//      status, overdue, approvals: [{ approver_name, approver_title, status, acted_at, note, by_admin }]
import { useEffect, useRef, useState } from 'react';
import clsx from 'clsx';

const dmy = (s) => (s ? `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}` : '—');
const when = (iso) => (iso ? `${iso.slice(11, 16)} · ${dmy(iso.slice(0, 10))}` : '');
const TYPE = { leave: ['Đơn nghỉ phép', '#8b5cf6'], business_trip: ['Đơn công tác', '#0284c7'], late: ['Đơn đi muộn', '#d97706'], early: ['Đơn về sớm', '#0d9488'] };
const ST = { pending: ['Chờ duyệt', '#d97706'], approved: ['Đã duyệt', '#16a34a'], rejected: ['Từ chối', '#e11d48'], cancelled: ['Đã hủy', '#64748b'] };

function Tag({ label, color }) {
  return (
    <span style={{ '--sc': color }}
      className="inline-flex h-[24px] items-center gap-[6px] rounded-full border border-[color:color-mix(in_srgb,var(--sc)_22%,transparent)] bg-[color:color-mix(in_srgb,var(--sc)_10%,#fff)] px-[10px] text-[length:12px] font-semibold text-[color:color-mix(in_srgb,var(--sc)_80%,#0f172a)] dark:bg-[color:color-mix(in_srgb,var(--sc)_14%,#0f1626)] dark:text-[color:color-mix(in_srgb,var(--sc)_70%,#fff)]">
      <i className="h-[7px] w-[7px] rounded-full bg-[var(--sc)]" />{label}
    </span>
  );
}

const CK = <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>;
const XX = <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"><path d="M18 6 6 18M6 6l12 12" /></svg>;
const CL = <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>;
const USER = <svg viewBox="0 0 24 24" className="h-[22px] w-[22px] fill-none stroke-[#94a3b8] [stroke-linecap:round] [stroke-linejoin:round] [stroke-width:1.8]"><circle cx="12" cy="8" r="4" /><path d="M6 20v-1a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5v1" /></svg>;

const lbl = 'mb-[3px] block text-[11.5px] font-semibold uppercase tracking-[.04em] text-[#64748b] dark:text-[#7e90b4]';

export default function RequestModal({ open, req, onClose, hint = '', actions = [] }) {
  const ref = useRef(null);
  const [note, setNote] = useState('');
  const [msg, setMsg] = useState({ err: false, text: '' });
  const [busy, setBusy] = useState(false);
  const noteRef = useRef(null);

  useEffect(() => {
    const d = ref.current; if (!d) return;
    if (open && !d.open) { setNote(''); setMsg({ err: false, text: '' }); setBusy(false); d.showModal(); }
    else if (!open && d.open) d.close();
  }, [open, req]);

  const r = req || {};
  const [k, ...rest] = String(r.reason || '').split(' · ');
  const trip = r.request_type === 'business_trip';
  const kind = trip ? 'Công tác' : rest.length ? k : (TYPE[r.request_type] || ['Đơn'])[0].replace('Đơn ', '');
  const why = trip ? [k, ...rest].join(' · ') : rest.length ? rest.join(' · ') : k;
  const steps = r.approvals || [];
  const stepTxt = (s) => (s.status === 'approved' ? `Đã duyệt${s.acted_at ? ` · ${when(s.acted_at)}` : ''}${s.by_admin ? ' · quản trị xử lý thay' : ''}`
    : s.status === 'rejected' ? `Từ chối${s.acted_at ? ` · ${when(s.acted_at)}` : ''}` : r.status === 'pending' ? 'Chờ duyệt' : '—');
  const needNote = actions.some((a) => a.note);
  const [tl, tc] = TYPE[r.request_type] || ['Đơn', '#64748b'];
  const [sl, sc] = ST[r.status] || [r.status, '#64748b'];

  const run = async (a) => {
    const n = note.trim();
    if (a.kind === 'no' && a.note && !n) { setMsg({ err: true, text: 'Nhập lý do từ chối' }); noteRef.current?.focus(); return; }
    setBusy(true);
    try { await a.run(n); onClose?.(); }
    catch (x) { setMsg({ err: true, text: x?.message || 'Không thực hiện được' }); setBusy(false); }
  };

  const btn = 'inline-flex h-[40px] cursor-pointer items-center gap-[7px] rounded-[10px] px-[16px] text-[13.5px] font-semibold disabled:cursor-wait disabled:opacity-60';
  const kindCls = {
    ok: 'border border-[#0270ad] bg-[#0270ad] text-white hover:brightness-95',
    no: 'border border-[#fecdd3] bg-white text-[#be123c] hover:bg-[#fff1f2] dark:bg-[#0f1626] dark:border-[rgba(251,113,133,.35)] dark:text-[#fb7185]',
    ghost: 'border border-[#e4ebf5] bg-white text-[#334155] dark:bg-[#0f1626] dark:border-[#1b2740] dark:text-[#cbd5e1]',
  };

  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => e.target === ref.current && onClose?.()} aria-labelledby="rqT"
      className="max-h-[calc(100vh-48px)] w-[min(620px,calc(100vw-32px))] rounded-[18px] border-0 bg-white p-[0px] text-[#334155] shadow-[0_30px_70px_-24px_rgba(15,23,42,.5)] backdrop:bg-[rgba(15,23,42,.45)] dark:bg-[#0f1626] dark:text-[#cbd5e1]">
      {open && req && (
        <div className="flex max-h-[calc(100vh-48px)] flex-col">
          <div className="flex items-start gap-[12px] border-b border-[#eef2f8] px-[22px] pb-[14px] pt-[20px] dark:border-[#162138]">
            <div>
              <Tag label={tl} color={tc} />
              <h3 id="rqT" className="m-[0px] mt-[4px] text-[19px] font-extrabold leading-[26px] tracking-[-.02em] text-[#0f172a] dark:text-[#f8fafc]">{kind}</h3>
            </div>
            <button type="button" aria-label="Đóng" onClick={onClose}
              className="ml-auto h-[34px] w-[34px] cursor-pointer rounded-[10px] border-0 bg-transparent text-[22px] leading-none text-[#64748b] hover:bg-[#f4f7fc] hover:text-[#0f172a] dark:hover:bg-[#131d33] dark:hover:text-white">×</button>
          </div>
          <div className="grid gap-[16px] overflow-auto px-[22px] pb-[18px] pt-[16px]">
            <div className="flex items-center gap-[12px]">
              <span className="grid h-[44px] w-[44px] flex-none place-items-center rounded-full border border-[#e4ebf5] bg-[#f1f5f9] dark:border-[#1b2740] dark:bg-[#131d33]">{USER}</span>
              <div>
                <b className="block text-[length:15px] text-[#0f172a] dark:text-[#f8fafc]">{r.employee_name}</b>
                <span className="text-[12.5px] text-[#64748b]">{r.employee_code || r.user_code || ''}{r.department_name ? ` · ${r.department_name}` : ''}</span>
              </div>
              <div className="ml-auto text-right max-sm:hidden">
                <span className={lbl}>Ngày gửi</span>
                <span className="text-[12.5px] text-[#64748b]">{when(r.created_at) || '—'}</span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-px overflow-hidden rounded-[12px] border border-[#eef2f8] bg-[#eef2f8] sm:grid-cols-4 dark:border-[#162138] dark:bg-[#162138]">
              {[['Từ ngày', dmy(r.start_date)], ['Đến ngày', dmy(r.end_date)], ['Số ngày', r.days_count ?? '—']].map(([l, v]) => (
                <div key={l} className="bg-white px-[12px] py-[10px] dark:bg-[#0f1626]"><span className={lbl}>{l}</span><b className="text-[length:14px] tabular-nums text-[#0f172a] dark:text-[#f8fafc]">{v}</b></div>
              ))}
              <div className="bg-white px-[12px] py-[10px] dark:bg-[#0f1626]"><span className={lbl}>Trạng thái</span><Tag label={sl} color={sc} /></div>
            </div>
            {r.overdue && (
              <div className="rounded-[10px] border border-[#fecdd3] bg-[#fff1f2] px-[12px] py-[10px] text-[length:13px] leading-normal text-[#9f1239]">
                Quá hạn: đã qua ngày xin ({dmy(r.start_date)}) mà đơn chưa được duyệt xong. Ngày này đang tính là vắng mặt cho tới khi đơn được duyệt.
              </div>
            )}
            <div>
              <span className={lbl}>{trip ? 'Mục đích / địa điểm' : 'Lý do'}</span>
              <div className="whitespace-pre-wrap rounded-[12px] bg-[#f4f7fc] px-[14px] py-[12px] text-[length:14px] leading-[1.55] text-[#334155] dark:bg-[#131d33] dark:text-[#cbd5e1]">{why || '—'}</div>
            </div>
            <div>
              <span className={lbl}>Người duyệt · {steps.filter((s) => s.status === 'approved').length}/{steps.length} đã duyệt · cần tất cả đồng ý, ai duyệt trước cũng được</span>
              <ol className="m-[0px] grid list-none p-[0px]">
                {steps.length ? steps.map((s, i) => (
                  <li key={i} className="relative grid grid-cols-[28px_1fr] items-start gap-[10px] pb-[12px] last:pb-[0px]">
                    <span className={clsx('flex h-[28px] w-[28px] items-center justify-center rounded-full',
                      s.status === 'approved' ? 'bg-[#dcfce7] text-[#15803d]' : s.status === 'rejected' ? 'bg-[#ffe4e6] text-[#be123c]' : 'bg-[#fef3c7] text-[#b45309]')}>
                      {s.status === 'approved' ? CK : s.status === 'rejected' ? XX : CL}
                    </span>
                    <div>
                      <b className="text-[length:14px] text-[#0f172a] dark:text-[#f8fafc]">{s.approver_name}</b>
                      <small className="mt-px block text-[12.5px] text-[#64748b]">{s.approver_title} · {stepTxt(s)}</small>
                      {s.note && <div className={clsx('mt-[6px] rounded-[8px] px-[10px] py-[8px] text-[length:13px]', s.status === 'rejected' ? 'bg-[#fff1f2] text-[#9f1239]' : 'bg-[#f4f7fc] text-[#334155] dark:bg-[#131d33] dark:text-[#cbd5e1]')}>{s.note}</div>}
                    </div>
                  </li>
                )) : <li className="grid grid-cols-[28px_1fr] gap-[10px]"><span /><small className="text-[12.5px] text-[#64748b]">Không có thông tin người duyệt</small></li>}
              </ol>
            </div>
            {r.status === 'cancelled' && <div className="rounded-[12px] bg-[#f4f7fc] px-[14px] py-[12px] text-[length:14px] dark:bg-[#131d33]">Người gửi đã hủy đơn.</div>}
            {needNote && (
              <label className="grid gap-[6px] text-[length:13px] font-semibold text-[#4a5d80] dark:text-[#93a7cc]">
                <span>Ghi chú gửi người nộp đơn <span className="font-medium text-[#64748b]">(bắt buộc khi từ chối)</span></span>
                <textarea ref={noteRef} value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} placeholder="Ví dụ: Trùng lịch họp, đề nghị đổi ngày"
                  className="min-h-[70px] resize-y rounded-[10px] border border-[#e4ebf5] bg-white px-[12px] py-[10px] text-[13.5px] font-normal text-[#0f172a] outline-none focus:border-[#0270ad] focus:shadow-[0_0_0_3px_#e0f2fe] dark:border-[#1b2740] dark:bg-[#0f1626] dark:text-[#f8fafc]" />
              </label>
            )}
          </div>
          <div className="flex items-center gap-[8px] border-t border-[#eef2f8] px-[22px] pb-[18px] pt-[14px] dark:border-[#162138]">
            <span className={clsx('mr-auto text-[12.5px]', msg.err ? 'text-[#be123c]' : 'text-[#64748b]')}>{msg.text || hint}</span>
            <button type="button" className={clsx(btn, kindCls.ghost)} onClick={onClose}>Đóng</button>
            {actions.map((a, i) => (
              <button key={i} type="button" disabled={busy} className={clsx(btn, kindCls[a.kind || 'ghost'])} onClick={() => run(a)}>{a.icon}{a.label}</button>
            ))}
          </div>
        </div>
      )}
    </dialog>
  );
}
