/* Scroll showcase for the home page (see showcase.css for the list).
   One rAF loop reads each part's position and writes only what changed. */
(function () {
  "use strict";
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const clamp = function (v, a, b) { a = a === undefined ? 0 : a; b = b === undefined ? 1 : b; return v < a ? a : v > b ? b : v; };
  const easeInOut = function (t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  const small = window.matchMedia("(max-width: 760px)");
  const parts = [];
  const vh = function () { return window.innerHeight; };
  const vw = function () { return window.innerWidth; };
  function set(el, key, prop, value) {
    if (el[key] === value) return;
    el[key] = value;
    el.style[prop] = value;
  }

  /* A. Card stack: the about section slides over the hero like a card,
     while the hero shrinks, rounds and dims behind it. */
  (function () {
    const hero = document.querySelector(".abdelkarim-clone-hero");
    const ticker = document.querySelector(".hero-ticker");
    const card = document.querySelector("#profile-signal");
    if (!hero || !ticker || !card) return;
    hero.classList.add("sc-behind");
    ticker.classList.add("sc-card-top");
    card.classList.add("sc-card");
    const dim = document.createElement("div");
    dim.className = "sc-dim";
    hero.appendChild(dim);
    parts.push(function () {
      const top = ticker.getBoundingClientRect().top;
      const p = clamp(1 - top / (vh() * 0.93));
      const h = hero.offsetHeight;
      set(hero, "_t", "transform", p < 0.001 ? "" : "translate3d(0," + (p * h * 0.55).toFixed(1) + "px,0) scale(" + (1 - p * 0.1).toFixed(4) + ")");
      set(hero, "_r", "borderRadius", (p * 36).toFixed(1) + "px");
      set(dim, "_o", "opacity", (p * 0.65).toFixed(3));
    });
  })();

  /* B. Zoom through the name: a project image lives inside ABDELKARIM;
     scrolling dives into the letters until the image fills the screen. */
  (function () {
    const before = document.querySelector(".page-content");
    if (!before) return;
    const s = document.createElement("section");
    s.className = "sc-zoom";
    s.setAttribute("aria-label", "Into the selected works");
    s.innerHTML =
      '<div class="sc-zoom__pin">' +
        '<div class="sc-zoom__ring" aria-hidden="true"></div>' +
        '<div class="sc-zoom__fill" aria-hidden="true"></div>' +
        '<div class="sc-zoom__word" aria-hidden="true">Abdelkarim</div>' +
        '<div class="sc-zoom__shade" aria-hidden="true"></div>' +
        '<p class="sc-zoom__cap">scroll into the work</p>' +
        '<p class="sc-zoom__cap sc-zoom__cap--r">01 &mdash; 04</p>' +
        '<div class="sc-zoom__next"><p>&#9632; selected works / 01</p><h2>Sign language<br />detector</h2></div>' +
      '</div>';
    before.parentNode.insertBefore(s, before);
    const pin = s.querySelector(".sc-zoom__pin");
    const word = s.querySelector(".sc-zoom__word");
    const fill = s.querySelector(".sc-zoom__fill");
    const shade = s.querySelector(".sc-zoom__shade");
    const ring = s.querySelector(".sc-zoom__ring");
    const caps = s.querySelectorAll(".sc-zoom__cap");
    const next = s.querySelector(".sc-zoom__next");
    const h2 = next.querySelector("h2");
    parts.push(function () {
      const r = s.getBoundingClientRect();
      const H = s.offsetHeight - vh();
      if (r.bottom < -50 || r.top > vh() + 50) return;
      const y = clamp(-r.top, 0, H);
      const p = H > 0 ? y / H : 0;
      set(pin, "_t", "transform", "translate3d(0," + y.toFixed(1) + "px,0)");
      const z = Math.pow(clamp((p - 0.12) / 0.7), 3);
      set(word, "_t", "transform", "scale(" + (1 + z * (small.matches ? 40 : 60)).toFixed(3) + ")");
      set(word, "_o", "opacity", (1 - clamp((p - 0.78) * 5)).toFixed(3));
      set(fill, "_o", "opacity", clamp((p - 0.5) * 3).toFixed(3));
      set(fill, "_t", "transform", "scale(" + (1.3 - 0.3 * clamp((p - 0.42) * 2)).toFixed(4) + ")");
      set(shade, "_o", "opacity", clamp((p - 0.6) * 3).toFixed(3));
      const capO = (1 - clamp(p * 3)).toFixed(3);
      set(ring, "_o", "opacity", capO);
      caps.forEach(function (c) { set(c, "_o", "opacity", capO); });
      const n = clamp((p - 0.7) * 4);
      set(next, "_o", "opacity", n.toFixed(3));
      h2.style.setProperty("--sc-next-y", ((1 - n) * 40).toFixed(1) + "px");
    });
  })();

  /* C. Orange flood: a circle of the accent colour grows from the bottom of
     the screen and floods "I build systems that see...". */
  (function () {
    const s = document.querySelector("#skills.spotlight-story");
    if (!s) return;
    s.classList.add("sc-flooded");
    const layer = document.createElement("div");
    layer.className = "sc-flood";
    layer.setAttribute("aria-hidden", "true");
    s.insertBefore(layer, s.firstChild);
    parts.push(function () {
      const r = s.getBoundingClientRect();
      if (r.bottom < -50 || r.top > vh() + 50) return;
      const p = easeInOut(clamp((vh() - r.top) / (vh() * 0.95)));
      const cy = r.top > 0 ? vh() - r.top : vh();
      const R = p * Math.hypot(vw() / 2, vh()) * 1.04;
      set(layer, "_c", "clipPath", "circle(" + R.toFixed(1) + "px at 50% " + cy.toFixed(1) + "px)");
      const ink = clamp((p - 0.35) / 0.45);
      if (s._ink !== ink) { s._ink = ink; s.style.setProperty("--sc-ink", ink.toFixed(3)); }
    });
  })();

  /* D. Crossing tapes: two skill tapes cross the seam into the education
     section and sweep away in opposite directions. */
  (function () {
    const s = document.querySelector("#journey");
    if (!s) return;
    s.classList.add("sc-taped");
    const words = "Machine learning \u2726 Computer vision \u2726 Retrieval \u2726 Software engineering \u2726 Creative thinking \u2726 ";
    const run = "<span>" + words + words + words + "</span>";
    const box = document.createElement("div");
    box.className = "sc-tapes";
    box.setAttribute("aria-hidden", "true");
    box.innerHTML = '<div class="sc-tape sc-tape--b">' + run + '</div><div class="sc-tape sc-tape--a">' + run + "</div>";
    s.insertBefore(box, s.firstChild);
    const b = box.children[0];
    const a = box.children[1];
    parts.push(function () {
      const r = s.getBoundingClientRect();
      if (r.top > vh() * 1.3 || r.top < -vh()) return;
      const p = clamp((vh() * 1.1 - r.top) / (vh() * 1.6));
      const k = small.matches ? 0.6 : 1;
      const x = vw() * 0.35 * k;
      set(a, "_t", "transform", "translate3d(" + (x * 0.4 - p * x * 1.2).toFixed(1) + "px," + (-p * 120).toFixed(1) + "px,0) rotate(" + (-7 + p * 3).toFixed(2) + "deg)");
      set(b, "_t", "transform", "translate3d(" + (-x * 0.9 + p * x * 1.1).toFixed(1) + "px," + (-p * 90).toFixed(1) + "px,0) rotate(" + (6 - p * 2).toFixed(2) + "deg)");
    });
  })();

  /* E. Pixel dissolve: "Tools, not trophies." arrives through a grid of
     tiles that flip from black, through orange, to clear. */
  (function () {
    const s = document.querySelector("#working-set.stackpit");
    if (!s) return;
    s.classList.add("sc-dissolve");
    const c = document.createElement("canvas");
    c.className = "sc-dissolve__canvas";
    c.setAttribute("aria-hidden", "true");
    s.insertBefore(c, s.firstChild);
    const x = c.getContext("2d");
    let W = 0, H = 0, cell = 0, cols = 0, rows = 0, seeds = [], last = -1;
    function size() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      W = s.offsetWidth; H = Math.min(s.offsetHeight, vh());
      c.width = Math.round(W * dpr); c.height = Math.round(H * dpr);
      c.style.height = H + "px";
      x.setTransform(dpr, 0, 0, dpr, 0, 0);
      cell = small.matches ? 36 : 60;
      cols = Math.ceil(W / cell); rows = Math.ceil(H / cell);
      seeds = [];
      for (let i = 0; i < cols * rows; i++) seeds.push(Math.abs(Math.sin(i * 12.9898 + 4.1) * 43758.5453) % 1);
      last = -1;
    }
    size();
    window.addEventListener("resize", size);
    parts.push(function () {
      const r = s.getBoundingClientRect();
      if (r.top > vh() + 50 || r.bottom < 0) return;
      const p = clamp((vh() - r.top) / (vh() * 0.9));
      const q = Math.round(p * 400) / 400;
      if (q === last) return;
      last = q;
      x.clearRect(0, 0, W, H);
      if (q >= 1) return;
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          // the wave starts at the top-left and runs down and across
          const d = (i / cols) * 0.5 + (j / rows) * 0.5 + seeds[j * cols + i] * 0.35 - 0.1;
          const t = q * 1.45 - d;
          if (t > 0.14) continue;
          if (t > 0) {
            x.fillStyle = t > 0.07 ? "#ff5a1f" : "#2b2b2b";
            x.fillRect(i * cell + 2, j * cell + 2, cell - 4, cell - 4);
          } else {
            x.fillStyle = "#000";
            x.fillRect(i * cell, j * cell, cell + 1, cell + 1);
          }
        }
      }
    });
  })();

  /* F. Horizontal film strip: the selected works pin and travel sideways,
     with skew on speed, outlined numbers and a progress bar. */
  (function () {
    if (small.matches) return; // phones keep the original list
    const works = document.querySelector("section.works");
    const list = works && works.querySelector("#projects");
    if (!list) return;
    const items = Array.from(list.querySelectorAll(".item-wrap"));
    if (!items.length) return;
    const film = document.createElement("div");
    film.className = "sc-film";
    let cards = "";
    items.forEach(function (it, i) {
      const img = it.querySelector(".item-img");
      const title = (it.querySelector(".info h3") || {}).textContent || "";
      const desc = (it.querySelector(".info p") || {}).textContent || "";
      const url = it.getAttribute("data-project-url") || it.getAttribute("data-project-github") || "projects.html";
      cards +=
        '<a class="sc-film__card" href="' + url + '">' +
          '<span class="sc-film__ix" aria-hidden="true">' + String(i + 1).padStart(2, "0") + "</span>" +
          '<div class="sc-film__im"><img src="' + (img ? img.getAttribute("src") : "") + '" alt="' + (img ? img.getAttribute("alt") : "") + '" loading="lazy" decoding="async" /></div>' +
          '<div class="sc-film__lb"><b>' + title.replace(/\s+/g, " ").trim() + "</b><span>" + desc.replace(/\s+/g, " ").trim() + "</span></div>" +
        "</a>";
    });
    film.innerHTML =
      '<div class="sc-film__pin">' +
        '<p class="sc-film__eye">( selected works &mdash; keep scrolling &rarr; )</p>' +
        '<div class="sc-film__track">' + cards + "</div>" +
        '<div class="sc-film__cur" aria-hidden="true">view</div>' +
        '<div class="sc-film__bar" aria-hidden="true"><i></i></div>' +
        '<p class="sc-film__count" aria-hidden="true"></p>' +
      "</div>";
    const titleRow = works.querySelector(".row");
    titleRow.parentNode.insertBefore(film, titleRow.nextSibling);
    works.classList.add("sc-filmed");
    const pin = film.querySelector(".sc-film__pin");
    const track = film.querySelector(".sc-film__track");
    const bar = film.querySelector(".sc-film__bar i");
    const count = film.querySelector(".sc-film__count");
    const cur = film.querySelector(".sc-film__cur");
    const imgs = Array.from(film.querySelectorAll(".sc-film__im img"));
    const N = items.length;
    let D = 0, lastP = 0, skew = 0;
    function size() {
      D = Math.max(0, track.scrollWidth - vw() + vw() * 0.1);
      film.style.height = (vh() + D) + "px";
    }
    size();
    window.addEventListener("resize", size);
    window.addEventListener("load", size);
    // let the page's own smooth scroll pick up the new height
    setTimeout(function () { window.dispatchEvent(new Event("resize")); }, 60);

    pin.addEventListener("mousemove", function (e) {
      const b = pin.getBoundingClientRect();
      cur.style.left = (e.clientX - b.left) + "px";
      cur.style.top = (e.clientY - b.top) + "px";
      cur.classList.toggle("is-on", !!e.target.closest(".sc-film__card"));
    });
    pin.addEventListener("mouseleave", function () { cur.classList.remove("is-on"); });

    parts.push(function () {
      const r = film.getBoundingClientRect();
      if (r.bottom < -50 || r.top > vh() + 50) return;
      const y = clamp(-r.top, 0, D);
      const p = D > 0 ? y / D : 0;
      set(pin, "_t", "transform", "translate3d(0," + y.toFixed(1) + "px,0)");
      set(track, "_t", "transform", "translate3d(" + (-p * D).toFixed(1) + "px,0,0)");
      skew += (clamp((p - lastP) * D * -0.12, -8, 8) - skew) * 0.18;
      lastP = p;
      track.style.setProperty("--sc-skew", skew.toFixed(2) + "deg");
      imgs.forEach(function (im) { set(im, "_p", "transform", "translateX(" + (-p * 18).toFixed(2) + "%)"); });
      set(bar, "_t", "transform", "scaleX(" + (0.08 + p * 0.92).toFixed(4) + ")");
      const n = Math.min(N, 1 + Math.floor(p * N * 0.999));
      if (count._n !== n) { count._n = n; count.textContent = String(n).padStart(2, "0") + " / " + String(N).padStart(2, "0"); }
    });
  })();

  function frame() {
    for (let i = 0; i < parts.length; i++) parts[i]();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
