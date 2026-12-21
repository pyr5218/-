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
    { key: 'poker',    label: '01 POKER',     zh: '撲克' },
    { key: 'mahjong',  label: '02 MAHJONG',   zh: '麻將' },
    { key: 'chess',    label: '03 CHESS',     zh: '棋' },
    { key: 'jackpot',  label: '04 JACKPOT',   zh: '骰宝' },
    { key: 'sicbo',    label: '04 SIC BO',    zh: '大小' },
    { key: 'lastcall', label: '04 LAST CALL', zh: '毒酒' }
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
    helpSync();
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

  /* ── ? 버튼: 게임마다 플레이 가이드 (글은 여기서 고쳐요) ── */
  var GUIDES = {
    lobby: ['THE CASINO 大堂', [
      ['칩', '처음 오면 300칩을 줘요. 칩은 이 기기 브라우저에 저장돼요.'],
      ['단계', '칩이 모이면 다음 단계가 열려요. 01 포커(0) → 02 마작(700) → 03 체스(1,800) → 04 확률 게임(4,000).'],
      ['대출', '칩이 25개 아래로 떨어지면 HOUSE RULES의 버튼으로 딜러에게 100칩을 빌려요.'],
      ['VIP', '10,000칩을 모으면 VIP 宝贝 ROOM이에요.']]],
    poker: ['01 撲克 POKER', [
      ['시작', 'DEAL을 누르면 50칩을 내고 카드 5장을 받아요.'],
      ['고르기', '남길 카드를 눌러 HOLD 해요. 다시 누르면 풀려요.'],
      ['자동 HOLD', '처음 3판만 짝이 맞는 카드를 미리 HOLD 해 줘요. 4판째부터는 직접 골라요.'],
      ['바꾸기', 'DRAW를 누르면 HOLD 안 한 카드만 새로 받아요.'],
      ['배당', '완성된 패가 왼쪽 배당표에 있으면 50칩 × 배수만큼 받아요. 원 페어는 1.5배(75칩), 투 페어부터 더 크게 받아요.']]],
    mahjong: ['02 麻將 MAHJONG', [
      ['짝 맞추기', '패를 하나 누르고, 같은 그림의 패를 하나 더 누르면 짝이 돼서 사라져요. 짝마다 +80칩.'],
      ['틀리면', '다른 그림이면 −30칩이에요.'],
      ['완성', '24장을 다 맞추면 +600칩 보너스.'],
      ['새 판', 'NEW WALL(−100칩)로 패를 새로 섞어요.']]],
    chess: ['03 棋 CHESS', [
      ['목표', '흰색 차례예요. 딱 한 수로 체크메이트를 찾아요.'],
      ['두는 법', '움직일 흰 말을 누르고, 갈 칸을 눌러요.'],
      ['칩', '처음 맞히면 +1,500칩, 이미 푼 문제는 +300칩, 틀리면 −300칩.'],
      ['문제 바꾸기', '목록에서 고르거나 ◀◀ ▶▶ 로 넘겨요.']]],
    jackpot: ['04 骰宝 JACKPOT', [
      ['걸기', 'BET 버튼으로 한 판에 걸 칩(25 / 100 / 250)을 골라요.'],
      ['돌리기', 'SPIN이나 레버를 눌러 릴 3개를 돌려요.'],
      ['배당', '가운데 줄 그림 3개가 같으면 배당표 배수만큼, 2개가 같으면 건 칩의 1.5배를 받아요.']]],
    sicbo: ['04 大小 SIC BO', [
      ['고르기', '小(합 4–10) 또는 大(합 11–17) 중 하나를 골라요.'],
      ['걸기', '칩(25 / 100 / 500)을 골라요.'],
      ['굴리기', '摇 SHAKE로 주사위 3개를 굴려요. 맞히면 건 만큼 더 받아요.'],
      ['豹子', '세 주사위가 모두 같은 숫자면 어느 쪽이든 져요.']]],
    lastcall: ['04 毒酒 LAST CALL', [
      ['시작', 'BUY-IN 200으로 판돈 200칩을 걸고 잔 6개를 채워요.'],
      ['마시기', '잔을 하나 골라 마셔요. 깨끗한 잔이면 판돈이 2배가 돼요.'],
      ['독잔', '독이 든 잔이면 판돈을 전부 잃어요. 잔 하나에는 꼭 독이 있어요.'],
      ['멈추기', '원할 때 CASH OUT 하면 판돈을 칩으로 받아요.']]]
  };
  var helpBtn = document.getElementById('helpBtn'), helpOv = document.getElementById('helpOv');
  function helpSync() { helpBtn.hidden = !GUIDES[curKey]; if (!GUIDES[curKey]) helpOv.hidden = true; }
  function helpOpen() {
    var g = GUIDES[curKey]; if (!g) return;
    helpOv.querySelector('.hg-t').textContent = g[0];
    helpOv.querySelector('.hg-list').innerHTML = g[1].map(function (r, i) {
      return '<li><i>' + String(i + 1).padStart(2, '0') + '</i><b>' + r[0] + '</b><span>' + r[1] + '</span></li>'; }).join('');
    helpOv.hidden = false;
  }
  helpBtn.onclick = helpOpen;
  helpOv.addEventListener('click', function (e) { if (e.target === helpOv || e.target.closest('.hg-x')) helpOv.hidden = true; });
  addEventListener('keydown', function (e) { if (e.key === 'Escape') helpOv.hidden = true; });

  /* 층 이동은 주소창을 바꾸지 않아요 (#poker 같은 게 안 붙어요) */
  function fromHash() { return (location.hash || '').replace(/^#/, '') || 'home'; }
  function clearHash() { if (location.hash && location.hash !== '#admin') history.replaceState(history.state, '', location.pathname + location.search); }
  window.CASINO_GO = function (k) { go(k); clearHash(); };
  // 예전 주소(#poker)로 들어와도 그 층으로 가고, 주소에서는 #을 지워요
  addEventListener('hashchange', function () { if (location.hash) { go(fromHash()); clearHash(); } });
  // 층 안의 링크(<a href="#poker">)는 주소를 안 바꾸고 바로 이동
  stage.addEventListener('click', function (e) {
    var path = e.composedPath ? e.composedPath() : [];
    for (var i = 0; i < path.length; i++) {
      var n = path[i];
      if (n === stage) break;
      if (n.tagName === 'A') {
        var h = n.getAttribute('href') || '';
        if (h.charAt(0) === '#') { e.preventDefault(); go(h.slice(1) || 'lobby'); }
        return;
      }
    }
  });
  var rt; addEventListener('resize', function () { cancelAnimationFrame(rt); rt = requestAnimationFrame(fit); });

  /* 층 버튼 */
  bar.querySelector('.floors').innerHTML = FLOORS.filter(function (f) { return !f.hidden; }).map(function (f) {
    return '<button data-floor="' + f.key + '"><b>' + f.zh + '</b><span>' + f.label + '</span></button>';
  }).join('');
  bar.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-floor]'); if (!b) return;
    go(b.dataset.floor);
  });

  curKey = fromHash(); if (!FLOORS.some(function (f) { return f.key === curKey; })) curKey = 'home';
  curSize = sizeFor(curKey); var first = curKey; curKey = null;
  go(first);
  clearHash();
})();
