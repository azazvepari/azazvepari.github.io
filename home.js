/* ══════════════════════════════════════════════════════════════
   HOME — landing-page behaviour. Everything degrades gracefully:
   without JS the page is complete, just still.
   ══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ── live Ahmedabad clock ─────────────────────────────────── */
  var clocks = document.querySelectorAll('[data-clock]');
  var fmt;
  try {
    fmt = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit' });
  } catch (e) { fmt = null; }
  function tick() {
    if (!fmt) return;
    var s = fmt.format(new Date());
    clocks.forEach(function (c) { c.textContent = s; });
  }
  tick(); setInterval(tick, 15000);

  /* ── card strip: duplicate once so the loop is seamless ───── */
  document.querySelectorAll('.strip-track').forEach(function (t) {
    var kids = [].slice.call(t.children);
    kids.forEach(function (k) {
      var c = k.cloneNode(true);
      c.setAttribute('aria-hidden', 'true');
      c.setAttribute('tabindex', '-1');
      t.appendChild(c);
    });
  });

  /* ── crossfading media (headline chip, logo bento) ────────── */
  document.querySelectorAll('[data-cycle]').forEach(function (box, n) {
    var imgs = box.querySelectorAll('img');
    if (imgs.length < 2 || reduce) return;
    var i = 0;
    setInterval(function () {
      imgs[i].classList.remove('on');
      i = (i + 1) % imgs.length;
      imgs[i].classList.add('on');
    }, 2200 + n * 500);
  });

  /* ── stacking cards: cards underneath sink back slightly ──── */
  var cards = [].slice.call(document.querySelectorAll('.stack .card'));
  var desktop = matchMedia('(min-width: 901px)');
  function stackFx() {
    if (!desktop.matches || reduce) {
      cards.forEach(function (c) { c.style.transform = ''; c.style.filter = ''; });
      return;
    }
    for (var i = 0; i < cards.length - 1; i++) {
      var next = cards[i + 1].getBoundingClientRect();
      var me = cards[i].getBoundingClientRect();
      // 0 when the next card is a full card-height away, 1 when it has landed on top
      var p = 1 - Math.min(1, Math.max(0, (next.top - me.top) / me.height));
      cards[i].style.transform = 'scale(' + (1 - p * 0.06) + ')';
      cards[i].style.filter = 'brightness(' + (1 - p * 0.35) + ')';
    }
  }

  /* ── statement: words light up as you scroll past ─────────── */
  var say = document.querySelector('[data-say]');
  var words = [];
  if (say) {
    (function wrap(node) {
      [].slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            var s = document.createElement('span');
            s.className = 'w'; s.textContent = part;
            frag.appendChild(s); words.push(s);
          });
          n.parentNode.replaceChild(frag, n);
        } else if (n.nodeType === 1) { wrap(n); }
      });
    })(say);
  }
  function sayFx() {
    if (!say) return;
    var r = say.getBoundingClientRect(), vh = innerHeight;
    // start lighting when the paragraph's top reaches 80% of the viewport,
    // finish when its bottom reaches 45%
    var p = (vh * 0.8 - r.top) / (r.height + vh * 0.35);
    var lit = Math.round(Math.min(1, Math.max(0, p)) * words.length);
    for (var i = 0; i < words.length; i++) words[i].classList.toggle('on', i < lit);
    // inline icons light with the word just before them
    say.querySelectorAll('.ico').forEach(function (ic) {
      var prev = ic.previousElementSibling;
      ic.classList.toggle('on', !!(prev && prev.classList.contains('on')));
    });
  }

  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () { stackFx(); sayFx(); ticking = false; });
  }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  /* ── count-up numbers ─────────────────────────────────────── */
  var counters = document.querySelectorAll('[data-count]');
  function countUp(el) {
    var end = +el.getAttribute('data-count'), suf = el.getAttribute('data-suffix') || '';
    if (reduce) { el.textContent = end + suf; return; }
    var t0 = null, dur = 1400;
    function step(now) {
      if (t0 === null) t0 = now;                       // first frame defines t0 (no clock-origin mixing)
      var p = Math.min(1, Math.max(0, (now - t0) / dur));
      var e = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(end * e) + suf;
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  if ('IntersectionObserver' in window) {
    var cio = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { countUp(e.target); cio.unobserve(e.target); } });
    }, { threshold: 0.6 });
    counters.forEach(function (c) { cio.observe(c); });
  }

  /* ── "right now" card types through a few lines ───────────── */
  var typed = document.querySelector('[data-typed]');
  if (typed) {
    var lines = [];
    try { lines = JSON.parse(typed.getAttribute('data-typed')); } catch (e) {}
    if (reduce || !lines.length) { typed.textContent = lines[0] || ''; }
    else {
      var li = 0, ci = 0, del = false;
      (function type() {
        var full = lines[li];
        ci += del ? -1 : 1;
        typed.textContent = full.slice(0, ci);
        var wait = del ? 22 : 46;
        if (!del && ci === full.length) { del = true; wait = 2200; }
        else if (del && ci === 0) { del = false; li = (li + 1) % lines.length; wait = 380; }
        setTimeout(type, wait);
      })();
    }
  }

  /* ── cursor label over project cards ──────────────────────── */
  if (finePointer) {
    var label = document.createElement('div');
    label.className = 'cur-label';
    label.setAttribute('aria-hidden', 'true');
    document.body.appendChild(label);
    var x = 0, y = 0, lx = 0, ly = 0, raf = null;
    function follow() {
      lx += (x - lx) * 0.22; ly += (y - ly) * 0.22;
      label.style.left = lx + 'px'; label.style.top = ly + 'px';
      raf = (Math.abs(x - lx) + Math.abs(y - ly) > 0.5) ? requestAnimationFrame(follow) : null;
    }
    addEventListener('mousemove', function (e) {
      x = e.clientX; y = e.clientY;
      if (!raf) raf = requestAnimationFrame(follow);
    }, { passive: true });
    document.querySelectorAll('[data-cursor]').forEach(function (el) {
      el.addEventListener('mouseenter', function (e) {
        label.textContent = el.getAttribute('data-cursor') + ' ↗';
        lx = x = e.clientX; ly = y = e.clientY;
        label.style.left = lx + 'px'; label.style.top = ly + 'px';
        label.classList.add('on');
      });
      el.addEventListener('mouseleave', function () { label.classList.remove('on'); });
    });
  }

  /* ── copy email ───────────────────────────────────────────── */
  document.querySelectorAll('[data-copy]').forEach(function (b) {
    var tag = b.querySelector('.copy');
    b.addEventListener('click', function () {
      var v = b.getAttribute('data-copy');
      var done = function () { if (tag) { tag.textContent = 'Copied ✓'; setTimeout(function () { tag.textContent = 'Copy'; }, 1800); } };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(v).then(done, function () { location.href = 'mailto:' + v; });
      } else { location.href = 'mailto:' + v; }
    });
  });

  /* ── magnetic primary buttons ─────────────────────────────── */
  if (finePointer && !reduce) {
    document.querySelectorAll('.h-cta .btn, .nav-cta').forEach(function (b) {
      b.addEventListener('mousemove', function (e) {
        var r = b.getBoundingClientRect();
        var dx = (e.clientX - r.left - r.width / 2) * 0.22, dy = (e.clientY - r.top - r.height / 2) * 0.3;
        b.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
      });
      b.addEventListener('mouseleave', function () { b.style.transform = ''; });
    });
  }

  /* ── web redesign tabs ────────────────────────────────────── */
  document.querySelectorAll('.wr-tabs').forEach(function (bar) {
    var tabs = [].slice.call(bar.querySelectorAll('.wr-tab'));
    function pick(n, focus) {
      n = (n + tabs.length) % tabs.length;
      tabs.forEach(function (t, i) {
        t.setAttribute('aria-selected', i === n ? 'true' : 'false');
        t.tabIndex = i === n ? 0 : -1;
        document.getElementById(t.getAttribute('aria-controls')).hidden = i !== n;
      });
      if (focus) tabs[n].focus();
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { pick(i); });
      t.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight') { e.preventDefault(); pick(i + 1, true); }
        if (e.key === 'ArrowLeft') { e.preventDefault(); pick(i - 1, true); }
      });
    });
  });
})();
