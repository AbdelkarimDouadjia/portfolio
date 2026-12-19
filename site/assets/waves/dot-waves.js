/* Dot field: a slow sine swell runs across a grid of dots, and dots near the
   pointer are pushed aside. It only draws while the section is on screen. */
(function () {
  "use strict";
  const host = document.querySelector("#contact");
  if (!host) return;
  const canvas = document.createElement("canvas");
  canvas.className = "dot-waves";
  canvas.setAttribute("aria-hidden", "true");
  host.prepend(canvas);
  const ctx = canvas.getContext("2d");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const GAP = 14;
  let w = 0, h = 0, dpr = 1;
  const mouse = { x: -9999, y: -9999 };

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener("resize", resize);
  window.addEventListener("pointermove", function (e) {
    const r = canvas.getBoundingClientRect();
    mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
  }, { passive: true });

  function draw(t) {
    if (canvas.clientWidth !== w || canvas.clientHeight !== h) resize();
    ctx.clearRect(0, 0, w, h);
    const time = t * 0.0006;
    for (let y = GAP / 2; y < h; y += GAP) {
      for (let x = GAP / 2; x < w; x += GAP) {
        const wave = Math.sin(x * 0.012 + time * 2) * Math.cos(y * 0.01 - time * 1.4);
        let px = x, py = y + wave * 6;
        const dx = px - mouse.x, dy = py - mouse.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < 110 * 110) {
          const d = Math.sqrt(d2) || 1;
          const f = (1 - d / 110) * 26;
          px += (dx / d) * f; py += (dy / d) * f;
        }
        const a = 0.1 + (wave + 1) * 0.16;
        const r = 0.7 + (wave + 1) * 0.55;
        ctx.fillStyle = "rgba(243,243,239," + a.toFixed(3) + ")";
        ctx.fillRect(px - r / 2, py - r / 2, r, r);
      }
    }
  }

  let raf = 0;
  function loop(t) { draw(t); raf = requestAnimationFrame(loop); }
  resize();
  if (reduced) { draw(0); return; }
  // the page scrolls a translated container, so poll the canvas position
  (function watch() {
    const r = canvas.getBoundingClientRect();
    const visible = r.top < window.innerHeight && r.bottom > 0;
    if (visible && !raf) raf = requestAnimationFrame(loop);
    else if (!visible && raf) { cancelAnimationFrame(raf); raf = 0; }
    setTimeout(watch, 200);
  })();
})();
