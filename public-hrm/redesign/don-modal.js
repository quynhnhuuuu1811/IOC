/* Modal chi tiết đơn (nghỉ phép, công tác, đi muộn / về sớm) — dùng chung cho trang Cần xử lý và trang đơn của CBNV.
   openReqModal(req, { actions:[{label, kind:'ok'|'no'|'ghost', icon, note:true|false, run:(note)=>Promise}] })
   req: đơn theo dữ liệu API (employee_name, employee_code, department_name, request_type, reason, start_date, end_date,
        days_count, created_at, status, note, approvals:[{approver_name, approver_title, status, acted_at, note}]). */
(() => {
  const css = `
  dialog.rq{border:0;padding:0;border-radius:18px;width:min(620px,calc(100vw - 32px));max-height:calc(100vh - 48px);background:var(--card,#fff);color:var(--ink-th,#1e293b);box-shadow:0 30px 70px -24px rgba(15,23,42,.5)}
  dialog.rq::backdrop{background:rgba(15,23,42,.45)}
  .rq-in{display:flex;flex-direction:column;max-height:calc(100vh - 48px)}
  .rq-h{display:flex;align-items:flex-start;gap:12px;padding:20px 22px 14px;border-bottom:1px solid var(--hair,#eef2f7)}
  .rq-h h3{margin:4px 0 0;font-size:19px;line-height:26px;font-weight:800;color:var(--ink-strong,#0f172a);letter-spacing:-.02em}
  .rq-x{margin-left:auto;width:34px;height:34px;border-radius:10px;border:0;background:none;cursor:pointer;color:var(--ink-muted,#64748b);font-size:22px;line-height:1}
  .rq-x:hover{background:var(--soft,#f1f5f9);color:var(--ink-strong,#0f172a)}
  .rq-b{padding:16px 22px 18px;overflow:auto;display:grid;gap:16px}
  .rq-who{display:flex;align-items:center;gap:12px}
  .rq-av{width:44px;height:44px;border-radius:50%;background:#f1f5f9;border:1px solid var(--card-line,#e2e8f0);display:grid;place-items:center;flex:none}
  .rq-av svg{width:22px;height:22px;stroke:#94a3b8;fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
  .rq-who b{display:block;font-size:15px;color:var(--ink-strong,#0f172a)}
  .rq-who span{font-size:12.5px;color:var(--ink-muted,#64748b)}
  .rq-who .rq-sent{margin-left:auto;text-align:right}
  .rq-g{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:1px;background:var(--hair,#eef2f7);border:1px solid var(--hair,#eef2f7);border-radius:12px;overflow:hidden}
  .rq-g div{background:var(--card,#fff);padding:10px 12px}
  .rq-l{display:block;font-size:11.5px;font-weight:600;color:var(--ink-muted,#64748b);text-transform:uppercase;letter-spacing:.04em;margin-bottom:3px}
  .rq-g b{font-size:14px;color:var(--ink-strong,#0f172a);font-variant-numeric:tabular-nums}
  .rq-why{padding:12px 14px;border-radius:12px;background:var(--soft,#f8fafc);font-size:14px;line-height:1.55;color:var(--ink-th,#1e293b);white-space:pre-wrap}
  .rq-tag{display:inline-flex;align-items:center;gap:6px;height:24px;padding:0 10px;border-radius:999px;font-size:12px;font-weight:600;
    background:color-mix(in srgb,var(--sc) 10%,var(--card,#fff));color:color-mix(in srgb,var(--sc) 80%,#0f172a);border:1px solid color-mix(in srgb,var(--sc) 22%,transparent)}
  .rq-tag i{width:7px;height:7px;border-radius:50%;background:var(--sc)}
  .rq-tl{list-style:none;margin:0;padding:0;display:grid;gap:0}
  .rq-tl li{position:relative;display:grid;grid-template-columns:28px 1fr;gap:10px;align-items:start;padding-bottom:12px}
  .rq-tl li:last-child{padding-bottom:0}
  .rq-dot{width:28px;height:28px;border-radius:50%;display:flex;align-items:center;justify-content:center;color:#b45309;background:#fef3c7}
  .rq-dot svg{display:block}
  .rq-tl .approved .rq-dot{background:#dcfce7;color:#15803d}.rq-tl .rejected .rq-dot{background:#ffe4e6;color:#be123c}
  .rq-tl b{font-size:14px;color:var(--ink-strong,#0f172a)}
  .rq-tl small{display:block;font-size:12.5px;color:var(--ink-muted,#64748b);margin-top:1px}
  .rq-tl .nt{margin-top:6px;padding:8px 10px;border-radius:8px;background:var(--soft,#f8fafc);font-size:13px;color:var(--ink-th,#1e293b)}
  .rq-tl .rejected .nt{background:#fff1f2;color:#9f1239}
  .rq-note{display:grid;gap:6px;font-size:13px;font-weight:600;color:var(--ink-2,#334155)}
  .rq-note textarea{font:inherit;font-size:13.5px;min-height:70px;padding:10px 12px;border:1px solid var(--card-line,#e2e8f0);border-radius:10px;background:var(--card,#fff);color:var(--ink-strong,#0f172a);resize:vertical}
  .rq-note textarea:focus{outline:none;border-color:var(--brand-btn,#0270ad);box-shadow:0 0 0 3px var(--brand-soft,#e0f2fe)}
  .rq-f{display:flex;align-items:center;gap:8px;padding:14px 22px 18px;border-top:1px solid var(--hair,#eef2f7)}
  .rq-f .msg{font-size:12.5px;color:var(--ink-muted,#64748b);margin-right:auto}
  .rq-f .msg.err{color:#be123c}
  .rq-f button{height:40px;padding:0 16px;border-radius:10px;font:inherit;font-size:13.5px;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;gap:7px}
  .rq-f .ok{background:var(--brand-btn,#0270ad);color:#fff;border:1px solid var(--brand-btn,#0270ad)}
  .rq-f .ok:hover{filter:brightness(.95)}
  .rq-f .no{background:var(--card,#fff);color:#be123c;border:1px solid #fecdd3}
  .rq-f .no:hover{background:#fff1f2}
  .rq-f .ghost{background:var(--card,#fff);color:var(--ink-th,#1e293b);border:1px solid var(--card-line,#e2e8f0)}
  .rq-f button:disabled{opacity:.6;cursor:wait}
  tr[data-req]{cursor:pointer}
  .rq-over{padding:10px 12px;border-radius:10px;background:#fff1f2;border:1px solid #fecdd3;color:#9f1239;font-size:13px;line-height:1.5}
  @media (max-width:600px){ .rq-g{grid-template-columns:1fr 1fr} .rq-who .rq-sent{display:none} }`;
  document.head.insertAdjacentHTML('beforeend', `<style>${css}</style>`);

  const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const dmy = (s) => (s ? `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}` : '—');
  const when = (iso) => (iso ? `${iso.slice(11, 16)} · ${dmy(iso.slice(0, 10))}` : '');
  const TYPE = { leave: ['Đơn nghỉ phép', '#8b5cf6'], business_trip: ['Đơn công tác', '#0284c7'], late: ['Đơn đi muộn', '#d97706'], early: ['Đơn về sớm', '#0d9488'] };
  const ST = { pending: ['Chờ duyệt', '#d97706'], approved: ['Đã duyệt', '#16a34a'], rejected: ['Từ chối', '#e11d48'], cancelled: ['Đã hủy', '#64748b'] };
  const tag = ([l, c]) => `<span class="rq-tag" style="--sc:${c}"><i></i>${l}</span>`;
  const CK = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>', XX = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>', CL = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
  const USER = '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M6 20v-1a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5v1"/></svg>';

  let dlg;
  window.openReqModal = (r, opt = {}) => {
    if (!dlg) { dlg = document.createElement('dialog'); dlg.className = 'rq'; dlg.setAttribute('aria-labelledby', 'rqT'); document.body.append(dlg);
      dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); }); }
    const [k, ...rest] = String(r.reason || '').split(' · ');
    const trip = r.request_type === 'business_trip';
    const kind = trip ? 'Công tác' : rest.length ? k : (TYPE[r.request_type] || ['Đơn'])[0].replace('Đơn ', '');
    const why = trip ? [k, ...rest].join(' · ') : rest.length ? rest.join(' · ') : k;
    const steps = r.approvals || [];
    // duyệt song song: mọi người còn chờ đều có thể duyệt, không theo thứ tự
    const stepTxt = (s) => s.status === 'approved' ? `Đã duyệt${s.acted_at ? ' · ' + when(s.acted_at) : ''}${s.by_admin ? ' · quản trị xử lý thay' : ''}`
      : s.status === 'rejected' ? `Từ chối${s.acted_at ? ' · ' + when(s.acted_at) : ''}` : r.status === 'pending' ? 'Chờ duyệt' : '—';
    const acts = opt.actions || [];
    const needNote = acts.some((a) => a.note);
    dlg.innerHTML = `<div class="rq-in">
      <div class="rq-h"><div>${tag(TYPE[r.request_type] || ['Đơn', '#64748b'])}<h3 id="rqT">${esc(kind)}</h3></div><button class="rq-x" type="button" aria-label="Đóng" data-rqx>×</button></div>
      <div class="rq-b">
        <div class="rq-who"><span class="rq-av">${USER}</span><div><b>${esc(r.employee_name)}</b><span>${esc(r.employee_code || r.user_code || '')}${r.department_name ? ' · ' + esc(r.department_name) : ''}</span></div>
          <div class="rq-sent"><span class="rq-l">Ngày gửi</span><span>${esc(when(r.created_at) || '—')}</span></div></div>
        <div class="rq-g">
          <div><span class="rq-l">Từ ngày</span><b>${dmy(r.start_date)}</b></div>
          <div><span class="rq-l">Đến ngày</span><b>${dmy(r.end_date)}</b></div>
          <div><span class="rq-l">Số ngày</span><b>${r.days_count ?? '—'}</b></div>
          <div><span class="rq-l">Trạng thái</span>${tag(ST[r.status] || [r.status, '#64748b'])}</div>
        </div>
        ${r.overdue ? `<div class="rq-over">Quá hạn: đã qua ngày xin (${dmy(r.start_date)}) mà đơn chưa được duyệt xong. Ngày này đang tính là vắng mặt cho tới khi đơn được duyệt.</div>` : ''}
        <div><span class="rq-l">${trip ? 'Mục đích / địa điểm' : 'Lý do'}</span><div class="rq-why">${esc(why) || '—'}</div></div>
        <div><span class="rq-l">Người duyệt · ${steps.filter((s) => s.status === 'approved').length}/${steps.length} đã duyệt · cần tất cả đồng ý, ai duyệt trước cũng được</span>
          <ol class="rq-tl">${steps.map((s, i) => `<li class="${s.status}"><span class="rq-dot">${s.status === 'approved' ? CK : s.status === 'rejected' ? XX : CL}</span>
            <div><b>${esc(s.approver_name)}</b><small>${esc(s.approver_title)} · ${esc(stepTxt(s))}</small>${s.note ? `<div class="nt">${esc(s.note)}</div>` : ''}</div></li>`).join('') || '<li><span></span><small>Không có thông tin người duyệt</small></li>'}</ol></div>
        ${r.status === 'cancelled' ? '<div class="rq-why">Người gửi đã hủy đơn.</div>' : ''}
        ${needNote ? `<label class="rq-note">Ghi chú gửi người nộp đơn <span style="font-weight:500;color:var(--ink-muted,#64748b)">(bắt buộc khi từ chối)</span><textarea id="rqNote" maxlength="300" placeholder="Ví dụ: Trùng lịch họp, đề nghị đổi ngày"></textarea></label>` : ''}
      </div>
      <div class="rq-f"><span class="msg" id="rqMsg">${esc(opt.hint || '')}</span>
        <button type="button" class="ghost" data-rqx>Đóng</button>${acts.map((a, i) => `<button type="button" class="${a.kind || 'ghost'}" data-rqa="${i}">${a.icon || ''}${esc(a.label)}</button>`).join('')}</div>
    </div>`;
    dlg.onclick = async (e) => {
      if (e.target.closest('[data-rqx]')) return dlg.close();
      const b = e.target.closest('[data-rqa]'); if (!b) return;
      const a = acts[+b.dataset.rqa], note = dlg.querySelector('#rqNote')?.value.trim() || '';
      const msg = dlg.querySelector('#rqMsg');
      if (a.kind === 'no' && a.note && !note) { msg.className = 'msg err'; msg.textContent = 'Nhập lý do từ chối'; dlg.querySelector('#rqNote').focus(); return; }
      dlg.querySelectorAll('[data-rqa]').forEach((x) => (x.disabled = true));
      try { await a.run(note); dlg.close(); }
      catch (x) { msg.className = 'msg err'; msg.textContent = x.message || 'Không thực hiện được'; dlg.querySelectorAll('[data-rqa]').forEach((y) => (y.disabled = false)); }
    };
    dlg.showModal();
  };
})();
