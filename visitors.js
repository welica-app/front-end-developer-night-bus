// This file belongs to Eight_visitors.html. You do not need to read it or change it.
(function () {
  if (window.parent === window) return;
  var $ = function (id) { return document.getElementById(id); };
  var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  var clean = function (s) { return (s || '').replace(/\s+/g, ' ').trim().toLowerCase(); };

  function rectsOf(node) { var r = document.createRange(); r.selectNodeContents(node);
    return Array.from(r.getClientRects()).filter(function (b) { return b.width > 1 && b.height > 1; }); }
  function rgba(c) { var m = (c || '').match(/[\d.]+/g); if (!m) return [0, 0, 0, 0]; m = m.map(Number); return [m[0], m[1], m[2], m.length > 3 ? m[3] : 1]; }
  function lum(c) { var f = function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); }
  function contrast(a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  function behind(el) { for (; el; el = el.parentElement) { var c = rgba(getComputedStyle(el).backgroundColor); if (c[3] > 0.5) return c; } return [255, 255, 255, 1]; }
  function seen(el, boxes) {
    for (var a = el; a; a = a.parentElement) { var s = getComputedStyle(a); if (s.visibility === 'hidden' || +s.opacity < 0.3) return false; }
    return boxes().every(function (old, i) {
      window.scrollTo(0, Math.max(0, window.scrollY + boxes()[i].top - window.innerHeight / 2));
      var b = boxes()[i], ins = Math.min(3, b.height / 4);
      if (b.left < -1 || b.right > document.documentElement.clientWidth + 1) return false;
      return [[b.left + ins, b.top + ins], [b.right - ins, b.top + ins], [(b.left + b.right) / 2, (b.top + b.bottom) / 2], [b.left + ins, b.bottom - ins], [b.right - ins, b.bottom - ins]]
        .every(function (p) { var h = document.elementFromPoint(p[0], p[1]); return h && (h === el || el.contains(h) || (h.contains(el) && !clips(el, b))); });
    });
  }
  function clips(el, b) { for (var a = el.parentElement; a && a !== document.body; a = a.parentElement) {
      var s = getComputedStyle(a), r = a.getBoundingClientRect();
      if (s.overflowX !== 'visible' && (b.left < r.left - 1 || b.right > r.right + 1)) return true;
      if (s.overflowY !== 'visible' && (b.top < r.top - 1 || b.bottom > r.bottom + 1)) return true; } return false; }
  function textSeen(el) { return !!el && parseFloat(getComputedStyle(el).fontSize) >= 14 && !!el.textContent.trim() && rectsOf(el).length > 0 && !rectsOf(el).some(function (b) { return clips(el, b); }) && seen(el, function () { return rectsOf(el); }); }
  function boxSeen(el) { return !!el && el.getBoundingClientRect().width > 1 && seen(el, function () { return [el.getBoundingClientRect()]; }); }
  function inside(btn) { var r = btn.getBoundingClientRect(); return rectsOf(btn).every(function (b) { return b.left >= r.left - 2 && b.right <= r.right + 2 && b.top >= r.top - b.height / 4 && b.bottom <= r.bottom + b.height / 4; }); }
  function apart(els) { var all = els.filter(Boolean).map(function (e) { return rectsOf(e).concat([e.getBoundingClientRect()]); });
    return all.every(function (A, i) { return all.every(function (B, j) { return i >= j || !A.some(function (a) { return B.some(function (b) {
      return Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1; }); }); }); }); }

  function nameOf(el) {
    var by = el.getAttribute('aria-labelledby');
    if (by) return by.split(/\s+/).map(function (i) { return $(i) ? $(i).textContent : ''; }).join(' ');
    if ((el.getAttribute('aria-label') || '').trim()) return el.getAttribute('aria-label');
    if (el.labels && el.labels.length) return Array.from(el.labels).map(function (l) { return l.textContent; }).join(' ');
    if (el.tagName !== 'INPUT' && el.textContent.trim()) return el.textContent;
    return el.getAttribute('title') || '';
  }
  function heard(el) { for (var a = el; a; a = a.parentElement) { var s = getComputedStyle(a); if (a.getAttribute('aria-hidden') === 'true' || s.display === 'none' || s.visibility === 'hidden') return false; } return true; }
  function readyForKeys() {
    var extra = [];
    var walk = function (rules, pre, post) { Array.from(rules).forEach(function (r) {
      if (r.selectorText) { if (/:focus/.test(r.selectorText)) extra.push(pre + r.selectorText.replace(/:focus-within/g, ':has([data-keys])').replace(/:focus(-visible)?/g, '[data-keys]') + '{' + r.style.cssText + '}' + post); }
      else if (r.cssRules) walk(r.cssRules, pre + (r.media ? '@media ' + r.media.mediaText + '{' : '@supports (color:red){'), '}' + post); }); };
    Array.from(document.styleSheets).forEach(function (s) { try { walk(s.cssRules, '', ''); } catch (e) {} });
    var first = document.createElement('style'); first.textContent = ':where([data-keys]){outline:2px solid #101010}';
    document.head.prepend(first);
    var last = document.createElement('style'); last.textContent = '*{transition:none!important}' + extra.join('\n'); document.head.append(last);
  }
  function look(el) { var s = getComputedStyle(el); return { o: s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 1 ? rgba(s.outlineColor) : null, sh: s.boxShadow, b: s.borderTopStyle !== 'none' && parseFloat(s.borderTopWidth) >= 1 ? rgba(s.borderTopColor) : null, bw: s.borderTopWidth, bg: rgba(s.backgroundColor), deep: -parseFloat(s.outlineOffset) >= parseFloat(s.outlineWidth) }; }
  function marked(el) {
    if (!el || el.tabIndex < 0 || el.disabled || !heard(el)) return false;
    var around = behind(el.parentElement), a = look(el); el.setAttribute('data-keys', ''); var b = look(el); var own = behind(el); el.removeAttribute('data-keys');
    var ok = function (c, within) { return c && c[3] > 0.5 && contrast(c, within ? own : around) >= 3; };
    if (ok(b.o, b.deep) && !a.o) return true;
    if (b.sh !== a.sh && b.sh !== 'none' && ok(rgba((b.sh.match(/rgba?\([^)]*\)/) || [''])[0]), /inset/.test(b.sh))) return true;
    if (b.b && (!a.b || String(a.b) !== String(b.b) || a.bw !== b.bw) && ok(b.b) && (!a.b || a.bw !== b.bw || contrast(a.b, b.b) >= 3)) return true;
    return contrast(a.bg, b.bg) >= 3;
  }
  function press(el, keys) { if (!keys || /^(BUTTON|A)$/.test(el.tagName) || el.tagName === 'INPUT') return el.click();
    ['Enter', ' '].forEach(function (k) { el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true })); }); }

  function largeLetters() {
    var all = [document.documentElement].concat(Array.from(document.body.querySelectorAll('*')), [document.body]);
    var size = all.map(function (e) { return parseFloat(getComputedStyle(e).fontSize); });
    all.forEach(function (e, i) { e.style.fontSize = size[i] * 2 + 'px'; });
  }

  var largeLettersAgain = function () { ['buses', 'other'].forEach(function (i) { if (!$(i)) return; Array.from($(i).querySelectorAll('*')).forEach(function (e) { if (e.dataset.big) return; e.dataset.big = 1;
      var p = $(i).style.fontSize; $(i).style.fontSize = ''; document.documentElement.style.fontSize = ''; document.body.style.fontSize = '';
      var holders = []; for (var a = e.parentElement; a && a !== document.body; a = a.parentElement) { holders.push([a, a.style.fontSize]); a.style.fontSize = ''; }
      var s = parseFloat(getComputedStyle(e).fontSize); holders.forEach(function (h) { h[0].style.fontSize = h[1]; }); $(i).style.fontSize = p; e.style.fontSize = s * 2 + 'px'; }); });
    document.documentElement.style.fontSize = '32px'; };

  async function visit(v) {
    var input = $('stop-number'), show = $('show'), clear = $('clear'), stopNo = v.stop;
    if (!input || !show || !clear || !$('buses')) return { step: 'lost', why: 'An id is missing.' };
    var eyes = !v.reader;
    if (v.keys) readyForKeys();
    if (v.letters) largeLetters();
    if (eyes && !boxSeen(input)) return { step: 1 };
    if (v.keys && (input.tabIndex < 0 || input.disabled)) return { step: 1 };
    if (v.reader && (!heard(input) || clean(nameOf(input)).indexOf('stop number') < 0)) return { step: 1 };
    input.value = stopNo; ['input', 'change'].forEach(function (t) { input.dispatchEvent(new Event(t, { bubbles: true })); });
    var ask = async function (btn, others) {
      if (eyes && !(boxSeen(btn) && textSeen(btn) && inside(btn) && apart([btn].concat(others)))) return false;
      if (v.keys && !(marked(btn) && others.every(marked))) return false;
      if (v.reader && (!heard(btn) || btn.tabIndex < 0 || !/[a-z]{2}/.test(clean(nameOf(btn))) || (/[a-z]/i.test(btn.textContent) && clean(nameOf(btn)).indexOf(clean(btn.textContent)) < 0))) return false;
      press(btn, v.keys || v.reader); await wait(30); if (v.letters) largeLettersAgain(); return true; };
    var where = $('where-else');
    if (!(await ask(show, [clear, where].filter(Boolean)))) return { step: 2 };
    var row = Array.from($('buses').querySelectorAll('.bus')).filter(function (r) { return /\bN4\b/.test(r.textContent); })[0];
    var parts = row && ['.line', '.to', '.time', '.tonight'].map(function (c) { return row.querySelector(c); });
    if (!parts || !parts.every(eyes ? textSeen : function (e) { return e && heard(e); })) return { step: 3 };
    if (eyes && !(rectsOf(parts[0]).length === 1 && rectsOf(parts[2]).length === 1)) return { step: 3 };
    var out = { step: 'done' };
    if (where) { out.second = false; if (await ask(where, [show, clear])) { var o = $('other'); out.second = !!o && /230/.test(o.textContent) && (eyes ? textSeen(o) : heard(o)); } }
    return out;
  }
  window.addEventListener('message', function (e) {
    if (e.source !== window.parent || !e.data) return;
    if (e.data.hand) { largeLetters(); document.addEventListener('click', function () { setTimeout(largeLettersAgain, 30); }); return; }
    if (!e.data.visitor) return;
    var v = e.data.visitor;
    visit(v).catch(function (x) { return { step: 'lost', why: String(x) }; }).then(function (r) { window.scrollTo(0, 0); r.id = v.id; r.turn = v.turn; window.parent.postMessage({ night: r }, '*'); });
  });
})();
