/* KCN Hưng Phú — Chatbot embed widget (bản FE tách rời).
 * Nhúng vào web bất kỳ bằng MỘT dòng:
 *   <script src="http://<FE_HOST>/embed.js" async></script>
 * Tuỳ chọn qua data-attribute:
 *   data-accent, data-accent2, data-z (z-index), data-icon,
 *   data-api  → ép URL API (nếu muốn khác config.js của FE host).
 * Cơ chế: bong bóng nổi trên trang cha + iframe trỏ về <FE_HOST>/?embed=1.
 * Trang trong iframe (index.html) tự đọc API từ config.js của FE host; API bật CORS
 * nên gọi cross-origin không vướng. data-api (nếu có) được truyền vào iframe qua ?api=.
 */
(function () {
  var cs = document.currentScript || (function () {
    var s = document.getElementsByTagName('script'); return s[s.length - 1];
  })();
  var scriptUrl = new URL(cs.src);
  var origin = scriptUrl.origin;                       // = FE host (nơi đặt embed.js)
  var basePath = scriptUrl.origin + scriptUrl.pathname.replace(/\/embed\.js(?:\?.*)?$/, '');
  function safeCssColor(raw, fallback) {
    var val = String(raw || '').trim();
    return /^(#[0-9a-fA-F]{3,8}|rgba?\([0-9.,\s]+\))$/.test(val) ? val : fallback;
  }
  function safeZIndex(raw, fallback) {
    var val = String(raw || '').trim();
    return /^\d{1,10}$/.test(val) ? val : fallback;
  }
  function sanitizeSameOriginApi(raw) {
    var cleaned = String(raw || '').trim().replace(/\/+$/, '');
    if (!cleaned || /^\/\//.test(cleaned)) return '';
    try {
      var parsed = new URL(cleaned, origin);
      if (parsed.origin !== origin || !parsed.pathname.startsWith('/api/')) return '';
      return parsed.pathname.replace(/\/+$/, '');
    } catch (e) {
      return '';
    }
  }
  var accent = safeCssColor(cs.getAttribute('data-accent'), '#0369a1');
  var accent2 = safeCssColor(cs.getAttribute('data-accent2'), '#38bdf8');
  var z = safeZIndex(cs.getAttribute('data-z'), '2147483000');
  var customIcon = cs.getAttribute('data-icon') || '';
  var apiOverride = sanitizeSameOriginApi(cs.getAttribute('data-api') || '');  // tùy chọn ép API base (same-origin /api/ only)
  var W = 410, H = 630;

  function build() {
    if (document.getElementById('kcn-chat-embed')) return; // tránh nhúng 2 lần
    var wrap = document.createElement('div');
    wrap.id = 'kcn-chat-embed';
    wrap.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;z-index:' + z + ';pointer-events:none;';

    function getParentTheme() {
      try {
        var doc = document.documentElement;
        var dt = doc.getAttribute('data-theme');
        if (dt === 'dark' || dt === 'light') return dt;
        if (doc.classList.contains('dark')) return 'dark';
        if (doc.classList.contains('light')) return 'light';
        var saved = localStorage.getItem('theme');
        if (saved === 'dark' || saved === 'light') return saved;
      } catch (e) {}
      return 'dark'; // IOC default
    }

    function getOrgName() {
      try {
        var custom = cs.getAttribute('data-org');
        if (custom && custom.trim()) return custom.trim();

        // 1. Kiểm tra tài khoản SuperAdmin / System Admin
        var profileRaw = localStorage.getItem('vms_user_profile_v1');
        var isSuper = false;
        if (profileRaw) {
          try {
            var p = JSON.parse(profileRaw);
            var uname = String(p.username || p.keycloak_username || '').toLowerCase();
            isSuper = Boolean(
              p.is_superadmin ||
              p.is_system_admin ||
              p.is_superuser ||
              uname === 'superadmin' ||
              p.role_code === 'SUPER_ADMIN' ||
              p.role === 'superadmin' ||
              (Array.isArray(p.roles) && p.roles.some(function (r) {
                var c = typeof r === 'object' ? (r.code || r.name || '') : r;
                return String(c).toUpperCase().includes('SUPER_ADMIN') || String(c).toUpperCase().includes('SUPERADMIN');
              }))
            );
          } catch (e) {}
        }

        var storedOrgId = localStorage.getItem('organization_id');
        // Nếu là SuperAdmin ở cấp hệ thống (organization_id là 0 hoặc chưa scoped riêng biệt)
        if (isSuper && (!storedOrgId || storedOrgId === '0')) {
          return 'Trung tâm Điều hành IOC';
        }

        // 2. Kiểm tra nếu có chọn một doanh nghiệp/tổ chức cụ thể
        var name = localStorage.getItem('organization_name');
        if (name && name.trim()) {
          // Tránh trường hợp Header tự động gán site đầu tiên cho SuperAdmin cấp hệ thống
          if (isSuper && (!storedOrgId || storedOrgId === '0')) {
            return 'Trung tâm Điều hành IOC';
          }
          return name.trim();
        }

        if (isSuper) {
          return 'Trung tâm Điều hành IOC';
        }

        var pTitle = localStorage.getItem('platform_title');
        if (pTitle && pTitle.trim()) return pTitle.trim();

        if (profileRaw) {
          try {
            var p2 = JSON.parse(profileRaw);
            var org = p2.organization_name || (p2.organization && p2.organization.name) || p2.company_name;
            if (org && org.trim()) return org.trim();
          } catch (e) {}
        }
      } catch (e) {}
      return 'Hệ thống Giám sát Thông minh';
    }

    function getAuthToken() {
      try {
        return (
          sessionStorage.getItem('auth_access_token_memory') ||
          sessionStorage.getItem('access_token') ||
          localStorage.getItem('access_token') ||
          ''
        ).trim();
      } catch (e) {
        return '';
      }
    }

    function getOrgId() {
      try {
        var stored = localStorage.getItem('organization_id') || localStorage.getItem('company_id');
        if (stored !== null && stored !== undefined && String(stored).trim() !== '') {
          return String(stored).trim();
        }
        var profileRaw = localStorage.getItem('vms_user_profile_v1');
        if (profileRaw) {
          var p = JSON.parse(profileRaw);
          if (p && p.organization_id !== null && p.organization_id !== undefined && String(p.organization_id).trim() !== '') {
            return String(p.organization_id).trim();
          }
          if (p && p.company_id !== null && p.company_id !== undefined && String(p.company_id).trim() !== '') {
            return String(p.company_id).trim();
          }
          if (p && p.organization && p.organization.id !== null && p.organization.id !== undefined && String(p.organization.id).trim() !== '') {
            return String(p.organization.id).trim();
          }
        }
      } catch (e) {}
      return '';
    }

    function getHostApiBase() {
      if (apiOverride && apiOverride.trim()) {
        return apiOverride.trim().replace(/\/+$/, '');
      }
      try {
        if (window.location && window.location.origin && window.location.origin !== 'null') {
          return window.location.origin.replace(/\/+$/, '') + '/api/v1/chatbot';
        }
      } catch (e) {}
      return '/api/v1/chatbot';
    }

    var currentTheme = getParentTheme();
    var currentOrg = getOrgName();
    var frame = document.createElement('iframe');
    // Tuyệt đối không đặt token trên query string của iframe URL (#3048)
    var src = basePath + '/?embed=1&theme=' + encodeURIComponent(currentTheme);
    if (currentOrg) src += '&org=' + encodeURIComponent(currentOrg);
    if (apiOverride) src += '&api=' + encodeURIComponent(apiOverride);
    frame.src = src;
    frame.title = 'Trợ lý ảo';
    frame.allow = 'clipboard-write; microphone';
    frame.style.cssText =
      'display:none;position:fixed;pointer-events:auto;' +
      'border-radius:18px;transition:background-color .2s,border-color .2s,box-shadow .2s;';

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.setAttribute('aria-label', 'Mở trợ lý');
    if (customIcon) {
      btn.textContent = customIcon;
    } else {
      var avatarImg = document.createElement('img');
      avatarImg.src = basePath + '/chatbot-avatar.png';
      avatarImg.alt = 'Bot';
      avatarImg.style.cssText = 'width:38px;height:38px;object-fit:contain;pointer-events:none;user-select:none;-webkit-user-drag:none;filter:drop-shadow(0 2px 6px rgba(0,0,0,0.35));';
      btn.appendChild(avatarImg);
    }
    btn.style.cssText =
      'position:fixed;width:60px;height:60px;border-radius:50%;cursor:grab;' +
      'color:#fff;display:grid;place-items:center;user-select:none;-webkit-user-select:none;touch-action:none;pointer-events:auto;' +
      'transition:transform .2s cubic-bezier(.34,1.56,.64,1),box-shadow .2s,border-color .2s;';

    var badge = document.createElement('span');
    badge.className = 'kcn-chat-badge';
    badge.setAttribute('data-testid', 'kcn-chat-unread-badge');
    badge.setAttribute('aria-live', 'polite');
    badge.style.cssText =
      'display:none;position:absolute;top:-4px;right:-4px;min-width:22px;height:22px;' +
      'padding:0 6px;border-radius:999px;background:#ef4444;color:#ffffff;' +
      'font:700 12px/18px "Inter",-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;' +
      'align-items:center;justify-content:center;box-sizing:border-box;border:2px solid #ffffff;' +
      'box-shadow:0 4px 10px rgba(239,68,68,0.55);pointer-events:none;user-select:none;' +
      'z-index:2;transform:scale(1);transition:transform .2s cubic-bezier(.34,1.56,.64,1);';
    btn.appendChild(badge);

    var isOpen = false;
    var unreadCount = 0;

    function updateBadgeUI() {
      if (unreadCount > 0 && !isOpen) {
        badge.textContent = unreadCount > 99 ? '99+' : String(unreadCount);
        badge.style.display = 'inline-flex';
        badge.style.transform = 'scale(1.22)';
        setTimeout(function () {
          badge.style.transform = 'scale(1)';
        }, 180);
      } else {
        badge.textContent = '';
        badge.style.display = 'none';
      }
    }

    function incrementUnread() {
      if (isOpen && frame.style.display !== 'none') return;
      unreadCount += 1;
      updateBadgeUI();
    }

    function clearUnread() {
      unreadCount = 0;
      updateBadgeUI();
    }

    // ---- Drag & Drop & Smart Adaptive Positioning ----
    var btnW = 60, btnH = 60;
    var btnPos = { x: 0, y: 0 };

    function clampBtnPos(x, y) {
      var pad = 12;
      var w = window.innerWidth || (document.documentElement && document.documentElement.clientWidth) || 360;
      var h = window.innerHeight || (document.documentElement && document.documentElement.clientHeight) || 640;
      var maxX = Math.max(pad, w - btnW - pad);
      var maxY = Math.max(pad, h - btnH - pad);
      var safeX = typeof x === 'number' && !isNaN(x) ? x : maxX;
      var safeY = typeof y === 'number' && !isNaN(y) ? y : maxY;
      return {
        x: Math.max(pad, Math.min(maxX, Math.round(safeX))),
        y: Math.max(pad, Math.min(maxY, Math.round(safeY)))
      };
    }

    function loadSavedBtnPos() {
      try {
        var raw = localStorage.getItem('kcn_chat_btn_pos');
        if (raw) {
          var parsed = JSON.parse(raw);
          if (typeof parsed.x === 'number' && typeof parsed.y === 'number') {
            return clampBtnPos(parsed.x, parsed.y);
          }
        }
      } catch (e) {}
      var w = window.innerWidth || (document.documentElement && document.documentElement.clientWidth) || 360;
      var h = window.innerHeight || (document.documentElement && document.documentElement.clientHeight) || 640;
      return clampBtnPos(w - btnW - 24, h - btnH - 24);
    }

    btnPos = loadSavedBtnPos();

    function applyBtnPos(x, y) {
      btnPos = clampBtnPos(x, y);
      btn.style.left = btnPos.x + 'px';
      btn.style.top = btnPos.y + 'px';
      btn.style.right = 'auto';
      btn.style.bottom = 'auto';
    }
    applyBtnPos(btnPos.x, btnPos.y);

    var isDragging = false;
    var hasMoved = false;
    var suppressClickUntil = 0;
    var startX = 0, startY = 0;
    var startBtnX = 0, startBtnY = 0;
    var activePointerId = null;

    function getPointerCoords(e) {
      if (e.touches && e.touches.length > 0) {
        return { x: e.touches[0].clientX, y: e.touches[0].clientY };
      }
      if (e.changedTouches && e.changedTouches.length > 0) {
        return { x: e.changedTouches[0].clientX, y: e.changedTouches[0].clientY };
      }
      return { x: e.clientX, y: e.clientY };
    }

    function onPointerDown(e) {
      if (e.button !== undefined && e.button !== 0) return;
      var coords = getPointerCoords(e);

      startX = coords.x;
      startY = coords.y;
      startBtnX = btnPos.x;
      startBtnY = btnPos.y;
      isDragging = false;
      hasMoved = false;

      // Pointer Capture: Giữ chuột/ngón tay không bị tuột ra ngoài màn hình khi kéo kịch mép
      if (e.pointerId !== undefined && typeof btn.setPointerCapture === 'function') {
        try {
          btn.setPointerCapture(e.pointerId);
          activePointerId = e.pointerId;
        } catch (capErr) {}
      }

      if (window.PointerEvent) {
        window.addEventListener('pointermove', onPointerMove, { passive: false });
        window.addEventListener('pointerup', onPointerUp);
        window.addEventListener('pointercancel', onPointerUp);
      } else {
        window.addEventListener('mousemove', onPointerMove, { passive: false });
        window.addEventListener('mouseup', onPointerUp);
        window.addEventListener('touchmove', onPointerMove, { passive: false });
        window.addEventListener('touchend', onPointerUp);
        window.addEventListener('touchcancel', onPointerUp);
      }
      window.addEventListener('blur', onPointerUp);
    }

    function onPointerMove(e) {
      var coords = getPointerCoords(e);
      var dx = coords.x - startX;
      var dy = coords.y - startY;

      if (!hasMoved && (Math.abs(dx) > 4 || Math.abs(dy) > 4)) {
        hasMoved = true;
        isDragging = true;
        btn.style.transition = 'none';
        btn.style.cursor = 'grabbing';
        btn.style.transform = 'scale(1.08)';
      }

      if (isDragging) {
        if (e.cancelable && typeof e.preventDefault === 'function') {
          e.preventDefault();
        }
        applyBtnPos(startBtnX + dx, startBtnY + dy);
      }
    }

    function onPointerUp(e) {
      if (activePointerId !== null && typeof btn.releasePointerCapture === 'function') {
        try {
          btn.releasePointerCapture(activePointerId);
        } catch (capErr) {}
        activePointerId = null;
      }

      if (window.PointerEvent) {
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
        window.removeEventListener('pointercancel', onPointerUp);
      }
      window.removeEventListener('mousemove', onPointerMove);
      window.removeEventListener('mouseup', onPointerUp);
      window.removeEventListener('touchmove', onPointerMove);
      window.removeEventListener('touchend', onPointerUp);
      window.removeEventListener('touchcancel', onPointerUp);
      window.removeEventListener('blur', onPointerUp);

      btn.style.transition = 'transform .2s cubic-bezier(.34,1.56,.64,1),box-shadow .2s,border-color .2s';
      btn.style.cursor = 'grab';
      btn.style.transform = 'none';

      if (hasMoved || isDragging) {
        suppressClickUntil = Date.now() + 450;
        try {
          localStorage.setItem('kcn_chat_btn_pos', JSON.stringify(btnPos));
        } catch (err) {}
        setTimeout(function () {
          hasMoved = false;
          isDragging = false;
        }, 450);
      } else {
        isDragging = false;
        hasMoved = false;
      }
    }

    if (window.PointerEvent) {
      btn.addEventListener('pointerdown', onPointerDown);
    } else {
      btn.addEventListener('mousedown', onPointerDown);
      btn.addEventListener('touchstart', onPointerDown, { passive: true });
    }

    function applyThemeToElements(theme) {
      var isLight = theme === 'light';
      frame.style.border = isLight ? '1px solid #e2e8f0' : '1px solid #1b2740';
      frame.style.background = isLight ? '#ffffff' : '#0c1220';
      frame.style.boxShadow = isLight
        ? '0 20px 48px -10px rgba(0,0,0,.15),0 0 0 1px rgba(226,232,240,.9)'
        : '0 24px 60px -12px rgba(0,0,0,.75),0 0 0 1px rgba(27,39,64,.8)';

      btn.style.background = 'linear-gradient(135deg,' + accent + ',' + accent2 + ')';
      btn.style.border = isLight ? '1px solid rgba(2,132,199,.35)' : '1px solid rgba(56,189,248,.35)';
      btn.style.boxShadow = isLight
        ? '0 8px 32px -4px rgba(2,132,199,.35),0 0 0 1px rgba(2,132,199,.2)'
        : '0 8px 32px -4px rgba(56,189,248,.45),0 0 0 1px rgba(56,189,248,.2)';
    }
    applyThemeToElements(currentTheme);

    btn.onmouseenter = function () {
      if (isDragging) return;
      btn.style.transform = 'scale(1.08)';
      var isLight = getParentTheme() === 'light';
      btn.style.boxShadow = isLight
        ? '0 12px 36px -4px rgba(2,132,199,.5),0 0 0 2px rgba(2,132,199,.4)'
        : '0 12px 36px -4px rgba(56,189,248,.6),0 0 0 2px rgba(56,189,248,.4)';
    };
    btn.onmouseleave = function () {
      if (isDragging) return;
      btn.style.transform = 'none';
      var isLight = getParentTheme() === 'light';
      btn.style.boxShadow = isLight
        ? '0 8px 32px -4px rgba(2,132,199,.35),0 0 0 1px rgba(2,132,199,.2)'
        : '0 8px 32px -4px rgba(56,189,248,.45),0 0 0 1px rgba(56,189,248,.2)';
    };

    wrap.appendChild(frame);
    wrap.appendChild(btn);
    (document.body || document.documentElement).appendChild(wrap);

    // ---- Smart Adaptive Frame Positioning ----
    function calculateFrameDimensions() {
      var screenW = window.innerWidth;
      var screenH = window.innerHeight;
      var actualW = (screenW < 480) ? (screenW - 24) : Math.min(W, screenW - 32);
      var actualH = (screenW < 480) ? (screenH - 96) : Math.min(H, screenH - 32);
      return { w: actualW, h: actualH };
    }

    function positionFrame() {
      var screenW = window.innerWidth;
      var screenH = window.innerHeight;
      var dims = calculateFrameDimensions();
      var frameW = dims.w;
      var frameH = dims.h;

      var btnCenterX = btnPos.x + btnW / 2;
      var btnCenterY = btnPos.y + btnH / 2;

      // Phân định nửa trên / nửa dưới màn hình
      var isTopHalf = btnCenterY < screenH / 2;
      // Phân định nửa trái / nửa phải màn hình
      var isLeftHalf = btnCenterX < screenW / 2;

      var frameX = 0;
      var frameY = 0;

      // 1. Trục Y (Adaptive Y):
      // Nếu nút bot ở nửa TRÊN màn hình -> khung chat bung XUỐNG DƯỚI bắt đầu từ toạ độ nút bot!
      // Nếu nút bot ở nửa DƯỚI màn hình -> đáy khung chat căn khớp với đáy của nút bot (chuẩn bottom-right)!
      if (isTopHalf) {
        frameY = btnPos.y;
        if (frameY + frameH > screenH - 12) {
          frameY = Math.max(12, screenH - frameH - 12);
        }
      } else {
        frameY = btnPos.y + btnH - frameH;
        if (frameY < 12) {
          frameY = 12;
        }
      }

      // 2. Trục X (Adaptive X):
      if (isLeftHalf) {
        frameX = btnPos.x;
        if (frameX + frameW > screenW - 12) {
          frameX = Math.max(12, screenW - frameW - 12);
        }
      } else {
        frameX = btnPos.x + btnW - frameW;
        if (frameX < 12) {
          frameX = 12;
        }
      }

      frame.style.left = frameX + 'px';
      frame.style.top = frameY + 'px';
      frame.style.right = 'auto';
      frame.style.bottom = 'auto';
      frame.style.width = frameW + 'px';
      frame.style.height = frameH + 'px';
    }

    function syncAuthContext() {
      try {
        if (frame && frame.contentWindow) {
          frame.contentWindow.postMessage(
            {
              type: 'kcn-chat-context',
              org: getOrgName(),
              orgId: String(getOrgId() || ''),
              token: getAuthToken(),
              apiBase: getHostApiBase()
            },
            origin
          );
        }
      } catch (e) {}
    }

    frame.addEventListener('load', function () {
      syncTheme();
      syncAuthContext();
    });

    function syncOrg() {
      var org = getOrgName();
      try {
        frame.title = 'Trợ lý ảo';
        if (frame.contentWindow) {
          frame.contentWindow.postMessage({ type: 'kcn-chat-org', org: org }, origin);
        }
      } catch (e) {}
      syncAuthContext();
    }

    function notifyVisibility(openState) {
      try {
        if (frame.contentWindow) {
          frame.contentWindow.postMessage({ type: 'kcn-chat-visibility', open: Boolean(openState) }, origin);
        }
      } catch (e) {}
    }

    function open() {
      isOpen = true;
      clearUnread();
      syncTheme();
      syncOrg();
      syncAuthContext();
      positionFrame();
      frame.style.display = 'block';
      btn.style.display = 'none';
      notifyVisibility(true);
    }

    function close() {
      isOpen = false;
      frame.style.display = 'none';
      btn.style.display = 'grid';
      updateBadgeUI();
      notifyVisibility(false);
    }

    btn.addEventListener('click', function (e) {
      if (hasMoved || isDragging || Date.now() < suppressClickUntil) {
        if (typeof e.preventDefault === 'function') e.preventDefault();
        if (typeof e.stopPropagation === 'function') e.stopPropagation();
        if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();
        hasMoved = false;
        isDragging = false;
        return false;
      }
      open();
    }, true);

    function onWindowMessage(e) {
      if (destroyed) return;
      var isFromChat = (e.origin === origin) && Boolean(frame && e.source === frame.contentWindow);
      if (!isFromChat) return;
      if (e.data === 'kcn-chat-close' || (e.data && e.data.type === 'kcn-chat-close')) {
        close();
      } else if (e.data === 'kcn-chat-reply-done' || (e.data && e.data.type === 'kcn-chat-reply-done')) {
        if (!isOpen || frame.style.display === 'none') {
          incrementUnread();
        }
      } else if (
        e.data &&
        (e.data.type === 'kcn-chat-ready' || e.data.type === 'kcn-chat-request-context')
      ) {
        syncTheme();
        syncAuthContext();
      }
    }
    window.addEventListener('message', onWindowMessage);

    function onWindowResize() {
      if (destroyed) return;
      applyBtnPos(btnPos.x, btnPos.y);
      if (frame.style.display !== 'none') {
        positionFrame();
      }
    }
    window.addEventListener('resize', onWindowResize);

    // ---- Auto-Hide on /login & SPA navigation guard ----
    var hiddenByHost = false;
    var destroyed = false;
    function isLoginPath() {
      try {
        var p = (window.location && window.location.pathname) || '';
        return /^\/(login|admin\/login)(\/|$)/i.test(p);
      } catch (e) {
        return false;
      }
    }
    function updateVisibility() {
      if (!wrap || destroyed) return;
      if (hiddenByHost || isLoginPath()) {
        wrap.style.display = 'none';
      } else {
        wrap.style.display = '';
      }
    }

    function hide() {
      hiddenByHost = true;
      updateVisibility();
    }
    function show() {
      hiddenByHost = false;
      if (destroyed) {
        destroyed = false;
        build();
        return;
      }
      updateVisibility();
    }
    function destroy() {
      if (destroyed) return;
      destroyed = true;
      hiddenByHost = true;
      try {
        if (frame && frame.contentWindow) {
          frame.contentWindow.postMessage(
            { type: 'kcn-chat-context', org: '', orgId: '', token: '', apiBase: '' },
            origin
          );
        }
      } catch (e) {}
      try { window.removeEventListener('message', onWindowMessage); } catch (e) {}
      try { window.removeEventListener('resize', onWindowResize); } catch (e) {}
      try { if (themeObserver) themeObserver.disconnect(); } catch (e) {}
      try { if (wrap && wrap.parentNode) wrap.parentNode.removeChild(wrap); } catch (e) {}
    }

    // Intercept SPA History API navigation
    try {
      var _pushState = history.pushState;
      if (_pushState) {
        history.pushState = function () {
          var res = _pushState.apply(history, arguments);
          updateVisibility();
          syncAuthContext();
          return res;
        };
      }
      var _replaceState = history.replaceState;
      if (_replaceState) {
        history.replaceState = function () {
          var res = _replaceState.apply(history, arguments);
          updateVisibility();
          syncAuthContext();
          return res;
        };
      }
    } catch (err) {}

    window.addEventListener('popstate', function () {
      updateVisibility();
      syncAuthContext();
    });
    window.addEventListener('hashchange', function () {
      updateVisibility();
      syncAuthContext();
    });

    // Initial check
    updateVisibility();

    // ---- Theme & Organization Synchronization with Host Platform ----
    function syncTheme() {
      var t = getParentTheme();
      applyThemeToElements(t);
      try {
        if (frame.contentWindow) {
          frame.contentWindow.postMessage({ type: 'kcn-chat-theme', theme: t }, origin);
        }
      } catch (e) {}
    }
    window.addEventListener('vms:theme-change', function () { syncTheme(); });
    window.addEventListener('vms:organization-change', function () { syncOrg(); });
    window.addEventListener('vms:organization-changed', function () { syncOrg(); });
    window.addEventListener('organization-business:refresh', function () { syncOrg(); });
    window.addEventListener('storage', function (e) {
      if (destroyed) return;
      if (
        !e.key ||
        e.key === 'organization_id' ||
        e.key === 'company_id' ||
        e.key === 'organization_name' ||
        e.key === 'platform_title' ||
        e.key === 'vms_user_profile_v1' ||
        e.key === 'auth_access_token_memory' ||
        e.key === 'access_token'
      ) {
        syncOrg();
      }
      if (e.key === 'theme') {
        syncTheme();
      }
    });
    var themeObserver = null;
    if (window.MutationObserver) {
      try {
        themeObserver = new MutationObserver(function () {
          if (!destroyed) syncTheme();
        });
        themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class'] });
      } catch (e) {}
    }

    // API cho trang cha điều khiển: window.KcnChat.open()/close()/hide()/show()/destroy()
    window.KcnChat = {
      open: open,
      close: close,
      hide: hide,
      show: show,
      destroy: destroy,
      syncTheme: syncTheme,
      syncOrg: syncOrg,
      syncContext: syncAuthContext,
      getUnreadCount: function () { return unreadCount; },
      clearUnread: clearUnread,
      notifyReplyDone: incrementUnread,
      setOrg: function (name) {
        try {
          if (frame.contentWindow) {
            frame.contentWindow.postMessage({ type: 'kcn-chat-org', org: name }, origin);
          }
        } catch (e) {}
      }
    };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
  else build();
})();
