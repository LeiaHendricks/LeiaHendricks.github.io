/* Design Lab: the route along the top bar, the four act words and the demo interactions.
   The scroll-linked motion itself is in ../assets/js/site.js. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var steps = $$('.lab-step');
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  var nameOf = function (sec) { return $('h2', sec).textContent; };
  var sec = function (id) { return document.getElementById(id); };

  function scrollToStep(id) {
    var el = sec(id); if (!el) return;
    el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    var h = $('h2', el); h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true });
    if (history.replaceState) history.replaceState(null, '', '#' + id);
  }

  /* ---------- The route along the top bar: ten stops, and the star travels between them ---------- */
  var bar = $('nav.top'), dotBtns = [];
  if (bar) {
    var route = document.createElement('ol');
    route.className = 'route-dots';
    route.setAttribute('aria-label', 'Jump to a principle');
    steps.forEach(function (s, i) {
      var li = document.createElement('li'), b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', 'Go to ' + pad(i + 1) + ': ' + nameOf(s));
      b.title = pad(i + 1) + ' ' + nameOf(s);
      b.addEventListener('click', function () { scrollToStep(s.id); });
      li.appendChild(b); route.appendChild(li); dotBtns.push(b);
    });
    bar.appendChild(route);
  }
  /* each stop sits where the star will be at the moment that stop reaches the reading line */
  function placeDots() {
    var vh = window.innerHeight, max = Math.max(1, document.documentElement.scrollHeight - vh);
    steps.forEach(function (s, i) {
      var top = s.getBoundingClientRect().top + window.scrollY;
      if (dotBtns[i]) dotBtns[i].parentNode.style.setProperty('--at', Math.min(1, Math.max(0, (top - vh * .45) / max)).toFixed(4));
    });
  }
  var cur = -2;
  function update() {
    var line = window.innerHeight * 0.45, idx = -1;
    steps.forEach(function (s, i) { if (s.getBoundingClientRect().top < line) idx = i; });
    /* reaching the bottom of the page counts as finishing the tour */
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) idx = steps.length - 1;
    if (idx === cur) return;
    cur = idx;
    dotBtns.forEach(function (b, k) {
      b.classList.toggle('done', k < idx);
      if (k === idx) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
    });
  }
  var ticking = false;
  window.addEventListener('scroll', function () {
    if (ticking) return; ticking = true;
    requestAnimationFrame(function () { ticking = false; update(); });
  }, { passive: true });
  window.addEventListener('resize', function () { placeDots(); update(); });
  window.addEventListener('load', placeDots);
  if ('ResizeObserver' in window) new ResizeObserver(placeDots).observe(document.body);
  placeDots();
  update();

  /* ---------- The four act words ----------
     Each is split into letters so the letters can move on their own (see lab.css).
     The offsets are where each letter of "Think" starts out, in ems. */
  var X = [-.2, .24, -.12, .28, -.22], Y = [.22, -.28, .18, -.16, .26], R = [-12, 9, -7, 13, -9];
  $$('.act-word[data-split]').forEach(function (w) {
    var node = w.firstChild;
    if (!node || node.nodeType !== 3) return;
    var text = node.textContent.trim(), frag = document.createDocumentFragment();
    w.setAttribute('aria-label', text + '.');
    text.split('').forEach(function (ch, i) {
      var s = document.createElement('span');
      s.className = 'ch'; s.textContent = ch; s.setAttribute('aria-hidden', 'true');
      s.style.setProperty('--k', i);
      s.style.setProperty('--x', X[i % X.length]); s.style.setProperty('--y', Y[i % Y.length]); s.style.setProperty('--r', R[i % R.length]);
      frag.appendChild(s);
    });
    w.replaceChild(frag, node);
    var dot = $('.star-stop', w);
    if (dot) dot.setAttribute('aria-hidden', 'true');
  });

  /* jump links (intro index, start button, recap) */
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="#"]');
    if (a && a.getAttribute('href').length > 1 && sec(a.getAttribute('href').slice(1)) && sec(a.getAttribute('href').slice(1)).classList.contains('lab-step')) {
      e.preventDefault(); scrollToStep(a.getAttribute('href').slice(1));
    }
  });
  $$('[data-go]').forEach(function (b) { b.addEventListener('click', function () { scrollToStep(b.getAttribute('data-go')); }); });

  /* the finale's burst plays when it comes into view */
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add('seen'); io.unobserve(x.target); } });
    }, { threshold: 0.35 });
    io.observe(sec('peak'));
  } else sec('peak').classList.add('seen');

  /* ---------- Toast ---------- */
  var toastEl = $('#toast'), toastTimer, toastAction = null;
  function toast(msg, actionLabel, action, ms) {
    $('#toastMsg').textContent = msg;
    var btn = $('#toastBtn');
    toastAction = action || null;
    btn.hidden = !action;
    if (action) btn.textContent = actionLabel;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(hideToast, ms || 3200);
  }
  function hideToast() { toastEl.classList.remove('show'); toastAction = null; }
  $('#toastBtn').addEventListener('click', function () { if (toastAction) toastAction(); hideToast(); });
  document.addEventListener('click', function (e) {
    var t = e.target.closest('.screen [data-toast]');
    if (!t) return;
    e.preventDefault();
    toast(t.getAttribute('data-toast'));
  });

  /* ---------- 3. Pricing: billing period ---------- */
  $$('#s-hicks [data-bill]').forEach(function (b) {
    b.addEventListener('click', function () {
      var yearly = b.getAttribute('data-bill') === 'y';
      $$('#s-hicks [data-bill]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      $$('#s-hicks .price[data-m]').forEach(function (p) {
        var m = +p.getAttribute('data-m');
        p.innerHTML = '£' + (yearly ? Math.round(m * 0.8) : m) + '<small> /month' + (yearly ? ', billed yearly' : '') + '</small>';
      });
    });
  });

  /* ---------- 4. Login ---------- */
  var showpw = $('[data-showpw]');
  showpw.addEventListener('click', function () {
    var input = $('#li-pass');
    var show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    showpw.textContent = show ? 'Hide' : 'Show';
  });
  $('[data-login]').addEventListener('submit', function (e) {
    e.preventDefault();
    toast('Logged in. (Not really, it’s a demo.)');
  });

  /* ---------- 5. Setup wizard ---------- */
  var wz = 1;
  function showWz(n) {
    wz = n;
    $$('#s-disclosure .wz').forEach(function (el) { el.classList.toggle('on', +el.getAttribute('data-wz') === n); });
    $$('#s-disclosure .stepper li').forEach(function (li, k) {
      li.classList.toggle('done', k + 1 < n);
      li.classList.toggle('cur', k + 1 === n);
    });
    $('[data-wz-back]').hidden = n === 1 || n === 4;
    $('[data-wz-next]').textContent = n === 3 ? 'Finish setup' : n === 4 ? 'Start again' : 'Continue';
  }
  $('[data-wz-next]').addEventListener('click', function () { showWz(wz === 4 ? 1 : wz + 1); });
  $('[data-wz-back]').addEventListener('click', function () { showWz(Math.max(1, wz - 1)); });

  /* ---------- 7. Report generation ---------- */
  var genTimers = [];
  function clearGen() { genTimers.forEach(clearTimeout); genTimers = []; }
  function resetReport() {
    clearGen();
    var btn = $('#gen');
    btn.disabled = false; btn.textContent = 'Generate report';
    $('#prog').classList.remove('on');
    $('#ready').classList.remove('on');
    $('#prog .track i').style.width = '0%';
    $$('#prog li').forEach(function (li) { li.className = ''; li.querySelector('.st').innerHTML = ''; });
    $$('#files li.new').forEach(function (li) { li.remove(); });
  }
  function addFile(top) {
    var li = document.createElement('li');
    li.className = 'new';
    var words = $('#rp-proj').value.split(' ');
    li.innerHTML = '<span class="ic">PDF</span><span><b>' + (words[0] + ' ' + (words[1] || '')).trim() + ', this month</b><small>Generated just now</small></span><span class="badge ok"><svg aria-hidden="true"><use href="#g-check"/></svg>Ready</span>';
    var list = $('#files');
    if (top) list.insertBefore(li, list.firstChild); else list.appendChild(li);
  }
  $('#gen').addEventListener('click', function () {
    var btn = $('#gen');
    resetReport();
    btn.disabled = true; btn.textContent = 'Generating…';
    $('#prog').classList.add('on');
    var items = $$('#prog li'), labels = ['Collecting site diaries…', 'Adding 48 photos…', 'Building the PDF…'], pct = [0, 34, 70, 100];
    var check = '<svg aria-hidden="true"><use href="#g-check"/></svg>';
    var at = 0;
    items.forEach(function (li, k) {
      genTimers.push(setTimeout(function () {
        if (k > 0) { items[k - 1].className = 'ok'; items[k - 1].querySelector('.st').innerHTML = check; }
        li.className = 'doing';
        $('#progLabel').textContent = labels[k];
        $('#progPct').textContent = pct[k + 1] - 12 + '%';
        $('#prog .track i').style.width = (pct[k + 1] - 12) + '%';
      }, at));
      at += 1100;
    });
    genTimers.push(setTimeout(function () {
      items[2].className = 'ok'; items[2].querySelector('.st').innerHTML = check;
      $('#prog .track i').style.width = '100%';
      $('#progPct').textContent = '100%';
      $('#progLabel').textContent = 'Done';
      $('#ready').classList.add('on');
      btn.disabled = false; btn.textContent = 'Generate another';
      addFile(true);
      toast('Report ready. We’ve emailed you a copy too.');
    }, at));
  });

  /* ---------- 8. Projects: delete with undo ---------- */
  var PROJECTS = [
    ['Riverside Clinic fit-out', 'Priya N.', '27 Nov', 'ok'], ['Westfield Depot', 'Ama K.', '2 Dec', 'late'], ['Harbour Street Primary School', 'Sam O.', '4 Jan', 'risk'],
    ['Oakfield House offices', 'Tom B.', '19 Dec', 'ok'], ['Quayside Hotel', 'Leo R.', '18 Jan', 'ok'], ['Victoria Court housing', 'Sam O.', '27 Dec', 'risk']
  ];
  var BADGE = {
    ok: '<span class="badge ok"><svg aria-hidden="true"><use href="#g-check"/></svg>On track</span>',
    risk: '<span class="badge risk"><svg aria-hidden="true"><use href="#g-alert"/></svg>At risk</span>',
    late: '<span class="badge late"><svg aria-hidden="true"><use href="#g-clock"/></svg>Delayed</span>'
  };
  var rows = [];
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function renderRows() {
    $('#ptbody').innerHTML = rows.map(function (p, i) {
      return '<tr data-i="' + i + '"><td class="n">' + esc(p[0]) + '</td><td>' + esc(p[1]) + '</td><td>' + p[2] + '</td><td>' + BADGE[p[3]] + '</td>' +
        '<td class="acts"><button type="button" class="more-btn" aria-haspopup="menu" aria-expanded="false" aria-label="Actions for ' + esc(p[0]) + '"><svg aria-hidden="true"><use href="#g-more"/></svg></button>' + '</td></tr>';
    }).join('');
  }
  var openMenu = null;
  function closeMenu() { if (openMenu) { openMenu.menu.remove(); openMenu.btn.setAttribute('aria-expanded', 'false'); openMenu = null; } }
  function resetRows() { rows = PROJECTS.map(function (p) { return p.slice(); }); renderRows(); closeMenu(); }
  function removeRow(i, withUndo) {
    var tr = $('#ptbody tr[data-i="' + i + '"]');
    var item = rows[i];
    if (tr) tr.classList.add('gone');
    setTimeout(function () {
      rows.splice(i, 1);
      renderRows();
      if (withUndo) {
        toast('Deleted “' + item[0] + '”.', 'Undo', function () { rows.splice(i, 0, item); renderRows(); toast('Restored “' + item[0] + '”.'); }, 6000);
      }
    }, 280);
  }
  $('#ptbody').addEventListener('click', function (e) {
    var tr = e.target.closest('tr'); if (!tr) return;
    var i = +tr.getAttribute('data-i');
    var more = e.target.closest('.more-btn');
    if (more) {
      e.stopPropagation();
      if (openMenu && openMenu.btn === more) { closeMenu(); return; }
      closeMenu();
      var m = document.createElement('div');
      m.className = 'menu'; m.setAttribute('role', 'menu');
      m.innerHTML = '<button type="button" role="menuitem" data-m="edit"><svg aria-hidden="true"><use href="#g-edit"/></svg>Edit details</button>' +
        '<button type="button" role="menuitem" data-m="dup"><svg aria-hidden="true"><use href="#g-copy"/></svg>Duplicate</button>' +
        '<button type="button" role="menuitem" data-m="archive"><svg aria-hidden="true"><use href="#g-archive"/></svg>Archive</button><hr>' +
        '<button type="button" role="menuitem" class="del" data-m="delete"><svg aria-hidden="true"><use href="#g-trash"/></svg>Delete project</button>';
      more.parentNode.appendChild(m);
      more.setAttribute('aria-expanded', 'true');
      openMenu = { menu: m, btn: more };
      m.querySelector('button').focus();
      m.addEventListener('click', function (ev) {
        var b = ev.target.closest('[data-m]'); if (!b) return;
        ev.stopPropagation();
        var act = b.getAttribute('data-m');
        closeMenu();
        if (act === 'delete') removeRow(i, true);
        else toast(act === 'archive' ? 'Archived. You’ll find it under Archived projects.' : 'That isn’t part of this demo, but notice how safe this option is.');
      });
      return;
    }
  });
  document.addEventListener('click', function (e) { if (openMenu && !openMenu.menu.contains(e.target)) closeMenu(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && openMenu) { var b = openMenu.btn; closeMenu(); b.focus(); } });
  $('#resetRows').addEventListener('click', function () { resetRows(); toast('Demo reset.'); });

  /* ---------- 9. Colour blindness simulation (this board only) ---------- */
  $('#simToggle').addEventListener('change', function () { $('#a11y .screen').classList.toggle('sim-on', this.checked); });

  /* ---------- Start ---------- */
  resetRows();
  showWz(1);
})();
