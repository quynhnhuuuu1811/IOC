/* Người duyệt mặc định theo phòng ban — chỉ quản trị hệ thống (server chặn các vai trò khác ở API).
   Nút ở đầu trang Cần xử lý → hộp thoại: mỗi phòng một dòng, chip người duyệt + ô tìm nhân viên để thêm, lưu từng phòng. */
(() => {
  if (window.HRM_ROLE?.key !== 'admin') return;
  const API = '/api/v1/smart-face';
  const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const fold = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
  const css = `
  .ac-btn{display:inline-flex;align-items:center;gap:8px;height:40px;padding:0 14px;border-radius:10px;border:1px solid var(--card-line,#e2e8f0);background:var(--card,#fff);font:inherit;font-size:13px;font-weight:600;color:var(--ink-th,#1e293b);cursor:pointer}
  .ac-btn:hover{border-color:var(--brand-btn,#0270ad);color:var(--brand-ink,#075985)}
  .ac-btn svg{width:16px;height:16px}
  dialog.ac{border:0;padding:0;border-radius:18px;width:min(860px,calc(100vw - 32px));max-height:calc(100vh - 48px);box-shadow:0 30px 70px -24px rgba(15,23,42,.5)}
  dialog.ac::backdrop{background:rgba(15,23,42,.45)}
  .ac-in{display:flex;flex-direction:column;max-height:calc(100vh - 48px)}
  .ac-h{display:flex;align-items:flex-start;gap:12px;padding:18px 22px 12px;border-bottom:1px solid var(--hair,#eef2f7)}
  .ac-h h3{margin:0;font-size:18px;font-weight:800;color:var(--ink-strong,#0f172a)}
  .ac-h p{margin:4px 0 0;font-size:13px;color:var(--ink-muted,#64748b)}
  .ac-x{margin-left:auto;width:34px;height:34px;border:0;border-radius:10px;background:none;font-size:22px;cursor:pointer;color:var(--ink-muted,#64748b)}
  .ac-x:hover{background:var(--soft,#f1f5f9)}
  .ac-b{overflow:auto;padding:6px 22px 18px}
  .ac-row{display:grid;grid-template-columns:170px 1fr auto;gap:12px;align-items:start;padding:12px 0;border-bottom:1px solid var(--hair,#eef2f7)}
  .ac-row:last-child{border-bottom:0}
  .ac-row > b{font-size:14px;color:var(--ink-strong,#0f172a);padding-top:6px}
  .ac-chips{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:6px}
  .ac-chip{display:inline-flex;align-items:center;gap:6px;height:30px;padding:0 4px 0 10px;border-radius:999px;background:#eff6ff;border:1px solid #bfdbfe;font-size:13px;color:#0f172a}
  .ac-chip small{color:#64748b;font-size:11.5px}
  .ac-chip button{width:22px;height:22px;border:0;border-radius:50%;background:none;cursor:pointer;color:#64748b;font-size:16px;line-height:1}
  .ac-chip button:hover{background:rgba(15,23,42,.08)}
  .ac-s{position:relative}
  .ac-s input{width:100%;height:34px;padding:0 10px;border:1px solid var(--card-line,#e2e8f0);border-radius:9px;font:inherit;font-size:13px}
  .ac-s input:focus{outline:none;border-color:var(--brand-btn,#0270ad);box-shadow:0 0 0 3px var(--brand-soft,#e0f2fe)}
  .ac-r{position:absolute;z-index:5;left:0;right:0;top:calc(100% + 4px);max-height:220px;overflow:auto;background:#fff;border:1px solid var(--card-line,#e2e8f0);border-radius:10px;box-shadow:0 14px 30px -14px rgba(15,23,42,.35);padding:4px}
  .ac-r[hidden]{display:none}
  .ac-r button{display:flex;width:100%;align-items:baseline;gap:8px;padding:7px 10px;border:0;border-radius:7px;background:none;font:inherit;font-size:13px;text-align:left;cursor:pointer}
  .ac-r button:hover{background:var(--soft,#f1f5f9)}
  .ac-r small{margin-left:auto;color:#64748b;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:55%}
  .ac-save{height:34px;padding:0 14px;border-radius:9px;border:1px solid var(--brand-btn,#0270ad);background:var(--brand-btn,#0270ad);color:#fff;font:inherit;font-size:13px;font-weight:600;cursor:pointer}
  .ac-save:disabled{background:#fff;color:#94a3b8;border-color:#e2e8f0;cursor:default}
  .ac-msg{font-size:12px;margin-top:4px;color:#15803d}
  .ac-msg.err{color:#be123c}
  @media (max-width:700px){ .ac-row{grid-template-columns:1fr} }`;
  document.head.insertAdjacentHTML('beforeend', `<style>${css}</style>`);
  const ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><polyline points="16 11 18 13 22 9"/></svg>';

  let dlg, CAND = [], ROWS = [];
  const by = (id) => CAND.find((a) => a.id === id);
  const chips = (r) => r.ids.map((id) => { const a = by(id); return a ? `<span class="ac-chip" title="${esc(a.title)}"><b>${esc(a.name)}</b><small>${esc(a.title.split(' · ')[0])}</small><button type="button" data-x="${esc(id)}" aria-label="Bỏ ${esc(a.name)}">×</button></span>` : ''; }).join('') || '<span class="ac-msg err">Chưa có người duyệt</span>';
  const rowHtml = (r, i) => `<div class="ac-row" data-i="${i}"><b>${esc(r.dep_name)}</b>
    <div><div class="ac-chips">${chips(r)}</div><div class="ac-s"><input type="search" autocomplete="off" placeholder="Thêm người trong phòng hoặc Giám đốc…" aria-label="Thêm người duyệt cho ${esc(r.dep_name)}"><div class="ac-r" hidden></div></div><div class="ac-msg" aria-live="polite"></div></div>
    <button type="button" class="ac-save" ${r.dirty ? '' : 'disabled'}>Lưu</button></div>`;
  const paint = (i) => { const el = dlg.querySelector(`.ac-row[data-i="${i}"]`); const r = ROWS[i]; el.querySelector('.ac-chips').innerHTML = chips(r); el.querySelector('.ac-save').disabled = !r.dirty; };

  async function open() {
    if (!dlg) {
      dlg = document.createElement('dialog'); dlg.className = 'ac'; dlg.setAttribute('aria-labelledby', 'acT'); document.body.append(dlg);
      dlg.addEventListener('click', onClick); dlg.addEventListener('input', onInput);
    }
    const [a, d] = await Promise.all([fetch(`${API}/approvers`).then((r) => r.json()), fetch(`${API}/approval-defaults`).then((r) => r.json())]);
    CAND = a.data || []; ROWS = (d.data || []).map((x) => ({ dep_code: x.dep_code, dep_name: x.dep_name, ids: x.approvers.map((p) => p.id), dirty: false }));
    dlg.innerHTML = `<div class="ac-in"><div class="ac-h"><div><h3 id="acT">Người duyệt mặc định theo phòng ban</h3><p>Thường chỉ cần Trưởng phòng; người gửi tự thêm Giám đốc khi cần. Chỉ chọn được người trong phòng hoặc Giám đốc; khi tạo đơn, hệ thống tự bỏ người có cấp thấp hơn người gửi.</p></div><button class="ac-x" type="button" aria-label="Đóng" data-close>×</button></div>
      <div class="ac-b">${ROWS.map(rowHtml).join('')}</div></div>`;
    dlg.showModal();
  }
  function onInput(e) {
    const inp = e.target.closest('.ac-s input'); if (!inp) return;
    const i = +inp.closest('.ac-row').dataset.i, box = inp.nextElementSibling, q = fold(inp.value.trim());
    if (!q) { box.hidden = true; return; }
    const hit = CAND.filter((a) => !ROWS[i].ids.includes(a.id) && a.id !== 'admin' && (a.id === 'gd' || a.dep_code === ROWS[i].dep_code) && (fold(a.name).includes(q) || fold(a.id).includes(q) || fold(a.title).includes(q))).slice(0, 8);
    box.innerHTML = hit.map((a) => `<button type="button" data-a="${esc(a.id)}"><b>${esc(a.name)}</b><small>${esc(a.title)}</small></button>`).join('') || '<div style="padding:8px 10px;font-size:12.5px;color:#64748b">Không tìm thấy nhân viên phù hợp</div>';
    box.hidden = false;
  }
  async function onClick(e) {
    if (e.target === dlg || e.target.closest('[data-close]')) return dlg.close();
    const row = e.target.closest('.ac-row'); if (!row) return;
    const i = +row.dataset.i, r = ROWS[i], msg = row.querySelector('.ac-msg');
    const x = e.target.closest('[data-x]'); if (x) { r.ids = r.ids.filter((id) => id !== x.dataset.x); r.dirty = true; msg.textContent = ''; return paint(i); }
    const a = e.target.closest('[data-a]'); if (a) { r.ids.push(a.dataset.a); r.dirty = true; const inp = row.querySelector('input'); inp.value = ''; row.querySelector('.ac-r').hidden = true; msg.textContent = ''; paint(i); return inp.focus(); }
    if (e.target.closest('.ac-save')) {
      const res = await fetch(`${API}/approval-defaults`, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ dep_code: r.dep_code, approver_ids: r.ids }) });
      const j = await res.json().catch(() => ({}));
      if (!res.ok || j.success === false) { msg.className = 'ac-msg err'; msg.textContent = j.message || 'Không lưu được'; return; }
      r.dirty = false; paint(i); msg.className = 'ac-msg'; msg.textContent = 'Đã lưu';
    }
  }
  document.addEventListener('DOMContentLoaded', () => {
    const head = document.querySelector('.pg-head'); if (!head) return;
    head.insertAdjacentHTML('beforeend', `<button type="button" class="ac-btn" id="acOpen">${ICON}Người duyệt mặc định</button>`);
    document.getElementById('acOpen').addEventListener('click', open);
  });
})();
