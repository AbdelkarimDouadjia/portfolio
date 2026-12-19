/* Scroll transitions between home-page sections.
   - "open": pinned sections (they move their own contents) open out from a
     rounded card as they arrive, like the works reel's wipes.
   - "drift": the other sections rise and settle as they arrive, then ease
     back and dim as they leave through the top.
   Everything is measured each frame because the page scrolls a translated
   container rather than the window. */
(function () {
  "use strict";
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const PLAN = [
    // #reel keeps its own wipes and is left alone here
    ["#profile-signal", "open"],
    // section.works is left alone: its full-screen hover images are position: fixed
    ["#working-notes", "drift"],
    ["#skills", "drift"],
    ["section.phase-shift", "open"],
    ["#journey", "drift"],
    ["#contact", "drift"]
    // the dotted footer (#mats-appendix) stays exactly as it was
  ];
  const items = PLAN.map(function (p) {
    const el = document.querySelector(p[0]);
    if (el) el.classList.add("st-" + p[1]);
    return el && { el: el, kind: p[1], last: "" };
  }).filter(Boolean);
  if (!items.length) return;

  const clamp = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
  const easeOut = function (t) { return 1 - Math.pow(1 - t, 3); };
  const small = window.matchMedia("(max-width: 760px)");

  function frame() {
    const vh = window.innerHeight;
    const vw = window.innerWidth;
    const k = small.matches ? 0.6 : 1;
    for (const it of items) {
      const r = it.el.getBoundingClientRect();
      if (r.bottom < -vh || r.top > vh * 2) continue;
      // 0 while the top edge is below the screen, 1 once it is 15% from the top
      const enter = easeOut(clamp((vh - r.top) / (vh * 0.85)));
      let css;
      if (it.kind === "open") {
        const o = 1 - enter;
        css = o < 0.002 ? "" : "inset(" + (o * vh * 0.1 * k).toFixed(1) + "px " + (o * vw * 0.06 * k).toFixed(1) + "px 0px round " + (o * 44 * k).toFixed(1) + "px)";
        if (css !== it.last) { it.el.style.clipPath = css; it.last = css; }
      } else {
        // 0 while the bottom edge is below 60% of the screen, 1 when it reaches the top
        const leave = clamp((vh * 0.6 - r.bottom) / (vh * 0.6));
        const y = (1 - enter) * 90 * k - leave * 70 * k;
        const s = 1 - (1 - enter) * 0.05 - leave * 0.05;
        const op = (0.25 + 0.75 * enter) * (1 - leave * 0.6);
        const settled = Math.abs(y) < 0.2 && op > 0.999;
        css = settled ? "|" : "translate3d(0," + y.toFixed(1) + "px,0) scale(" + s.toFixed(4) + ")|" + op.toFixed(3);
        if (css !== it.last) {
          const parts = css.split("|");
          it.el.style.transform = parts[0];
          it.el.style.opacity = parts[1];
          it.last = css;
        }
      }
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
