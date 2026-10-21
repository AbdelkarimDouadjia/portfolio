const assert = require("node:assert/strict");
const fs = require("node:fs");
const { chromium } = require("playwright");
const base = process.env.SITE_URL || "http://127.0.0.1:3000/dist/index.html";
fs.mkdirSync("verification/skills-showcase", { recursive: true });
(async () => {
  const browser = await chromium.launch();
  try {
    for (const width of (process.argv.length > 2 ? process.argv.slice(2).map(Number) : [1440, 768, 390, 320])) {
      const page = await browser.newPage({ viewport: { width, height: 1000 }, reducedMotion: width === 320 ? "reduce" : "no-preference" });
      const errors = [];
      page.on("pageerror", e => errors.push(e.message));
      page.on("response", r => { if (r.url().startsWith(new URL(base).origin) && r.status() >= 400) errors.push(r.status() + " " + r.url()); });
      await page.goto(base, { waitUntil: "domcontentloaded" });
      await page.waitForFunction(() => getComputedStyle(document.querySelector("#loader")).visibility === "hidden");
      async function place(selector) {
        await page.locator(selector).evaluate(el => {
          let y = 0; for (let n = el; n; n = n.offsetParent) y += n.offsetTop;
          scrollTo({ top: y - 90, behavior: "instant" });
        });
        await page.waitForFunction(() => {
          const t = getComputedStyle(document.querySelector("#t")).transform;
          return t === "none" || Math.abs(new DOMMatrix(t).m42 + scrollY) < 2;
        });
        await page.waitForTimeout(450);
      }
      await page.locator('#header a[data-letters="skills"]').click();
      assert.equal(await page.evaluate(() => location.hash), "#working-set");
      await place("#working-set");
      const section = page.locator(".skills-showcase");
      await page.screenshot({ path: `verification/skills-showcase/cards-${width}.png` });
      const height = await section.evaluate(el => el.offsetHeight);
      assert.equal(await section.locator(".skill-visual").count(), 3);
      assert.ok(await section.locator(".skill-visual").evaluateAll(items => items.every(el => el.scrollWidth <= el.clientWidth)));
      for (const index of [1, 2, 1, 0]) {
        await section.locator(index > Number((await section.locator("[data-skill-position]").textContent()).split("/")[0]) - 1 ? "[data-skill-next]" : "[data-skill-prev]").click();
        await page.waitForTimeout(500);
        assert.equal(await section.locator(`[data-skill="${index}"]`).getAttribute("aria-pressed"), "true");
        assert.equal(await section.locator('[aria-pressed="true"]').count(), 1);
        assert.ok(Math.abs(await section.evaluate(el => el.offsetHeight) - height) < 2, "Selection shifts the section height");
      }
      await section.locator('[data-skill="0"]').focus();
      await page.keyboard.press("End");
      assert.equal(await section.locator('[data-skill="2"]').getAttribute("aria-pressed"), "true");
      await page.keyboard.press("Home");
      assert.equal(await section.locator('[data-skill="0"]').getAttribute("aria-pressed"), "true");
      await place(".skill-orbit");
      const ring = section.locator("[data-skills-orbit] canvas");
      const shot = await ring.screenshot();
      const pixels = await page.evaluate(async data => {
        const image = new Image(); image.src = data; await image.decode();
        const canvas = document.createElement("canvas"); canvas.width = image.width; canvas.height = image.height;
        const ctx = canvas.getContext("2d"); ctx.drawImage(image, 0, 0);
        const rgba = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
        let lit = 0; for (let i = 0; i < rgba.length; i += 4) if (rgba[i + 3] > 30 && rgba[i] + rgba[i + 1] + rgba[i + 2] > 150) lit++;
        return lit;
      }, "data:image/png;base64," + shot.toString("base64"));
      assert.ok(pixels > 800, "Blank Three.js infographic");
      if (width !== 320) { await page.waitForTimeout(600); assert.ok(!shot.equals(await ring.screenshot()), "Ring markers must animate"); }
      await page.screenshot({ path: `verification/skills-showcase/orbit-${width}.png` });
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      assert.deepEqual(errors, []);
      console.log(`PASS ${width}px: navigation, carousel, keyboard, stable layout, rendered infographic and no runtime errors`);
      await page.close();
    }
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
