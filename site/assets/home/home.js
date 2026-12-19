/* abdelkarim.me / home
   GSAP + ScrollTrigger + SplitText for motion, Lenis for scroll,
   Three.js for the living cloud background and the hero "model" blob,
   Matter.js for the toolbox physics. */

import { gsap } from "../../node_modules/gsap/index.js";
import { ScrollTrigger } from "../../node_modules/gsap/ScrollTrigger.js";
import { SplitText } from "../../node_modules/gsap/SplitText.js";
import { ScrambleTextPlugin } from "../../node_modules/gsap/ScrambleTextPlugin.js";
import Lenis from "../../node_modules/@studio-freight/lenis/dist/lenis.mjs";
import * as THREE from "../../node_modules/three/build/three.module.min.js";

gsap.registerPlugin(ScrollTrigger, SplitText, ScrambleTextPlugin);

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;
const root = document.documentElement;

/* --------------------------------------------------------------------------
   Themes: one palette per section. The cloud shader and CSS both follow it.
   -------------------------------------------------------------------------- */
const THEMES = {
  hero:    { bg: "#0a0a0a", c1: "#1f1f1f", c2: "#3a3a3a", c3: "#121212", ink: "#ececec", accent: "#ececec", accentInk: "#0a0a0a", light: 0 },
  tv:      { bg: "#0a0a0a", c1: "#1f1f1f", c2: "#3a3a3a", c3: "#121212", ink: "#ececec", accent: "#ececec", accentInk: "#0a0a0a", light: 0 },
  loop:    { bg: "#0a0a0a", c1: "#1f1f1f", c2: "#3a3a3a", c3: "#121212", ink: "#ececec", accent: "#ececec", accentInk: "#0a0a0a", light: 0 },
  skills:  { bg: "#e8e6e1", c1: "#d6d3cc", c2: "#c4c0b8", c3: "#f2f0ec", ink: "#0a0a0a", accent: "#0a0a0a", accentInk: "#e8e6e1", light: 1 },
  lore:    { bg: "#0a0a0a", c1: "#1f1f1f", c2: "#3a3a3a", c3: "#121212", ink: "#ececec", accent: "#ececec", accentInk: "#0a0a0a", light: 0 },
  contact: { bg: "#0a0a0a", c1: "#1f1f1f", c2: "#3a3a3a", c3: "#121212", ink: "#ececec", accent: "#ececec", accentInk: "#0a0a0a", light: 0 }
};

function hexToRgba(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
}

/* --------------------------------------------------------------------------
   Smooth scroll
   -------------------------------------------------------------------------- */
const lenis = new Lenis({ lerp: reduced ? 1 : 0.09, smoothWheel: !reduced });
lenis.on("scroll", ScrollTrigger.update);
gsap.ticker.add((t) => lenis.raf(t * 1000));
gsap.ticker.lagSmoothing(0);
lenis.stop();

$$("[data-scroll-to]").forEach((a) => {
  a.addEventListener("click", (e) => {
    const target = a.getAttribute("data-scroll-to");
    const el = target === "#top" ? 0 : $(target);
    if (el === null) return;
    e.preventDefault();
    closeMenu();
    lenis.scrollTo(el, { duration: 1.6, easing: (x) => 1 - Math.pow(1 - x, 4) });
  });
});

/* Mobile menu */
const menuBtn = $(".nav__menu");
const menu = $("#menu");
function closeMenu() {
  menu.classList.remove("is-open");
  menu.setAttribute("aria-hidden", "true");
  menuBtn.setAttribute("aria-expanded", "false");
  menuBtn.textContent = "Menu";
}
menuBtn.addEventListener("click", () => {
  const open = !menu.classList.contains("is-open");
  if (!open) return closeMenu();
  menu.classList.add("is-open");
  menu.setAttribute("aria-hidden", "false");
  menuBtn.setAttribute("aria-expanded", "true");
  menuBtn.textContent = "Close";
});

/* --------------------------------------------------------------------------
   WebGL: cloud background + hero blob
   -------------------------------------------------------------------------- */
const gl = (() => {
  const canvas = $("#gl");
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
  } catch (err) {
    canvas.remove();
    return null;
  }
  const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
  renderer.setPixelRatio(dpr);
  renderer.autoClear = false;

  const theme = THEMES.hero;
  const uniforms = {
    uTime: { value: 0 },
    uRes: { value: new THREE.Vector2(1, 1) },
    uMouse: { value: new THREE.Vector2(0.5, 0.5) },
    uTurb: { value: 0 },
    uLight: { value: theme.light },
    uBg: { value: new THREE.Color(theme.bg) },
    uC1: { value: new THREE.Color(theme.c1) },
    uC2: { value: new THREE.Color(theme.c2) },
    uC3: { value: new THREE.Color(theme.c3) }
  };

  const noiseGLSL = /* glsl */`
    vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
    vec2 mod289(vec2 x){return x-floor(x*(1.0/289.0))*289.0;}
    vec3 permute(vec3 x){return mod289(((x*34.0)+1.0)*x);}
    float snoise(vec2 v){
      const vec4 C=vec4(0.211324865405187,0.366025403784439,-0.577350269189626,0.024390243902439);
      vec2 i=floor(v+dot(v,C.yy)); vec2 x0=v-i+dot(i,C.xx);
      vec2 i1=(x0.x>x0.y)?vec2(1.0,0.0):vec2(0.0,1.0);
      vec4 x12=x0.xyxy+C.xxzz; x12.xy-=i1; i=mod289(i);
      vec3 p=permute(permute(i.y+vec3(0.0,i1.y,1.0))+i.x+vec3(0.0,i1.x,1.0));
      vec3 m=max(0.5-vec3(dot(x0,x0),dot(x12.xy,x12.xy),dot(x12.zw,x12.zw)),0.0); m=m*m; m=m*m;
      vec3 x=2.0*fract(p*C.www)-1.0; vec3 h=abs(x)-0.5; vec3 ox=floor(x+0.5); vec3 a0=x-ox;
      m*=1.79284291400159-0.85373472095314*(a0*a0+h*h);
      vec3 g; g.x=a0.x*x0.x+h.x*x0.y; g.yz=a0.yz*x12.xz+h.yz*x12.yw;
      return 130.0*dot(m,g);
    }
    float fbm(vec2 p){
      float f=0.0; float a=0.5;
      mat2 r=mat2(0.8,-0.6,0.6,0.8);
      for(int i=0;i<5;i++){ f+=a*snoise(p); p=r*p*2.02; a*=0.5; }
      return f*0.5+0.5;
    }`;

  // Background: domain-warped fbm "cloud", rendered at half resolution.
  const bgMat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.0,1.0); }`,
    fragmentShader: /* glsl */`
      precision highp float;
      varying vec2 vUv;
      uniform float uTime, uTurb, uLight;
      uniform vec2 uRes, uMouse;
      uniform vec3 uBg, uC1, uC2, uC3;
      ${noiseGLSL}
      void main(){
        vec2 uv=vUv;
        vec2 p=(uv-0.5)*vec2(uRes.x/uRes.y,1.0)*0.95;
        float t=uTime*0.045;
        vec2 m=(uMouse-0.5)*0.35;
        vec2 q=vec2(fbm(p+vec2(0.0,t)+m), fbm(p+vec2(5.2,1.3)-t));
        vec2 r=vec2(fbm(p+2.4*q+vec2(1.7,9.2)+t*1.6+uTurb*0.4), fbm(p+2.4*q+vec2(8.3,2.8)-t*1.2));
        float f=fbm(p+2.2*r);
        vec3 col=uBg;
        col=mix(col,uC3,clamp(length(q)*0.9,0.0,1.0));
        col=mix(col,uC1,clamp(f*f*1.9,0.0,1.0));
        col=mix(col,uC2,clamp(pow(r.x,3.2)*1.35+uTurb*0.08,0.0,1.0));
        // soft light following the pointer
        float d=distance(uv*vec2(uRes.x/uRes.y,1.0),uMouse*vec2(uRes.x/uRes.y,1.0));
        col+=uC2*smoothstep(0.55,0.0,d)*mix(0.10,0.05,uLight);
        // keep text readable: push towards the base colour, more at the edges
        float vig=smoothstep(0.25,1.15,length(uv-0.5)*1.6);
        col=mix(col,uBg,mix(0.28,0.42,uLight)+vig*0.35);
        gl_FragColor=vec4(col,1.0);
      }`,
    depthTest: false,
    depthWrite: false
  });
  const quad = new THREE.PlaneGeometry(2, 2);
  const bgScene = new THREE.Scene();
  bgScene.add(new THREE.Mesh(quad, bgMat));
  const flatCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const rt = new THREE.WebGLRenderTarget(2, 2, { depthBuffer: false });

  const copyScene = new THREE.Scene();
  const copyMat = new THREE.ShaderMaterial({
    uniforms: { tMap: { value: rt.texture } },
    vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.0,1.0); }`,
    fragmentShader: `uniform sampler2D tMap; varying vec2 vUv; void main(){ gl_FragColor=texture2D(tMap,vUv); }`,
    depthTest: false,
    depthWrite: false
  });
  copyScene.add(new THREE.Mesh(quad, copyMat));

  // Blob: an iridescent, breathing "model".
  const blobScene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(35, 1, 0.1, 50);
  cam.position.z = 6;
  const blobUniforms = {
    uTime: uniforms.uTime,
    uAmp: { value: 0.28 },
    uC1: uniforms.uC1,
    uC2: uniforms.uC2,
    uBg: uniforms.uBg,
    uAlpha: { value: 1 }
  };
  const blobMat = new THREE.ShaderMaterial({
    uniforms: blobUniforms,
    transparent: true,
    vertexShader: /* glsl */`
      uniform float uTime, uAmp;
      varying vec3 vPos; varying vec3 vNormalW; varying float vN;
      vec4 permute(vec4 x){return mod(((x*34.0)+1.0)*x,289.0);}
      vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
      float snoise(vec3 v){
        const vec2 C=vec2(1.0/6.0,1.0/3.0); const vec4 D=vec4(0.0,0.5,1.0,2.0);
        vec3 i=floor(v+dot(v,C.yyy)); vec3 x0=v-i+dot(i,C.xxx);
        vec3 g=step(x0.yzx,x0.xyz); vec3 l=1.0-g; vec3 i1=min(g.xyz,l.zxy); vec3 i2=max(g.xyz,l.zxy);
        vec3 x1=x0-i1+C.xxx; vec3 x2=x0-i2+2.0*C.xxx; vec3 x3=x0-1.0+3.0*C.xxx;
        i=mod(i,289.0);
        vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
        float n_=1.0/7.0; vec3 ns=n_*D.wyz-D.xzx;
        vec4 j=p-49.0*floor(p*ns.z*ns.z); vec4 x_=floor(j*ns.z); vec4 y_=floor(j-7.0*x_);
        vec4 x=x_*ns.x+ns.yyyy; vec4 y=y_*ns.x+ns.yyyy; vec4 h=1.0-abs(x)-abs(y);
        vec4 b0=vec4(x.xy,y.xy); vec4 b1=vec4(x.zw,y.zw);
        vec4 s0=floor(b0)*2.0+1.0; vec4 s1=floor(b1)*2.0+1.0; vec4 sh=-step(h,vec4(0.0));
        vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy; vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
        vec3 p0=vec3(a0.xy,h.x); vec3 p1=vec3(a0.zw,h.y); vec3 p2=vec3(a1.xy,h.z); vec3 p3=vec3(a1.zw,h.w);
        vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
        p0*=norm.x; p1*=norm.y; p2*=norm.z; p3*=norm.w;
        vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0); m=m*m;
        return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
      }
      float disp(vec3 p){
        float t=uTime*0.35;
        return snoise(p*1.1+vec3(t))*0.65+snoise(p*2.6-vec3(t*1.3))*0.35;
      }
      void main(){
        vec3 nrm=normalize(normal);
        vec3 tng=normalize(cross(nrm,abs(nrm.y)<0.99?vec3(0.0,1.0,0.0):vec3(1.0,0.0,0.0)));
        vec3 btn=cross(nrm,tng);
        float e=0.02;
        vec3 pA=normalize(position+tng*e); vec3 pB=normalize(position+btn*e);
        float n=disp(position);
        vN=n;
        vec3 p0=position+nrm*n*uAmp;
        vec3 p1=pA+pA*disp(pA)*uAmp;
        vec3 p2=pB+pB*disp(pB)*uAmp;
        vNormalW=normalize(mat3(modelMatrix)*normalize(cross(p1-p0,p2-p0)));
        vec4 world=modelMatrix*vec4(p0,1.0);
        vPos=world.xyz;
        gl_Position=projectionMatrix*viewMatrix*world;
      }`,
    fragmentShader: /* glsl */`
      precision highp float;
      uniform float uTime, uAlpha; uniform vec3 uC1, uC2, uBg;
      varying vec3 vPos; varying vec3 vNormalW; varying float vN;
      void main(){
        vec3 n=normalize(vNormalW);
        if(!gl_FrontFacing) n=-n;
        vec3 v=normalize(cameraPosition-vPos);
        float fres=pow(1.0-max(dot(n,v),0.0),2.2);
        vec3 film=vec3(0.55+0.45*cos(6.28318*(fres*0.9+vN*0.6+uTime*0.05)));
        vec3 base=mix(uBg*0.6,uC1,0.35+0.35*vN);
        vec3 col=mix(base,film,fres*0.85);
        col=mix(col,uC2,smoothstep(0.55,1.0,fres)*0.6);
        float spec=pow(max(dot(reflect(-normalize(vec3(-0.4,0.8,0.6)),n),v),0.0),24.0);
        col+=spec*0.55;
        gl_FragColor=vec4(col,uAlpha);
      }`
  });
  const blob = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 48), blobMat);
  blobScene.add(blob);

  // blob placement state, driven by ScrollTrigger
  const state = { x: 0.48, y: 0.02, s: 1, alpha: 1 };
  const mouse = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 };
  let w = 1, h = 1;

  function resize() {
    w = window.innerWidth; h = window.innerHeight;
    renderer.setSize(w, h, false);
    uniforms.uRes.value.set(w, h);
    rt.setSize(Math.ceil(w * 0.5), Math.ceil(h * 0.5));
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
  }
  resize();
  window.addEventListener("resize", resize);
  window.addEventListener("pointermove", (e) => { mouse.tx = e.clientX / w; mouse.ty = 1 - e.clientY / h; }, { passive: true });

  let visible = true;
  document.addEventListener("visibilitychange", () => { visible = !document.hidden; });

  const halfH = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * cam.position.z;
  gsap.ticker.add((time) => {
    if (!visible) return;
    uniforms.uTime.value = reduced ? 8 : time;
    mouse.x += (mouse.tx - mouse.x) * 0.05;
    mouse.y += (mouse.ty - mouse.y) * 0.05;
    uniforms.uMouse.value.set(mouse.x, mouse.y);
    const vel = Math.min(Math.abs(lenis.velocity || 0) / 40, 1);
    uniforms.uTurb.value += (vel - uniforms.uTurb.value) * 0.06;

    renderer.setRenderTarget(rt);
    renderer.render(bgScene, flatCam);
    renderer.setRenderTarget(null);
    renderer.clear();
    renderer.render(copyScene, flatCam);

    if (state.alpha > 0.01) {
      const halfW = halfH * cam.aspect;
      const mobile = w < 760;
      // on phones the blob sits up by the name, small, so it never sits under body copy
      blob.position.set(state.x * halfW * (mobile ? 1.15 : 1), state.y * halfH + (mobile ? 0.42 * halfH : 0), 0);
      const sc = state.s * (mobile ? 0.5 : 1);
      blob.scale.setScalar(sc);
      blob.rotation.y += 0.002 + (mouse.x - 0.5) * 0.01;
      blob.rotation.x += ((mouse.y - 0.5) * 0.6 - blob.rotation.x) * 0.03;
      blobUniforms.uAmp.value = 0.26 + uniforms.uTurb.value * 0.25;
      blobUniforms.uAlpha.value = state.alpha;
      renderer.render(blobScene, cam);
    }
  });

  function setTheme(t, dur) {
    const tween = (c, hex) => {
      const col = new THREE.Color(hex);
      gsap.to(c, { r: col.r, g: col.g, b: col.b, duration: dur, ease: "power2.inOut", overwrite: true });
    };
    tween(uniforms.uBg.value, t.bg);
    tween(uniforms.uC1.value, t.c1);
    tween(uniforms.uC2.value, t.c2);
    tween(uniforms.uC3.value, t.c3);
    gsap.to(uniforms.uLight, { value: t.light, duration: dur, overwrite: true });
  }

  return { setTheme, state };
})();

/* --------------------------------------------------------------------------
   Section themes + channel indicator + Bit commentary
   -------------------------------------------------------------------------- */
const sections = $$("main > section[data-theme]");
let activeTheme = "hero";
let activeSection = "top";
function applyTheme(name, dur = 1.1) {
  const t = THEMES[name];
  if (!t) return;
  document.body.dataset.theme = name;
  gsap.to(root, {
    "--bg": t.bg,
    "--ink": t.ink,
    "--accent": t.accent,
    "--accent-ink": t.accentInk,
    "--bit": t.bit || t.accent,
    "--muted": hexToRgba(t.ink, t.light ? 0.66 : 0.62),
    "--line": hexToRgba(t.ink, t.light ? 0.2 : 0.16),
    duration: dur,
    ease: "power2.inOut",
    overwrite: true
  });
  document.querySelector('meta[name="theme-color"]').setAttribute("content", t.bg);
  gl && gl.setTheme(t, dur);
}

function checkSection() {
  const mid = window.innerHeight * 0.5;
  for (const s of sections) {
    const box = s.parentElement.classList.contains("pin-spacer") ? s.parentElement : s;
    const r = box.getBoundingClientRect();
    if (r.top <= mid && r.bottom > mid) {
      if (s.id !== activeSection) {
        activeSection = s.id;
        if (s.dataset.theme !== activeTheme) { activeTheme = s.dataset.theme; applyTheme(activeTheme); }
        const [num, name] = s.dataset.channel.split("|");
        $("[data-channel-num]").textContent = num;
        $("[data-channel-name]").textContent = name;
        bit.onSection(activeTheme);
      }
      break;
    }
  }
}
lenis.on("scroll", checkSection);
ScrollTrigger.addEventListener("refresh", checkSection);

/* --------------------------------------------------------------------------
   Cursor + magnetic elements
   -------------------------------------------------------------------------- */
if (finePointer) {
  const cursor = $(".cursor");
  const dot = $(".cursor__dot");
  const ring = $(".cursor__ring");
  const label = $(".cursor__label");
  const dx = gsap.quickTo(dot, "x", { duration: 0.12, ease: "power3" });
  const dy = gsap.quickTo(dot, "y", { duration: 0.12, ease: "power3" });
  const rx = gsap.quickTo(ring, "x", { duration: 0.5, ease: "power3" });
  const ry = gsap.quickTo(ring, "y", { duration: 0.5, ease: "power3" });
  window.addEventListener("pointermove", (e) => { cursor.classList.add("is-ready"); dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY); }, { passive: true });
  document.addEventListener("pointerover", (e) => {
    const lab = e.target.closest("[data-cursor]");
    const hov = e.target.closest("a, button, .cat, .pill");
    cursor.classList.toggle("is-label", !!lab);
    cursor.classList.toggle("is-hover", !lab && !!hov);
    label.textContent = lab ? lab.dataset.cursor : "";
  });

  $$(".magnetic").forEach((el) => {
    const xTo = gsap.quickTo(el, "x", { duration: 0.6, ease: "elastic.out(1, 0.4)" });
    const yTo = gsap.quickTo(el, "y", { duration: 0.6, ease: "elastic.out(1, 0.4)" });
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      xTo((e.clientX - (r.left + r.width / 2)) * 0.3);
      yTo((e.clientY - (r.top + r.height / 2)) * 0.4);
    });
    el.addEventListener("pointerleave", () => { xTo(0); yTo(0); });
  });
}

/* --------------------------------------------------------------------------
   Bit, the mascot
   -------------------------------------------------------------------------- */
const bit = (() => {
  const wrap = $(".bit");
  const body = $(".bit__body");
  const eyes = $(".bit__eyes");
  const eyeEls = $$(".bit__eye");
  const text = $("[data-bit-text]");
  let hideTimer, typeTween;
  const seen = new Set();
  const LINES = {
    hero: "hey, I'm Bit 👾 the resident model. scroll and I'll give you the tour.",
    tv: "now playing: selected works. scroll or use ← → to switch.",
    loop: "this is the loop. every project goes round it at least twice.",
    skills: "psst… grab those tools and throw them.",
    lore: "lore drop. every main character has an origin story.",
    contact: "go on, say hi. he actually answers."
  };
  const QUIPS = [
    "I'm 97.3% confident that was a click.",
    "loss: 0.0012. feeling pretty good about myself.",
    "have you tried turning the model off and on again?",
    "fun fact: I was trained on vibes and GSAP.",
    "overfitting? me? never. (please don't check)",
    "beep boop. that tickles.",
    "my favourite optimiser is Adam. no notes.",
    "sorry, still buffering my personality."
  ];

  function say(msg, hold = 4800) {
    if (window.innerWidth < 720) hold = Math.min(hold, 2600);
    clearTimeout(hideTimer);
    typeTween && typeTween.kill();
    wrap.classList.add("is-talking");
    const o = { n: 0 };
    const chars = [...msg];
    typeTween = gsap.to(o, {
      n: chars.length, duration: Math.min(chars.length * 0.022, 1.6), ease: "none",
      onUpdate: () => { text.textContent = chars.slice(0, Math.round(o.n)).join(""); }
    });
    hideTimer = setTimeout(() => wrap.classList.remove("is-talking"), hold);
  }

  // eyes follow the pointer
  window.addEventListener("pointermove", (e) => {
    const r = body.getBoundingClientRect();
    const vx = e.clientX - (r.left + r.width / 2);
    const vy = e.clientY - (r.top + r.height / 2);
    const len = Math.hypot(vx, vy) || 1;
    const k = Math.min(len / 200, 1) * 6;
    gsap.to(eyes, { x: (vx / len) * k, y: (vy / len) * k, duration: 0.4, ease: "power3", overwrite: true });
  }, { passive: true });

  // blink
  (function blink() {
    gsap.to(eyeEls, { scaleY: 0.1, duration: 0.07, yoyo: true, repeat: 1, ease: "power1.inOut" });
    gsap.delayedCall(2 + Math.random() * 3.5, blink);
  })();

  body.addEventListener("click", () => {
    gsap.timeline()
      .to(body, { y: -34, duration: 0.25, ease: "power2.out" })
      .to(body, { rotate: 360, duration: 0.5, ease: "power2.inOut" }, 0)
      .to(body, { y: 0, duration: 0.6, ease: "bounce.out" })
      .set(body, { rotate: 0 });
    say(QUIPS[Math.floor(Math.random() * QUIPS.length)], 3800);
  });

  return {
    say,
    onSection(name) {
      if (seen.has(name)) return;
      seen.add(name);
      say(LINES[name]);
    }
  };
})();

/* --------------------------------------------------------------------------
   Loader → hero intro
   -------------------------------------------------------------------------- */
function heroIntro() {
  const titleSplits = $$(".hero__title .split").map((el) => SplitText.create(el, { type: "chars" }));
  const chars = titleSplits.flatMap((s) => s.chars);
  const tl = gsap.timeline({ defaults: { ease: "expo.out" } });
  tl.from(chars, { yPercent: 115, rotate: 6, duration: 1.4, stagger: 0.035 })
    .from(".hero__glyph", { scale: 0, rotate: -180, duration: 1.2 }, 0.3)
    .from(".hero__meta span", { y: 20, opacity: 0, duration: 1, stagger: 0.06 }, 0.2)
    .from(".hero__lede, .hero__bio, .hero__stats li", { y: 40, opacity: 0, duration: 1.2, stagger: 0.08 }, 0.5)
    .from(".hero__status, .marquee", { opacity: 0, duration: 1 }, 0.9)
    .from(".nav", { y: -30, opacity: 0, duration: 1 }, 0.4)
    .from(".bit", { y: 160, duration: 1.1, ease: "back.out(1.6)" }, 1);
  if (gl) tl.from(gl.state, { s: 0.001, duration: 2.2, ease: "elastic.out(1, 0.5)" }, 0.1);

  // count-ups
  $$("[data-countup]").forEach((el) => {
    const o = { v: 0 };
    tl.to(o, { v: +el.dataset.countup, duration: 1.8, ease: "power2.out", onUpdate: () => { el.textContent = Math.round(o.v); } }, 0.8);
  });
  tl.call(() => bit.onSection("hero"), [], 1.5);
  return tl;
}

function runLoader() {
  const count = $("[data-count]");
  const quick = reduced || sessionStorage.getItem("adcker-seen");
  sessionStorage.setItem("adcker-seen", "1");
  const o = { v: 0 };
  const tl = gsap.timeline();
  tl.to(o, {
    v: 100, duration: quick ? 0.5 : 1.9, ease: "power2.inOut",
    onUpdate: () => { count.textContent = String(Math.round(o.v)).padStart(3, "0"); }
  })
    .to(".loader__inner", { opacity: 0, scale: 0.96, duration: 0.25 })
    .to(".loader__line", { scaleX: 1, duration: 0.35, ease: "expo.out" }, "<")
    .to(".loader", { clipPath: "inset(50% 0% 50% 0%)", duration: 0.55, ease: "expo.inOut" })
    .to(".loader__line", { opacity: 0, duration: 0.2 }, "<0.35")
    .call(() => {
      root.classList.remove("is-loading");
      lenis.start();
      ScrollTrigger.refresh();
    })
    .add(heroIntro(), "<");
}

/* --------------------------------------------------------------------------
   Hero bits: clock, rotating verb, marquee, scroll-away
   -------------------------------------------------------------------------- */
const clockEl = $("[data-clock]");
const clockFmt = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", hour: "2-digit", minute: "2-digit", second: "2-digit" });
const tick = () => { clockEl.textContent = clockFmt.format(new Date()); };
tick();
setInterval(tick, 1000);
$("[data-year]").textContent = new Date().getFullYear();

const rotator = $("[data-rotator]");
const words = rotator.dataset.rotator.split(",");
let wi = 0;
setInterval(() => {
  wi = (wi + 1) % words.length;
  gsap.to(rotator, { duration: 0.9, scrambleText: { text: words[wi], chars: "lowerCase", speed: 0.5, revealDelay: 0.2 } });
}, 2600);

// marquee: constant drift, accelerated and reversed by scroll velocity
const mTrack = $(".marquee__track");
const marquee = gsap.to(mTrack, { xPercent: -50, duration: 26, ease: "none", repeat: -1 });
let mDir = 1;
lenis.on("scroll", ({ velocity, direction }) => {
  if (direction) mDir = direction;
  gsap.to(marquee, { timeScale: mDir * (1 + Math.min(Math.abs(velocity) * 0.25, 7)), duration: 0.3, overwrite: true });
});

if (gl) {
  gsap.to(gl.state, {
    y: 1.1, s: 0.55, alpha: 0, ease: "none",
    scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom 10%", scrub: true }
  });
}
gsap.to(".hero__title", { yPercent: -18, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });

/* --------------------------------------------------------------------------
   02 Selected works: a pinned full-screen reel
   -------------------------------------------------------------------------- */
const projects = Object.fromEntries((window.PORTFOLIO_PROJECTS || []).map((p) => [p.repo, p]));
const WORKS = [
  { repo: "Sign-language-detector-python", img: "sign-language-detector", type: "Computer vision" },
  { repo: "handwritten-digit-svm", img: "handwritten-digit-svm", type: "Classic ML" },
  { repo: "Heart-Disease-Prediction-with-Decision-Trees", img: "heart-disease-decision-tree", type: "Interpretable ML" },
  { repo: "H2O_ai-Titanic_Dataset-AutoML", img: "h2o-automl-titanic", type: "AutoML" },
  { repo: "simple_shell", img: "simple-shell", type: "Systems / C" },
  { repo: "Grilli-restaurant-website", img: "grilli-restaurant", type: "Web" }
].map((w) => ({ ...w, ...(projects[w.repo] || {}) }));

const reel = (() => {
  const wrap = $("[data-slides]");
  const ticks = $("[data-wticks]");
  const N = WORKS.length;
  $("[data-wtotal]").textContent = String(N).padStart(2, "0");
  const slides = WORKS.map((w, i) => {
    const el = document.createElement("figure");
    el.className = "slide";
    el.innerHTML = `<img src="assets/home/eps/${w.img}.webp" alt="${w.title || w.repo}" ${i ? 'loading="lazy"' : ""} />`;
    wrap.appendChild(el);
    const t = document.createElement("button");
    t.type = "button";
    t.setAttribute("aria-label", `Show ${w.title}`);
    t.innerHTML = `<span>${String(i + 1).padStart(2, "0")}</span><i></i>`;
    t.addEventListener("click", () => goTo(i));
    ticks.appendChild(t);
    return el;
  });
  const tickEls = $$("button", ticks);
  const titleEl = $("[data-wtitle]");
  let cur = -1;

  function set(i) {
    if (i === cur) return;
    const dir = i > cur ? 1 : -1;
    const prev = slides[cur];
    cur = i;
    const w = WORKS[i];
    const next = slides[i];
    slides.forEach((s, k) => { s.style.zIndex = k === i ? 2 : (s === prev ? 1 : 0); });
    gsap.killTweensOf([next, next.firstChild]);
    if (prev && !reduced) {
      gsap.fromTo(next, { clipPath: dir > 0 ? "inset(100% 0% 0% 0%)" : "inset(0% 0% 100% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.1, ease: "expo.inOut" });
      gsap.fromTo(next.firstChild, { scale: 1.35 }, { scale: 1.05, duration: 1.6, ease: "expo.out" });
      gsap.to(prev.firstChild, { scale: 0.92, duration: 1.1, ease: "expo.inOut" });
    } else {
      gsap.set(next, { clipPath: "inset(0% 0% 0% 0%)" });
    }
    $("[data-wcur]").textContent = String(i + 1).padStart(2, "0");
    titleEl.href = `project-detail.html?repo=${encodeURIComponent(w.repo)}`;
    gsap.to(titleEl, { duration: 0.8, scrambleText: { text: w.title || w.repo, chars: "ABCDEFGHIJKLMNOPQRSTUVWXYZ_/", speed: 0.6 } });
    $("[data-wtype]").textContent = w.type;
    $("[data-wstack]").textContent = (w.tags || []).slice(1).join(" / ") || "—";
    $("[data-wgit]").href = w.github || "#";
    tickEls.forEach((t, k) => t.classList.toggle("is-on", k === i));
  }

  const st = ScrollTrigger.create({
    trigger: ".works",
    start: "top top",
    end: () => "+=" + window.innerHeight * 0.85 * (N - 1),
    pin: true,
    anticipatePin: 1,
    onUpdate: (self) => {
      set(Math.min(N - 1, Math.round(self.progress * (N - 1))));
      tickEls.forEach((t, k) => {
        const local = gsap.utils.clamp(0, 1, self.progress * (N - 1) - k + 0.5);
        t.style.setProperty("--p", local);
      });
    }
  });
  function goTo(i) {
    i = Math.max(0, Math.min(N - 1, i));
    lenis.scrollTo(st.start + (st.end - st.start) * (i / (N - 1)) + 2, { duration: 1.2 });
  }
  window.addEventListener("keydown", (e) => {
    if (activeSection !== "work") return;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") { e.preventDefault(); goTo(cur + 1); }
    if (e.key === "ArrowLeft" || e.key === "ArrowUp") { e.preventDefault(); goTo(cur - 1); }
  });
  // subtle parallax of the current image with the pointer
  if (finePointer) {
    $(".works__pin").addEventListener("pointermove", (e) => {
      const x = e.clientX / innerWidth - 0.5, y = e.clientY / innerHeight - 0.5;
      gsap.to(wrap, { x: -x * 24, y: -y * 18, duration: 1, ease: "power3" });
    });
  }
  set(0);
  return { goTo };
})();

/* --------------------------------------------------------------------------
   Reveal helpers for section titles
   -------------------------------------------------------------------------- */
function revealTitle(selector, trigger) {
  const els = $$(selector);
  if (!els.length) return;
  const splits = els.map((el) => SplitText.create(el, { type: "chars,words", mask: "words" }));
  gsap.from(splits.flatMap((s) => s.chars), {
    yPercent: 110, rotate: 4, duration: 1.1, ease: "expo.out", stagger: 0.02,
    scrollTrigger: { trigger: trigger || els[0], start: "top 80%" }
  });
}

/* --------------------------------------------------------------------------
   03 The loop: horizontal scroll
   -------------------------------------------------------------------------- */
const track = $(".loop__track");
const loopDistance = () => Math.max(0, track.scrollWidth - window.innerWidth);
const loopTween = gsap.to(track, {
  x: () => -loopDistance(),
  ease: "none",
  scrollTrigger: {
    trigger: ".loop",
    start: "top top",
    end: () => "+=" + loopDistance(),
    pin: true,
    scrub: 1,
    invalidateOnRefresh: true,
    onUpdate: (self) => gsap.set(".loop__progress i", { scaleX: self.progress })
  }
});
revealTitle(".loop__title .split", ".loop");
$$(".card").forEach((card) => {
  gsap.from(card, {
    y: 120, rotate: 6, opacity: 0, ease: "power3.out",
    scrollTrigger: { trigger: card, containerAnimation: loopTween, start: "left 100%", end: "left 60%", scrub: 1 }
  });
  gsap.to(card.querySelector("img"), {
    xPercent: 10, ease: "none",
    scrollTrigger: { trigger: card, containerAnimation: loopTween, start: "left right", end: "right left", scrub: true }
  });
});

/* --------------------------------------------------------------------------
   04 Toolbox: physics pit
   -------------------------------------------------------------------------- */
revealTitle(".wwd__title .split", ".wwd");
gsap.from(".wcard", { x: 120, opacity: 0, duration: 1.2, stagger: 0.08, ease: "expo.out", scrollTrigger: { trigger: ".wwd__track", start: "top 80%" } });
(() => {
  const track = $("[data-wwd]");
  const step = () => (track.querySelector(".wcard")?.offsetWidth || 300) + 16;
  $("[data-wwd-next]").addEventListener("click", () => track.scrollBy({ left: step(), behavior: "smooth" }));
  $("[data-wwd-prev]").addEventListener("click", () => track.scrollBy({ left: -step(), behavior: "smooth" }));
  // drag to scroll with a mouse
  let down = false, sx = 0, sl = 0, moved = false;
  track.addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse") return; down = true; moved = false; sx = e.clientX; sl = track.scrollLeft; track.classList.add("is-drag"); });
  window.addEventListener("pointermove", (e) => { if (!down) return; const d = e.clientX - sx; if (Math.abs(d) > 4) moved = true; track.scrollLeft = sl - d; });
  window.addEventListener("pointerup", () => { down = false; track.classList.remove("is-drag"); });
  track.addEventListener("click", (e) => { if (moved) { e.preventDefault(); e.stopPropagation(); } }, true);
})();
revealTitle(".stack__title .split", ".stack");

const TOOLS = {
  ml: ["Python*", "PyTorch*", "OpenCV", "scikit-learn", "Pandas", "NumPy", "H2O AutoML", "Computer vision*"],
  rag: ["LangChain*", "ChromaDB", "Hugging Face", "RAG*", "Embeddings", "Streamlit"],
  eng: ["JavaScript", "TypeScript", "React*", "GSAP", "Three.js", "C", "Git", "Docker*", "Linux", "Kotlin"]
};

function initPit() {
  const pit = $("[data-pit]");
  const M = window.Matter;
  const pills = [];
  Object.entries(TOOLS).forEach(([cat, list]) => list.forEach((name) => {
    const big = name.endsWith("*");
    const el = document.createElement("span");
    el.className = `pill pill--${cat}${big ? " pill--big" : ""}`;
    el.textContent = big ? name.slice(0, -1) : name;
    el.dataset.cat = cat;
    el.style.visibility = "hidden";
    pit.appendChild(el);
    pills.push({ el, cat });
  }));
  // shuffle so categories mix when they fall
  pills.sort(() => Math.random() - 0.5);

  if (!M) {
    // no physics: lay the pills out as a static cloud
    pit.style.display = "flex";
    pit.style.flexWrap = "wrap";
    pit.style.alignContent = "center";
    pit.style.gap = "10px";
    pit.style.padding = "60px 20px 20px";
    pills.forEach(({ el }) => { el.style.position = "static"; el.style.visibility = "visible"; });
    return { light() {} };
  }

  const engine = M.Engine.create({ gravity: { y: 1.1 } });
  const world = engine.world;
  let W = pit.clientWidth, H = pit.clientHeight;
  let walls = [];
  function buildWalls() {
    walls.length && M.Composite.remove(world, walls);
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
    pills.forEach((p, i) => {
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
    // let the page scroll over the pit
    mouse.element.removeEventListener("wheel", mouse.mousewheel);
    mouse.element.removeEventListener("mousewheel", mouse.mousewheel);
    mouse.element.removeEventListener("DOMMouseScroll", mouse.mousewheel);
    const mc = M.MouseConstraint.create(engine, { mouse, constraint: { stiffness: 0.18, damping: 0.1 } });
    M.Composite.add(world, mc);
    // release a drag even when the pointer leaves the pit
    window.addEventListener("mouseup", (e) => mouse.mouseup(e));
  } else {
    pit.addEventListener("pointerdown", (e) => {
      const el = e.target.closest(".pill");
      const p = el && pills.find((q) => q.el === el);
      if (p && p.body) M.Body.setVelocity(p.body, { x: (Math.random() - 0.5) * 10, y: -14 });
    });
  }

  let running = false;
  gsap.ticker.add((time, delta) => {
    if (!running) return;
    M.Engine.update(engine, Math.min(delta, 32));
    for (const p of pills) {
      if (!p.body) continue;
      const { x, y } = p.body.position;
      p.el.style.transform = `translate(${x - p.w / 2}px, ${y - p.h / 2}px) rotate(${p.body.angle}rad)`;
    }
  });

  ScrollTrigger.create({
    trigger: pit, start: "top 85%", end: "bottom top",
    onToggle: (self) => { running = self.isActive; if (self.isActive) drop(); }
  });

  window.addEventListener("resize", () => { buildWalls(); });

  function kick(filter) {
    pills.forEach((p) => {
      if (!p.body || (filter && p.cat !== filter)) return;
      M.Body.setVelocity(p.body, { x: (Math.random() - 0.5) * 12, y: -10 - Math.random() * 10 });
      M.Body.setAngularVelocity(p.body, (Math.random() - 0.5) * 0.3);
    });
  }
  $("[data-pit-reset]").addEventListener("click", () => kick());

  return {
    light(cat) {
      pit.classList.toggle("is-filtered", !!cat);
      pills.forEach((p) => p.el.classList.toggle("is-lit", p.cat === cat));
      if (cat) kick(cat);
    }
  };
}

let pit;
const startPit = () => {
  pit = initPit();
  $$("[data-legend]").forEach((c) => {
    const on = () => pit.light(c.dataset.legend);
    const off = () => pit.light(null);
    c.addEventListener("pointerenter", on);
    c.addEventListener("focus", on);
    c.addEventListener("click", on);
    c.addEventListener("pointerleave", off);
    c.addEventListener("blur", off);
  });
};
// matter.min.js is deferred; module scripts also run after parsing, so it is normally ready.
if (window.Matter) startPit(); else window.addEventListener("load", startPit, { once: true });

/* --------------------------------------------------------------------------
   05 Origin story
   -------------------------------------------------------------------------- */
revealTitle(".lore__title .split", ".lore");
gsap.to(".timeline__line i", { scaleY: 1, ease: "none", scrollTrigger: { trigger: ".timeline", start: "top 70%", end: "bottom 60%", scrub: true } });
$$(".lvl").forEach((l) => gsap.from(l, { x: 80, opacity: 0, duration: 1.1, ease: "expo.out", scrollTrigger: { trigger: l, start: "top 85%" } }));
gsap.from(".lore__portrait", { clipPath: "inset(100% 0 0 0)", duration: 1.4, ease: "expo.inOut", scrollTrigger: { trigger: ".lore__portrait", start: "top 85%" } });

if (finePointer) {
  $$(".tilt").forEach((el) => {
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      gsap.to(el, { rotateY: px * 16, rotateX: -py * 16, transformPerspective: 800, duration: 0.6, ease: "power3" });
    });
    el.addEventListener("pointerleave", () => gsap.to(el, { rotateY: 0, rotateX: 0, duration: 0.8, ease: "elastic.out(1, 0.5)" }));
  });
}

/* --------------------------------------------------------------------------
   06 Contact
   -------------------------------------------------------------------------- */
revealTitle(".contact__title .split", ".contact");
gsap.from(".reach > *", { y: 50, opacity: 0, duration: 1.1, stagger: 0.1, ease: "expo.out", scrollTrigger: { trigger: ".reach", start: "top 88%" } });
gsap.from(".foot__col li", { y: 30, opacity: 0, duration: 0.9, stagger: 0.05, ease: "expo.out", scrollTrigger: { trigger: ".foot", start: "top 90%" } });
gsap.from(".foot__giant", { yPercent: 60, ease: "none", scrollTrigger: { trigger: ".foot", start: "top bottom", end: "bottom bottom", scrub: true } });

// footer rows: handles scramble on hover
$$(".foot__col a").forEach((a) => {
  const sm = a.querySelector("[data-scramble]");
  if (!sm) return;
  const txt = sm.textContent;
  a.addEventListener("pointerenter", () => gsap.to(sm, { duration: 0.6, scrambleText: { text: txt, chars: "01/_-<>*", speed: 0.8 } }));
});

// dot field before the footer: a slow wave that parts around the cursor
(() => {
  const c = $("[data-dots]");
  const ctx = c.getContext("2d");
  let W = 0, H = 0, dpr = 1, on = false;
  const gap = 11, m = { x: -999, y: -999 };
  function size() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = c.clientWidth; H = c.clientHeight;
    c.width = W * dpr; c.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  size();
  addEventListener("resize", size);
  c.addEventListener("pointermove", (e) => { const r = c.getBoundingClientRect(); m.x = e.clientX - r.left; m.y = e.clientY - r.top; });
  c.addEventListener("pointerleave", () => { m.x = m.y = -999; });
  ScrollTrigger.create({ trigger: c, start: "top bottom", end: "bottom top", onToggle: (self) => { on = self.isActive; } });
  const ink = () => getComputedStyle(root).getPropertyValue("--ink").trim() || "#ececec";
  gsap.ticker.add((t) => {
    if (!on) return;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = ink();
    for (let x = gap / 2; x < W; x += gap) {
      for (let y = gap / 2; y < H; y += gap) {
        const wave = Math.sin(x * 0.012 + t * 0.9) * Math.cos(y * 0.03 - t * 0.6);
        const dx = x - m.x, dy = y - m.y, d = Math.hypot(dx, dy);
        const push = d < 90 ? (90 - d) / 90 : 0;
        const px = x + (dx / (d || 1)) * push * 14;
        const py = y + (dy / (d || 1)) * push * 14 + wave * 3;
        const r = 0.6 + (wave + 1) * 0.55 + push * 1.6;
        ctx.globalAlpha = 0.25 + (wave + 1) * 0.3 + push * 0.4;
        ctx.fillRect(px - r / 2, py - r / 2, r, r);
      }
    }
    ctx.globalAlpha = 1;
  });
})();

const toast = $(".toast");
function showToast(msg) {
  toast.textContent = msg;
  toast.classList.add("is-on");
  clearTimeout(showToast.t);
  showToast.t = setTimeout(() => toast.classList.remove("is-on"), 2400);
}
$("[data-copy]").addEventListener("click", async (e) => {
  const value = e.currentTarget.dataset.copy;
  try {
    await navigator.clipboard.writeText(value);
    $("[data-copy-hint]").textContent = "copied ✓";
    showToast("Email copied. Talk soon ✦");
    bit.say("copied! inbox incoming 📬", 3000);
  } catch {
    window.location.href = `mailto:${value}`;
  }
});

/* --------------------------------------------------------------------------
   Go
   -------------------------------------------------------------------------- */
const fontsReady = document.fonts ? document.fonts.ready : Promise.resolve();
Promise.race([fontsReady, new Promise((r) => setTimeout(r, 2500))]).then(() => {
  ScrollTrigger.refresh();
  runLoader();
});
window.addEventListener("load", () => ScrollTrigger.refresh());
