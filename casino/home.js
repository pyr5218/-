/* 첫 화면(내 홈페이지)에 config.js 내용을 채워요. */
(function () {
  'use strict';
  var C = window.SITE_CONFIG || {}, H = C.home || {}, P = C.profile || {};
  var $ = function (id) { return document.getElementById(id); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function openK(k) { if (window.SITE_OPEN) window.SITE_OPEN(k); }

  // INFO (Profile 내용 요약)
  $('hsName').innerHTML = P.name || '';
  $('hsLines').innerHTML = (P.lines || []).map(function (t) { return '<li>' + t + '</li>'; }).join('');
  $('hsNotice').innerHTML = (P.notice || [])[0] ? '<b>NOTICE</b> ' + P.notice[0] : '';

  // 바로가기 (방명록 등)
  $('hsQuick').innerHTML = (H.quick || [['GUESTBOOK 방명록', 'guest']]).map(function (q) {
    return '<button data-open="' + esc(q[1]) + '">' + esc(q[0]) + ' <i>→</i></button>';
  }).join('');
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-open]'); if (b) openK(b.dataset.open);
  });

  // 페어 대표 사진
  if (H.pairImage) $('pairImg').innerHTML = '<img src="' + esc(H.pairImage) + '" alt="' + esc((H.pairNames || []).join(' & ')) + '">';
  $('pairNames').textContent = (H.pairNames || []).join(' × ');
  $('pairCap').textContent = H.pairCaption || '';

  // 흐르는 띠
  var band = (H.band || 'TAKE IT EASY, 宝贝') + ' ✦ ';
  $('hsBand').textContent = $('hsBand2').textContent = band + band + band;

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

  // 시계 · 칩
  function tick() {
    var d = new Date(), p = function (n) { return String(n).padStart(2, '0'); };
    $('hsClock').textContent = p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds());
  }
  function chips() { var v = null; try { v = localStorage.getItem('baobei_chips_v1'); } catch (e) {} $('hsChips').textContent = (v == null ? 300 : parseInt(v, 10) || 0).toLocaleString('en-US'); }
  tick(); chips(); setInterval(tick, 1000);
  addEventListener('storage', chips); addEventListener('hashchange', chips);
})();
