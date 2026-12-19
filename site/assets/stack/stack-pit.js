/* Skills & stack: the tools drop into a box as Matter.js bodies the visitor
   can grab and throw. The legend lights up one category and bumps it. */
(function () {
  "use strict";

  const pit = document.querySelector("[data-pit]");
  if (!pit) return;

  const TOOLS = {
    ml: ["Python*", "PyTorch*", "OpenCV", "scikit-learn", "Pandas", "NumPy", "H2O AutoML", "Computer vision*"],
    rag: ["LangChain*", "ChromaDB", "Hugging Face", "RAG*", "Embeddings", "Streamlit"],
    eng: ["JavaScript", "TypeScript", "React*", "Three.js", "C", "Git", "Docker*", "Linux", "Kotlin"]
  };
  const finePointer = window.matchMedia("(pointer: fine)").matches;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const pills = [];
  Object.entries(TOOLS).forEach(function ([cat, list]) {
    list.forEach(function (name) {
      const big = name.endsWith("*");
      const el = document.createElement("span");
      el.className = "pill pill--" + cat + (big ? " pill--big" : "");
      el.textContent = big ? name.slice(0, -1) : name;
      el.style.visibility = "hidden";
      pit.appendChild(el);
      pills.push({ el: el, cat: cat });
    });
  });
  pills.sort(function () { return Math.random() - 0.5; });

  const M = window.Matter;
  if (!M || reduced) {
    pit.style.display = "flex";
    pit.style.flexWrap = "wrap";
    pit.style.alignContent = "center";
    pit.style.justifyContent = "center";
    pit.style.gap = "10px";
    pit.style.padding = "60px 20px 20px";
    pills.forEach(function (p) { p.el.style.position = "static"; p.el.style.visibility = "visible"; });
    bindLegend(function (cat) {
      pit.classList.toggle("is-filtered", !!cat);
      pills.forEach(function (p) { p.el.classList.toggle("is-lit", p.cat === cat); });
    });
    return;
  }

  const engine = M.Engine.create({ gravity: { y: 1.1 } });
  const world = engine.world;
  let W = pit.clientWidth, H = pit.clientHeight;
  let walls = [];
  function buildWalls() {
    if (walls.length) M.Composite.remove(world, walls);
    W = pit.clientWidth; H = pit.clientHeight;
    const t = 200;
    walls = [
      M.Bodies.rectangle(W / 2, H + t / 2, W * 3, t, { isStatic: true }),
      M.Bodies.rectangle(-t / 2, H / 2 - 600, t, H * 3, { isStatic: true }),
      M.Bodies.rectangle(W + t / 2, H / 2 - 600, t, H * 3, { isStatic: true }),
      M.Bodies.rectangle(W / 2, -1400, W * 3, t, { isStatic: true })
    ];
    M.Composite.add(world, walls);
  }
  buildWalls();

  let dropped = false;
  function drop() {
    if (dropped) return;
    dropped = true;
    pills.forEach(function (p, i) {
      const w = p.el.offsetWidth, h = p.el.offsetHeight;
      p.w = w; p.h = h;
      p.body = M.Bodies.rectangle(
        w / 2 + Math.random() * Math.max(1, W - w),
        -80 - i * 46,
        w, h,
        { chamfer: { radius: h / 2 - 1 }, restitution: 0.45, friction: 0.25, frictionAir: 0.012, density: 0.0018, angle: (Math.random() - 0.5) * 0.8 }
      );
      p.el.style.visibility = "visible";
      M.Composite.add(world, p.body);
    });
  }

  if (finePointer) {
    const mouse = M.Mouse.create(pit);
    // let the page scroll over the box
    mouse.element.removeEventListener("wheel", mouse.mousewheel);
    mouse.element.removeEventListener("mousewheel", mouse.mousewheel);
    mouse.element.removeEventListener("DOMMouseScroll", mouse.mousewheel);
    const mc = M.MouseConstraint.create(engine, { mouse: mouse, constraint: { stiffness: 0.18, damping: 0.1 } });
    M.Composite.add(world, mc);
    window.addEventListener("mouseup", function (e) { mouse.mouseup(e); });
  } else {
    pit.addEventListener("pointerdown", function (e) {
      const el = e.target.closest(".pill");
      const p = el && pills.find(function (q) { return q.el === el; });
      if (p && p.body) M.Body.setVelocity(p.body, { x: (Math.random() - 0.5) * 10, y: -14 });
    });
  }

  let running = false;
  let last = performance.now();
  function frame(now) {
    const delta = Math.min(now - last, 32);
    last = now;
    if (running) {
      M.Engine.update(engine, delta);
      for (const p of pills) {
        if (!p.body) continue;
        const pos = p.body.position;
        p.el.style.transform = "translate(" + (pos.x - p.w / 2) + "px," + (pos.y - p.h / 2) + "px) rotate(" + p.body.angle + "rad)";
      }
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // The page scrolls a translated container, so watch the box's real position
  // each frame instead of relying on IntersectionObserver alone.
  (function watch() {
    const r = pit.getBoundingClientRect();
    const visible = r.top < window.innerHeight * 0.85 && r.bottom > 0;
    if (visible && !running) { running = true; drop(); }
    else if (!visible && running) running = false;
    setTimeout(watch, 150);
  })();

  window.addEventListener("resize", buildWalls);

  function kick(filter) {
    pills.forEach(function (p) {
      if (!p.body || (filter && p.cat !== filter)) return;
      M.Body.setVelocity(p.body, { x: (Math.random() - 0.5) * 12, y: -10 - Math.random() * 10 });
      M.Body.setAngularVelocity(p.body, (Math.random() - 0.5) * 0.3);
    });
  }
  const reset = document.querySelector("[data-pit-reset]");
  if (reset) reset.addEventListener("click", function () { kick(); });

  bindLegend(function (cat) {
    pit.classList.toggle("is-filtered", !!cat);
    pills.forEach(function (p) { p.el.classList.toggle("is-lit", p.cat === cat); });
    if (cat) kick(cat);
  });

  function bindLegend(light) {
    document.querySelectorAll("[data-legend]").forEach(function (b) {
      const on = function () { light(b.dataset.legend); };
      const off = function () { light(null); };
      b.addEventListener("pointerenter", on);
      b.addEventListener("focus", on);
      b.addEventListener("click", on);
      b.addEventListener("pointerleave", off);
      b.addEventListener("blur", off);
    });
  }
})();

/* Entrance: --sp-in follows the section's arrival on screen (0 to 1), and the
   title wipes up and scrambles once, like the titles in the works reel. */
(function () {
  "use strict";
  const section = document.querySelector(".stackpit");
  if (!section || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  section.classList.add("has-reveal");
  const scrambleEl = section.querySelector("[data-sp-scramble]");
  const GLYPHS = "!<>-_\\/[]{}=+*^?#01";
  let entered = false;

  function scramble(el) {
    const text = el.textContent;
    const start = performance.now();
    (function step(now) {
      const t = Math.min(1, (now - start) / 800);
      const shown = Math.floor(t * text.length);
      let out = text.slice(0, shown);
      for (let k = shown; k < text.length; k++) out += text[k] === " " ? " " : GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
      el.textContent = out;
      if (t < 1) requestAnimationFrame(step);
    })(start);
  }

  let last = -1;
  (function loop() {
    const r = section.getBoundingClientRect();
    const vh = window.innerHeight;
    // 0 when the top edge is at the bottom of the screen, 1 when it reaches 15% from the top
    const p = Math.min(1, Math.max(0, (vh - r.top) / (vh * 0.85)));
    const eased = 1 - Math.pow(1 - p, 3);
    if (Math.abs(eased - last) > 0.001) {
      section.style.setProperty("--sp-in", eased.toFixed(4));
      last = eased;
    }
    if (!entered && p > 0.55) {
      entered = true;
      section.classList.add("is-in");
      if (scrambleEl) scramble(scrambleEl);
    }
    requestAnimationFrame(loop);
  })();
})();
