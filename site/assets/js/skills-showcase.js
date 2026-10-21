import * as THREE from "../../node_modules/three/build/three.module.min.js";

const root = document.querySelector(".skills-showcase");
if (root) {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const cards = [...root.querySelectorAll("[data-skill]")];
  const track = root.querySelector(".skills-showcase__track");
  const previous = root.querySelector("[data-skill-prev]");
  const next = root.querySelector("[data-skill-next]");
  const descriptions = [
    "Computer vision and classification experiments, from preparing examples to training and evaluating a model.",
    "Retrieval workflows that connect a question to source documents, relevant context and a grounded answer.",
    "Responsive interfaces, purposeful motion and the engineering work that takes a change from source to release."
  ];
  // The retrieval work is documented on the academic profile, rather than an unverified repository.
  const links = ["project-detail.html?repo=Sign-language-detector-python", "https://www.linkedin.com/in/abdelkarimdouadjia", "project-detail.html?repo=portfolio"];
  const canvases = [...root.querySelectorAll("[data-skill-art]")];
  const contexts = canvases.map(canvas => canvas.getContext("2d"));
  let active = 0;
  let visible = false;
  let frame = 0;
  let last = 0;
  let elapsed = 0;
  let pointerX = 0;
  let pointerY = 0;
  const orbit = root.querySelector("[data-skills-orbit]");
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "low-power" }); } catch {}
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-2.15, 2.15, 2.15, -2.15, .1, 20);
  camera.position.z = 6;
  const group = new THREE.Group();
  scene.add(group);
  scene.add(new THREE.AmbientLight(0xffffff, 2));
  const light = new THREE.DirectionalLight(0xffffff, 3);
  light.position.set(-2, 3, 5);
  scene.add(light);
  const colors = [0x4479ff, 0xf58152, 0x83c9d1];
  const arcs = colors.map((color, index) => {
    const mesh = new THREE.Mesh(new THREE.TorusGeometry(1.5, .055, 12, 96, Math.PI * 2 / 3 - .16), new THREE.MeshStandardMaterial({ color, roughness: .32, metalness: .25 }));
    mesh.rotation.z = index * Math.PI * 2 / 3 + .08;
    mesh.userData.skill = index;
    group.add(mesh);
    return mesh;
  });
  const ticks = [];
  for (let i = 0; i < 120; i++) {
    const angle = i / 120 * Math.PI * 2;
    const inner = i % 5 === 0 ? 1.73 : 1.76;
    ticks.push(Math.cos(angle) * inner, Math.sin(angle) * inner, 0, Math.cos(angle) * 1.8, Math.sin(angle) * 1.8, 0);
  }
  group.add(new THREE.LineSegments(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(ticks, 3)), new THREE.LineBasicMaterial({ color: 0x48555c, transparent: true, opacity: .65 })));
  const dots = colors.map(color => {
    const dot = new THREE.Mesh(new THREE.SphereGeometry(.035, 8, 8), new THREE.MeshBasicMaterial({ color }));
    group.add(dot);
    return dot;
  });
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  if (renderer) {
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    renderer.setClearColor(0, 0);
    renderer.domElement.setAttribute("aria-hidden", "true");
    orbit.append(renderer.domElement);
    orbit.classList.add("is-ready");
    orbit.addEventListener("pointermove", event => {
      const rect = orbit.getBoundingClientRect();
      pointerX = (event.clientX - rect.left) / rect.width - .5;
      pointerY = (event.clientY - rect.top) / rect.height - .5;
      pointer.set(pointerX * 2, -pointerY * 2);
      raycaster.setFromCamera(pointer, camera);
      orbit.style.cursor = raycaster.intersectObjects(arcs).length ? "pointer" : "default";
    });
    orbit.addEventListener("pointerleave", () => { pointerX = pointerY = 0; });
    orbit.addEventListener("click", event => {
      const rect = orbit.getBoundingClientRect();
      pointer.set((event.clientX - rect.left) / rect.width * 2 - 1, -(event.clientY - rect.top) / rect.height * 2 + 1);
      raycaster.setFromCamera(pointer, camera);
      const hit = raycaster.intersectObjects(arcs)[0];
      if (hit) select(hit.object.userData.skill, true);
    });
    renderer.domElement.addEventListener("webglcontextlost", event => {
      event.preventDefault(); cancelAnimationFrame(frame); frame = 0; orbit.classList.remove("is-ready");
    });
    renderer.domElement.addEventListener("webglcontextrestored", () => { orbit.classList.add("is-ready"); sync(); });
  }

  function select(index, reveal = false) {
    active = Math.max(0, Math.min(cards.length - 1, index));
    cards.forEach((card, i) => card.setAttribute("aria-pressed", String(i === active)));
    root.querySelector("[data-skill-description]").textContent = descriptions[active];
    const link = root.querySelector("[data-skill-project]");
    link.href = links[active];
    link.firstChild.textContent = active === 1 ? "Explore my academic work " : "See it in a project ";
    if (active === 1) { link.target = "_blank"; link.rel = "noreferrer"; }
    else { link.removeAttribute("target"); link.removeAttribute("rel"); }
    root.querySelector("[data-skill-position]").textContent = `${active + 1} / ${cards.length}`;
    previous.disabled = active === 0;
    next.disabled = active === cards.length - 1;
    arcs.forEach((arc, i) => { arc.material.emissive.setHex(i === active ? colors[i] : 0); arc.material.emissiveIntensity = i === active ? .22 : 0; });
    if (reveal) track.scrollTo({ left: track.scrollLeft + cards[active].getBoundingClientRect().left - track.getBoundingClientRect().left, behavior: reduced ? "instant" : "smooth" });
    if (reduced) draw(0);
  }
  cards.forEach((card, index) => {
    card.addEventListener("click", () => select(index));
    card.addEventListener("focus", () => select(index, true));
    card.addEventListener("keydown", event => {
      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
      event.preventDefault();
      const index = event.key === "Home" ? 0 : event.key === "End" ? cards.length - 1 : Math.max(0, Math.min(cards.length - 1, active + (event.key === "ArrowRight" ? 1 : -1)));
      cards[index].focus({ preventScroll: true });
    });
  });
  previous.addEventListener("click", () => select(active - 1, true));
  next.addEventListener("click", () => select(active + 1, true));

  function resize() {
    canvases.forEach((canvas, index) => {
      if (!contexts[index]) return;
      const rect = canvas.getBoundingClientRect();
      const ratio = Math.min(devicePixelRatio, 1.5);
      canvas.width = Math.max(1, Math.round(rect.width * ratio));
      canvas.height = Math.max(1, Math.round(rect.height * ratio));
      cards[index].classList.add("is-drawn");
    });
    if (renderer) {
      const { width, height } = orbit.getBoundingClientRect();
      renderer.setSize(width, height, false);
    }
    draw(0);
  }
  function draw(time) {
    contexts.forEach((ctx, index) => {
      if (!ctx) return;
      const canvas = canvases[index];
      ctx.setTransform(canvas.width / 400, 0, 0, canvas.height / 300, 0, 0);
      ctx.clearRect(0, 0, 400, 300);
      if (index === 0) drawLearning(ctx, time);
      if (index === 1) drawRetrieval(ctx, time);
      if (index === 2) drawWeb(ctx, time);
    });
    if (renderer) {
      group.rotation.x = reduced ? 0 : pointerY * .16;
      group.rotation.y = reduced ? 0 : pointerX * .16;
      dots.forEach((dot, i) => {
        const angle = i * Math.PI * 2 / 3 + .08 + (time * .18 % 1) * (Math.PI * 2 / 3 - .16);
        dot.position.set(Math.cos(angle) * 1.64, Math.sin(angle) * 1.64, .02);
      });
      renderer.render(scene, camera);
    }
  }
  function animate(now) {
    frame = 0;
    if (!visible || document.hidden || reduced) return;
    if (now - last >= 33) { elapsed += Math.min((now - last) / 1000, .05); last = now; draw(elapsed); }
    frame = requestAnimationFrame(animate);
  }
  function sync() {
    cancelAnimationFrame(frame); frame = 0;
    if (visible && !document.hidden && !reduced) { last = performance.now(); frame = requestAnimationFrame(animate); }
    else if (visible) draw(0);
  }
  new ResizeObserver(resize).observe(root);
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }).observe(root);
  document.addEventListener("visibilitychange", sync);
  window.addEventListener("pagehide", () => { cancelAnimationFrame(frame); frame = 0; });
  window.addEventListener("pageshow", sync);
  select(0); resize();
}

function drawLearning(ctx, time) {
  ctx.strokeStyle = "#ffffff24"; ctx.lineWidth = 1;
  for (let y = 65; y <= 245; y += 60) { ctx.beginPath(); ctx.moveTo(30, y); ctx.lineTo(370, y); ctx.stroke(); }
  ctx.fillStyle = "#ffffffbb"; ctx.font = "12px sans-serif"; ctx.fillText("Error", 30, 39); ctx.fillText("Training", 319, 281);
  const curve = x => 68 + (1 - Math.exp(-x * 3.4)) * 151 + Math.sin(x * 13) * 9;
  ctx.beginPath();
  for (let x = 0; x <= 1; x += .01) { const px = 30 + x * 340, py = curve(x); if (!x) ctx.moveTo(px, py); else ctx.lineTo(px, py); }
  ctx.strokeStyle = "#fff"; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.lineTo(370, 250); ctx.lineTo(30, 250); ctx.closePath(); ctx.fillStyle = "#ffffff12"; ctx.fill();
  const point = .25 + (time * .09 % .7);
  ctx.beginPath(); ctx.arc(30 + point * 340, curve(point), 5, 0, Math.PI * 2); ctx.fillStyle = "white"; ctx.fill();
  ctx.font = "11px sans-serif"; ctx.fillText("Model training / illustrative", 30, 298);
}
function drawRetrieval(ctx, time) {
  const shift = Math.sin(time * .8) * 3;
  ctx.save(); ctx.translate(78, 38 + shift); ctx.rotate(-.15);
  for (let i = 2; i >= 0; i--) {
    ctx.fillStyle = ["#131a1f", "#22282a", "#3d3d36"][i];
    ctx.beginPath(); ctx.roundRect(i * 18, i * 16, 175, 191, 9); ctx.fill();
  }
  ctx.font = "12px monospace"; ctx.fillStyle = "#fff"; ctx.fillText("Source documents", 17, 29);
  for (let i = 0; i < 7; i++) {
    const selected = i === Math.floor(time * .8) % 7;
    ctx.fillStyle = selected ? "#ff9b5d" : "#ffffff38";
    ctx.fillRect(17, 49 + i * 17, i % 2 ? 100 : 135, selected ? 6 : 3);
  }
  ctx.restore();
  ctx.fillStyle = "#fff1db"; ctx.beginPath(); ctx.roundRect(210, 199 - shift, 155, 66, 8); ctx.fill();
  ctx.fillStyle = "#602407"; ctx.font = "12px sans-serif"; ctx.fillText("Relevant context", 226, 222 - shift);
  ctx.font = "16px sans-serif"; ctx.fillText("Grounded answer", 226, 247 - shift);
}
function drawWeb(ctx, time) {
  ctx.save(); ctx.translate(57, 43 + Math.sin(time * .6) * 3); ctx.rotate(-.13);
  ctx.fillStyle = "#748b91"; ctx.beginPath(); ctx.roundRect(18, 16, 282, 202, 9); ctx.fill();
  ctx.fillStyle = "#111a20"; ctx.beginPath(); ctx.roundRect(0, 0, 282, 202, 9); ctx.fill();
  ctx.fillStyle = "#ffffff60";
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(16 + i * 10, 16, 2.5, 0, Math.PI * 2); ctx.fill(); }
  ctx.font = "12px monospace"; ctx.fillText("interface / release", 75, 20);
  ctx.fillStyle = "#eff5f5"; ctx.font = "30px monospace"; ctx.fillText("<build />", 23, 82);
  const labels = ["source", "build", "release"];
  labels.forEach((label, i) => {
    ctx.fillStyle = i === Math.floor(time * .7) % 3 ? "#85d9ce" : "#607a81";
    ctx.fillRect(24 + i * 78, 117, 63, 3); ctx.font = "10px monospace"; ctx.fillText(label, 24 + i * 78, 141);
  });
  ctx.fillStyle = "#ffffff90"; ctx.font = "11px monospace"; ctx.fillText("$ git push", 24, 179);
  ctx.restore();
}
