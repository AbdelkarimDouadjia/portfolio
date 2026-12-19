/* Adcker TV: scroll flips channels on a pinned CRT. Channel 00 is the host,
   then the projects, then the colour-bar finale. A channel with a `video`
   plays that clip; the others slowly pan across their still. */
(function () {
  "use strict";

  const section = document.querySelector("[data-adtv]");
  if (!section) return;

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const pin = section.querySelector(".adtv__pin");
  const screen = section.querySelector(".tvset__screen");
  const channelsEl = section.querySelector("[data-tv-channels]");
  const guideList = section.querySelector("[data-tv-guide]");
  const osd = section.querySelector("[data-tv-osd]");
  const knob = section.querySelector("[data-tv-knob]");
  const staticCanvas = section.querySelector(".tvset__static");

  const EPISODES = [
    {
      pilot: true, guide: "Pilot: meet the host", genre: "About",
      video: "assets/tv/ch-host.mp4", img: "assets/home/eps/portrait.webp",
      title: "Meet the host.",
      type: "Computer science student and machine learning developer. I build models, then the software that lets people actually use them."
    },
    {
      repo: "Sign-language-detector-python", title: "Sign Language Detector", genre: "Computer vision",
      video: "assets/tv/ch-sign.mp4", img: "assets/home/eps/sign-language-detector.webp",
      tags: ["Python", "OpenCV", "MediaPipe"],
      log: "A webcam, a hand and a model that reads signs in real time. Landmarks in, letters out."
    },
    {
      repo: "handwritten-digit-svm", title: "Handwritten Digit SVM", genre: "Classic ML",
      img: "assets/home/eps/handwritten-digit-svm.webp", tags: ["Python", "scikit-learn", "SVM"],
      log: "Ten digits, thousands of scribbles and one support vector machine drawing the boundaries."
    },
    {
      repo: "Heart-Disease-Prediction-with-Decision-Trees", title: "Heart Disease Prediction", genre: "Health / interpretable ML",
      img: "assets/home/eps/heart-disease-decision-tree.webp", tags: ["Python", "Decision trees", "pandas"],
      log: "Clinical risk prediction with decision trees, where every split can explain itself."
    },
    {
      repo: "H2O_ai-Titanic_Dataset-AutoML", title: "H2O AutoML Titanic", genre: "AutoML",
      img: "assets/home/eps/h2o-automl-titanic.webp", tags: ["Python", "H2O.ai", "AutoML"],
      log: "Dozens of models race on the Titanic dataset. AutoML picks a winner; I check its work."
    },
    {
      repo: "simple_shell", title: "Simple Shell", genre: "Systems / C",
      img: "assets/home/eps/simple-shell.webp", tags: ["C", "Unix", "Processes"],
      log: "A Unix shell written from scratch in C: parsing, forking and PATH lookups."
    },
    {
      repo: "Grilli-restaurant-website", title: "Grilli Restaurant", genre: "Web",
      img: "assets/home/eps/grilli-restaurant.webp", tags: ["HTML", "CSS", "JavaScript"],
      log: "A responsive restaurant site built for layout, polish and motion."
    },
    { end: true, guide: "Up next: the full archive", genre: "Finale" }
  ];
  const N = EPISODES.length;

  function media(ep) {
    if (ep.video) {
      return `<video class="tvch__media" muted loop playsinline preload="none" poster="${ep.img}" data-src="${ep.video}"></video>`;
    }
    return `<img class="tvch__media" src="${ep.img}" alt="" loading="lazy" decoding="async" />`;
  }

  EPISODES.forEach(function (ep, i) {
    const num = String(i).padStart(2, "0");
    const ch = document.createElement("div");
    if (ep.pilot) {
      ch.className = "tvch tvch--pilot";
      ch.innerHTML = `${media(ep)}<div class="tvch__tint"></div><div class="tvch__shade"></div>
        <div class="tvch__info">
          <span class="tvch__ep">S01 / E00 / PILOT</span>
          <h3 class="tvch__title">${ep.title}</h3>
          <p class="tvch__log tvch__type" data-type="${ep.type}"></p>
          <div class="tvch__links"><a href="about.html">About me</a><a href="#contact">Say hi</a></div>
        </div>`;
    } else if (ep.end) {
      ch.className = "tvch tvch--end";
      ch.innerHTML = `<div class="tvch__endcard"><p>NO SIGNAL... JUST KIDDING</p>
        <strong>More episodes<br />in the archive</strong>
        <div class="tvch__links"><a href="projects.html">Browse all projects</a></div></div>`;
    } else {
      ch.className = "tvch";
      ch.innerHTML = `${media(ep)}<div class="tvch__tint"></div><div class="tvch__shade"></div>
        <div class="tvch__info">
          <span class="tvch__ep">S01 / E${num} / ${ep.genre.toUpperCase()}</span>
          <h3 class="tvch__title">${ep.title}</h3>
          <p class="tvch__log">${ep.log}</p>
          <div class="tvch__tags">${ep.tags.map((t) => `<span>${t}</span>`).join("")}</div>
          <div class="tvch__links">
            <a href="project-detail.html?repo=${encodeURIComponent(ep.repo)}">Episode details</a>
            <a href="https://github.com/AbdelkarimDouadjia/${ep.repo}" target="_blank" rel="noreferrer">GitHub</a>
          </div>
        </div>`;
    }
    channelsEl.appendChild(ch);

    const li = document.createElement("li");
    li.innerHTML = `<button type="button"><b>${num}</b><span>${ep.guide || ep.title}<small>${ep.genre}</small></span></button>`;
    li.querySelector("button").addEventListener("click", function () { goTo(i); });
    guideList.appendChild(li);
  });

  const chEls = Array.from(channelsEl.children);
  const guideEls = Array.from(guideList.children);

  // static noise for channel changes
  const ctx = staticCanvas.getContext("2d");
  const noise = ctx.createImageData(staticCanvas.width, staticCanvas.height);
  let staticUntil = 0;
  function drawStatic(now) {
    const d = noise.data;
    for (let i = 0; i < d.length; i += 4) {
      const v = Math.random() * 255;
      d[i] = d[i + 1] = d[i + 2] = v;
      d[i + 3] = 255;
    }
    ctx.putImageData(noise, 0, 0);
    if (now < staticUntil) requestAnimationFrame(drawStatic);
    else staticCanvas.style.opacity = "0";
  }

  let typed = false;
  function typePilot() {
    if (typed) return;
    typed = true;
    const el = channelsEl.querySelector("[data-type]");
    const full = el.dataset.type;
    if (reduced) { el.textContent = full; return; }
    let n = 0;
    const timer = setInterval(function () {
      n += 2;
      el.textContent = full.slice(0, n);
      if (n >= full.length) clearInterval(timer);
    }, 28);
  }

  function playOnly(i) {
    chEls.forEach(function (c, k) {
      const v = c.querySelector("video");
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
  let inView = false;
  function set(i) {
    if (i === current) return;
    const prev = current;
    current = i;
    chEls.forEach(function (c, k) { c.classList.toggle("is-on", k === i); });
    guideEls.forEach(function (g, k) { g.classList.toggle("is-on", k === i); });
    osd.textContent = "CH " + String(i).padStart(2, "0");
    knob.style.transform = "rotate(" + ((i / (N - 1)) * 300 - 150) + "deg)";
    playOnly(i);
    if (i === 0) typePilot();
    if (prev === -1 || reduced) return;
    screen.classList.remove("is-switching");
    void screen.offsetWidth;
    screen.classList.add("is-switching");
    staticCanvas.style.opacity = ".9";
    staticUntil = performance.now() + 320;
    requestAnimationFrame(drawStatic);
  }

  function travel() { return Math.max(1, section.offsetHeight - window.innerHeight); }

  function update() {
    if (reduced) return;
    const rect = section.getBoundingClientRect();
    const t = travel();
    const progress = Math.min(1, Math.max(0, -rect.top / t));
    section.style.setProperty("--tv-sticky", (progress * t).toFixed(1) + "px");
    const visible = rect.top < window.innerHeight && rect.bottom > 0;
    if (visible !== inView) { inView = visible; playOnly(current); }
    if (visible) set(Math.min(N - 1, Math.round(progress * (N - 1))));
  }

  // The page scrolls a fixed, translated container, so the section's place in
  // the document is measured against that container rather than the window.
  function sectionDocTop() {
    const content = document.querySelector("[data-scroll-content]");
    const base = content ? content.getBoundingClientRect().top : 0;
    return section.getBoundingClientRect().top - base;
  }

  function goTo(i) {
    i = Math.max(0, Math.min(N - 1, i));
    if (reduced) { set(i); return; }
    const y = sectionDocTop() + travel() * (i / (N - 1)) + 2;
    window.scrollTo({ top: y, behavior: "smooth" });
  }

  section.querySelector("[data-tv-prev]").addEventListener("click", function () { goTo(current - 1); });
  section.querySelector("[data-tv-next]").addEventListener("click", function () { goTo(current + 1); });
  window.addEventListener("keydown", function (e) {
    if (!inView || e.target.closest("input, textarea")) return;
    if (e.key === "ArrowRight") { e.preventDefault(); goTo(current + 1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); goTo(current - 1); }
  });

  set(0);
  if (reduced) {
    inView = true;
    return;
  }
  (function loop() {
    update();
    requestAnimationFrame(loop);
  })();
})();
