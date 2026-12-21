/* 宝贝 casino — 첫 화면(카지노 층) 띄우기
   ─────────────────────────────────────────────
   · 각 층의 디자인·글자는 casino/floors/*.html 에 있어요. 거기서 바로 고치면 돼요.
   · 층 순서·이름은 아래 FLOORS 에서 바꿔요.
   · 칩은 이 기기 브라우저(localStorage 'baobei_chips_v1')에 저장돼요.
   ───────────────────────────────────────────── */
(function () {
  'use strict';

  var FLOORS = [
    { key: 'lobby',    file: 'lobby.html',    label: 'LOBBY',      zh: '大堂' },
    { key: 'jackpot',  file: 'jackpot.html',  label: '01 JACKPOT', zh: '骰宝' },
    { key: 'sicbo',    file: 'sicbo.html',    label: '01 SIC BO',  zh: '大小' },
    { key: 'poker',    file: 'poker.html',    label: '02 POKER',   zh: '撲克' },
    { key: 'lastcall', file: 'lastcall.html', label: '02 LAST CALL', zh: '毒酒' },
    { key: 'mahjong',  file: 'mahjong.html',  label: '03 MAHJONG', zh: '麻將' },
    { key: 'chess',    file: 'chess.html',    label: '04 CHESS',   zh: '棋' }
  ];
  var W = 1280, H = 800;

  var stage = document.getElementById('stage');
  var frame = document.getElementById('stageFrame');
  var bar = document.getElementById('floorbar');
  var cache = {}, mounted = null, curKey = null, fontsAdded = {};

  function pick(src, re) { var m = src.match(re); return m ? m[1] : ''; }
  function load(f) {
    if (cache[f.key]) return Promise.resolve(cache[f.key]);
    return fetch('casino/floors/' + f.file, { cache: 'no-cache' }).then(function (r) { return r.text(); }).then(function (src) {
      var helmet = pick(src, /<helmet>([\s\S]*?)<\/helmet>/);
      var floor = {
        fonts: (helmet.match(/<link[^>]+>/g) || []),
        css: pick(helmet, /<style>([\s\S]*?)<\/style>/),
        tpl: pick(src, /<\/helmet>([\s\S]*?)<\/x-dc>/),
        logic: pick(src, /<script type="text\/x-dc"[^>]*>([\s\S]*?)<\/script>/)
      };
      return (cache[f.key] = floor);
    });
  }

  function go(key) {
    var f = FLOORS.filter(function (x) { return x.key === key; })[0] || FLOORS[0];
    if (f.key === curKey) return;
    curKey = f.key;
    bar.querySelectorAll('button[data-floor]').forEach(function (b) { b.classList.toggle('on', b.dataset.floor === f.key); });
    load(f).then(function (floor) {
      if (curKey !== f.key) return;
      floor.fonts.forEach(function (l) {
        if (fontsAdded[l]) return; fontsAdded[l] = 1;
        document.head.insertAdjacentHTML('beforeend', l);
      });
      if (mounted) { mounted.unmount(); mounted = null; }
      var root = stage.shadowRoot || stage.attachShadow({ mode: 'open' });
      root.innerHTML = '<style>:host{display:block;width:' + W + 'px;height:' + H + 'px;overflow:hidden}\n' + floor.css + '</style><div class="dc-host"></div>';
      mounted = window.DCMount(root.querySelector('.dc-host'), floor);
    }).catch(function (e) {
      console.error(e);
      var root = stage.shadowRoot || stage.attachShadow({ mode: 'open' });
      root.innerHTML = '<p style="color:#fff;font:14px monospace;padding:40px">층을 불러오지 못했어요: ' + f.file + '</p>';
    });
  }

  function fromHash() { return (location.hash || '').replace(/^#/, '') || 'lobby'; }
  addEventListener('hashchange', function () { go(fromHash()); });

  /* 화면 크기에 맞춰 1280×800 무대를 줄이거나 키워요 */
  function fit() {
    var bw = frame.clientWidth, bh = frame.clientHeight;
    var s = Math.min(bw / W, bh / H);
    stage.style.transform = 'translate(' + Math.round((bw - W * s) / 2) + 'px,' + Math.round((bh - H * s) / 2) + 'px) scale(' + s + ')';
  }
  addEventListener('resize', fit);

  /* 층 버튼 */
  bar.querySelector('.floors').innerHTML = FLOORS.map(function (f) {
    return '<button data-floor="' + f.key + '"><b>' + f.zh + '</b><span>' + f.label + '</span></button>';
  }).join('');
  bar.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-floor]');
    if (b) { location.hash = b.dataset.floor === 'lobby' ? '' : b.dataset.floor; if (b.dataset.floor === 'lobby') go('lobby'); }
  });

  /* 메뉴 서랍 (프로필·로그·방명록 등 원래 홈페이지 메뉴) */
  var drawer = document.getElementById('drawer'), tog = document.getElementById('menuToggle');
  function setDrawer(on) { drawer.classList.toggle('open', on); tog.setAttribute('aria-expanded', on); }
  tog.onclick = function () { setDrawer(!drawer.classList.contains('open')); };
  document.getElementById('drawerClose').onclick = function () { setDrawer(false); };
  document.getElementById('index').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-k]'); if (b) setDrawer(false);
  });

  fit();
  go(fromHash());
})();
