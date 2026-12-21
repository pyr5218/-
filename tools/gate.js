/* 관리 도구 잠금: 이 저장소에 쓸 수 있는 GitHub 토큰을 넣어야만 도구 화면이 보여요.
   (토큰은 이 브라우저에만 저장돼요. 확인은 GitHub에 직접 물어봐요.) */
(function () {
  'use strict';
  var C = window.SITE_CONFIG || {}, G = C.github || {};
  var hide = document.createElement('style');
  hide.id = 'admGateHide';
  hide.textContent = 'body > *:not(#admGate) { display: none !important; } body { background: #0b0909 !important; }';
  document.head.appendChild(hide);

  function get(k, s) { try { return (s ? sessionStorage : localStorage).getItem(k) || ''; } catch (e) { return ''; } }
  function put(k, v, s) { try { (s ? sessionStorage : localStorage).setItem(k, v); } catch (e) {} }
  function okCached(t) { return !!t && get('adm_ok', true) === t.slice(-8); }
  function verify(t) {
    if (!G.owner || !G.repo) return Promise.resolve(false);
    return fetch('https://api.github.com/repos/' + G.owner + '/' + G.repo, { headers: { Authorization: 'Bearer ' + t, Accept: 'application/vnd.github+json' } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) { return !!(d && d.permissions && d.permissions.push); })
      .catch(function () { return false; });
  }
  function open() { var h = document.getElementById('admGateHide'); if (h) h.remove(); var g = document.getElementById('admGate'); if (g) g.remove(); }

  function gate(msg) {
    var g = document.createElement('div');
    g.id = 'admGate';
    g.innerHTML =
      '<style>#admGate{position:fixed;inset:0;z-index:2147483647;display:grid;place-items:center;padding:20px;background:#0b0909;color:#f1ece4;' +
      'font-family:"Pretendard Variable",Pretendard,"Noto Sans KR",-apple-system,sans-serif}' +
      '#admGate form{width:min(380px,100%);padding:22px 22px 20px;background:#f1ece4;color:#0b0909;box-shadow:8px 8px 0 #e0112b}' +
      '#admGate .k{margin:0;font:700 11px/1 "Space Mono",monospace;letter-spacing:.3em;color:#c8102e}' +
      '#admGate h1{margin:8px 0 6px;font:700 30px/1.05 "Archivo Narrow","Pretendard Variable",sans-serif;letter-spacing:-.01em}' +
      '#admGate p.h{margin:0 0 14px;font-size:12.5px;line-height:1.6;opacity:.75}' +
      '#admGate input{width:100%;box-sizing:border-box;padding:11px 12px;border:2px solid #0b0909;border-radius:0;background:#fff;font:14px "Space Mono",monospace}' +
      '#admGate button{margin-top:10px;width:100%;padding:12px;border:0;background:#0b0909;color:#f1ece4;font:700 15px "Archivo Narrow",sans-serif;letter-spacing:.16em;cursor:pointer;box-shadow:4px 4px 0 #e0112b}' +
      '#admGate button[disabled]{opacity:.5}#admGate .e{min-height:18px;margin:10px 0 0;font-size:12px;color:#c8102e}</style>' +
      '<form autocomplete="off"><p class="k">ADMIN ONLY · 관리자</p><h1>토큰을 넣어주세요</h1>' +
      '<p class="h">이 홈페이지 저장소에 쓸 수 있는 GitHub 토큰이 있어야 관리 화면이 열려요.</p>' +
      '<input type="password" name="t" placeholder="github_pat_…" aria-label="GitHub 토큰" required>' +
      '<button type="submit">들어가기</button><p class="e" role="alert"></p></form>';
    document.body.appendChild(g);
    var f = g.querySelector('form'), e = g.querySelector('.e'), b = g.querySelector('button');
    if (msg) e.textContent = msg;
    f.onsubmit = function (ev) {
      ev.preventDefault();
      var t = f.t.value.trim(); if (!t) return;
      b.disabled = true; e.textContent = '확인하는 중…';
      verify(t).then(function (ok) {
        b.disabled = false;
        if (!ok) { e.textContent = '이 토큰으로는 들어갈 수 없어요. (저장소 쓰기 권한이 있는 토큰인지 확인해 주세요)'; return; }
        put('gh_token', t); put('adm_ok', t.slice(-8), true);
        location.reload(); // 도구들이 저장된 토큰을 읽고 다시 시작하도록
      });
    };
    setTimeout(function () { f.t.focus(); }, 50);
  }

  function start() {
    var t = get('gh_token').trim();
    if (okCached(t)) return open();
    if (!t) return gate();
    verify(t).then(function (ok) {
      if (ok) { put('adm_ok', t.slice(-8), true); open(); }
      else gate('저장된 토큰이 더 이상 맞지 않아요. 다시 넣어주세요.');
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
