const root = document.querySelector(".interactive-lab");
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
if (root) {
  const dialog = root.querySelector(".lab-dialog");
  document.body.append(dialog);
  const controls = selector => [...root.querySelectorAll(selector), ...dialog.querySelectorAll(selector)];
  let appearance = "dark";
  try { appearance = localStorage.getItem("adcker-lab-appearance") === "light" ? "light" : "dark"; } catch {}
  function setAppearance(value) {
    appearance = value;
    controls("[data-preview-theme]").forEach(el => { el.dataset.previewTheme = appearance; });
    controls("[data-theme-choice]").forEach(el => el.setAttribute("aria-pressed", String(el.dataset.themeChoice === appearance)));
    controls("[data-save-feedback]").forEach(el => { el.textContent = ""; });
  }
  controls("[data-theme-choice]").forEach(button => button.addEventListener("click", () => setAppearance(button.dataset.themeChoice)));
  controls("[data-save-theme]").forEach(button => button.addEventListener("click", () => {
    let message = "Preference saved.";
    try { localStorage.setItem("adcker-lab-appearance", appearance); } catch { message = "Applied for this visit."; }
    controls("[data-save-feedback]").forEach(el => { el.textContent = message; });
  }));
  setAppearance(appearance);

  controls("[data-asl-sample]").forEach(button => button.addEventListener("click", () => {
    const sample = button.dataset.aslSample;
    controls("[data-asl-sample]").forEach(el => el.setAttribute("aria-pressed", String(el.dataset.aslSample === sample)));
    controls("[data-asl-preview]").forEach(image => {
      image.src = `assets/img/evidence/asl-${sample}.jpg`;
      image.alt = `ASL training sample ${sample.toUpperCase()} from the sign-language repository`;
    });
    controls("[data-asl-letter]").forEach(el => { el.textContent = sample.toUpperCase(); });
  }));

  const projects = window.PORTFOLIO_PROJECTS || [];
  controls("[data-project-query]").forEach(input => {
    const output = input.closest(".lab-search").querySelector("[data-project-results]");
    function search() {
      const query = input.value.trim().toLowerCase().slice(0, 100);
      const matches = projects.filter(project => `${project.title} ${project.description} ${project.tags.join(" ")}`.toLowerCase().includes(query));
      output.replaceChildren();
      matches.slice(0, input.closest("dialog") ? 6 : 3).forEach(project => {
        const link = document.createElement("a");
        link.href = `project-detail.html?repo=${encodeURIComponent(project.repo)}`;
        const title = document.createElement("strong"); title.textContent = project.title;
        const tags = document.createElement("small"); tags.textContent = project.tags.join(" / ");
        link.append(title, tags); output.append(link);
      });
      if (!matches.length) {
        const message = document.createElement("p");
        message.textContent = "No matches. Try Python, web or health.";
        output.append(message);
      }
    }
    input.addEventListener("input", search);
    search();
  });

  const titles = { vision: "Vision samples", retrieval: "Project search", interface: "Interface preview" };
  let savedScroll = 0;
  root.querySelectorAll("[data-lab-open]").forEach(button => button.addEventListener("click", () => {
    const kind = button.dataset.labOpen;
    dialog.querySelectorAll("[data-lab-panel]").forEach(panel => { panel.hidden = panel.dataset.labPanel !== kind; });
    dialog.querySelector("#lab-dialog-title").textContent = titles[kind];
    if (dialog.open) return;
    savedScroll = scrollY;
    dialog.showModal();
    document.documentElement.classList.add("lab-modal-open");
    const input = dialog.querySelector(`[data-lab-panel="${kind}"] input`);
    if (input) input.focus({ preventScroll: true });
  }));
  dialog.querySelector("[data-lab-close]").addEventListener("click", () => dialog.close());
  // Search inputs otherwise consume the first Escape to clear their text.
  dialog.addEventListener("keydown", event => {
    if (event.key !== "Escape") return;
    event.preventDefault();
    event.stopPropagation();
    dialog.close();
  }, true);
  dialog.addEventListener("close", () => {
    document.documentElement.classList.remove("lab-modal-open");
    scrollTo({ top: savedScroll, behavior: "instant" });
  });
  dialog.addEventListener("click", event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
  dialog.addEventListener("wheel", event => event.stopPropagation());
}

const wave = document.querySelector("[data-signal-wave]");
if (wave) {
  const ctx = wave.getContext("2d");
  const host = wave.parentElement;
  if (ctx) {
    host.classList.add("is-ready");
    let width = 0, height = 0, frame = 0, last = 0, time = 0, visible = false;
    let pointerX = .5, pointerY = 0, displacement = 0;
    function draw() {
      const ratio = Math.min(devicePixelRatio, 1.5);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, width, height);
      const center = height / 2;
      ctx.beginPath(); ctx.moveTo(0, center); ctx.lineTo(width, center);
      ctx.strokeStyle = "#ffffff20"; ctx.lineWidth = 1; ctx.stroke();
      const left = width * .18, span = width * .64;
      const ink = ctx.createLinearGradient(left, 0, left + span, 0);
      ink.addColorStop(0, "#2265e8"); ink.addColorStop(.5, "#12dfdc"); ink.addColorStop(1, "#9d80a4");
      ctx.strokeStyle = ink; ctx.lineWidth = 1.3;
      displacement += (pointerY - displacement) * .08;
      for (let line = 0; line < 7; line++) {
        ctx.beginPath();
        for (let step = 0; step <= 100; step++) {
          const p = step / 100;
          const x = left + p * span;
          const envelope = Math.sin(Math.PI * p);
          const cursor = Math.exp(-Math.pow((x / width - pointerX) * 6, 2));
          const y = center + envelope * (Math.sin(p * Math.PI * 2 + line * .72 + time * .55) * height * .27 + cursor * displacement);
          if (!step) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    }
    function animate(now) {
      frame = 0;
      if (!visible || document.hidden || reduced) return;
      if (now - last > 32) { time += Math.min((now - last) / 1000, .05); last = now; draw(); }
      frame = requestAnimationFrame(animate);
    }
    function sync() {
      cancelAnimationFrame(frame); frame = 0;
      if (visible && !document.hidden && !reduced) { last = performance.now(); frame = requestAnimationFrame(animate); }
      else draw();
    }
    new ResizeObserver(() => {
      ({ width, height } = host.getBoundingClientRect());
      const ratio = Math.min(devicePixelRatio, 1.5);
      wave.width = Math.max(1, Math.round(width * ratio)); wave.height = Math.max(1, Math.round(height * ratio));
      draw();
    }).observe(host);
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }).observe(host);
    host.addEventListener("pointermove", event => {
      if (reduced) return;
      const rect = host.getBoundingClientRect();
      pointerX = (event.clientX - rect.left) / rect.width;
      pointerY = (event.clientY - rect.top - rect.height / 2) * .7;
    });
    host.addEventListener("pointerleave", () => { pointerY = 0; });
    document.addEventListener("visibilitychange", sync);
    window.addEventListener("pagehide", () => { cancelAnimationFrame(frame); frame = 0; });
    window.addEventListener("pageshow", sync);
  }
}

const hero = document.querySelector(".abdelkarim-clone-hero");
if (hero && !reduced) {
  const loader = document.getElementById("loader");
  function enterHero() {
    if (loader && getComputedStyle(loader).visibility !== "hidden") { requestAnimationFrame(enterHero); return; }
    hero.classList.add("hero-copy-enter");
  }
  enterHero();
}
