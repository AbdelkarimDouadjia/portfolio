/* Selected works reel. Each project fills the screen; scrolling wipes the
   next one in. A project with a `video` plays that film, the others drift
   slowly across a still until their film is generated. */
(function () {
  "use strict";

  const section = document.querySelector("[data-reel]");
  if (!section) return;

  const WORKS = [
    { slug: "sign-language", repo: "Sign-language-detector-python", title: "Sign Language Detector", type: "Computer vision", stack: "Python / OpenCV", video: "assets/reel/sign-language.mp4" },
    { slug: "digit-svm", repo: "handwritten-digit-svm", title: "Handwritten Digit SVM", type: "Classic ML", stack: "Python / scikit-learn" },
    { slug: "heart-disease", repo: "Heart-Disease-Prediction-with-Decision-Trees", title: "Heart Disease Prediction", type: "Health / ML", stack: "Python / Decision trees" },
    { slug: "h2o-titanic", repo: "H2O_ai-Titanic_Dataset-AutoML", title: "H2O AutoML Titanic", type: "AutoML", stack: "Python / H2O.ai" },
    { slug: "simple-shell", repo: "simple_shell", title: "Simple Shell", type: "Systems", stack: "C / Unix" },
    { slug: "grilli", repo: "Grilli-restaurant-website", title: "Grilli Restaurant", type: "Web", stack: "HTML / CSS / JS" }
  ];
  const N = WORKS.length;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const slidesEl = section.querySelector("[data-reel-slides]");
  const curEl = section.querySelector("[data-reel-cur]");
  const titleEl = section.querySelector("[data-reel-title]");
  const typeEl = section.querySelector("[data-reel-type]");
  const stackEl = section.querySelector("[data-reel-stack]");
  const gitEl = section.querySelector("[data-reel-git]");
  const ticksEl = section.querySelector("[data-reel-ticks]");
  section.querySelector("[data-reel-total]").textContent = String(N).padStart(2, "0");

  const slides = WORKS.map(function (w, i) {
    const s = document.createElement("figure");
    s.className = "reel-slide";
    s.style.margin = "0";
    const still = "assets/reel/stills/" + w.slug + ".webp";
    const media = w.video
      ? '<video class="reel-slide__media" muted loop playsinline preload="none" poster="' + still + '" data-src="' + w.video + '"></video>'
      : '<img class="reel-slide__media" src="' + still + '" alt="" loading="' + (i ? "lazy" : "eager") + '" decoding="async" />';
    s.innerHTML = '<div class="reel-slide__frame">' + media + '</div><div class="reel-slide__shade"></div>';
    slidesEl.appendChild(s);

    const b = document.createElement("button");
    b.type = "button";
    b.setAttribute("aria-label", "Show " + w.title);
    b.addEventListener("click", function () { goTo(i); });
    ticksEl.appendChild(b);
    return s;
  });
  const ticks = Array.from(ticksEl.children);

  // titles resolve out of random glyphs
  const GLYPHS = "!<>-_\\/[]{}=+*^?#01";
  let scrambleId = 0;
  function scramble(el, text) {
    if (reduced) { el.textContent = text; return; }
    const id = ++scrambleId;
    const start = performance.now();
    const dur = 700;
    (function step(now) {
      if (id !== scrambleId) return;
      const t = Math.min(1, (now - start) / dur);
      const shown = Math.floor(t * text.length);
      let out = text.slice(0, shown);
      for (let k = shown; k < text.length; k++) {
        out += text[k] === " " ? " " : GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
      }
      el.textContent = out;
      if (t < 1) requestAnimationFrame(step);
    })(start);
  }

  let inView = false;
  function playOnly(i) {
    slides.forEach(function (s, k) {
      const v = s.querySelector("video");
      if (!v) return;
      if (k === i && inView) {
        if (!v.src) v.src = v.dataset.src;
        const p = v.play();
        if (p && p.catch) p.catch(function () {});
      } else if (!v.paused) {
        v.pause();
      }
    });
  }

  let current = -1;
  let leaveTimer = 0;
  function set(i) {
    if (i === current) return;
    const prev = current;
    current = i;
    clearTimeout(leaveTimer);
    slides.forEach(function (s, k) {
      s.classList.remove("is-active", "is-leaving", "from-below", "from-above");
      if (k === prev) s.classList.add("is-leaving");
    });
    const s = slides[i];
    void s.offsetWidth;
    s.classList.add("is-active");
    if (prev !== -1) s.classList.add(i > prev ? "from-below" : "from-above");
    leaveTimer = setTimeout(function () {
      slides.forEach(function (x) { x.classList.remove("is-leaving"); });
    }, 1300);

    const w = WORKS[i];
    curEl.textContent = String(i + 1).padStart(2, "0");
    titleEl.href = "project-detail.html?repo=" + encodeURIComponent(w.repo);
    scramble(titleEl, w.title);
    typeEl.textContent = w.type;
    stackEl.textContent = w.stack;
    gitEl.href = "https://github.com/AbdelkarimDouadjia/" + w.repo;
    ticks.forEach(function (t, k) {
      t.classList.toggle("is-on", k === i);
      t.classList.toggle("is-done", k < i);
    });
    playOnly(i);
  }

  function travel() { return Math.max(1, section.offsetHeight - window.innerHeight); }

  function update() {
    const rect = section.getBoundingClientRect();
    const t = travel();
    const progress = Math.min(1, Math.max(0, -rect.top / t));
    section.style.setProperty("--reel-sticky", (progress * t).toFixed(1) + "px");
    const visible = rect.top < window.innerHeight && rect.bottom > 0;
    if (visible !== inView) { inView = visible; playOnly(current); }
    if (!visible) return;
    const f = progress * N;
    const i = Math.min(N - 1, Math.floor(f));
    set(i);
    ticks[i].style.setProperty("--p", (Math.min(1, f - i) * 100).toFixed(1) + "%");
  }

  // the page scrolls a fixed, translated container: measure against it
  function sectionDocTop() {
    const content = document.querySelector("[data-scroll-content]");
    const base = content ? content.getBoundingClientRect().top : 0;
    return section.getBoundingClientRect().top - base;
  }
  function goTo(i) {
    i = Math.max(0, Math.min(N - 1, i));
    if (reduced) { set(i); return; }
    window.scrollTo({ top: sectionDocTop() + travel() * ((i + 0.08) / N), behavior: "smooth" });
  }

  window.addEventListener("keydown", function (e) {
    if (!inView || e.target.closest("input, textarea")) return;
    if (e.key === "ArrowRight") { e.preventDefault(); goTo(current + 1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); goTo(current - 1); }
  });

  // films lean slightly toward the pointer
  if (window.matchMedia("(pointer: fine)").matches && !reduced) {
    window.addEventListener("pointermove", function (e) {
      if (!inView) return;
      const x = (e.clientX / window.innerWidth - 0.5) * -18;
      const y = (e.clientY / window.innerHeight - 0.5) * -12;
      section.style.setProperty("--px", x.toFixed(1) + "px");
      section.style.setProperty("--py", y.toFixed(1) + "px");
    }, { passive: true });
  }

  set(0);
  if (reduced) { inView = true; playOnly(0); return; }
  (function loop() {
    update();
    requestAnimationFrame(loop);
  })();
})();
