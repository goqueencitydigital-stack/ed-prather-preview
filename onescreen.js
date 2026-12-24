/* One-screen sections (QCD, 2026-12-22). Splits any page section that is taller than one screen
   (window height minus the sticky header and the mobile call bar) into continuation sections that
   repeat the section's background and photo column. Nothing is hidden or removed: the same nodes are
   moved, in order, so every word stays on the page. Re-runs when the window width changes. */
(function () {
  var SKIP = 'iframe,video,[data-noslice],[role=tablist],.tabs,.lh-track,[class*=slider],[class*=carousel],.swiper';
  var ATOM = /^(P|LI|DETAILS|FIGURE|IMG|PICTURE|TABLE|TR|A|BUTTON|BLOCKQUOTE|H1|H2|H3|H4|H5|H6|SVG|svg|FORM|LABEL|SELECT|TEXTAREA|INPUT)$/;
  var ops = [], lastW = 0, busy = false;
  function vis(e) { return e.nodeType == 1 && e.offsetHeight > 0 && !/^(SCRIPT|STYLE|TEMPLATE)$/.test(e.tagName) && ['absolute', 'fixed'].indexOf(getComputedStyle(e).position) < 0; }
  function kids(e) { var out = []; [].forEach.call(e.children, function (x) { if (getComputedStyle(x).display == 'contents') out.push.apply(out, kids(x)); else if (vis(x)) out.push(x); }); return out; }
  function fixedH() {
    var h = 0, b = 0, ih = innerHeight;
    [].forEach.call(document.querySelectorAll('header,body>*,body>div>*'), function (e) {
      var cs = getComputedStyle(e); if (['fixed', 'sticky'].indexOf(cs.position) < 0 || cs.display == 'none' || !e.offsetHeight) return;
      var r = e.getBoundingClientRect(); if (e.offsetWidth < innerWidth * .6 || e.offsetHeight > 200) return;
      if (r.top <= 1 && e.tagName == 'HEADER') h = Math.max(h, e.offsetHeight);
      else if (r.bottom >= ih - 1 && e.offsetHeight > 30 && e.offsetHeight < 140) b = Math.max(b, e.offsetHeight);
    });
    var hd = document.querySelector('header'); if (hd && !h) { var c = getComputedStyle(hd); if (c.position == 'fixed' || c.position == 'sticky') h = hd.offsetHeight; }
    return ih - h - b;
  }
  function photoOnly(e) { return e.querySelector && e.querySelector('img,picture') && (e.innerText || '').trim().length < 25 && !e.querySelector('a,button'); }
  function top(e) { return e.getBoundingClientRect().top; }
  function bot(e) { return e.getBoundingClientRect().bottom; }
  function shell(path, sec) {
    // clone the section and every container on the path down to the flow container (empty), plus photo-only siblings
    var root = null, prevOrig = null, prevClone = null, flowClone = null, clones = [];
    for (var i = 0; i < path.length; i++) {
      var o = path[i], c = o.cloneNode(false); c.removeAttribute('id'); c.removeAttribute('aria-labelledby');
      if (i == 0) { root = c; c.setAttribute('data-oc', '1'); c.classList.add('oc-cont'); }
      else {
        kids(prevOrig).forEach(function (k) {
          if (k === o) prevClone.appendChild(c);
          else if (photoOnly(k) && innerWidth > 900 && top(k) < bot(o) - 20 && bot(k) > top(o) + 20) { var d = k.cloneNode(true); d.setAttribute('aria-hidden', 'true'); [].forEach.call(d.querySelectorAll('img'), function (im) { im.alt = ''; im.loading = 'lazy'; im.removeAttribute('fetchpriority'); }); [].forEach.call(d.querySelectorAll('[id]'), function (x) { x.removeAttribute('id'); }); prevClone.appendChild(d); }
        });
      }
      prevOrig = o; prevClone = c; flowClone = c; clones.push(c);
    }
    return { root: root, flow: flowClone, clones: clones };
  }
  var LOG = window.OC_LOG = [];
  function why(sec, m) { LOG.push(((sec.className || '') + '').slice(0, 30) + ': ' + m); return null; }
  function splitOnce(sec, avail) {
    var st = getComputedStyle(sec), pb = parseFloat(st.paddingBottom) || 0;
    if (sec.offsetHeight <= avail + 2) return null;
    var limit = top(sec) + avail - pb - 22, path = [sec], c = sec, pks = null;
    var sh1 = sec.querySelector('h1'); if (sh1) { var sct = [].filter.call(sec.querySelectorAll('.cta-row,.hero-cta,.btn'), function (x) { return top(x) >= top(sh1); })[0]; if (sct && bot(sct) + pb <= top(sec) + avail) limit = Math.max(limit, bot(sct) + 2); }
    for (var d = 0; d < 9; d++) {
      var ks = kids(c); if (!ks.length) return why(sec, 'nokids ' + c.className);
      var strad = ks.filter(function (k) { return bot(k) > limit; });
      if (!strad.length && ks.length > 1 && d > 0) strad = [ks[ks.length - 1]];
      if (!strad.length) return why(sec, 'nostrad in ' + c.tagName + '.' + c.className);
      // prefer the straddling child with the most text (the copy column, not the photo)
      var tru = strad.filter(function (k) { return top(k) < limit; });
      if (tru.length) { strad = tru; strad.sort(function (a, b) { return (b.innerText || '').length - (a.innerText || '').length; }); var mb = Math.max.apply(null, tru.map(bot)), sk = tru.filter(function (x) { return getComputedStyle(x).position == 'sticky' && bot(x) >= mb - 2; }); if (sk.length && strad[0] !== sk[0]) strad = sk; }
      else strad.sort(function (a, b) { return top(a) - top(b); });
      var k = strad[0];
      var fb = ks.filter(function (x) { return x.hasAttribute('data-oc-before') && top(x) > top(sec) + 40 && top(x) < limit; })[0]; if (fb) k = fb;
      var kr = k.getBoundingClientRect();
      var before = ks.filter(function (x) { if (x === k) return false; if (bot(x) <= top(k) + 2) return true; var r = x.getBoundingClientRect(); return r.top < kr.top - 40 && r.left < kr.right && r.right > kr.left && (r.bottom - kr.top) < .4 * kr.height; });
      var cs = getComputedStyle(c);
      if (/(auto|scroll)/.test(cs.overflowX) && c !== sec && c.scrollWidth > c.clientWidth + 4 && !(c.querySelector('table') && c.querySelectorAll('tr').length >= 5)) return why(sec, 'scroller ' + c.className);
      var isHead = function (x) { return /^H[2-6]$/.test(x.tagName) || (x.offsetHeight < 70 && /eyebrow|kicker|label|tag/.test(x.className)); };
      var onlyHead = before.length && before.every(isHead) && !ATOM.test(k.tagName) && kids(k).length > 1;
      function doBreak() {
        // break here: move k (and a heading just above it) and everything visually below it
        var vs = ks.slice().sort(function (a, b) { return top(a) - top(b) || a.getBoundingClientRect().left - b.getBoundingClientRect().left; });
        var j = vs.indexOf(k);
        while (j > 1 && isHead(vs[j - 1]) && bot(vs[j - 1]) <= top(k) + 2) j--;
        var brk = top(vs[j]);
        var move = ks.filter(function (x) { return top(x) >= brk - 2; });
        if (move.length == ks.length || !move.length) return why(sec, 'allmove ' + c.className);
        var all = [].slice.call(c.children), i0 = all.indexOf(move[0]);
        var domTail = ks.slice(ks.indexOf(move[0]));
        var tail = (i0 >= 0 && move.every(function (x) { return x.parentNode === c; }) && domTail.length == move.length) ? all.slice(i0) : move;
        var sh = shell(path, sec);
        sec.parentNode.insertBefore(sh.root, sec.nextSibling);
        [sh.root].concat([].slice.call(sh.root.querySelectorAll('*'))).forEach(function (x) { var q = getComputedStyle(x); if (+q.opacity < .99 || q.transform != 'none') { x.style.opacity = '1'; x.style.transform = 'none'; x.style.transition = 'none'; x.style.animation = 'none'; } });
        var ref = null; tail.forEach(function (n) { n.__ocp = n.parentNode; sh.flow.appendChild(n); }); var mt0 = tail[0].style.marginTop; tail[0].style.marginTop = '0px';
        var pars = tail.map(function (n) { return n.__ocp; });
        ops.push({ sec: sec, clone: sh.root, parent: c, nodes: tail, mt: mt0, pars: pars });
        // keep reading order: content after the split point at every outer level moves too
        for (var li = path.length - 2; li >= 0; li--) { var par = path[li], ch = path[li + 1], rest = [], nx2 = ch.nextSibling;
          while (nx2) { rest.push(nx2); nx2 = nx2.nextSibling; }
          rest = rest.filter(function (n) { return n.nodeType == 1 && vis(n) && top(n) >= bot(ch) - 2; });
          if (rest.length) { rest.forEach(function (n) { sh.clones[li].appendChild(n); }); ops.push({ sec: sec, clone: sh.root, parent: par, nodes: rest, mt: rest[0].nodeType == 1 ? rest[0].style.marginTop : '' , lvl: 1 }); } } why(sec, 'split lim ' + Math.round(limit) + ' sectop ' + Math.round(top(sec)) + ' k ' + k.tagName + Math.round(top(k)) + '-' + Math.round(bot(k)) + ' moved ' + tail.length + ' of ' + ks.length + ' depth ' + d);
        return sh.root;
      }
      var keepK = k.matches('h1') || !!k.querySelector('h1');
      if (before.length && !onlyHead && !keepK) return doBreak();
      if ((!before.length || onlyHead) && (bot(k) <= limit + (before.length ? 18 : 22) || (kids(k).length && kids(k).every(function (x) { return bot(x) + (bot(k) - bot(kids(k)[kids(k).length - 1])) <= limit + 8; }) && k.offsetHeight < avail))) {
        // k itself fits: break right after it
        var below = ks.filter(function (x) { return x !== k && top(x) >= bot(k) - 2; });
        if (below.length) { var k0 = k; below.sort(function (a, b) { return top(a) - top(b); }); k = below[0]; before = ks.filter(function (x) { return top(x) < top(k) - 2; }); onlyHead = false; if (before.length) return doBreak(); k = k0; before = []; }
      }
      // never break inside one card of a side-by-side row of 3+ cards
      var rowSibs = ks.filter(function (x) { if (x === k) return false; var r = x.getBoundingClientRect(); return r.top < kr.bottom - 20 && r.bottom > kr.top + 20 && (r.left >= kr.right - 2 || r.right <= kr.left + 2); });
      if (rowSibs.length >= 2) return why(sec, 'card row ' + k.className + ' h' + k.offsetHeight);
      var tblOK = /^(TABLE|TBODY)$/.test(k.tagName) && (getComputedStyle(k).display == 'block' || k.querySelectorAll('tr').length >= 3);
      if (k.tagName == 'P' && !k.querySelector('img,picture,svg,iframe,br') && top(k) < limit - 60 && k.offsetHeight > 120 && !k.getAttribute('data-oc-para')) {
        var tw = document.createTreeWalker(k, NodeFilter.SHOW_TEXT, null), tn, best = null, re = /[.!?][\u201d\u2019"')]?\s+(?=\S)/g, m;
        while ((tn = tw.nextNode())) { re.lastIndex = 0; while ((m = re.exec(tn.data))) { var rr = document.createRange(); rr.setStart(tn, m.index); rr.setEnd(tn, m.index + 1); var rb = rr.getBoundingClientRect().bottom; if (rb && rb <= limit - 4) best = [tn, m.index + m[0].length]; } }
        if (best) { var r2 = document.createRange(); r2.setStart(best[0], best[1]); r2.setEndAfter(k.lastChild); var np = k.cloneNode(false); np.removeAttribute('id'); np.setAttribute('data-oc-para', '1'); np.appendChild(r2.extractContents()); k.parentNode.insertBefore(np, k.nextSibling); ops.push({ para: true, p: k, np: np }); why(sec, 'para split ' + k.offsetHeight); return splitOnce(sec, avail); }
      }
      if ((ATOM.test(k.tagName) && !tblOK && !(k.tagName == 'FIGURE' && k.querySelector('table') && k.querySelectorAll('tr').length >= 3)) || k.matches(SKIP) || [].some.call(k.querySelectorAll(SKIP), function (z) { var ob = z.closest('[data-oc-before]'); if (ob && ob !== k && k.contains(ob) && top(ob) < limit) return false; return z.parentNode === k || (top(z) < limit && bot(z) > limit); }) || (k.querySelector(':scope>form') && getComputedStyle(k).gridTemplateColumns.split(' ').length > 1)) { var bel = ks.filter(function (x) { return x !== k && top(x) >= bot(k) - 2; }).sort(function (a, b) { return top(a) - top(b); }); if (bel.length && bot(k) - top(sec) > avail * .5) { k = bel[0]; kr = k.getBoundingClientRect(); before = ks.filter(function (x) { return top(x) < top(k) - 2; }); if (before.length) { why(sec, 'atom-after'); return doBreak(); } } if (!(bel && bel.length) && d > 0 && pks) { var cont = c, nb = pks.filter(function (x) { return x !== cont && top(x) >= bot(cont) - 2; }).sort(function (a, b) { return top(a) - top(b); }); if (nb.length) { path.pop(); c = path[path.length - 1]; ks = pks; k = nb[0]; kr = k.getBoundingClientRect(); before = ks.filter(function (x) { return top(x) < top(k) - 2; }); if (before.length) { why(sec, 'atom-up'); return doBreak(); } } } return why(sec, 'atom ' + k.tagName + '.' + k.className + ' h' + k.offsetHeight + ' in ' + c.className); }
      var kc = getComputedStyle(k); if (/(auto|scroll|hidden)/.test(kc.overflowX) && k.scrollWidth > k.clientWidth + 4 && !(k.querySelector('table') && k.querySelectorAll('tr').length >= 3)) return why(sec, 'hscroll ' + k.className);
      limit -= (parseFloat(kc.paddingBottom) || 0) + (parseFloat(kc.borderBottomWidth) || 0);
      pks = ks; path.push(k); c = k;
    }
    return why(sec, 'depth');
  }
  function undo() {
    for (var i = ops.length - 1; i >= 0; i--) { var o = ops[i]; if (o.para) { while (o.np.firstChild) o.p.appendChild(o.np.firstChild); o.np.remove(); o.p.normalize(); continue; } o.nodes[0].style.marginTop = o.mt || ''; o.nodes.forEach(function (n, i) { ((o.pars && o.pars[i]) || o.parent).appendChild(n); }); o.clone.remove(); }
    ops = [];
  }
  function mirror(sec, clone) {
    if (!window.MutationObserver) return;
    new MutationObserver(function () { var cl = sec.className; clone.className = cl + ' oc-cont'; }).observe(sec, { attributes: true, attributeFilter: ['class'] });
  }

  /* "Keep reading" rows for two-column service cards on desktop: trailing copy waits behind a button */
  function keepReading(avail) {
    if (innerWidth <= 900) return;
    [].forEach.call(document.querySelectorAll('.positioning-service>div'), function (box) {
      var sec = box.parentNode; if (sec.querySelector('.oc-more') || sec.offsetHeight <= avail + 2) return;
      var ks = [].filter.call(box.children, function (c) { return c.offsetHeight > 0; });
      var firstP = ks.filter(function (c) { return c.tagName == 'P'; })[0]; if (!firstP) return;
      var hide = [];
      for (var i = ks.length - 1; i >= 0 && sec.offsetHeight > avail - 44; i--) { var c = ks[i]; if (c === firstP || /^H[1-6]$/.test(c.tagName) || ks.indexOf(c) < ks.indexOf(firstP)) break; c.hidden = true; hide.unshift(c); }
      if (!hide.length) return;
      var b = document.createElement('button'); b.type = 'button'; b.className = 'oc-more'; b.textContent = 'Keep reading'; b.setAttribute('aria-expanded', 'false');
      b.addEventListener('click', function () { hide.forEach(function (c) { c.hidden = false; }); b.remove(); });
      hide[0].parentNode.insertBefore(b, hide[0]);
    });
  }
  function run() {
    if (busy) return; busy = true;
    var main = document.querySelector('main'); if (!main) { busy = false; return; }
    undo(); lastW = innerWidth;
    var ms = document.getElementById('oc-ms'); if (!ms) { ms = document.createElement('style'); ms.id = 'oc-ms'; ms.textContent = '.oc-measure main *{transform:none!important;transition:none!important;animation:none!important}.oc-measure main>*{content-visibility:visible!important}'; document.head.appendChild(ms); }
    document.documentElement.classList.add('oc-measure');
    var avail = fixedH() - 8; if (avail < 300) { busy = false; document.documentElement.classList.remove('oc-measure'); return; }
    keepReading(avail);
    var fl = function (s, d) { return (d < 3 && !/^(SECTION|ASIDE|FORM|NAV|HEADER|FOOTER)$/.test(s.tagName) && s.offsetHeight > avail + 2 && kids(s).length > 1) ? [].concat.apply([], kids(s).map(function (k) { return fl(k, d + 1); })) : [s]; };
    var secs = [].concat.apply([], kids(main).map(function (s) { return fl(s, 0); }));
    secs.forEach(function (s) { if (s.offsetHeight > avail + 2) why(s, 'over ' + s.offsetHeight + ' avail ' + avail + (s.querySelector(SKIP) ? ' skip:' + s.querySelector(SKIP).className : '')); });
    var queue = secs.filter(function (s) { var h1 = s.querySelector('h1'); var ctas = h1 ? [].filter.call(s.querySelectorAll('.cta-row,.hero-cta,.btn'), function (x) { return top(x) >= top(h1); }) : [], cb = ctas.length ? bot(ctas[0]) : 0; return (!h1 || s.offsetHeight > 1.3 * avail || top(h1) - top(s) > avail * .8 || (cb && cb - top(s) + 16 < avail) || (!ctas.length && bot(h1) - top(s) < avail * .8)) && !s.matches(SKIP); });
    var work = [], cs0 = null, cv = '', nIt = 0;
    function step() {
      var t0 = Date.now();
      while (Date.now() - t0 < 12) {
        if (!work.length) { if (!queue.length) break; cs0 = queue.shift(); cv = cs0.style.contentVisibility; cs0.style.contentVisibility = 'visible'; work = [cs0]; nIt = 0; }
        if (nIt++ >= 90) { cs0.style.contentVisibility = cv; work = []; continue; }
        var s = cs0, cur = work[0], h0 = cur.offsetHeight; var nx = splitOnce(cur, avail);
        if (!nx && cur.getAttribute('data-oc') && cur.offsetHeight > avail + 2) { var dups = cur.querySelectorAll('[aria-hidden=true]'); if (dups.length) { [].forEach.call(dups, function (x) { if (photoOnly(x)) x.remove(); }); nx = splitOnce(cur, avail); } }
        if (!nx) { cur.style.contentVisibility = cur === s ? cv : 'visible'; work.shift(); continue; }
        mirror(s, nx); nx.style.contentVisibility = 'visible';
        if (cur.offsetHeight <= avail + 2 || (cur.offsetHeight >= h0 - 4 && (cur._ocTry = (cur._ocTry || 0) + 1) > 2)) { work.shift(); if (cur === s) cur.style.contentVisibility = cv; }
        work.splice(work[0] === cur ? 1 : 0, 0, nx);
      }
      if (queue.length || work.length) setTimeout(step, 0); else { busy = false; document.documentElement.classList.remove('oc-measure'); document.documentElement.classList.add('oc-done'); }
    }
    step();
  }
  var t; addEventListener('resize', function () { if (innerWidth == lastW) return; clearTimeout(t); t = setTimeout(run, 250); });
  function go() {
    var f = document.fonts;
    if (!f || !f.ready || f.status == 'loaded') { run(); return; }
    var done = false;
    f.ready.then(function () { if (!done) { done = true; run(); } });
    setTimeout(function () { if (!done) { done = true; run(); f.ready.then(function () { if (!busy) run(); }); } }, 2500);
  }
  if (document.readyState == 'loading') document.addEventListener('DOMContentLoaded', go); else go();
})();

/* 12-24: hide the mobile Call Now bar while a lead form is in view (same as plasteringpools 831cd24) */
(function () {
  function init() {
    var bar = document.querySelector('.mobile-conversion-cta');
    var forms = [].filter.call(document.querySelectorAll('main form'), function (f) { return f.querySelectorAll('input:not([type=hidden]):not([type=search]),select,textarea').length >= 3; });
    if (!bar || !forms.length || !('IntersectionObserver' in window)) return;
    var vis = new Set();
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) vis.add(e.target); else vis.delete(e.target); }); bar.classList.toggle('mbar-hide', vis.size > 0); });
    forms.forEach(function (f) { io.observe(f); });
  }
  if (document.readyState == 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
