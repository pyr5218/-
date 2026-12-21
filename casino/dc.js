/* 宝贝 casino — 작은 화면 실행기.
   시안(.dc.html)의 {{ 값 }}, <sc-for>, <sc-if>, onClick 을 일반 웹페이지에서 돌려요.
   화면이 바뀔 때 통째로 갈아끼우지 않고 바뀐 부분만 고쳐서, 애니메이션이 끊기지 않아요. */
(function () {
  'use strict';

  window.DCLogic = class DCLogic {
    setState(p) {
      if (typeof p === 'function') p = p(this.state || {});
      this.state = Object.assign({}, this.state || {}, p || {});
      if (this._dcRender) this._dcRender();
    }
  };

  /* ── 템플릿 → 나무 구조 ── */
  var TOKEN = /<sc-for\b([^>]*)>|<\/sc-for>|<sc-if\b([^>]*)>|<\/sc-if>/g;
  function attr(src, name) { var m = src.match(new RegExp(name + '="([^"]*)"')); return m ? m[1] : ''; }
  function inner(expr) { var m = String(expr).match(/\{\{\s*([^}]+?)\s*\}\}/); return m ? m[1] : expr; }

  function parse(tpl) {
    var root = { kids: [] }, stack = [root], last = 0, m;
    TOKEN.lastIndex = 0;
    while ((m = TOKEN.exec(tpl))) {
      var top = stack[stack.length - 1];
      if (m.index > last) top.kids.push(tpl.slice(last, m.index));
      last = TOKEN.lastIndex;
      var t = m[0];
      if (t.indexOf('<sc-for') === 0) { var n = { type: 'for', list: inner(attr(m[1], 'list')), as: attr(m[1], 'as') || 'item', kids: [] }; top.kids.push(n); stack.push(n); }
      else if (t.indexOf('<sc-if') === 0) { var n2 = { type: 'if', value: inner(attr(m[2], 'value')), kids: [] }; top.kids.push(n2); stack.push(n2); }
      else if (stack.length > 1) stack.pop();
    }
    if (last < tpl.length) stack[stack.length - 1].kids.push(tpl.slice(last));
    return root;
  }

  function look(path, scope) {
    path = path.trim();
    if (path === 'true') return true; if (path === 'false') return false;
    var parts = path.split('.'), v = scope;
    for (var i = 0; i < parts.length; i++) { if (v == null) return undefined; v = v[parts[i]]; }
    return v;
  }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

  function emit(node, scope, fns) {
    var out = '';
    node.kids.forEach(function (k) {
      if (typeof k === 'string') {
        out += k.replace(/\{\{\s*([^}]+?)\s*\}\}/g, function (_, p) {
          var v = look(p, scope);
          if (typeof v === 'function') { fns.push(v); return '__dcfn_' + (fns.length - 1) + '__'; }
          return v == null ? '' : esc(v);
        });
      } else if (k.type === 'for') {
        var list = look(k.list, scope) || [];
        list.forEach(function (item) { var s = Object.create(scope); s[k.as] = item; out += emit(k, s, fns); });
      } else if (k.type === 'if') {
        if (look(k.value, scope)) out += emit(k, scope, fns);
      }
    });
    return out;
  }

  /* ── 바뀐 부분만 고치기 ── */
  function morph(a, b) {
    if (a.nodeType !== b.nodeType || a.nodeName !== b.nodeName) { a.parentNode.replaceChild(b.cloneNode(true), a); return; }
    if (a.nodeType === 3 || a.nodeType === 8) { if (a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue; return; }
    if (a.nodeType !== 1) return;
    var i, at;
    for (i = 0; i < b.attributes.length; i++) { at = b.attributes[i]; if (a.getAttribute(at.name) !== at.value) a.setAttribute(at.name, at.value); }
    for (i = a.attributes.length - 1; i >= 0; i--) { at = a.attributes[i]; if (!b.hasAttribute(at.name)) a.removeAttribute(at.name); }
    var ac = a.childNodes, bc = b.childNodes, n = bc.length;
    for (i = 0; i < n; i++) { if (i < ac.length) morph(ac[i], bc[i]); else a.appendChild(bc[i].cloneNode(true)); }
    while (ac.length > n) a.removeChild(a.lastChild);
  }

  /* ── 화면 하나 띄우기 ── */
  window.DCMount = function (host, floor) {
    var tree = parse(floor.tpl);
    var Comp = new Function('DCLogic', floor.logic + '\n;return Component;')(window.DCLogic);
    var inst = new Comp();
    inst.state = inst.state || {};
    var fns = [], first = true;
    inst._dcRender = function () {
      fns = [];
      var vals = typeof inst.renderVals === 'function' ? (inst.renderVals() || {}) : {};
      inst._vals = vals;
      var html = emit(tree, vals, fns).replace(/\bonClick="__dcfn_(\d+)__"/g, 'data-dc-click="$1"').replace(/__dcfn_\d+__/g, '');
      var t = document.createElement('template'); t.innerHTML = html;
      if (first) { host.innerHTML = ''; host.appendChild(t.content.cloneNode(true)); first = false; }
      else {
        var tmp = document.createElement('div'); tmp.appendChild(t.content.cloneNode(true));
        morph(host, (function () { var h = host.cloneNode(false); while (tmp.firstChild) h.appendChild(tmp.firstChild); return h; })());
      }
      if (typeof floor.after === 'function') floor.after(host);
    };
    function onClick(e) {
      var el = e.target.closest && e.target.closest('[data-dc-click]');
      if (el && host.contains(el)) { e.preventDefault(); var f = fns[+el.getAttribute('data-dc-click')]; if (f) f(e); }
    }
    host.addEventListener('click', onClick);
    inst._dcRender();
    if (typeof inst.componentDidMount === 'function') inst.componentDidMount();
    return {
      inst: inst,
      redraw: function () { if (inst._dcRender) inst._dcRender(); },
      unmount: function () {
        host.removeEventListener('click', onClick);
        if (typeof inst.componentWillUnmount === 'function') inst.componentWillUnmount();
        inst._dcRender = null; host.innerHTML = '';
      }
    };
  };
})();
