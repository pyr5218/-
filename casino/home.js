/* 오른쪽 위 큰 MENU 버튼 + 메뉴 전체 창 (config.js의 menu 그대로) */
(function () {
  'use strict';
  var C = window.SITE_CONFIG || {}, H = C.home || {}, P = C.profile || {};
  var $ = function (id) { return document.getElementById(id); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function openK(k) { if (window.SITE_OPEN) window.SITE_OPEN(k); }

  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-open]'); if (b) openK(b.dataset.open);
  });

  // ── 큰 메뉴 (config.js의 menu 그대로) ──
  var L = C.labels || {}, fab = $('menuFab'), ov = $('menuOv');
  function title(k) { return L[k] || k; }
  $('menuList').innerHTML = (C.menu || []).map(function (m, i) {
    var head = '<i>' + String(i).padStart(2, '0') + '</i>' + esc(m.title || title(m.key));
    if (!m.sub) return '<li><button data-open="' + esc(m.key) + '">' + head + '</button></li>';
    return '<li><span class="mo-h">' + head + '</span><span class="mo-subs">' + m.sub.map(function (k) {
      return '<button data-open="' + esc(k) + '">' + esc(title(k)) + '</button>'; }).join('') + '</span></li>';
  }).join('');
  function menu(on) { ov.hidden = !on; fab.setAttribute('aria-expanded', on); document.body.classList.toggle('menu-on', on); }
  fab.onclick = function () { menu(ov.hidden); };
  $('menuX').onclick = function () { menu(false); };
  ov.addEventListener('click', function (e) {
    if (e.target === ov) return menu(false);
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.open) menu(false);
    if (b.dataset.go) { menu(false); if (b.dataset.go === 'home') { history.pushState(null, '', '/'); dispatchEvent(new PopStateEvent('popstate')); } else location.hash = b.dataset.go; }
  });
  addEventListener('keydown', function (e) { if (e.key === 'Escape' && !ov.hidden) menu(false); });

})();
