const assert = require("node:assert/strict");
const fs = require("node:fs");
const { chromium } = require("playwright");
const base = process.env.SITE_URL || "http://127.0.0.1:3000/dist/index.html";
const widths = process.argv.length > 2 ? process.argv.slice(2).map(Number) : [1440, 768, 390, 320];
fs.mkdirSync("verification/interactive-lab", { recursive: true });
(async () => {
  const browser = await chromium.launch();
  try {
    for (const width of widths) {
      const page = await browser.newPage({ viewport: { width, height: 1000 }, reducedMotion: width === 320 ? "reduce" : "no-preference" });
      const errors = [];
      page.on("pageerror", error => errors.push(error.message));
      page.on("response", response => { if (response.url().startsWith(new URL(base).origin) && response.status() >= 400) errors.push(response.status() + " " + response.url()); });
      await page.goto(base, { waitUntil: "domcontentloaded" });
      await page.waitForFunction(() => getComputedStyle(document.querySelector("#loader")).visibility === "hidden");
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(1000);
      async function settle() {
        await page.waitForFunction(() => {
          const value = getComputedStyle(document.querySelector("#t")).transform;
          return value === "none" || Math.abs(new DOMMatrix(value).m42 + scrollY) < 2;
        });
        await page.waitForTimeout(250);
      }
      async function place(selector) {
        await page.locator(selector).first().evaluate(el => {
          let y = 0; for (let n = el; n; n = n.offsetParent) y += n.offsetTop;
          scrollTo({ top: y - 90, behavior: "instant" });
        });
        await settle();
      }
      const nav = page.locator("#header nav a");
      assert.deepEqual(await nav.allTextContents(), ["Work", "About", "Lab", "Contact"]);
      const navFits = await page.locator("#header").evaluate(header => {
        const logo = header.querySelector(".site-logo").getBoundingClientRect();
        const items = [...header.querySelectorAll("nav a")].map(el => el.getBoundingClientRect());
        return logo.right + 5 < items[0].left && items.every((box, i) => box.right <= innerWidth && (!i || items[i - 1].right < box.left));
      });
      assert.ok(navFits, `Navigation overlaps at ${width}px`);
      await page.screenshot({ path: `verification/interactive-lab/hero-${width}.png` });
      for (const label of (width === 1440 ? ["Work", "About", "Contact", "Lab"] : ["About", "Lab"])) {
        const link = nav.filter({ hasText: new RegExp(`^${label}$`) });
        await link.click(); await settle();
        assert.equal(await page.evaluate(() => location.hash), await link.getAttribute("href"));
      }
      assert.equal(await page.locator(".skill-orbit, .process-study").count(), 0);
      assert.equal(await page.locator(".side-project").count(), 3);
      assert.ok(await page.locator(".spotlight-story__card img").evaluateAll(items => items.every(img => img.src.includes("/evidence/"))));
      await place("#working-notes");
      await page.screenshot({ path: `verification/interactive-lab/repositories-${width}.png` });
      if (width === 1440) {
        await page.evaluate(() => { location.hash = "#skills"; });
        await settle();
        const preview = page.locator(".spotlight-story__spot").first();
        await preview.focus();
        await preview.locator("img").evaluate(image => image.decode());
        assert.ok(await preview.locator("img").evaluate(image => image.naturalWidth > 0));
        await page.screenshot({ path: "verification/interactive-lab/real-evidence-preview.png" });
      }
      await place("#working-set");
      await page.screenshot({ path: `verification/interactive-lab/cards-${width}.png` });
      await page.locator('.lab-card [data-asl-sample="b"]').click();
      assert.ok((await page.locator('.lab-card [data-asl-preview]').getAttribute("src")).endsWith("asl-b.jpg"));
      const popup = page.locator(".lab-dialog");
      for (const kind of ["vision", "retrieval", "interface"]) {
        const opener = page.locator(`[data-lab-open="${kind}"]`);
        await opener.click();
        assert.equal(await popup.evaluate(el => el.open), true);
        assert.equal(await popup.locator(`[data-lab-panel="${kind}"]`).isVisible(), true);
        if (kind === "retrieval") {
          await popup.locator("input").fill("heart");
          assert.ok((await popup.locator("[data-project-results]").textContent()).includes("Heart Disease"));
          await popup.locator("input").fill("no-such-repository-123");
          assert.equal(await popup.locator("[data-project-results] a").count(), 0);
          assert.ok((await popup.textContent()).includes("No matches"));
        }
        if (kind === "interface") {
          await popup.locator('[data-theme-choice="light"]').click();
          await popup.locator("[data-save-theme]").click();
          assert.equal(await page.evaluate(() => localStorage.getItem("adcker-lab-appearance")), "light");
          assert.equal(await popup.locator("[data-preview-theme]").getAttribute("data-preview-theme"), "light");
          await page.screenshot({ path: `verification/interactive-lab/popup-${width}.png` });
        }
        await page.keyboard.press("Escape");
        await popup.waitFor({ state: "hidden" });
        assert.equal(await popup.evaluate(el => el.open), false);
        assert.ok(await opener.evaluate(el => document.activeElement === el), "Popup must return keyboard focus");
      }
      await place(".lab-wave");
      const canvas = page.locator("[data-signal-wave]");
      const shot = await canvas.screenshot();
      const pixels = await page.evaluate(async data => {
        const image = new Image(); image.src = data; await image.decode();
        const out = document.createElement("canvas"); out.width = image.width; out.height = image.height;
        const ctx = out.getContext("2d"); ctx.drawImage(image, 0, 0);
        const rgba = ctx.getImageData(0, 0, out.width, out.height).data;
        let count = 0; for (let i = 0; i < rgba.length; i += 4) if (rgba[i + 3] > 20 && rgba[i + 1] > rgba[i] + 10) count++;
        return count;
      }, "data:image/png;base64," + shot.toString("base64"));
      assert.ok(pixels > 100, "Wave is blank");
      if (width !== 320) { await page.waitForTimeout(650); assert.ok(!shot.equals(await canvas.screenshot()), "Wave must animate"); }
      await page.screenshot({ path: `verification/interactive-lab/wave-${width}.png` });
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      assert.deepEqual(errors, []);
      console.log(`PASS ${width}px: navigation, samples, project search, popup focus, saved appearance, animated wave, no overflow`);
      await page.close();
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
