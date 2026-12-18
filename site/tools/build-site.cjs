const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

const root = path.resolve(__dirname, "..");
const output = path.join(root, "dist");
const files = [
  "index.html", "projects.html", "project-detail.html", "about.html", "skills.html", "contact.html", "asset-manifest.json",
  "sw.js", "CNAME", "assets",
  "node_modules/three/build/three.module.min.js", "node_modules/three/LICENSE",
  "node_modules/gsap/index.js", "node_modules/gsap/gsap-core.js", "node_modules/gsap/CSSPlugin.js",
  "node_modules/gsap/package.json", "node_modules/gsap/ScrollTrigger.js", "node_modules/gsap/Observer.js",
  "node_modules/gsap/SplitText.js", "node_modules/gsap/ScrambleTextPlugin.js", "node_modules/gsap/utils/strings.js",
  "node_modules/matter-js/build/matter.min.js", "node_modules/matter-js/LICENSE", "node_modules/@studio-freight/lenis/dist/lenis.mjs",
  "node_modules/@studio-freight/lenis/package.json"
];

for (const file of files) {
  if (!fs.existsSync(path.join(root, file))) throw new Error(`Missing release input: ${file}`);
}
if (fs.existsSync(output) && fs.lstatSync(output).isSymbolicLink()) {
  throw new Error("Refusing to replace a linked dist directory");
}
fs.rmSync(output, { recursive: true, force: true });
fs.mkdirSync(output, { recursive: true });
for (const file of files) {
  const destination = path.join(output, file);
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.cpSync(path.join(root, file), destination, { recursive: true });
}

// Pages must serve the local ES modules, including the node_modules path.
fs.writeFileSync(path.join(output, ".nojekyll"), "");
const release = crypto.createHash("sha256");
for (const file of fs.readdirSync(output, { recursive: true }).sort()) {
  const fullPath = path.join(output, file);
  if (!fs.statSync(fullPath).isFile()) continue;
  release.update(file.replaceAll(path.sep, "/"));
  release.update(fs.readFileSync(fullPath));
}
const id = release.digest("hex").slice(0, 16);
fs.writeFileSync(path.join(output, "release.json"), JSON.stringify({ id, commit: process.env.GITHUB_SHA || null }) + "\n");
console.log(`Built portfolio release ${id} in ${output}`);
