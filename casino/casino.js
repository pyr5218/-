/* 宝贝 casino — 첫 화면(카지노 층) 띄우기
   ─────────────────────────────────────────────
   · 각 층의 디자인·글자는 casino/floors/*.html 에 있어요. 거기서 바로 고쳐요.
       PC 화면: lobby.html, jackpot.html …   폰 화면: m-lobby.html, m-jackpot.html …
   · 층 순서·이름은 아래 FLOORS 에서 바꿔요.
   · 칩은 이 기기 브라우저(localStorage 'baobei_chips_v1')에 저장돼요.
   ───────────────────────────────────────────── */
(function () {
  'use strict';

  var FLOORS = [
    { key: 'home',     label: 'HOME',         zh: '主頁', hidden: true },   // 첫 화면 (아래 줄엔 HOME 버튼으로 따로 있어요)
    { key: 'lobby',    label: 'CASINO',       zh: '大堂' },
    { key: 'jackpot',  label: '01 JACKPOT',   zh: '骰宝' },
    { key: 'sicbo',    label: '01 SIC BO',    zh: '大小' },
    { key: 'poker',    label: '02 POKER',     zh: '撲克' },
    { key: 'lastcall', label: '02 LAST CALL', zh: '毒酒' },
    { key: 'mahjong',  label: '03 MAHJONG',   zh: '麻將' },
    { key: 'chess',    label: '04 CHESS',     zh: '棋' }
  ];
  var DESK = { w: 1280, h: 800, prefix: '' };     // PC 시안 크기
  var PHONE = { w: 390, h: 796, prefix: 'm-' };   // 폰 시안 크기
  var PHONE_HOME = { w: 390, h: 1240, prefix: 'm-', scroll: true }; // 폰 첫 화면은 길어서 세로로 내려 봐요
  var PHONE_MAX = 720;                            // 이 너비 이하면 폰 시안을 써요

  var stage = document.getElementById('stage');
  var frame = document.getElementById('stageFrame');
  var bar = document.getElementById('floorbar');
  var cache = {}, mounted = null, curKey = null, curSize = null, fontsAdded = {}, box = { s: 1, W: 1280, H: 800 };

  function isPhone() { return innerWidth <= PHONE_MAX || innerWidth / innerHeight < 0.8; }
  function pick(src, re) { var m = src.match(re); return m ? m[1] : ''; }
  function load(file) {
    if (cache[file]) return Promise.resolve(cache[file]);
    return fetch('casino/floors/' + file, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error(file); return r.text(); }).then(function (src) {
      var helmet = pick(src, /<helmet>([\s\S]*?)<\/helmet>/);
      return (cache[file] = {
        fonts: (helmet.match(/<link[^>]+>/g) || []),
        css: pick(helmet, /<style>([\s\S]*?)<\/style>/),
        tpl: pick(src, /<\/helmet>([\s\S]*?)<\/x-dc>/),
        logic: pick(src, /<script type="text\/x-dc"[^>]*>([\s\S]*?)<\/script>/)
      });
    });
  }

  /* ── 여백 없이 화면 꽉 채우기 ──
     시안을 화면에 맞게 키운 뒤, 남는 쪽으로 무대 자체를 늘려요.
     가장자리에 붙은 배경·띠는 같이 늘어나고, 나머지 요소는 가운데를 지켜요. */
  function px(v) { return /^-?[\d.]+px$/.test(v) ? parseFloat(v) : null; }
  // 한 축(가로 또는 세로)에서 요소를 얼마나 옮기고(t) 늘릴지(g) 정해요.
  // full: 반대 축을 꽉 채우는 큰 판(배경 기둥 같은 것)이면 안쪽으로도 늘려서 틈이 안 생기게 해요.
  function axis(st, a, b, size, base, d, full) {
    var A = px(st[a]), B = px(st[b]), S = px(st[size]);
    if (A != null && B != null) return { t: 0, g: 0 };              // 양쪽에 붙음 → 저절로 늘어남
    var big = full && S != null && S >= 120;
    if (A != null) {
      var s0 = A <= 0, e0 = S != null && A + S >= base;
      return { t: s0 ? 0 : d, g: (e0 ? d : 0) + (s0 && big ? d : 0) };
    }
    if (B != null) {
      var e1 = B <= 0, s1 = S != null && B + S >= base;
      return { t: e1 ? 0 : -d, g: (s1 ? d : 0) + (e1 && big ? d : 0) };
    }
    return { t: 0, g: 0 };
  }
  function spans(st, a, b, size, base) {
    var A = px(st[a]), B = px(st[b]), S = px(st[size]);
    return (A != null && B != null && A <= 0 && B <= 0) || (A != null && A <= 0 && S != null && S >= base) || (B != null && B <= 0 && S != null && S >= base);
  }
  function spread(host) {
    var root = host.firstElementChild; if (!root) return;
    var base = curSize, dx = (box.W - base.w) / 2, dy = (box.H - base.h) / 2;
    root.style.width = box.W + 'px'; root.style.height = box.H + 'px';
    if (!dx && !dy) return;
    [].forEach.call(root.children, function (el) {
      var st = el.style; if (!st || (st.position !== 'absolute' && st.position !== 'fixed')) return;
      var x = axis(st, 'left', 'right', 'width', base.w, dx, spans(st, 'top', 'bottom', 'height', base.h)),
          y = axis(st, 'top', 'bottom', 'height', base.h, dy, spans(st, 'left', 'right', 'width', base.w));
      if (x.g) st.width = (px(st.width) + x.g) + 'px';
      if (y.g) st.height = (px(st.height) + y.g) + 'px';
      // 오른쪽/아래에 붙은 요소가 늘어나면 왼쪽/위로 자라요 → 따로 옮길 필요 없음
      if (x.t || y.t) st.translate = x.t + 'px ' + y.t + 'px';
    });
  }
  function sizeFor(k) { return isPhone() ? (k === 'home' ? PHONE_HOME : PHONE) : DESK; }
  function fit(noRemount) {
    var size = sizeFor(curKey);
    var bw = frame.clientWidth, bh = frame.clientHeight;
    var s = size.scroll ? bw / size.w : Math.min(bw / size.w, bh / size.h);
    box = { s: s, W: Math.ceil(bw / s), H: Math.max(size.h, Math.ceil(bh / s)) };
    frame.classList.toggle('scroll', !!size.scroll);
    stage.style.width = box.W + 'px'; stage.style.height = box.H + 'px';
    stage.style.transform = 'scale(' + s + ')';
    if (size !== curSize) { var k = curKey; curKey = null; curSize = size; if (k && !noRemount) go(k); else curKey = k; }
    else if (mounted) mounted.redraw();
  }

  function go(key) {
    var f = FLOORS.filter(function (x) { return x.key === key; })[0] || FLOORS[0];
    if (f.key === curKey) return;
    curKey = f.key;
    bar.querySelector('.fb-home').classList.toggle('on', f.key === 'home');
    fit(true);
    var size = curSize, file = size.prefix + f.key + '.html';
    frame.scrollTop = 0;
    bar.querySelectorAll('button[data-floor]').forEach(function (b) {
      var on = b.dataset.floor === f.key; b.classList.toggle('on', on);
      if (on && b.scrollIntoView) b.scrollIntoView({ block: 'nearest', inline: 'center' });
    });
    load(file).then(function (floor) {
      if (curKey !== f.key || curSize !== size) return;
      floor.fonts.forEach(function (l) { if (!fontsAdded[l]) { fontsAdded[l] = 1; document.head.insertAdjacentHTML('beforeend', l); } });
      if (mounted) { mounted.unmount(); mounted = null; }
      var root = stage.shadowRoot || stage.attachShadow({ mode: 'open' });
      root.innerHTML = '<style>:host{display:block;overflow:hidden}\n' + floor.css + '</style><div class="dc-host"></div>';
      floor.after = spread;
      mounted = window.DCMount(root.querySelector('.dc-host'), floor);
    }).catch(function (e) {
      console.error(e);
      var root = stage.shadowRoot || stage.attachShadow({ mode: 'open' });
      root.innerHTML = '<p style="color:#fff;font:14px monospace;padding:40px">층을 불러오지 못했어요: ' + file + '</p>';
    });
  }

  function fromHash() { return (location.hash || '').replace(/^#/, '') || 'home'; }
  addEventListener('hashchange', function () { go(fromHash()); });
  var rt; addEventListener('resize', function () { cancelAnimationFrame(rt); rt = requestAnimationFrame(fit); });

  /* 층 버튼 */
  bar.querySelector('.floors').innerHTML = FLOORS.filter(function (f) { return !f.hidden; }).map(function (f) {
    return '<button data-floor="' + f.key + '"><b>' + f.zh + '</b><span>' + f.label + '</span></button>';
  }).join('');
  bar.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-floor]'); if (!b) return;
    if (b.dataset.floor === 'home') { history.pushState(null, '', '/'); go('home'); }
    else location.hash = b.dataset.floor;
  });

  curKey = fromHash(); if (!FLOORS.some(function (f) { return f.key === curKey; })) curKey = 'home';
  curSize = sizeFor(curKey); var first = curKey; curKey = null;
  go(first);
  addEventListener('popstate', function () { var k = fromHash(); if (k !== curKey) go(k); });
})();
