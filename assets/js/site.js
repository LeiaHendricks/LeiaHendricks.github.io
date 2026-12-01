/* LH. site script: theme toggle, top bar, scroll-linked motion, back to top, mobile menu */
(function () {
  var root = document.documentElement;
  root.classList.remove('no-js');

  /* ---------- Theme: colour palette + light/dark mode ---------- */
  var PALETTES = ['lilac', 'sunset'];
  var palBtns = document.querySelectorAll('[data-palette-set]');
  var modeBtns = document.querySelectorAll('.mode-btn');
  var store = function (k, v) { try { localStorage.setItem(k, v); localStorage.removeItem('lh-theme'); } catch (e) {} };
  var stored = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };

  function apply(palette, mode, animate) {
    if (PALETTES.indexOf(palette) === -1) palette = 'lilac';
    if (mode !== 'dark') mode = 'light';
    root.setAttribute('data-palette', palette);
    root.setAttribute('data-mode', mode);
    palBtns.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-palette-set') === palette)); });
    modeBtns.forEach(function (b) {
      b.setAttribute('aria-pressed', String(mode === 'dark'));
      b.title = mode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';
    });
    if (animate) {
      root.classList.remove('twinkle');
      void root.offsetWidth; /* restart the animation */
      root.classList.add('twinkle');
      setTimeout(function () { root.classList.remove('twinkle'); }, 800);
    }
    /* let an embedded demo (the Design Lab) follow along */
    document.querySelectorAll('iframe[data-follow-theme]').forEach(function (f) {
      try { f.contentWindow.postMessage({ src: 'lab', type: 'theme', palette: palette, mode: mode }, '*'); } catch (e) {}
    });
  }

  apply(root.getAttribute('data-palette'), root.getAttribute('data-mode'), false);

  palBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      var p = b.getAttribute('data-palette-set');
      apply(p, root.getAttribute('data-mode'), true);
      store('lh-palette', p);
    });
  });
  modeBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      var m = root.getAttribute('data-mode') === 'dark' ? 'light' : 'dark';
      apply(root.getAttribute('data-palette'), m, true);
      store('lh-mode', m);
    });
  });
  /* follow the system setting until the visitor picks a mode themselves */
  if (window.matchMedia) {
    var mq = window.matchMedia('(prefers-color-scheme: dark)');
    var onChange = function (e) { if (!stored('lh-mode')) apply(root.getAttribute('data-palette'), e.matches ? 'dark' : 'light', true); };
    if (mq.addEventListener) mq.addEventListener('change', onChange); else if (mq.addListener) mq.addListener(onChange);
  }

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var clamp = function (v) { return Math.min(1, Math.max(0, v)); };

  /* the colour-vision preview was removed (29 Nov 2026); clear any saved setting */
  try { localStorage.removeItem('lh-cvd'); } catch (e) {}

  /* ---------- Scroll-linked motion ----------
     Every animated block is marked [data-e]. On each scroll frame this writes one number, --e,
     onto it: 0 when the block arrives at the bottom edge of the screen, 1 when its centre reaches
     the middle. The CSS turns that number into the animation, so scrolling back up plays it in
     reverse and nothing ever holds the page still. A block also gets the class "is-mid" while it
     sits in the middle of the screen (for one-off moments) and "is-full" once --e has reached 1. */
  var BAR = 64; /* height of the top bar: "the middle" means the middle of what shows below it */

  /* a .reveal that isn't inside a block is a block of its own. These are often tall (a whole
     column of text), so they are timed from their top edge instead of their centre. */
  document.querySelectorAll('.reveal').forEach(function (el) {
    if (!el.closest('[data-e]')) el.setAttribute('data-e', 'lead');
  });
  var blocks = Array.prototype.map.call(document.querySelectorAll('[data-e]'), function (el) {
    return { el: el, lead: el.getAttribute('data-e') === 'lead', cur: -1, goal: 0, shown: -1, mid: false, gone: false, near: true, onUpdate: null, onMid: null };
  });
  /* text inside a block appears in reading order: each .reveal gets its place in the queue */
  blocks.forEach(function (b) {
    var n = 0;
    b.el.querySelectorAll('.reveal').forEach(function (el) {
      if (el.closest('[data-e]') !== b.el) return; /* it belongs to a block inside this one */
      if (!el.style.getPropertyValue('--i')) el.style.setProperty('--i', Math.min(n, 7));
      n++;
    });
  });
  /* other scripts (the homepage demos) use this to follow a block's progress */
  function hook(el, fns) {
    var b = null;
    blocks.forEach(function (x) { if (x.el === el) b = x; });
    if (!b) return;
    for (var k in fns) b[k] = fns[k];
    b.shown = -1; b.mid = false; b.el.classList.remove('is-mid'); /* so the new functions hear the current state */
    kick();
  }

  var bar = document.querySelector('nav.top'), rail = null;
  if (bar) {
    rail = document.createElement('span');
    rail.className = 'rail'; rail.setAttribute('aria-hidden', 'true');
    rail.innerHTML = '<i></i><b></b>';
    bar.appendChild(rail);
  }
  var hero = document.querySelector('.hero');
  var where = document.getElementById('where'), marks = [], chapter = null;
  function measure() {
    marks = Array.prototype.map.call(document.querySelectorAll('[data-chapter]'), function (el) {
      return { top: el.getBoundingClientRect().top + window.scrollY, title: el.getAttribute('data-chapter') };
    });
  }

  function paint(b) {
    var e = b.cur;
    if (e !== b.shown) {
      b.shown = e;
      b.el.style.setProperty('--e', e.toFixed(4));
      b.el.classList.toggle('is-full', e >= .999); /* arrived: styles can drop their transform */
      if (b.onUpdate) b.onUpdate(e);
    }
    /* arriving in the middle: on when the block gets there, off when it drops back below
       the middle or leaves the top of the screen */
    if (!b.mid && e >= .995 && !b.gone && b.near) {
      b.mid = true; b.el.classList.add('is-mid');
      if (b.onMid) b.onMid(true);
    } else if (b.mid && (e < .9 || b.gone)) {
      b.mid = false; b.el.classList.remove('is-mid');
      if (b.onMid) b.onMid(false);
    }
  }

  var queued = false, lastFrame = 0;
  function kick() { if (!queued) { queued = true; requestAnimationFrame(frame); } }
  function frame(now) {
    queued = false;
    now = now || performance.now();
    /* how far to glide this frame: timed, so it feels the same on a slow or a 120 Hz screen */
    var glide = 1 - Math.pow(.8, (lastFrame ? Math.min(250, now - lastFrame) : 16.7) / 16.7);
    lastFrame = now;
    var y = window.scrollY, vh = window.innerHeight, mid = (vh + BAR) / 2;
    var max = Math.max(0, root.scrollHeight - vh), room = max - y;

    /* read everything first... */
    blocks.forEach(function (b) {
      if (reduce) { b.goal = 1; b.gone = false; b.near = true; return; }
      var r = b.el.getBoundingClientRect();
      var c = (b.lead || r.height > vh * .9) ? r.top + Math.min(r.height / 2, 120) : r.top + r.height / 2;
      var end = Math.max(mid, c - room); /* the last things on a page can never reach the middle: finish where they stop */
      b.gone = r.bottom < BAR;
      b.near = c >= end - vh * .12;
      b.goal = clamp((vh - c) / Math.max(80, vh - end) * 1.01);
    });

    /* ...then write */
    if (bar) {
      bar.classList.toggle('is-stuck', y > 8);
      rail.style.setProperty('--p', (max > 0 ? clamp(y / max) : 0).toFixed(4));
    }
    if (hero && !reduce && y < hero.offsetHeight + 200) hero.style.setProperty('--sy', Math.min(1.5, y / vh).toFixed(3));
    if (where) {
      var now = null;
      for (var i = 0; i < marks.length; i++) if (marks[i].top <= y + vh * .5) now = marks[i].title;
      if (now !== chapter) {
        chapter = now;
        where.classList.toggle('on', !!now);
        if (now) { where.innerHTML = '<span></span>'; where.firstChild.textContent = now; }
      }
    }

    /* follow the scroll position with a short glide, so a notchy mouse wheel still looks smooth */
    var moving = false;
    blocks.forEach(function (b) {
      if (b.cur < 0 || reduce) b.cur = b.goal;
      else b.cur += (b.goal - b.cur) * glide;
      if (Math.abs(b.goal - b.cur) < .0008) b.cur = b.goal; else moving = true;
      paint(b);
    });
    if (moving) kick(); else lastFrame = 0;
  }

  window.addEventListener('scroll', kick, { passive: true });
  window.addEventListener('resize', function () { measure(); kick(); });
  window.addEventListener('load', function () { measure(); kick(); });
  if ('ResizeObserver' in window) new ResizeObserver(function () { measure(); kick(); }).observe(document.body);
  measure();
  frame();
  window.LH = { hook: hook, kick: kick, reduce: reduce };

  /* ---------- The email address in the footer copies itself when clicked ----------
     Nothing is added beside it; a quiet "Copied" shows for a moment afterwards.
     Without JavaScript, or if the browser refuses, it stays an ordinary mailto link. */
  document.querySelectorAll('.contact-list a[href^="mailto:"]').forEach(function (a) {
    var address = a.getAttribute('href').slice(7), timer;
    var note = document.createElement('span');  /* what sighted visitors see */
    note.className = 'copied-note'; note.setAttribute('aria-hidden', 'true'); note.textContent = 'Copied';
    var say = document.createElement('span');   /* what a screen reader hears */
    say.className = 'sr-only'; say.setAttribute('aria-live', 'polite');
    a.parentNode.appendChild(note);
    a.parentNode.appendChild(say);
    a.setAttribute('role', 'button');
    a.setAttribute('aria-label', 'Copy email address ' + address);
    a.title = 'Click to copy';
    a.addEventListener('click', function (e) {
      if (!navigator.clipboard || !navigator.clipboard.writeText) return; /* fall back to the mail app */
      e.preventDefault();
      navigator.clipboard.writeText(address).then(function () {
        a.classList.add('is-copied'); say.textContent = 'Email address copied.';
        clearTimeout(timer);
        timer = setTimeout(function () { a.classList.remove('is-copied'); say.textContent = ''; }, 2200);
      }, function () { window.location.href = a.href; });
    });
    a.addEventListener('keydown', function (e) { if (e.key === ' ') { e.preventDefault(); a.click(); } }); /* it acts as a button now */
  });

  /* ---------- The current page is marked in the mobile menu as well as the top bar ---------- */
  document.querySelectorAll('.links a[aria-current="page"]').forEach(function (cur) {
    document.querySelectorAll('.mobile-menu a').forEach(function (m) {
      if (m.getAttribute('href') === cur.getAttribute('href')) m.setAttribute('aria-current', 'page');
    });
  });

  /* ---------- Back to top (long pages: <body data-totop>) ---------- */
  if (document.body.hasAttribute('data-totop')) {
    var top = document.createElement('button');
    top.type = 'button';
    top.className = 'to-top';
    top.title = 'Back to top';
    top.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" d="M12 19V5M6 11l6-6 6 6"/></svg><span class="sr-only">Back to top</span>';
    document.body.appendChild(top);
    var showTop = function () { top.classList.toggle('show', window.scrollY > window.innerHeight * 1.2); };
    window.addEventListener('scroll', showTop, { passive: true });
    showTop();
    top.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
      var first = document.querySelector('.logo');
      if (first) first.focus({ preventScroll: true });
    });
  }

  /* ---------- Mobile menu ---------- */
  var menuBtn = document.querySelector('.menu-btn');
  var menu = document.getElementById('mobile-menu');
  if (menuBtn && menu) {
    menuBtn.addEventListener('click', function () {
      var open = menu.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', String(open));
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menu.classList.contains('open')) {
        menu.classList.remove('open');
        menuBtn.setAttribute('aria-expanded', 'false');
        menuBtn.focus();
      }
    });
    menu.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') { menu.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); }
    });
  }

  /* ---------- Year in footer ---------- */
  var y = document.getElementById('year');
  if (y) y.textContent = new Date().getFullYear();
})();
