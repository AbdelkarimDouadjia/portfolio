const assert = require("node:assert/strict");
const fs = require("node:fs");
const { chromium } = require("playwright");
const base = process.env.SITE_URL || "http://127.0.0.1:3000/dist/index.html";
fs.mkdirSync("verification/working-method", { recursive: true });

(async () => {
  const browser = await chromium.launch();
  try {
    for (const width of [1440, 768, 390, 320]) {
      const page = await browser.newPage({ viewport: { width, height: 1000 }, reducedMotion: width === 320 ? "reduce" : "no-preference" });
      const errors = [];
      page.on("pageerror", error => errors.push(error.message));
      page.on("response", response => {
        if (response.url().startsWith(new URL(base).origin) && response.status() >= 400) errors.push(response.status() + " " + response.url());
      });
      await page.goto(base, { waitUntil: "domcontentloaded" });
      await page.waitForFunction(() => getComputedStyle(document.querySelector("#loader")).visibility === "hidden");
      async function place(selector) {
        await page.locator(selector).evaluate(el => {
          let y = 0;
          for (let node = el; node; node = node.offsetParent) y += node.offsetTop;
          scrollTo({ top: y - 90, behavior: "instant" });
        });
        await page.waitForFunction(() => {
          const transform = getComputedStyle(document.querySelector("#t")).transform;
          return transform === "none" || Math.abs(new DOMMatrix(transform).m42 + scrollY) < 2;
        });
        await page.waitForTimeout(500);
      }
      const section = page.locator("#working-set");
      await place("#working-set");
      await page.screenshot({ path: `verification/working-method/section-${width}.png` });
      const height = await section.evaluate(el => el.offsetHeight);
      assert.equal(await section.evaluate(el => getComputedStyle(el).backgroundColor), "rgba(0, 0, 0, 0)");
      assert.ok(await section.locator("h2").evaluate(el => el.scrollWidth <= el.clientWidth));
      for (const index of [1, 2, 3, 0]) {
        const button = section.locator(`[data-tool-mode="${index}"]`);
        if (width === 1440) await button.hover();
        else if (width === 768) await button.focus();
        else await button.click();
        assert.equal(await button.getAttribute("aria-pressed"), "true");
        assert.equal(await section.locator('[aria-pressed="true"]').count(), 1);
        assert.equal(await section.locator("[data-system-volume]").getAttribute("data-mode"), String(index));
        assert.ok(await section.locator("[data-tool-summary]").textContent());
        assert.ok(await section.locator("[data-tool-stack]").textContent());
        assert.ok(Math.abs(await section.evaluate(el => el.offsetHeight) - height) < 2, "Mode selection moves the layout");
      }
      await place("#working-method-output");
      await page.waitForTimeout(700);
      const canvas = section.locator("[data-system-volume] canvas");
      const first = await canvas.screenshot();
      const litPixels = await page.evaluate(async url => {
        const image = new Image(); image.src = url; await image.decode();
        const output = document.createElement("canvas"); output.width = image.width; output.height = image.height;
        const context = output.getContext("2d"); context.drawImage(image, 0, 0);
        const data = context.getImageData(0, 0, output.width, output.height).data;
        let count = 0;
        for (let i = 0; i < data.length; i += 4) if (data[i] > 70 && data[i + 3] > 15) count++;
        return count;
      }, "data:image/png;base64," + first.toString("base64"));
      assert.ok(litPixels > 300, `Blank diagram at ${width}px: ${litPixels}`);
      if (width !== 320) {
        await page.waitForTimeout(600);
        assert.ok(!first.equals(await canvas.screenshot()), "Diagram must animate");
      }
      await page.screenshot({ path: `verification/working-method/diagram-${width}.png` });
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      assert.deepEqual(errors, []);
      console.log(`PASS ${width}px: selection, stable layout, transparent background, rendered diagram, no runtime errors`);
      await page.close();
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
