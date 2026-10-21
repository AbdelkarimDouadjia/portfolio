const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const panels = [...document.querySelectorAll("[data-type-panel]")];
if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(entries => entries.forEach(entry => entry.target.classList.toggle("is-type-visible", entry.isIntersecting)), { threshold: .08 });
  panels.forEach(panel => observer.observe(panel));
} else panels.forEach(panel => panel.classList.add("is-type-visible"));

if (!reduced) {
  panels.forEach(panel => {
    panel.addEventListener("pointermove", event => {
      const rect = panel.getBoundingClientRect();
      panel.style.setProperty("--type-x", `${((event.clientX - rect.left) / rect.width - .5) * 18}px`);
      panel.style.setProperty("--type-y", `${((event.clientY - rect.top) / rect.height - .5) * 12}px`);
    });
    panel.addEventListener("pointerleave", () => {
      panel.style.setProperty("--type-x", "0px"); panel.style.setProperty("--type-y", "0px");
    });
  });
  if (document.body.classList.contains("editorial-page")) {
    try {
      const { gsap } = await import("../../node_modules/gsap/index.js");
      gsap.from(".editorial-title > span", { y: 25, opacity: 0, duration: .8, stagger: .09, ease: "power3.out", clearProps: "transform,opacity" });
      gsap.from(".editorial-intro", { y: 16, opacity: 0, delay: .2, duration: .7, stagger: .08, clearProps: "transform,opacity" });
    } catch {}
  }
}
