// Refresh the legacy smooth-scroll height after a native disclosure changes size.
document.querySelectorAll(".build-notes details").forEach((detail) => {
  detail.addEventListener("toggle", () => window.dispatchEvent(new Event("resize")));
});
