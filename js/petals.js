/* Floating rose petals and gold dust on every canvas.petals */
(function () {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const COLORS = [["#b0183f", "#5e061f"], ["#8f0f33", "#430316"], ["#f0c2bb", "#c9787c"]];

  // draw each petal shape once, then reuse the bitmap
  const sprites = COLORS.map(([a, b]) => {
    const c = document.createElement("canvas"); c.width = c.height = 64;
    const x = c.getContext("2d");
    const g = x.createRadialGradient(24, 20, 2, 32, 34, 34);
    g.addColorStop(0, a); g.addColorStop(1, b);
    x.fillStyle = g;
    x.beginPath(); x.moveTo(32, 60);
    x.bezierCurveTo(2, 46, 4, 8, 24, 6); x.quadraticCurveTo(32, 14, 40, 6);
    x.bezierCurveTo(60, 8, 62, 46, 32, 60); x.fill();
    return c;
  });

  document.querySelectorAll("canvas.petals").forEach((canvas) => {
    const ctx = canvas.getContext("2d");
    let w, h, visible = false, raf = 0, items = [];
    const count = +canvas.dataset.petals || 12;

    function make(initial) {
      return {
        x: Math.random() * w, y: initial ? Math.random() * h : -30,
        s: 9 + Math.random() * 17, v: .25 + Math.random() * .6,
        phase: Math.random() * 7, spin: (Math.random() - .5) * .02,
        r: Math.random() * 6, sprite: sprites[(Math.random() * sprites.length) | 0]
      };
    }
    function resize() {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = w < 700 ? Math.ceil(count / 2) : count;
      items = Array.from({ length: n }, () => make(true));
    }
    function frame(t) {
      ctx.clearRect(0, 0, w, h);
      items.forEach((p, i) => {
        p.y += p.v; p.x += Math.sin(t / 1400 + p.phase) * .4; p.r += p.spin;
        if (p.y > h + 30) items[i] = make(false);
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r);
        ctx.scale(1, .35 + .65 * Math.abs(Math.cos(t / 900 + p.phase)));
        ctx.globalAlpha = .85;
        ctx.drawImage(p.sprite, -p.s / 2, -p.s / 2, p.s, p.s);
        ctx.restore();
      });
      ctx.fillStyle = "#E8C58A";
      for (let i = 0; i < count; i++) {          // gold dust
        ctx.globalAlpha = .15 + .35 * Math.abs(Math.sin(t / 1100 + i));
        ctx.beginPath();
        ctx.arc((i * 137.5 + t / 90) % w, (i * 89.3 + Math.sin(t / 2000 + i) * 18) % h, 1.2, 0, 7);
        ctx.fill();
      }
      raf = visible ? requestAnimationFrame(frame) : 0;
    }
    resize();
    addEventListener("resize", resize);
    new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !raf) raf = requestAnimationFrame(frame);
    }).observe(canvas);
  });
})();
