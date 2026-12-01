/* LH. site script: theme toggle, back to top, mobile menu, scroll reveal */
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

  /* the colour-vision preview was removed (29 Nov 2026); clear any saved setting */
  try { localStorage.removeItem('lh-cvd'); } catch (e) {}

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

  /* ---------- Scroll reveal ---------- */
  var items = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window) || reduce) {
    items.forEach(function (el) { el.classList.add('in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { entry.target.classList.add('in'); io.unobserve(entry.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    items.forEach(function (el) { io.observe(el); });
  }

  /* ---------- Year in footer ---------- */
  var y = document.getElementById('year');
  if (y) y.textContent = new Date().getFullYear();
})();
