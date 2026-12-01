/* Homepage only: the clock, the reading line through Selected work, and the pictures
   that move with the scroll. The scroll engine itself is in site.js:
   LH.hook(block, { onUpdate }) lets a picture follow its block, and onUpdate(e) runs
   as --e changes (0 when the block is at the bottom of the screen, 1 in the middle). */
(function () {
  var LH = window.LH || { hook: function () {}, reduce: false };
  var reduce = LH.reduce || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var clamp = function (v) { return Math.min(1, Math.max(0, v)); };
  var ease = function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };

  /* ---------- Cape Town clock ---------- */
  var t = document.getElementById('ct-time');
  function tick() {
    try { t.textContent = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Johannesburg' }).format(new Date()); } catch (e) { t.parentNode.textContent = 'Social media strategist and UX designer in Cape Town.'; }
  }
  if (t) { tick(); setInterval(tick, 20000); }

  /* ---------- Reading line through Selected work ----------
     It draws as you scroll. It only travels through the open space between projects
     (never behind them), forks where two projects sit side by side, and lights the
     dot beside each project's number as it arrives. */
  var work = $('.work');
  if (work) {
    var items = Array.prototype.slice.call(work.querySelectorAll('.w'));
    var NS = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'read-path'); svg.setAttribute('aria-hidden', 'true');
    work.insertBefore(svg, work.firstChild);
    var pts = [], segs = [], on = false;

    /* straight runs joined by wide rounded corners */
    var route = function (p, radius) {
      var d = 'M' + p[0][0] + ' ' + p[0][1];
      for (var i = 1; i < p.length - 1; i++) {
        var a = p[i - 1], c = p[i], b = p[i + 1];
        var inLen = Math.hypot(c[0] - a[0], c[1] - a[1]), outLen = Math.hypot(b[0] - c[0], b[1] - c[1]);
        var r = Math.min(radius, inLen / 2, outLen / 2);
        if (!r) { d += ' L' + c[0] + ' ' + c[1]; continue; }
        d += ' L' + (c[0] - (c[0] - a[0]) / inLen * r) + ' ' + (c[1] - (c[1] - a[1]) / inLen * r) +
             ' Q' + c[0] + ' ' + c[1] + ' ' + (c[0] + (b[0] - c[0]) / outLen * r) + ' ' + (c[1] + (b[1] - c[1]) / outLen * r);
      }
      var z = p[p.length - 1];
      return d + ' L' + z[0] + ' ' + z[1];
    };
    var el = function (name, attrs) {
      var n = document.createElementNS(NS, name);
      for (var k in attrs) n.setAttribute(k, attrs[k]);
      svg.appendChild(n);
      return n;
    };

    var build = function () {
      on = window.innerWidth > 860;
      svg.style.display = on ? '' : 'none';
      items.forEach(function (it) { it.classList.remove('reached'); });
      if (!on) return;
      var wr = work.getBoundingClientRect();
      var W = wr.width, H = wr.height;
      svg.setAttribute('width', W); svg.setAttribute('height', H);
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      svg.innerHTML = '<defs><linearGradient id="rp-g" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="' + H + '"><stop offset="0" style="stop-color:var(--rp1)"/><stop offset=".5" style="stop-color:var(--rp2)"/><stop offset="1" style="stop-color:var(--rp3)"/></linearGradient></defs>';

      /* anchor: the dot beside each project's number */
      items[0].style.removeProperty('--dot-x');
      pts = items.map(function (it) {
        var r = it.querySelector('.idx').getBoundingClientRect();
        return [r.left - wr.left - 36, r.top - wr.top + r.height / 2];
      });
      /* line up project 1's dot with project 3's, so the line drops straight down */
      items[0].style.setProperty('--dot-x', (pts[2][0] - pts[0][0]) + 'px');
      pts[0][0] = pts[2][0];
      /* offsetTop ignores the hover transforms, so the lanes stay put */
      var top = items.map(function (it) { return it.offsetTop; });
      var bottom = items.map(function (it) { return it.offsetTop + it.offsetHeight; });
      var lane = pts[1][0];                                            /* left margin */
      var h1 = (bottom[0] + Math.min(top[1], top[2])) / 2;              /* space under project 1 */
      var h2 = (Math.max(bottom[1], bottom[2]) + Math.min(top[3], top[4])) / 2; /* space under 2 and 3 */
      var words = document.createRange(); /* the heading's text, not its full-width box */
      words.selectNodeContents(work.parentNode.querySelector('.v2-head h2'));
      var title = words.getBoundingClientRect();
      var startX = title.right - wr.left + 48, startY = title.top - wr.top + title.height / 2;
      var p1 = pts[0], p2 = pts[1], p3 = pts[2], p4 = pts[3], p5 = pts[4];

      var paths = [
        route([[startX, startY], [p1[0], startY], p1], 130),              /* heading to 01 */
        'M' + p1[0] + ' ' + p1[1] + ' L' + p3[0] + ' ' + h1,               /* 01 straight down into the space */
        route([[p3[0], h1], [lane, h1 + 1], p2], 56),                     /* fork left, to 02 */
        route([[p3[0], h1], p3], 40),                                     /* fork down, to 03 */
        route([p3, [p3[0], h2 - 40], [p3[0] - 1, h2], [p5[0], h2 + 1]], 56), /* 03 down and across */
        route([[p5[0], h2 + 1], [lane, h2 + 2], p4], 56),                 /* fork left, to 04 */
        route([[p5[0], h2 + 1], p5], 40)                                  /* fork down, to 05 */
      ];
      var spans = [[startY, p1[1]], [p1[1], h1], [h1, p2[1]], [h1, p3[1]], [p3[1], h2 + 1], [h2, p4[1]], [h2, p5[1]]];

      paths.forEach(function (d) { el('path', { 'class': 'rp-track', d: d }); });
      segs = paths.map(function (d, i) {
        var line = el('path', { 'class': 'rp-line', d: d, stroke: 'url(#rp-g)' });
        var len = line.getTotalLength();
        line.style.strokeDasharray = len + ' ' + len;
        return { line: line, len: len, from: spans[i][0], to: Math.max(spans[i][1], spans[i][0] + 60) };
      });
      draw();
    };
    var draw = function () {
      if (!on) return;
      var wr = work.getBoundingClientRect();
      var target = reduce ? Infinity : window.innerHeight * .62 - wr.top; /* the line follows a point 62% down the screen */
      segs.forEach(function (s) {
        var done = Math.max(0, Math.min(1, (target - s.from) / (s.to - s.from)));
        s.line.style.strokeDashoffset = s.len * (1 - done);
        s.line.style.visibility = done ? 'visible' : 'hidden'; /* stops a stray round cap */
      });
      items.forEach(function (it, i) { it.classList.toggle('reached', pts[i][1] <= target); });
    };
    var raf = 0, buildTimer;
    window.addEventListener('scroll', function () { if (!raf) raf = requestAnimationFrame(function () { raf = 0; draw(); }); }, { passive: true });
    window.addEventListener('resize', function () { clearTimeout(buildTimer); buildTimer = setTimeout(build, 120); });
    window.addEventListener('load', build);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(build);
    build();
  }

  /* ---------- 03 The follower count runs up with the scroll ---------- */
  var countEl = $('.count-n');
  if (countEl) {
    var total = +countEl.getAttribute('data-count'), shownCount = -1;
    LH.hook(countEl.closest('[data-e]'), {
      onUpdate: function (e) {
        var n = Math.round(total * ease(clamp((e - .2) / .75)));
        if (n === shownCount) return;
        shownCount = n;
        countEl.innerHTML = n.toLocaleString('en-GB').replace(/\d/g, '<i>$&</i>');
      }
    });
  }

  /* ---------- 04 The audit findings arrive one at a time ----------
     --p1 to --p5 each run from 0 to 1 in turn; the CSS drops a pin and lights a line for each. */
  var audit = $('#audit-stage');
  if (audit) {
    var STEPS = +audit.getAttribute('data-steps');
    LH.hook(audit, {
      onUpdate: function (e) {
        var p = clamp((e - .18) / .82);
        for (var i = 1; i <= STEPS; i++) audit.style.setProperty('--p' + i, ease(clamp(p * STEPS - (i - 1))).toFixed(4));
      }
    });
  }

  /* ---------- Twinkle's eyes follow the pointer ---------- */
  var pupils = document.getElementById('peek-pupils');
  if (pupils && !reduce) {
    window.addEventListener('pointermove', function (ev) {
      var r = pupils.ownerSVGElement.getBoundingClientRect();
      if (r.bottom < -200 || r.top > innerHeight + 200) return;
      var dx = ev.clientX - (r.left + r.width / 2), dy = ev.clientY - (r.top + r.height * .47);
      var d = Math.max(1, Math.hypot(dx, dy)), k = Math.min(1, d / 260) * 2;
      pupils.setAttribute('transform', 'translate(' + (dx / d * k).toFixed(2) + ' ' + (dy / d * k).toFixed(2) + ')');
    }, { passive: true });
  }
})();
