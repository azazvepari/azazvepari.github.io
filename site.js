/* ══════════════════════════════════════════════════════════════
   AZAZ VEPARI — shared page behaviour
   Loaded by every page. Each block no-ops when its markup is
   absent, so one file serves the landing page and the case
   studies alike.
   ══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  /* ── sticky header hairline ─────────────────────────────── */
  var nav = document.querySelector('.nav');
  if (nav) {
    var onScroll = function () { nav.classList.toggle('stuck', window.scrollY > 8); };
    addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ── scroll reveal ──────────────────────────────────────────
     Two class names are in play: .rv on the new page chrome and
     .reveal on the ported case-study components. Both ride one
     observer so thresholds and stagger stay consistent.        */
  function stagger(parentSel, childSel, step) {
    document.querySelectorAll(parentSel).forEach(function (p) {
      p.querySelectorAll(childSel + '.reveal').forEach(function (kid, i) {
        kid.style.setProperty('--reveal-delay', (i * step) + 'ms');
      });
    });
  }
  stagger('.grid-4', '.num-card', 90);
  stagger('.wire-grid', '.wire-card', 110);
  stagger('.hi-fi-stack', '.hi-fi-shot', 140);

  var targets = document.querySelectorAll('.rv, .reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    targets.forEach(function (el) { io.observe(el); });
  } else {
    targets.forEach(function (el) { el.classList.add('in'); });
  }

  /* ── prototype iframes ──────────────────────────────────────
     The prototypes are authored at 1440px, so scale them to the
     container. Measuring their height needs a trick: each body
     carries min-height:100vh, so a plain scrollHeight read just
     returns the iframe height back. Shrinking the iframe first
     forces the body to overflow, which reveals its true size.  */
  function scalePreviews() {
    document.querySelectorAll('.preview-frame').forEach(function (frame) {
      var f = frame.querySelector('iframe');
      if (!f) return;
      var w = frame.clientWidth;
      if (w) f.style.transform = 'scale(' + (w / 1440) + ')';
    });
  }

  function fitIframe(f) {
    try {
      var doc = f.contentDocument;
      if (!doc || !doc.body) return;
      var body = doc.body, html = doc.documentElement;
      var prev = [body.style.minHeight, body.style.height,
                  html.style.minHeight, html.style.height];
      body.style.minHeight = html.style.minHeight = '0';
      body.style.height = html.style.height = 'auto';
      f.style.height = '10px';
      requestAnimationFrame(function () {
        var h = Math.max(body.scrollHeight, html.scrollHeight,
                         body.getBoundingClientRect().height, 900);
        f.style.height = h + 'px';
        body.style.minHeight = prev[0]; body.style.height = prev[1];
        html.style.minHeight = prev[2]; html.style.height = prev[3];
        f.parentElement.style.aspectRatio = '1440 / ' + h;
        scalePreviews();
      });
    } catch (e) { /* cross-origin, which cannot happen on one host */ }
  }

  document.querySelectorAll('.preview-frame iframe').forEach(function (f) {
    f.addEventListener('load', function () { fitIframe(f); });
    if (f.contentDocument && f.contentDocument.readyState === 'complete') fitIframe(f);
  });
  addEventListener('load', scalePreviews);
  addEventListener('resize', scalePreviews);
  setTimeout(scalePreviews, 50);

  /* ── Wallbuzz hero carousel ─────────────────────────────── */
  (function () {
    var slides = [].slice.call(document.querySelectorAll('#wbSlides img'));
    var stage  = document.getElementById('wbStage');
    if (!slides.length || !stage) return;
    /* the bloom behind the phone tracks the wallpaper on screen */
    var blooms = ['rgba(255,110,40,.20)', 'rgba(255,150,90,.16)', 'rgba(120,190,255,.16)',
                  'rgba(90,200,120,.16)', 'rgba(200,110,255,.18)'];
    var i = 0, timer = null;
    function go(n) {
      slides[i].classList.remove('on');
      i = (n + slides.length) % slides.length;
      slides[i].classList.add('on');
      stage.style.setProperty('--bloom', blooms[i % blooms.length]);
    }
    function restart() {
      clearInterval(timer);
      timer = setInterval(function () { go(i + 1); }, 5000);
    }
    var p = document.getElementById('wbPrev'), n = document.getElementById('wbNext');
    if (p) p.addEventListener('click', function () { go(i - 1); restart(); });
    if (n) n.addEventListener('click', function () { go(i + 1); restart(); });
    restart();
  })();

  /* ── screenshot rows: paged arrows + swipe ──────────────── */
  var AL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>';
  var AR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>';

  document.querySelectorAll('.app-shots').forEach(function (row) {
    var phones = [].slice.call(row.querySelectorAll('.app-phone'));
    if (!phones.length) return;
    var track = document.createElement('div');
    track.className = 'app-track';
    phones.forEach(function (ph) {
      var cell = document.createElement('div');
      cell.className = 'app-phone-cell';
      cell.appendChild(ph);
      track.appendChild(cell);
    });
    row.innerHTML = '';
    row.appendChild(track);

    var wrap = document.createElement('div');
    wrap.className = 'app-shots-wrap';
    row.parentNode.insertBefore(wrap, row);
    wrap.appendChild(row);

    var prev = document.createElement('button');
    prev.className = 'shots-arrow prev'; prev.type = 'button';
    prev.setAttribute('aria-label', 'Previous screens'); prev.innerHTML = AL;
    var next = document.createElement('button');
    next.className = 'shots-arrow next'; next.type = 'button';
    next.setAttribute('aria-label', 'More screens'); next.innerHTML = AR;
    wrap.appendChild(prev); wrap.appendChild(next);

    var page = 0;
    var per   = function () { return parseInt(getComputedStyle(row).getPropertyValue('--per'), 10) || 4; };
    var pages = function () { return Math.max(1, Math.ceil(phones.length / per())); };
    var apply = function () {
      page = Math.min(Math.max(page, 0), pages() - 1);
      track.style.transform = 'translateX(' + (-100 * page) + '%)';
      prev.classList.toggle('show', page > 0);
      next.classList.toggle('show', page < pages() - 1);
    };
    prev.addEventListener('click', function () { page--; apply(); });
    next.addEventListener('click', function () { page++; apply(); });
    addEventListener('resize', apply);
    apply();

    var down = false, startX = 0, dx = 0;
    row.addEventListener('pointerdown', function (e) {
      down = true; startX = e.clientX; dx = 0;
      track.style.transition = 'none';
      row.setPointerCapture(e.pointerId);
    });
    row.addEventListener('pointermove', function (e) {
      if (!down) return;
      dx = e.clientX - startX;
      if (Math.abs(dx) > 4) row.classList.add('dragging');
      track.style.transform = 'translateX(calc(' + (-100 * page) + '% + ' + dx + 'px))';
    });
    var end = function (e) {
      if (!down) return;
      down = false;
      row.classList.remove('dragging');
      track.style.transition = '';
      if (dx < -50) page++; else if (dx > 50) page--;
      apply();
      try { row.releasePointerCapture(e.pointerId); } catch (err) { /* already released */ }
    };
    row.addEventListener('pointerup', end);
    row.addEventListener('pointercancel', end);
    /* swallow the click that follows a real drag */
    row.addEventListener('click', function (e) {
      if (Math.abs(dx) > 5) { e.preventDefault(); e.stopPropagation(); }
    }, true);
  });
})();

/* ══ CONTACT POPUP ═════════════════════════════════════════════
   Any link to mailto:azazvepari@gmail.com (nav "Let's talk", footer
   "Email" pill, resume links) opens this dialog instead of relying on
   a desktop mail client. The form posts to FormSubmit (no backend
   needed); Gmail / mail-app / copy are offered as fallbacks.        */
(function () {
  var ADDR = 'azazvepari@gmail.com';
  var ENDPOINT = 'https://formsubmit.co/ajax/' + ADDR;
  var dlg;

  function build() {
    dlg = document.createElement('dialog');
    dlg.className = 'cm';
    dlg.setAttribute('aria-labelledby', 'cm-title');
    dlg.innerHTML =
      '<div class="cm-glow" aria-hidden="true"></div>' +
      '<button class="cm-x" type="button" aria-label="Close">' +
        '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 4l8 8M12 4l-8 8"/></svg>' +
      '</button>' +
      '<div class="cm-body">' +
        '<h2 id="cm-title">Let’s build something <em>calm.</em></h2>' +
        '<p class="cm-lead">Say hello, ask a question or share a thought. It lands straight in my inbox.</p>' +
        '<form class="cm-form" novalidate>' +
          '<div class="cm-2">' +
            '<label><span>Your name</span><input name="name" type="text" autocomplete="name" required placeholder="Jane Cooper"/></label>' +
            '<label><span>Your email</span><input name="email" type="email" autocomplete="email" required placeholder="jane@company.com"/></label>' +
          '</div>' +
          '<label><span>Subject</span><input name="_subject" type="text" value="Hello Azaz — from your portfolio"/></label>' +
          '<label><span>Message</span><textarea name="message" rows="5" required placeholder="Hi Azaz, I came across your work on…"></textarea></label>' +
          '<input type="text" name="_honey" class="cm-hp" tabindex="-1" autocomplete="off" aria-hidden="true"/>' +
          '<div class="cm-actions">' +
            '<button class="cm-send" type="submit"><span>Send message</span>' +
              '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 8h11M9 4l4 4-4 4"/></svg></button>' +
            '<p class="cm-status" role="status" aria-live="polite"></p>' +
          '</div>' +
        '</form>' +
        '<div class="cm-alt">' +
          '<span>Or reach me directly</span>' +
          '<div class="cm-alt-row">' +
            '<a class="cm-gmail" href="#" target="_blank" rel="noopener">Open in Gmail</a>' +
            '<a class="cm-app" href="mailto:' + ADDR + '">Mail app</a>' +
            '<button class="cm-copy" type="button">' + ADDR + ' <b>Copy</b></button>' +
          '</div>' +
        '</div>' +
        '<div class="cm-done" hidden>' +
          '<div class="cm-check"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></div>' +
          '<h3>Message sent — thank you!</h3>' +
          '<p>I’ll get back to you within a day.</p>' +
          '<button class="cm-send cm-close2" type="button"><span>Close</span></button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(dlg);

    var form = dlg.querySelector('.cm-form');
    var status = dlg.querySelector('.cm-status');
    var send = dlg.querySelector('.cm-form .cm-send');
    var gmail = dlg.querySelector('.cm-gmail');

    function gmailHref() {
      var f = form.elements;
      var body = (f.message.value || '') + (f.name.value ? '\n\n— ' + f.name.value : '');
      return 'https://mail.google.com/mail/?view=cm&fs=1&to=' + encodeURIComponent(ADDR) +
        '&su=' + encodeURIComponent(f._subject.value || 'Hello Azaz') +
        '&body=' + encodeURIComponent(body);
    }
    ['mouseenter', 'focus', 'click'].forEach(function (ev) {
      gmail.addEventListener(ev, function () { gmail.href = gmailHref(); });
    });

    dlg.querySelector('.cm-copy').addEventListener('click', function () {
      var b = this.querySelector('b');
      var ok = function () { b.textContent = 'Copied ✓'; setTimeout(function () { b.textContent = 'Copy'; }, 1800); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(ADDR).then(ok, ok);
      else ok();
    });

    dlg.querySelector('.cm-x').addEventListener('click', close);
    dlg.querySelector('.cm-close2').addEventListener('click', close);
    dlg.addEventListener('click', function (e) { if (e.target === dlg) close(); });   /* backdrop */
    dlg.addEventListener('close', function () { document.documentElement.classList.remove('cm-open'); });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var f = form.elements;
      status.className = 'cm-status';
      if (!f.name.value.trim() || !f.message.value.trim() || !/^\S+@\S+\.\S+$/.test(f.email.value.trim())) {
        status.textContent = 'Please add your name, a valid email and a short message.';
        status.classList.add('err');
        return;
      }
      if (f._honey.value) return;   /* bot */
      send.disabled = true; send.classList.add('busy');
      status.textContent = 'Sending…';
      fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({
          name: f.name.value.trim(), email: f.email.value.trim(),
          _subject: f._subject.value.trim() || 'Hello Azaz', message: f.message.value.trim(),
          _replyto: f.email.value.trim(), _template: 'box', _captcha: 'false'
        })
      }).then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
        .then(function (res) {
          if (!res.ok || String(res.j.success) !== 'true') throw new Error(res.j.message || 'failed');
          form.hidden = true; dlg.querySelector('.cm-alt').hidden = true;
          dlg.querySelector('.cm-done').hidden = false;
          form.reset();
        })
        .catch(function () {
          status.textContent = 'Couldn’t send right now — use “Open in Gmail” below, it’s pre-filled.';
          status.classList.add('err');
        })
        .then(function () { send.disabled = false; send.classList.remove('busy'); });
    });
  }

  function open(e) {
    if (e) e.preventDefault();
    if (!dlg) build();
    var form = dlg.querySelector('.cm-form');
    form.hidden = false; dlg.querySelector('.cm-alt').hidden = false;
    dlg.querySelector('.cm-done').hidden = true;
    dlg.querySelector('.cm-status').textContent = '';
    document.documentElement.classList.add('cm-open');
    if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
    setTimeout(function () { var n = form.elements.name; if (n) n.focus(); }, 60);
  }
  function close() {
    if (!dlg) return;
    dlg.classList.add('cm-leaving');
    setTimeout(function () {
      dlg.classList.remove('cm-leaving');
      if (typeof dlg.close === 'function') dlg.close(); else dlg.removeAttribute('open');
    }, 220);
  }

  /* Intercept every link to Azaz's address (not the Wallbuzz support one) */
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="mailto:"], [data-contact]');
    if (!a || a.closest('.cm')) return;   /* skip the dialog's own "Mail app" link */
    var href = (a.getAttribute('href') || '').toLowerCase();
    if (a.hasAttribute('data-contact') || href.indexOf('mailto:' + ADDR) === 0) open(e);
  });
  window.openContact = open;
})();
