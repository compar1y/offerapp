(function () {
  var SVGNS = 'http://www.w3.org/2000/svg';
  function lookup(path, scope) {
    path = path.trim();
    if (path === 'true') return true; if (path === 'false') return false; if (path === 'null') return null;
    if (/^-?\d+(\.\d+)?$/.test(path)) return Number(path);
    if (/^'.*'$|^".*"$/.test(path)) return path.slice(1, -1);
    var parts = path.split('.'), v = scope;
    for (var i = 0; i < parts.length; i++) { if (v == null) return undefined; v = v[parts[i]]; }
    return v;
  }
  var WHOLE = /^\s*\{\{([^}]+)\}\}\s*$/, ANY = /\{\{([^}]+)\}\}/g;
  function interp(str, scope) { return str.replace(ANY, function (_, p) { var v = lookup(p, scope); return v == null ? '' : String(v); }); }
  function attrVal(str, scope) { var m = str.match(WHOLE); return m ? lookup(m[1], scope) : interp(str, scope); }
  function child(scope, extra) { var s = Object.create(scope); for (var k in extra) s[k] = extra[k]; return s; }
  // template node -> list of vnodes
  function build(node, scope, out) {
    if (node.nodeType === 3) { out.push({ text: interp(node.nodeValue, scope) }); return; }
    if (node.nodeType !== 1) return;
    if (node.tagName === 'TEMPLATE' && node.dataset.k) {
      var kind = node.dataset.k, kids = node.content.childNodes;
      if (kind === 'if') { if (attrVal(node.getAttribute('value') || '', scope)) for (var i = 0; i < kids.length; i++) build(kids[i], scope, out); return; }
      var list = attrVal(node.getAttribute('list') || '', scope) || [], as = node.getAttribute('as') || 'item';
      for (var j = 0; j < list.length; j++) { var ex = { $index: j }; ex[as] = list[j]; var sc = child(scope, ex); for (var q = 0; q < kids.length; q++) build(kids[q], sc, out); }
      return;
    }
    var v = { tag: node.localName, ns: node.namespaceURI, attrs: {}, ev: {}, kids: [] };
    var names = node.getAttributeNames();
    for (var a = 0; a < names.length; a++) {
      var n = names[a], raw = node.getAttribute(n);
      if (/^on[a-z]+$/i.test(n)) { var fn = attrVal(raw, scope); if (typeof fn === 'function') v.ev[n.slice(2).toLowerCase()] = fn; continue; }
      if (n.indexOf('hint-') === 0) continue;
      v.attrs[n] = attrVal(raw, scope);
    }
    var src = node.tagName === 'TEMPLATE' ? node.content.childNodes : node.childNodes;
    for (var c = 0; c < src.length; c++) build(src[c], scope, v.kids);
    out.push(v);
  }
  function create(v) {
    if (v.text !== undefined) return document.createTextNode(v.text);
    var el = v.ns === SVGNS ? document.createElementNS(SVGNS, v.tag) : document.createElement(v.tag);
    el.__h = {}; setAttrs(el, {}, v.attrs); setEv(el, v.ev);
    for (var i = 0; i < v.kids.length; i++) el.appendChild(create(v.kids[i]));
    el.__v = v; return el;
  }
  function setAttrs(el, old, nw) {
    for (var k in old) if (!(k in nw)) el.removeAttribute(k);
    for (var n in nw) {
      var val = nw[n];
      if (old[n] === val && n !== 'value') continue;
      if (val === false || val == null) { el.removeAttribute(n); continue; }
      if (val === true) val = n.indexOf('aria-') === 0 ? 'true' : '';
      el.setAttribute(n, String(val));
      if (n === 'value' && 'value' in el && el.value !== String(val)) el.value = String(val);
    }
  }
  function setEv(el, ev) {
    el.__h = el.__h || {};
    for (var t in ev) { if (!el.__h[t]) el.addEventListener(t, (function (type) { return function (e) { var f = el.__h[type]; if (f) f(e); }; })(t)); }
    for (var o in el.__h) if (!ev[o]) el.__h[o] = null;
    for (var k in ev) el.__h[k] = ev[k];
  }
  function patchKids(parent, oldK, newK) {
    var nodes = parent.childNodes, i;
    for (i = 0; i < newK.length; i++) {
      var o = oldK[i], n = newK[i], el = nodes[i];
      if (!o || !el) { parent.appendChild(create(n)); continue; }
      if (o.text !== undefined || n.text !== undefined || o.tag !== n.tag || o.ns !== n.ns) {
        if (o.text !== undefined && n.text !== undefined) { if (o.text !== n.text) el.nodeValue = n.text; continue; }
        parent.replaceChild(create(n), el); continue;
      }
      setAttrs(el, o.attrs, n.attrs); setEv(el, n.ev); patchKids(el, o.kids, n.kids); el.__v = n;
    }
    while (parent.childNodes.length > newK.length) parent.removeChild(parent.lastChild);
  }
  window.DCLogic = function DCLogic(props) { this.props = props || {}; this.state = this.state || null; };
  DCLogic.prototype.setState = function (patch, cb) {
    if (typeof patch === 'function') patch = patch(this.state || {}, this.props);
    this.state = Object.assign({}, this.state || {}, patch || {});
    this.__render(); if (cb) cb.call(this);
  };
  DCLogic.prototype.forceUpdate = function (cb) { this.__render(); if (cb) cb.call(this); };
  window.__bootDC = function (Comp, props, tpl, mount) {
    var inst = new Comp(props); inst.props = props;
    var old = [];
    inst.__render = function () {
      var vals = inst.renderVals() || {}, out = [];
      var kids = tpl.content.childNodes;
      for (var i = 0; i < kids.length; i++) build(kids[i], vals, out);
      patchKids(mount, old, out); old = out;
    };
    inst.__render();
    if (inst.componentDidMount) inst.componentDidMount();
  };
})();
