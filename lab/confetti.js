/* Design Lab only: confetti when you reach the end of the tour, plus a replay button.
   Fires once on its own; the button replays it. Skipped on its own if the
   visitor has asked their device to reduce motion (the button still works). */
(function () {
  var end = document.getElementById('labCta');
  var btn = document.getElementById('confettiBtn');
  if (!end) return;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  var STAR = 'M60 4 L66.5 44.3 L83.3 36.7 L75.7 53.5 L116 60 L75.7 66.5 L83.3 83.3 L66.5 75.7 L60 116 L53.5 75.7 L36.7 83.3 L44.3 66.5 L4 60 L44.3 53.5 L36.7 36.7 L53.5 44.3Z';
  var COLOURS = {
    lilac: ['#8A63C9', '#9C86E6', '#6F9EEB', '#C9B8FF', '#F5A3C7', '#A98BFF'],
    sunset: ['#9A73B5', '#E58FB8', '#FFB48F', '#B79CFF', '#FF8FC7', '#FFC29A']
  };
  var canvas, ctx, star, parts = [], raf = 0, dpr = 1, W = 0, H = 0;

  function size() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = innerWidth; H = innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
  }
  function setup() {
    canvas = document.createElement('canvas');
    canvas.className = 'confetti';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.appendChild(canvas);
    ctx = canvas.getContext('2d');
    star = new Path2D(STAR);
    size();
    window.addEventListener('resize', size);
  }

  function fire() {
    if (!canvas) setup();
    var pal = COLOURS[document.documentElement.getAttribute('data-palette')] || COLOURS.lilac;
    var count = W < 600 ? 80 : 150, power = Math.max(.8, Math.min(1.25, H / 800));
    for (var i = 0; i < count; i++) {
      var left = i % 2 === 0;                                  /* two bursts, from the bottom corners */
      var ang = (-58 - Math.random() * 28) * Math.PI / 180;    /* up and inwards */
      var speed = (11 + Math.random() * 9) * power;
      parts.push({
        x: left ? -8 : W + 8, y: H * .85,
        vx: Math.cos(ang) * speed * (left ? 1 : -1), vy: Math.sin(ang) * speed,
        r: 4 + Math.random() * 4, rot: Math.random() * 6.3, vr: (Math.random() - .5) * .3,
        tilt: Math.random() * 6.3, shape: Math.random() < .22 ? 2 : (Math.random() < .5 ? 0 : 1),
        c: pal[(Math.random() * pal.length) | 0], age: 0
      });
    }
    if (!raf) raf = requestAnimationFrame(tick);
  }

  function tick() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    parts = parts.filter(function (p) { return p.age < 170 && p.y < H + 40; }); /* about 3 seconds */
    parts.forEach(function (p) {
      p.age++;
      p.vx *= .985; p.vy = p.vy * .985 + .3;
      p.x += p.vx + Math.sin(p.tilt) * .6; p.y += p.vy;
      p.rot += p.vr; p.tilt += .12;
      ctx.globalAlpha = p.age > 130 ? Math.max(0, 1 - (p.age - 130) / 40) : 1;
      ctx.fillStyle = p.c;
      ctx.save();
      ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      if (p.shape === 0) { ctx.scale(1, Math.cos(p.tilt)); ctx.fillRect(-p.r, -p.r * .55, p.r * 2, p.r * 1.1); }
      else if (p.shape === 1) { ctx.beginPath(); ctx.arc(0, 0, p.r * .65, 0, 6.3); ctx.fill(); }
      else { var k = p.r * 2.6 / 120; ctx.scale(k, k); ctx.translate(-60, -60); ctx.fill(star); }
      ctx.restore();
    });
    if (parts.length) raf = requestAnimationFrame(tick);
    else { raf = 0; ctx.clearRect(0, 0, W, H); }
  }

  if (btn) btn.addEventListener('click', fire);
  if (!reduce && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) { io.disconnect(); fire(); }
    }, { threshold: .55 });
    io.observe(end);
  }
})();
