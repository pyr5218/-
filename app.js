/* ─────────────────────────────────────────────
   홈페이지 동작 (뼈대)
   - data/*.json 으로 목록을 만들고, posts/<카테고리>/<id>.html 을 창 안에 띄워요
   - 잠긴 글(관리 도구에서 비밀번호로 잠근 글)은 비밀번호를 넣어야 열려요
   - 관리 토큰이 있는 브라우저에서만 WRITE/EDIT/PHOTO/BANNER 메뉴가 보여요
   디자인은 style.css 에서 바꾸고, 내용은 config.js 와 data/ 에서 바꿔요.
   ───────────────────────────────────────────── */
(function () {
  var C = window.SITE_CONFIG || {};
  var L = C.labels || {};
  var CATS = ['characters', 'diary', 'gallery', 'banners', 'timeline'];
  var POST_CATS = { characters: 1, diary: 1, gallery: 1 };
  var D = {};
  var $ = function (id) { return document.getElementById(id); };

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function label(it) { return it.label || it.name || it.thumbLabel || it.id; }
  function title(k) { return L[k] || (k === 'search' ? 'Search' : k); }
  function tagsOf(it) { return Array.isArray(it.tags) ? it.tags : []; }
  // 제목·이름·한 줄 소개·태그 안에서 찾아요 (글 본문은 찾지 않아요)
  function hit(it, q, tag) {
    if (tag && tagsOf(it).indexOf(tag) < 0) return false;
    if (!q) return true;
    var t = [label(it), it.name, it.blurb, tagsOf(it).join(' ')].join(' ').toLowerCase();
    return q.toLowerCase().split(/\s+/).every(function (w) { return !w || t.indexOf(w) >= 0; });
  }

  document.title = C.title || document.title;
  $('brand').textContent = C.title || 'HOMEPAGE';

  // ── 데이터 불러오기 ──
  var READY = Promise.all(CATS.map(function (k) {
    return fetch('data/' + k + '.json', { cache: 'no-cache' })
      .then(function (r) { return r.ok ? r.json() : []; })
      .catch(function () { return []; })
      .then(function (v) { D[k] = Array.isArray(v) ? v : []; });
  }));

  // 한글 파일명이 Mac에서 NFD로 저장된 경우 한 번 더 찾아봐요
  function fetchPost(cat, id) {
    var p = 'posts/' + cat + '/' + encodeURIComponent(id) + '.html';
    return fetch(p, { cache: 'no-cache' }).then(function (r) {
      if (r.ok) return r.text();
      var n = p.normalize('NFD');
      return n !== p ? fetch(n, { cache: 'no-cache' }).then(function (r2) { if (r2.ok) return r2.text(); throw 0; }) : Promise.reject();
    });
  }
  document.addEventListener('error', function (e) {
    var t = e.target; if (!t || t.tagName !== 'IMG' || t.dataset.nfd) return;
    var s = t.getAttribute('src') || '', n = s.normalize('NFD'); t.dataset.nfd = 1; if (n !== s) t.src = n;
  }, true);

  // ── 잠긴 글 풀기 (tools/encrypt.html, 글쓰기 도구의 잠금과 같은 방식: PBKDF2 + AES-GCM) ──
  function lockedOf(html) { var m = html && html.match(/<div class="locked-post" data-salt="([^"]+)" data-iv="([^"]+)" data-cipher="([^"]+)">/); return m ? { salt: m[1], iv: m[2], cipher: m[3] } : null; }
  function b64(s) { var b = atob(s), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
  function decrypt(l, pw) {
    return crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey'])
      .then(function (k) { return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: b64(l.salt), iterations: 100000, hash: 'SHA-256' }, k, { name: 'AES-GCM', length: 256 }, false, ['decrypt']); })
      .then(function (key) { return crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64(l.iv) }, key, b64(l.cipher)); })
      .then(function (buf) { return new TextDecoder().decode(buf); });
  }

  // ── 팝업 창 ──
  var sheet = $('sheet'), win = $('win'), body = $('body'), cur = null;
  // 화면 방식: 'page'면 창을 본문 자리로 옮기고 늘 열어 둬요 (티스토리처럼)
  var PAGE = C.view === 'page';
  if (PAGE) { document.body.classList.add('mode-page'); document.querySelector('.home').appendChild(sheet); sheet.classList.add('open'); }
  function setHead(t) { $('wttl').textContent = t || ''; $('whd').hidden = !t; }
  function render(html) { body.innerHTML = html; body.scrollTop = 0; runScripts(body); }
  // 글이나 위젯 안의 <script>도 돌아가게 해요 (관리자가 올린 글·config의 위젯만 들어와요)
  function runScripts(root) {
    root.querySelectorAll('script').forEach(function (old) {
      var s = document.createElement('script');
      [].forEach.call(old.attributes, function (a) { s.setAttribute(a.name, a.value); });
      s.textContent = old.textContent; old.replaceWith(s);
    });
  }
  function show() { sheet.classList.add('open'); if (PAGE) scrollTo(0, 0); else $('close').focus(); }
  function close() {
    if (PAGE) return open(C.pageHome || 'profile'); // 'page' 방식은 닫지 않고 첫 화면으로
    sheet.classList.remove('open'); cur = null; nav('/');
    body.querySelectorAll('audio, video').forEach(function (m) { try { m.pause(); } catch (e) {} });
  }
  $('close').onclick = close;
  sheet.addEventListener('click', function (e) { if (e.target === sheet && !PAGE) close(); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape' && !PAGE && sheet.classList.contains('open')) close(); });

  // ── 주소 (예: /diary/글제목) ──
  function nav(path) { if (location.pathname !== path) history.pushState(null, '', path); }
  function route() {
    var parts = location.pathname.replace(/^\/+|\/+$/g, '').split('/').map(function (x) { try { return decodeURIComponent(x); } catch (e) { return x; } });
    if (!parts[0]) {
      if (PAGE) return open(C.pageHome || 'profile', { noNav: true });
      if (sheet.classList.contains('open')) { sheet.classList.remove('open'); cur = null; }
      return;
    }
    if (parts[0] === 'admin') return openAdmin(['post', 'edit', 'upload', 'banner', 'settings'].indexOf(parts[1]) >= 0 ? parts[1] : 'post', true);
    if (parts[1] && POST_CATS[parts[0]]) return openPost(parts[0], parts[1], true);
    open(parts[0], { noNav: true });
  }
  addEventListener('popstate', route);

  // ── 첫 화면 메뉴 ──
  function count(k) {
    if (k === 'banner') return (D.banners || []).length;
    if (k === 'widget') return (C.widgets || []).length;
    if (k === 'guest' || k === 'profile') return '';
    return (D[k] || []).length;
  }
  // GitHub Pages에는 방명록 서버가 없어서 방명록 메뉴를 빼요
  var GH_PAGES = C.host === 'github';
  function shown(k) { return !(GH_PAGES && k === 'guest'); }
  function buildMenu() {
    var ix = $('index');
    (C.menu || []).map(function (m) { return m.sub ? Object.assign({}, m, { sub: m.sub.filter(shown) }) : m; })
      .filter(function (m) { return m.sub ? m.sub.length : shown(m.key); })
      .forEach(function (m, i) {
      var li = document.createElement('li'), b = document.createElement('button');
      var n = m.sub ? m.sub.length : count(m.key);
      b.innerHTML = '<i>' + String(i).padStart(2, '0') + '</i><span>' + esc(m.title || title(m.key)) + '</span>' + (n !== '' ? '<sup>(' + n + ')</sup>' : '');
      li.appendChild(b);
      if (m.sub) {
        var sub = document.createElement('div'); sub.className = 'subcat';
        sub.innerHTML = m.sub.map(function (k, j) { var c = count(k); return '<button data-k="' + esc(k) + '"><i>' + String(j + 1).padStart(2, '0') + '</i>' + esc(title(k)) + (c !== '' ? '<sup>(' + c + ')</sup>' : '') + '</button>'; }).join('');
        sub.querySelectorAll('button').forEach(function (sb) { sb.onclick = function () { open(sb.dataset.k); }; });
        b.setAttribute('aria-expanded', 'false');
        b.onclick = function () {
          var on = !li.classList.contains('open');
          ix.querySelectorAll('li.open').forEach(function (o) { o.classList.remove('open'); o.firstChild.setAttribute('aria-expanded', 'false'); });
          li.classList.toggle('open', on); b.setAttribute('aria-expanded', on);
        };
        li.appendChild(sub);
      } else { b.dataset.k = m.key; b.onclick = function () { open(m.key); }; }
      ix.appendChild(li);
    });
  }

  // 'page' 방식에서 지금 보고 있는 메뉴를 표시해요
  function markMenu(k) { document.querySelectorAll('#index [data-k]').forEach(function (b) { b.classList.toggle('on', b.dataset.k === k); }); }

  // ── 창 열기 ──
  function open(k, o) {
    o = o || {};
    cur = k;
    if (!o.noNav) nav('/' + k);
    $('wurl').textContent = (C.urlLabel || location.host) + '/' + k;
    win.className = 'win w-' + k;
    markMenu(k);
    setHead(title(k));
    if (k === 'profile') profileView();
    else if (k === 'timeline') timelineView();
    else if (k === 'banner') bannerView();
    else if (k === 'guest') guestView();
    else if (k === 'widget') widgetView(0);
    else if (k === 'gallery') galleryView(0, C.galleryGroups && C.galleryGroups[0] ? C.galleryGroups[0][0] : 'A');
    else if (k === 'characters') charactersView();
    else if (k === 'search') searchView(o.q || '');
    else if (POST_CATS[k]) listView(k, 0);
    else { setHead(''); render('<p class="empty">없는 페이지예요.</p>'); }
    if (!sheet.classList.contains('open')) show();
  }

  window.SITE_OPEN = function (k) { open(k); }; // 첫 화면의 바로가기 버튼(방명록 등)이 써요

  var LOCK = '<span class="lock" aria-label="잠김"><svg viewBox="0 0 12 14" width="11" height="13" aria-hidden="true" style="vertical-align:-1px"><path d="M3 6.5V4.2a3 3 0 0 1 6 0v2.3" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="1" y="6.2" width="10" height="7.6" rx="1" fill="currentColor"/></svg></span>';
  var PIN = '<svg viewBox="0 0 14 14" width="12" height="12" aria-hidden="true" style="vertical-align:-1px"><path d="M8.6 1 13 5.4l-1.3 1.3-1-.4-2.4 2.4.3 2.7-1.2 1.2-2.6-2.6L1.6 13 1 12.4l3.2-3.2-2.6-2.6 1.2-1.2 2.7.3 2.4-2.4-.4-1z" fill="currentColor"/></svg>';

  function pager(pg, pages, attr) {
    if (pages < 2) return '';
    return '<nav class="pager"><button ' + attr + '="' + (pg - 1) + '"' + (pg ? '' : ' disabled') + '>← prev</button><span>' + (pg + 1) + ' / ' + pages + '</span><button ' + attr + '="' + (pg + 1) + '"' + (pg < pages - 1 ? '' : ' disabled') + '>next →</button></nav>';
  }

  // 글 목록 (diary): 검색칸, 태그, 고정 글(핀)이 있어요
  function listView(k, pg, q, tag) {
    var src = D[k] || [], num = {}, per = C.perPage || 12;
    src.forEach(function (it, i) { num[it.id] = src.length - i; });
    var tagCount = {};
    src.forEach(function (it) { tagsOf(it).forEach(function (t) { tagCount[t] = (tagCount[t] || 0) + 1; }); });
    var tags = Object.keys(tagCount).sort(function (a, b) { return tagCount[b] - tagCount[a] || a.localeCompare(b); });
    q = q || ''; tag = tag || '';
    render(src.length ? '<div class="lbar"><input type="search" class="lq" placeholder="이 카테고리에서 찾기" value="' + esc(q) + '">' +
      (tags.length ? '<nav class="tags">' + tags.map(function (t) { return '<button data-tag="' + esc(t) + '"' + (t === tag ? ' class="on"' : '') + '>#' + esc(t) + '</button>'; }).join('') + '</nav>' : '') +
      '</div><div class="lres"></div>' : '<p class="empty">아직 글이 없어요.</p>');
    if (!src.length) return;
    var box = body.querySelector('.lres'), qi = body.querySelector('.lq');
    function draw(p) {
      var found = src.filter(function (it) { return hit(it, q, tag); });
      var all = found.filter(function (it) { return it.pinned; }).concat(found.filter(function (it) { return !it.pinned; }));
      var pages = Math.max(1, Math.ceil(all.length / per));
      p = Math.max(0, Math.min(p, pages - 1));
      var items = all.slice(p * per, p * per + per);
      box.innerHTML = items.length
        ? '<ol class="rows">' + items.map(function (it) { return '<li' + (it.pinned ? ' class="pinned"' : '') + '><button data-id="' + esc(it.id) + '"><i>' + (it.pinned ? PIN : String(num[it.id]).padStart(2, '0')) + '</i><span>' + esc(label(it)) + '</span>' + (it.locked ? LOCK : '') + '</button></li>'; }).join('') + '</ol>' + pager(p, pages, 'data-pg')
        : '<p class="empty">찾는 글이 없어요.</p>';
      box.querySelectorAll('[data-id]').forEach(function (b) { b.onclick = function () { openPost(k, b.dataset.id); }; });
      box.querySelectorAll('[data-pg]').forEach(function (b) { b.onclick = function () { draw(+b.dataset.pg); body.scrollTop = 0; }; });
    }
    qi.oninput = function () { q = qi.value.trim(); draw(0); };
    body.querySelectorAll('[data-tag]').forEach(function (b) { b.onclick = function () {
      tag = tag === b.dataset.tag ? '' : b.dataset.tag;
      body.querySelectorAll('[data-tag]').forEach(function (x) { x.classList.toggle('on', x.dataset.tag === tag); });
      draw(0);
    }; });
    draw(pg || 0);
  }

  // 전체 검색: 글·갤러리·캐릭터의 제목과 태그에서 찾아요
  function searchView(q) {
    var CATS_S = ['diary', 'gallery', 'characters'];
    render('<div class="lbar"><input type="search" class="lq" placeholder="제목이나 태그로 찾기" value="' + esc(q) + '"></div><div class="lres"></div>');
    var box = body.querySelector('.lres'), qi = body.querySelector('.lq');
    function draw() {
      q = qi.value.trim();
      if (!q) { box.innerHTML = '<p class="empty">찾을 말을 넣어주세요. 제목과 태그에서 찾아요.</p>'; return; }
      var out = CATS_S.map(function (c) {
        var f = (D[c] || []).filter(function (it) { return hit(it, q, ''); });
        return f.length ? '<section class="sres"><h4>' + esc(title(c)) + ' <small>' + f.length + '</small></h4><ol class="rows">' + f.slice(0, 50).map(function (it) {
          return '<li><button data-c="' + c + '" data-id="' + esc(it.id) + '"><span>' + esc(label(it)) + '</span>' + (tagsOf(it).length ? '<small class="rtags">' + tagsOf(it).map(function (t) { return '#' + esc(t); }).join(' ') + '</small>' : '') + (it.locked ? LOCK : '') + '</button></li>';
        }).join('') + '</ol></section>' : '';
      }).join('');
      box.innerHTML = out || '<p class="empty">찾는 글이 없어요.</p>';
      box.querySelectorAll('[data-id]').forEach(function (b) { b.onclick = function () { openPost(b.dataset.c, b.dataset.id); }; });
    }
    qi.oninput = draw; draw();
    setTimeout(function () { try { qi.focus(); } catch (e) {} }, 0);
  }

  // 캐릭터 카드
  function charactersView() {
    var all = D.characters || [];
    render(all.length
      ? '<div class="cards">' + all.map(function (c, i) {
        return '<div class="cwrap"><button class="card" data-id="' + esc(c.id) + '"><span class="thumb">' + (c.thumb ? '<img src="' + esc(c.thumb) + '" alt="">' : '') + '</span>' +
          '<small>' + (c.thumbLabel || '') + '</small><b>' + esc(c.name || c.id) + '</b></button>' +
          '<button class="cprompt" data-p="' + i + '">PROMPT <i>→</i></button></div>';
      }).join('') + '</div>'
      : '<p class="empty">아직 캐릭터가 없어요.</p>');
    body.querySelectorAll('[data-id]').forEach(function (b) { b.onclick = function () { openPost('characters', b.dataset.id); }; });
    body.querySelectorAll('[data-p]').forEach(function (b) { b.onclick = function () { promptView(all[+b.dataset.p]); }; });
  }

  // 캐릭터 디자인 프롬프트: 외형 · 의상 (data/characters.json 의 promptLook / promptOutfit)
  function promptView(c) {
    win.className = 'win w-prompt'; setHead('');
    function box(k, en, ko, txt) {
      return '<section class="pbox"><header><span class="pk">' + en + '</span><b>' + ko + '</b><button class="pcopy" data-copy="' + k + '">COPY</button></header>' +
        '<p class="ptxt" data-t="' + k + '">' + (txt ? esc(txt) : '<span class="empty">아직 비어 있어요. 관리 화면 → 설정 → 캐릭터에서 적어요.</span>') + '</p></section>';
    }
    render('<button class="pback" data-back>← CHARACTERS</button><p class="pname"><small>DESIGN PROMPT</small>' + esc(c.name || c.id) + '</p>' +
      '<div class="pboxes">' + box('look', 'LOOK', '외형', c.promptLook) + box('outfit', 'OUTFIT', '의상', c.promptOutfit) + '</div>');
    body.querySelector('[data-back]').onclick = function () { open('characters'); };
    var T = { look: c.promptLook || '', outfit: c.promptOutfit || '' };
    body.querySelectorAll('[data-copy]').forEach(function (b) { b.onclick = function () {
      var t = T[b.dataset.copy]; if (!t) return;
      (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { b.textContent = 'COPIED'; setTimeout(function () { b.textContent = 'COPY'; }, 1200); }, function () {});
    }; });
  }

  // 갤러리 (config의 galleryGroups로 탭이 나뉘어요)
  function galleryView(pg, g) {
    var G = C.galleryGroups || [['A', 'ALL']];
    var all = (D.gallery || []).filter(function (x) { return G.length < 2 || (x.group || G[0][0]) === g; });
    var per = (C.perPage || 12) * 2, pages = Math.max(1, Math.ceil(all.length / per));
    pg = Math.max(0, Math.min(pg, pages - 1));
    var items = all.slice(pg * per, pg * per + per);
    var tabs = G.length > 1 ? '<nav class="tabs">' + G.map(function (t) { return '<button data-g="' + esc(t[0]) + '"' + (t[0] === g ? ' class="on"' : '') + '>' + esc(t[1]) + '</button>'; }).join('') + '</nav>' : '';
    var GS = C.gallery || {}, list = GS.style === 'list';
    function thumb(it) { return it.thumb ? '<img src="' + esc(it.thumb) + '" alt="" loading="lazy"' + (it.blur ? ' class="blur"' : '') + '>' : '<span class="noimg"></span>'; }
    var html = list
      // 목록형: 작은 썸네일 + 제목 한 줄씩
      ? '<ol class="rows glist">' + items.map(function (it) { return '<li><button data-id="' + esc(it.id) + '"><span class="gthumb">' + thumb(it) + '</span><span>' + esc(label(it)) + '</span>' + (it.locked ? LOCK : '') + '</button></li>'; }).join('') + '</ol>'
      // 사진형: 썸네일 바둑판 (비율·칸 수는 config.js의 gallery에서)
      : '<div class="grid ggrid" style="--ratio:' + esc(GS.ratio || '1/1') + ';--cols:' + (+GS.columns || 4) + '">' + items.map(function (it) { return '<button class="gitem" data-id="' + esc(it.id) + '">' + (it.locked ? LOCK : '') + thumb(it) + '<small>' + esc(label(it)) + '</small></button>'; }).join('') + '</div>';
    render(tabs + (items.length ? html + pager(pg, pages, 'data-pg') : '<p class="empty">아직 사진이 없어요.</p>'));
    body.querySelectorAll('[data-g]').forEach(function (b) { b.onclick = function () { galleryView(0, b.dataset.g); }; });
    body.querySelectorAll('[data-pg]').forEach(function (b) { b.onclick = function () { galleryView(+b.dataset.pg, g); }; });
    body.querySelectorAll('[data-id]').forEach(function (b) { b.onclick = function () { openPost('gallery', b.dataset.id); }; });
  }

  // 글 하나 열기
  function openPost(cat, id, fromRoute) {
    if (!fromRoute) nav('/' + cat + '/' + encodeURIComponent(id));
    cur = cat;
    var list = D[cat] || [], i = -1;
    list.forEach(function (x, j) { if (x.id === id) i = j; });
    var it = list[i] || { id: id };
    $('wurl').textContent = (C.urlLabel || location.host) + '/' + cat + '/' + id;
    win.className = 'win w-post w-' + cat;
    markMenu(cat);
    setHead('');
    var back = '<button class="back" data-back>← ' + esc(title(cat)) + '</button>';
    var head = back + (cat === 'diary' ? '<h2 class="ptitle">' + esc(label(it)) + '</h2>' : ''); // 다른 카테고리 글은 본문 안에 제목 틀이 이미 있어요
    var foot = cat === 'characters' ? '' : '<nav class="pn">' +
      (list[i + 1] ? '<button data-go="' + esc(list[i + 1].id) + '"><small>이전 글</small>' + esc(label(list[i + 1])) + '</button>' : '<span></span>') +
      (list[i - 1] ? '<button data-go="' + esc(list[i - 1].id) + '"><small>다음 글</small>' + esc(label(list[i - 1])) + '</button>' : '<span></span>') + '</nav>';
    foot += C.footer ? '<footer class="wft">' + esc(C.footer) + '</footer>' : '';
    function wire() {
      var b = body.querySelector('[data-back]'); if (b) b.onclick = function () { open(cat); };
      body.querySelectorAll('[data-go]').forEach(function (x) { x.onclick = function () { openPost(cat, x.dataset.go); }; });
    }
    var ptags = tagsOf(it).length ? '<nav class="tags ptags">' + tagsOf(it).map(function (t) { return '<button data-tag="' + esc(t) + '">#' + esc(t) + '</button>'; }).join('') + '</nav>' : '';
    function showHtml(html) {
      render(head + '<article class="post">' + html + '</article>' + ptags + foot); wire();
      body.querySelectorAll('.ptags [data-tag]').forEach(function (b) { b.onclick = function () { if (cat === 'diary') { nav('/' + cat); cur = cat; setHead(title(cat)); win.className = 'win w-' + cat; listView(cat, 0, '', b.dataset.tag); } else open('search', { q: b.dataset.tag }); }; });
      zoomable(body.querySelector('.post'));
    }
    render(head + '<p class="empty">불러오는 중…</p>'); wire();
    if (!sheet.classList.contains('open')) show();
    fetchPost(cat, id).then(function (html) {
      var lk = lockedOf(html);
      if (!lk) return showHtml(html);
      render(head + '<form class="gate"><p>' + LOCK + ' 비밀번호를 넣어야 볼 수 있는 글이에요.</p><input type="password" placeholder="비밀번호" autocomplete="off"><button>열기</button><p class="err" hidden>비밀번호가 달라요.</p></form>'); wire();
      var f = body.querySelector('.gate');
      f.querySelector('input').focus();
      f.onsubmit = function (e) {
        e.preventDefault();
        decrypt(lk, f.querySelector('input').value).then(showHtml, function () { f.querySelector('.err').hidden = false; });
      };
    }, function () { showHtml('<p class="empty">글을 찾지 못했어요.</p>'); });
  }

  // 프로필
  function profileView() {
    var P = C.profile || {};
    render('<div class="profile">' + (P.image ? '<img class="pimg" src="' + esc(P.image) + '" alt="">' : '') +
      '<section><h4>' + (P.name || '') + '</h4><ol>' + (P.lines || []).map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ol></section>' +
      ((P.notice || []).length ? '<section><h4>NOTICE</h4>' + P.notice.map(function (t) { return '<p>' + t + '</p>'; }).join('') + '</section>' : '') +
      ((C.links || []).length ? '<nav class="links">' + C.links.map(function (l) { return '<a href="' + esc(l[1]) + '" target="_blank" rel="noopener">' + esc(l[0]) + ' ↗</a>'; }).join('') + '</nav>' : '') +
      '</div>');
  }

  // 타임라인 (data/timeline.json: { date, title, text })
  function timelineView() {
    var all = (D.timeline || []).filter(function (x) { return x && (x.title || x.text || x.date); });
    render(all.length
      ? '<ol class="timeline">' + all.map(function (x) { return '<li><time>' + esc(x.date) + '</time><b>' + esc(x.title) + '</b>' + (x.text ? '<p>' + esc(x.text) + '</p>' : '') + '</li>'; }).join('') + '</ol>'
      : '<p class="empty">아직 기록이 없어요.</p>');
  }

  // 배너 (data/banners.json: { img, name, link, mine })
  function bannerView() {
    var all = D.banners || [], mine = all.filter(function (b) { return b.mine; })[0], fr = all.filter(function (b) { return !b.mine; });
    function card(b) { var im = b.img ? '<img src="' + esc(b.img) + '" alt="' + esc(b.name || '') + '" loading="lazy">' : '<span class="noimg"></span>'; return b.link ? '<a href="' + esc(b.link) + '" target="_blank" rel="noopener">' + im + '</a>' : im; }
    render('<div class="banners">' +
      (mine ? '<section class="mine"><h4>MY BANNER</h4>' + card(mine) + (mine.img ? '<a class="dl" href="' + esc(mine.img) + '" download>배너 받기</a>' : '') + '</section>' : '') +
      '<section><h4>LINKS</h4>' + (fr.length ? '<div class="blist">' + fr.map(card).join('') + '</div>' : '<p class="empty">아직 없어요.</p>') + '</section></div>');
  }

  // 방명록: 티스토리처럼 사이트 안에서 쓰고 읽어요 (api/guestbook.js 가 저장해요)
  function fmtDate(iso) { var d = new Date(iso), p = function (v) { return String(v).padStart(2, '0'); }; return isNaN(d) ? '' : d.getFullYear() + '.' + p(d.getMonth() + 1) + '.' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes()); }
  function gbApi(method, data) {
    var h = { Accept: 'application/json' }, t = tok(); if (t) h['x-admin-token'] = t;
    if (data) h['Content-Type'] = 'application/json';
    return fetch('/api/guestbook', { method: method, headers: h, body: data ? JSON.stringify(data) : undefined, cache: 'no-store' })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw j; return j; }); });
  }
  function guestView(pg) {
    pg = pg || 0;
    if (GH_PAGES) { render('<p class="empty">이 사이트에서는 방명록을 쓰지 않아요.</p>'); return; }
    var GB = C.guestbook || {};
    var form = '<form class="gb-form">' + (GB.hint ? '<p class="hint">' + esc(GB.hint) + '</p>' : '') +
      '<div class="gb-row"><input name="name" maxlength="20" placeholder="이름" required><input name="password" type="password" minlength="4" placeholder="비밀번호 (지울 때 써요)" required></div>' +
      '<textarea name="text" rows="4" maxlength="1000" placeholder="남기고 싶은 말을 적어주세요" required></textarea>' +
      '<input name="website" tabindex="-1" autocomplete="off" class="gb-hp" aria-hidden="true">' +
      '<div class="gb-row"><label><input type="checkbox" name="secret"> 비밀글 (주인만 봐요)</label><button>남기기</button></div><p class="status" aria-live="polite"></p></form>';
    render(form + '<div class="gb-list"><p class="empty">불러오는 중…</p></div>');
    var f = body.querySelector('.gb-form'), st = f.querySelector('.status'), box = body.querySelector('.gb-list');
    var F = f.elements;
    f.onsubmit = function (e) {
      e.preventDefault(); st.textContent = '남기는 중…';
      gbApi('POST', { action: 'add', name: F.name.value, password: F.password.value, text: F.text.value, secret: F.secret.checked, website: F.website.value })
        .then(function () { F.text.value = ''; F.secret.checked = false; st.textContent = ''; load(0); }, function (j) { st.textContent = (j && j.message) || '남기지 못했어요. 잠시 뒤에 다시 해주세요.'; });
    };
    function load(p) {
      gbApi('GET').then(function (d) { draw(d.entries || [], !!d.owner, p); }, function (j) {
        box.innerHTML = '<p class="empty">' + esc((j && j.message) || '방명록을 불러오지 못했어요.') + '</p>';
      });
    }
    function draw(all, owner, p) {
      var per = C.perPage || 12, pages = Math.max(1, Math.ceil(all.length / per));
      p = Math.max(0, Math.min(p, pages - 1));
      var items = all.slice(p * per, p * per + per);
      box.innerHTML = (items.length ? '<ol class="gb-items">' + items.map(function (e) {
        var hidden = e.text == null;
        return '<li data-gid="' + esc(e.id) + '"><div class="gb-head"><b>' + esc(e.name) + '</b><time>' + fmtDate(e.date) + '</time>' + (e.secret ? '<span class="gb-secret">비밀글</span>' : '') +
          '<span class="gb-acts">' + (owner ? '<button data-reply>답글</button>' : '') + '<button data-del>삭제</button></span></div>' +
          '<p class="gb-text">' + (hidden ? LOCK + ' 비밀글이에요.' : esc(e.text).replace(/\n/g, '<br>')) + '</p>' +
          (e.reply && e.reply.text != null ? '<div class="gb-reply"><small>↳ 주인 · ' + fmtDate(e.reply.date) + '</small><p>' + esc(e.reply.text).replace(/\n/g, '<br>') + '</p></div>' : '') +
          (owner ? '<form class="gb-rform" hidden><textarea rows="2" maxlength="1000" placeholder="답글 (비우고 저장하면 답글이 지워져요)">' + esc(e.reply && e.reply.text || '') + '</textarea><button>저장</button></form>' : '') + '</li>';
      }).join('') + '</ol>' : '<p class="empty">아직 남겨진 글이 없어요.</p>') + pager(p, pages, 'data-gpg');
      box.querySelectorAll('[data-gpg]').forEach(function (b) { b.onclick = function () { draw(all, owner, +b.dataset.gpg); }; });
      box.querySelectorAll('li[data-gid]').forEach(function (li) {
        var id = li.dataset.gid, rb = li.querySelector('[data-reply]'), rf = li.querySelector('.gb-rform');
        li.querySelector('[data-del]').onclick = function () {
          var pw = owner ? '' : prompt('글을 남길 때 쓴 비밀번호를 넣어주세요');
          if (!owner && !pw) return; if (owner && !confirm('이 글을 지울까요?')) return;
          gbApi('POST', { action: 'delete', id: id, password: pw }).then(function () { load(p); }, function (j) { alert((j && j.message) || '지우지 못했어요.'); });
        };
        if (rb) rb.onclick = function () { rf.hidden = !rf.hidden; if (!rf.hidden) rf.querySelector('textarea').focus(); };
        if (rf) rf.onsubmit = function (e) {
          e.preventDefault();
          gbApi('POST', { action: 'reply', id: id, text: rf.querySelector('textarea').value }).then(function () { load(p); }, function (j) { alert((j && j.message) || '저장하지 못했어요.'); });
        };
      });
    }
    load(pg);
  }

  // 위젯 칸: config.widgets 하나가 탭 하나예요. 내용은 키트를 받은 사람이 채워요.
  function widgetView(i) {
    var W = C.widgets || [];
    if (!W.length) return render('<p class="empty">아직 위젯이 없어요. config.js의 widgets에 원하는 위젯을 넣어주세요.</p>');
    i = Math.max(0, Math.min(i, W.length - 1));
    render((W.length > 1 ? '<nav class="tabs">' + W.map(function (w, j) { return '<button data-w="' + j + '"' + (j === i ? ' class="on"' : '') + '>' + esc(w.tab || ('WIDGET ' + (j + 1))) + '</button>'; }).join('') + '</nav>' : '') +
      '<div class="widget">' + (W[i].html || '') + '</div>');
    body.querySelectorAll('[data-w]').forEach(function (b) { b.onclick = function () { widgetView(+b.dataset.w); }; });
  }
  function homeWidgets() {
    var host = $('homeWidgets'), W = (C.widgets || []).filter(function (w) { return w.home; });
    host.hidden = !W.length;
    host.innerHTML = W.map(function (w) { return '<div class="widget">' + (w.html || '') + '</div>'; }).join('');
    runScripts(host);
  }

  // ── 사진 크게 보기: 글 안의 사진을 누르면 화면 가득 펼쳐져요 (← → 키, 옆으로 밀기, ESC) ──
  var lb = document.createElement('div');
  lb.className = 'lb'; lb.hidden = true;
  lb.innerHTML = '<button class="lb-x" aria-label="닫기">×</button><button class="lb-p" aria-label="이전 사진">‹</button><img alt=""><button class="lb-n" aria-label="다음 사진">›</button><span class="lb-c"></span>';
  document.body.appendChild(lb);
  var lbImgs = [], lbI = 0, lbImg = lb.querySelector('img');
  function lbShow(i) {
    lbI = (i + lbImgs.length) % lbImgs.length;
    lbImg.src = lbImgs[lbI].currentSrc || lbImgs[lbI].src;
    lb.querySelector('.lb-c').textContent = lbImgs.length > 1 ? (lbI + 1) + ' / ' + lbImgs.length : '';
    lb.classList.toggle('one', lbImgs.length < 2);
  }
  function lbClose() { lb.hidden = true; lbImg.removeAttribute('src'); document.documentElement.classList.remove('lb-open'); }
  function zoomable(root) {
    if (!root) return;
    var imgs = [].filter.call(root.querySelectorAll('img'), function (im) { return !im.closest('a, button') && !im.classList.contains('nozoom'); });
    imgs.forEach(function (im, i) { im.classList.add('zoom'); im.onclick = function () { lbImgs = imgs; lb.hidden = false; document.documentElement.classList.add('lb-open'); lbShow(i); }; });
  }
  lb.querySelector('.lb-x').onclick = lbClose;
  lb.querySelector('.lb-p').onclick = function () { lbShow(lbI - 1); };
  lb.querySelector('.lb-n').onclick = function () { lbShow(lbI + 1); };
  lb.addEventListener('click', function (e) { if (e.target === lb) lbClose(); });
  addEventListener('keydown', function (e) {
    if (lb.hidden) return;
    if (e.key === 'Escape') lbClose(); else if (e.key === 'ArrowLeft') lbShow(lbI - 1); else if (e.key === 'ArrowRight') lbShow(lbI + 1); else return;
    e.stopImmediatePropagation(); e.preventDefault();
  }, true);
  var tx = null;
  lb.addEventListener('touchstart', function (e) { tx = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', function (e) { if (tx == null) return; var dx = e.changedTouches[0].clientX - tx; tx = null; if (Math.abs(dx) > 40) lbShow(lbI + (dx < 0 ? 1 : -1)); });

  // ── 위쪽 버튼: 검색, 밝게·어둡게 ──
  $('searchBtn').onclick = function () { open('search'); };
  var mb = $('modeBtn'), TH = C.theme || {};
  if (TH.toggle !== false && window.SiteTheme) {
    mb.hidden = false;
    var mIcon = function () { mb.textContent = SiteTheme.mode() === 'dark' ? '☀' : '☾'; };
    mIcon();
    mb.onclick = function () { SiteTheme.set(SiteTheme.mode() === 'dark' ? 'light' : 'dark'); mIcon(); };
  }

  // ── 관리: 토큰이 이 저장소에 쓸 수 있을 때만 메뉴가 보여요 ──
  var G = C.github || {};
  function tok() { try { return localStorage.getItem('gh_token') || ''; } catch (e) { return ''; } }
  function admSync() {
    var t = tok(); $('adm').hidden = true;
    if (!t || !G.owner || !G.repo) return;
    var ck = ''; try { ck = sessionStorage.getItem('adm_ok') || ''; } catch (e) {}
    if (ck && ck === t.slice(-8)) { $('adm').hidden = false; return; }
    fetch('https://api.github.com/repos/' + G.owner + '/' + G.repo, { headers: { Authorization: 'Bearer ' + t, Accept: 'application/vnd.github+json' } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d || !d.permissions || !d.permissions.push) return;
        $('adm').hidden = false;
        try { sessionStorage.setItem('adm_ok', t.slice(-8)); } catch (e) {}
      }).catch(function () {});
  }
  // 관리 화면 잠금: 이 저장소에 쓸 수 있는 토큰이 확인돼야만 창이 열려요
  function admOk() { var t = tok(), ck = ''; try { ck = sessionStorage.getItem('adm_ok') || ''; } catch (e) {} return !!t && ck === t.slice(-8); }
  function admVerify(t) {
    if (!G.owner || !G.repo) return Promise.resolve(false);
    return fetch('https://api.github.com/repos/' + G.owner + '/' + G.repo, { headers: { Authorization: 'Bearer ' + t, Accept: 'application/vnd.github+json' } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) { return !!(d && d.permissions && d.permissions.push); }).catch(function () { return false; });
  }
  function admGate(tab, msg) {
    win.className = 'win w-gate'; setHead('');
    render('<form class="admgate" autocomplete="off"><p class="k">ADMIN ONLY · 관리자</p><h3>토큰을 넣어주세요</h3>' +
      '<p class="h">이 홈페이지 저장소에 쓸 수 있는 GitHub 토큰이 있어야 관리 화면이 열려요.</p>' +
      '<input type="password" name="t" placeholder="github_pat_…" aria-label="GitHub 토큰" required><button type="submit">들어가기</button><p class="e" role="alert">' + esc(msg || '') + '</p></form>');
    var f = body.querySelector('form'), e = f.querySelector('.e'), b = f.querySelector('button');
    f.onsubmit = function (ev) {
      ev.preventDefault(); var t = f.t.value.trim(); if (!t) return;
      b.disabled = true; e.textContent = '확인하는 중…';
      admVerify(t).then(function (ok) {
        b.disabled = false;
        if (!ok) { e.textContent = '이 토큰으로는 들어갈 수 없어요. (저장소 쓰기 권한이 있는 토큰인지 확인해 주세요)'; return; }
        try { localStorage.setItem('gh_token', t); sessionStorage.setItem('adm_ok', t.slice(-8)); } catch (x) {}
        admSync(); openAdmin(tab, true);
      });
    };
    if (!sheet.classList.contains('open')) show();
    setTimeout(function () { f.t.focus(); }, 50);
  }
  function openAdmin(tab, fromRoute) {
    if (!fromRoute) nav('/admin' + (tab && tab !== 'post' ? '/' + tab : ''));
    cur = 'admin';
    if (!admOk()) {
      var t = tok();
      if (!t) return admGate(tab);
      $('wurl').textContent = ''; win.className = 'win w-gate'; setHead(''); render('<p class="empty">확인하는 중…</p>'); if (!sheet.classList.contains('open')) show();
      return admVerify(t).then(function (ok) {
        if (cur !== 'admin') return;
        if (ok) { try { sessionStorage.setItem('adm_ok', t.slice(-8)); } catch (x) {} openAdmin(tab, true); }
        else admGate(tab, '저장된 토큰이 더 이상 맞지 않아요. 다시 넣어주세요.');
      });
    }
    var T = [['post', '글쓰기'], ['edit', '글 수정'], ['upload', '사진 업로드'], ['banner', '배너'], ['settings', '설정']];
    $('wurl').textContent = (C.urlLabel || location.host) + '/admin';
    win.className = 'win w-admin'; setHead('');
    render('<nav class="tabs">' + T.map(function (t) { return '<button data-t="' + t[0] + '"' + (t[0] === tab ? ' class="on"' : '') + '>' + t[1] + '</button>'; }).join('') +
      (tok() ? '<button data-out>로그아웃</button>' : '') + '</nav><iframe class="admframe" src="/tools/' + tab + '.html?embed=1&v=' + Date.now() + '" title="관리"></iframe>');
    body.querySelectorAll('[data-t]').forEach(function (b) { b.onclick = function () { openAdmin(b.dataset.t, true); }; });
    var o = body.querySelector('[data-out]');
    if (o) o.onclick = function () { if (!confirm('이 브라우저에서 관리 메뉴를 끌까요? (토큰이 지워져요)')) return; try { localStorage.removeItem('gh_token'); sessionStorage.removeItem('adm_ok'); } catch (e) {} admSync(); close(); };
    if (!sheet.classList.contains('open')) show();
  }
  document.querySelectorAll('[data-adm]').forEach(function (b) { b.onclick = function () { openAdmin(b.dataset.adm); }; });
  addEventListener('storage', function (e) { if (e.key === 'gh_token') admSync(); });

  // ── 배경음악 (config.music) ──
  function player() {
    var T = C.music || [];
    if (!T.length) return;
    $('player').hidden = false;
    var ti = 0, au = $('au'), lyr = $('lyr'), spans = [], line = -1;
    function load(i) {
      ti = (i + T.length) % T.length; var tr = T[ti];
      au.src = tr.src; $('tt').textContent = tr.title + (tr.artist ? ' — ' + tr.artist : '');
      lyr.innerHTML = (tr.lyrics || []).map(function (l) { return '<span>' + esc(l[1]) + '</span>'; }).join('');
      spans = [].slice.call(lyr.querySelectorAll('span')); line = -1; lyr.style.transform = 'translateX(0)';
    }
    function sync() {
      var ly = T[ti].lyrics || [], t = au.currentTime, k = -1;
      for (var i = 0; i < ly.length; i++) if (ly[i][0] <= t) k = i;
      if (k === line) return; line = k;
      spans.forEach(function (s, i) { s.classList.toggle('now', i === k); });
      lyr.style.transform = 'translateX(' + (k < 0 ? 0 : -spans[k].offsetLeft) + 'px)';
    }
    au.addEventListener('play', function () { $('pp').innerHTML = '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M4 2h3v12H4zM9 2h3v12H9z" fill="currentColor"/></svg>'; });
    au.addEventListener('pause', function () { $('pp').innerHTML = '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M4 2v12l10-6z" fill="currentColor"/></svg>'; });
    au.addEventListener('timeupdate', sync);
    au.addEventListener('ended', function () { load(ti + 1); au.play().catch(function () {}); });
    $('pp').onclick = function () { au.paused ? au.play().catch(function () {}) : au.pause(); };
    $('prev').onclick = function () { if (au.currentTime > 3) au.currentTime = 0; else load(ti - 1); au.play().catch(function () {}); };
    $('next').onclick = function () { load(ti + 1); au.play().catch(function () {}); };
    load(0);
  }

  READY.then(function () {
    window.SITE_DATA = D; try { dispatchEvent(new Event('site-data')); } catch (e) {} // 첫 화면 메뉴의 글 개수
    buildMenu();
    homeWidgets();
    player();
    admSync();
    // 다른 기기에서 처음 쓸 때: 주소 뒤에 /admin 을 붙여 들어와서 토큰을 한 번 넣으면 돼요
    if (location.hash === '#admin') history.replaceState(null, '', '/admin');
    route();
  });
})();
