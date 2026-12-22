/*
 * dc-lite.js — runtime kecil untuk menjalankan template dashboard (format .dc.html)
 * sebagai halaman web biasa, tanpa editor Design.
 *
 * Mendukung: {{path}} di teks dan atribut, <sc-for list as>, <sc-if value>,
 * event onClick/onMouseEnter/onMouseLeave/onMouseDown/onMouseMove/onMouseUp/
 * onFocus/onBlur/onChange, serta kelas Component extends DCLogic
 * (state, setState, forceUpdate, componentDidMount, renderVals).
 * DOM diperbarui dengan diff sederhana per posisi supaya fokus, scroll, dan
 * hover tidak hilang saat state berubah.
 */
(function () {
  'use strict';

  class DCLogic {
    constructor(props) { this.props = props || {}; this.state = {}; }
    setState(patch) {
      const p = typeof patch === 'function' ? patch(this.state, this.props) : patch;
      this.state = Object.assign({}, this.state, p);
      this.__schedule && this.__schedule();
    }
    forceUpdate() { this.__schedule && this.__schedule(); }
  }
  window.DCLogic = DCLogic;

  const WHOLE = /^\s*\{\{([^{}]+)\}\}\s*$/;
  const ANY = /\{\{([^{}]+)\}\}/g;
  const EVENTS = {
    onclick: 'click', onmouseenter: 'mouseenter', onmouseleave: 'mouseleave',
    onmousedown: 'mousedown', onmousemove: 'mousemove', onmouseup: 'mouseup',
    onfocus: 'focus', onblur: 'blur', onchange: 'input', oninput: 'input', onkeydown: 'keydown'
  };

  function lookup(scope, raw) {
    const path = raw.trim();
    if (path === 'true') return true;
    if (path === 'false') return false;
    if (path === 'null') return null;
    if (/^-?\d+(\.\d+)?$/.test(path)) return Number(path);
    if (/^(['"]).*\1$/.test(path)) return path.slice(1, -1);
    let v = scope;
    for (const k of path.split('.')) {
      if (v === null || v === undefined) return undefined;
      v = v[k];
    }
    return v;
  }
  const text = (v) => (v === null || v === undefined ? '' : String(v));
  const interp = (s, scope) => s.replace(ANY, (_, p) => text(lookup(scope, p)));
  const value = (s, scope) => {
    const m = s && s.match(WHOLE);
    return m ? lookup(scope, m[1]) : s;
  };

  // Template DOM -> pohon virtual
  function build(node, scope, out) {
    if (node.nodeType === 3) { out.push(interp(node.nodeValue, scope)); return; }
    if (node.nodeType !== 1) return;
    const tag = node.localName;
    if (tag === 'helmet') return;
    if (tag === 'sc-for') {
      const list = value(node.getAttribute('list'), scope) || [];
      const as = node.getAttribute('as') || 'item';
      for (let i = 0; i < list.length; i++) {
        const s = Object.create(scope);
        s[as] = list[i];
        s.$index = i;
        children(node, s, out);
      }
      return;
    }
    if (tag === 'sc-if') {
      if (value(node.getAttribute('value'), scope)) children(node, scope, out);
      return;
    }
    const v = { tag, ns: node.namespaceURI, attrs: {}, ev: {}, kids: [] };
    for (const a of Array.from(node.attributes)) {
      const name = a.name;
      if (name.startsWith('hint-')) continue;
      if (EVENTS[name]) {
        const f = value(a.value, scope);
        if (typeof f === 'function') v.ev[EVENTS[name]] = f;
        continue;
      }
      const m = a.value.match(WHOLE);
      let x = m ? lookup(scope, m[1]) : interp(a.value, scope);
      if (name.startsWith('aria-') && typeof x === 'boolean') x = String(x);
      if (x === false || x === null || x === undefined) continue;
      if (x === true) x = '';
      v.attrs[name] = String(x);
    }
    children(node, scope, v.kids);
    out.push(v);
  }
  function children(node, scope, out) {
    const src = node.localName === 'template' ? node.content : node;
    for (const c of Array.from(src.childNodes)) build(c, scope, out);
  }

  // Pohon virtual -> DOM (diff per posisi)
  function create(v) {
    if (typeof v === 'string') return document.createTextNode(v);
    const el = document.createElementNS(v.ns, v.tag);
    update(el, v);
    return el;
  }
  function update(el, v) {
    const old = el.__a || {};
    for (const k in old) if (!(k in v.attrs)) el.removeAttribute(k);
    for (const k in v.attrs) if (old[k] !== v.attrs[k]) el.setAttribute(k, v.attrs[k]);
    if (v.tag === 'input' && 'value' in v.attrs && el.value !== v.attrs.value) el.value = v.attrs.value;
    el.__a = v.attrs;
    el.__l = el.__l || {};
    for (const t in v.ev) {
      if (!el.__l[t]) {
        el.__l[t] = true;
        el.addEventListener(t, (ev) => { const f = el.__e && el.__e[t]; if (f) f(ev); });
      }
    }
    el.__e = v.ev;
    patch(el, v.kids);
  }
  function patch(parent, vs) {
    const nodes = Array.from(parent.childNodes);
    for (let i = 0; i < vs.length; i++) {
      const v = vs[i], n = nodes[i];
      if (!n) { parent.appendChild(create(v)); continue; }
      if (typeof v === 'string') {
        if (n.nodeType === 3) { if (n.nodeValue !== v) n.nodeValue = v; }
        else parent.replaceChild(create(v), n);
        continue;
      }
      if (n.nodeType === 1 && n.localName === v.tag && n.namespaceURI === v.ns) update(n, v);
      else parent.replaceChild(create(v), n);
    }
    for (let i = nodes.length - 1; i >= vs.length; i--) parent.removeChild(nodes[i]);
  }

  // Tambahkan isi <helmet> (font, style) ke <head>
  function hoistHelmet(tpl) {
    const helmet = tpl.content.querySelector('helmet');
    if (!helmet) return;
    for (const c of Array.from(helmet.children)) document.head.appendChild(c.cloneNode(true));
  }

  function mount(root, tpl, Component, props) {
    hoistHelmet(tpl);
    const comp = new Component(props || {});
    let queued = false;
    const render = () => {
      queued = false;
      let vals;
      try { vals = comp.renderVals(); } catch (e) { console.error(e); return; }
      const out = [];
      children(tpl, vals || {}, out);
      patch(root, out);
    };
    comp.__schedule = () => { if (!queued) { queued = true; Promise.resolve().then(render); } };
    render();
    if (typeof comp.componentDidMount === 'function') comp.componentDidMount();
    return comp;
  }

  window.DCLite = { mount };
})();
