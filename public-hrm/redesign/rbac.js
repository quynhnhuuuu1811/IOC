/* RBAC cho các trang thiết kế lại (Tổng quan, Duyệt đơn, trang cá nhân CBNV).
   Server gắn window.HRM_ROLE (vai trò, phạm vi, menu, quyền) và chèn file này ngay sau menu trái.
   Đây chỉ là lớp hiển thị: quyền và phạm vi dữ liệu được kiểm tra lại ở server cho mọi API. */
(() => {
  const R = window.HRM_ROLE; if (!R) return;
  const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const here = location.pathname.replace(/\/+$/, '') || '/';
  const tab = new URLSearchParams(location.search).get('tab');
  const isOn = (href) => { const u = new URL(href, location.origin); return u.pathname === here && (!u.searchParams.get('tab') || u.searchParams.get('tab') === tab); };
  const link = (it) => `<li><a${isOn(it.href) ? ' class="on" aria-current="page"' : ''} href="${esc(it.href)}"><svg class="i" data-i="${esc(it.icon)}"></svg>${esc(it.label)}</a></li>`;

  // Menu trái: chỉ các mục vai trò được dùng.
  const nav = document.querySelector('aside.side nav');
  if (nav) nav.innerHTML = R.menu.map((g) => `<h6>${esc(g.h)}</h6><ul>${g.items.map(link).join('')}</ul>`).join('');
  const foot = document.querySelector('aside.side .side-foot > ul');
  if (foot) { if (R.foot) foot.innerHTML = link(R.foot); else foot.remove(); }

  // Người dùng ở góc phải: tên, vai trò, phạm vi; thêm "Đổi vai trò".
  const ini = R.user.split(' ').pop()[0].toUpperCase();
  document.querySelectorAll('.u-av').forEach((e) => (e.textContent = ini));
  document.querySelectorAll('.u-name').forEach((e) => (e.textContent = R.user));
  const ub = document.getElementById('ubtn'); if (ub) ub.title = `${R.user} · ${R.title}`;
  const who = document.querySelector('.umenu-pop .who');
  if (who) who.innerHTML = `<b>${esc(R.user)}</b><span>${esc(R.title)} · ${esc(R.scopeName)}</span>`;
  const out = document.querySelector('.umenu-pop a[href="/login"]');
  if (out) {
    out.insertAdjacentHTML('beforebegin', '<a class="mi" role="menuitem" href="/chon-vai-tro"><svg class="i" data-i="users"></svg>Đổi vai trò</a>');
    out.addEventListener('click', (e) => { e.preventDefault(); fetch('/api/v1/auth/logout', { method: 'POST' }).finally(() => location.assign('/login')); });
  }
  document.documentElement.dataset.role = R.key;

  // Phần thân trang (sau menu): lời chào theo tên; ẩn liên kết tới trang vai trò không được mở.
  const allowed = new Set([...R.menu.flatMap((g) => g.items), ...(R.foot ? [R.foot] : [])].map((i) => new URL(i.href, location.origin).pathname));
  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('.hello').forEach((e) => (e.textContent = e.textContent.replace('Quản lý chấm công', R.user)));
    // Link chữ ("Giám sát ›") thì ẩn; ô nội dung (vd. ô camera) vẫn hiện nhưng không bấm sang trang không có quyền.
    for (const a of document.querySelectorAll('main a[href^="/"]')) {
      if (allowed.has(new URL(a.href).pathname)) continue;
      if (a.classList.contains('lnk')) { a.style.display = 'none'; continue; }
      a.removeAttribute('href'); a.removeAttribute('title'); a.style.cursor = 'default';
    }
  });
})();
