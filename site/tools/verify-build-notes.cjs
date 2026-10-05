const assert = require('node:assert/strict');
const fs = require('node:fs');
const { chromium } = require('playwright');
const base = process.env.SITE_URL || 'http://127.0.0.1:3000/dist/index.html';
(async () => {
  if (process.env.BASELINE_HTML) {
    const original = fs.readFileSync(process.env.BASELINE_HTML, 'utf8').replace(/\r/g, '');
    const updated = fs.readFileSync('index.html', 'utf8').replace(/\r/g, '');
    const withoutAddition = updated.replace(/                    <section class="build-notes"[\s\S]*?<\/section>\n/, '');
    assert.equal(withoutAddition, original, 'Existing homepage must be unchanged');
  }
  const browser = await chromium.launch();
  try {
    for (const width of [1366, 390, 320]) {
      const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: width === 320 ? 'reduce' : 'no-preference' });
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      await page.goto(base);
      await page.waitForFunction(() => getComputedStyle(document.querySelector('#loader')).visibility === 'hidden');
      const section = page.locator('#behind-the-build');
      async function position() {
        await section.evaluate(el => {
          let y = 0; for (let n = el; n; n = n.offsetParent) y += n.offsetTop;
          scrollTo({ top: y - 110, behavior: 'instant' });
        });
        await page.waitForFunction(() => {
          const transform = getComputedStyle(document.querySelector('#t')).transform;
          return transform === 'none' || Math.abs(new DOMMatrix(transform).m42 + scrollY) < 2;
        });
        await page.waitForTimeout(300);
      }
      await position();
      assert.ok(await section.locator('h2').isVisible());
      assert.equal(await section.locator('.build-notes__header').evaluate(el => getComputedStyle(el).position), 'static');
      assert.equal(await section.locator('details[open]').count(), 1);
      await page.screenshot({ path: `verification/build-notes-${width}.png` });
      for (let i = 0; i < 3; i++) {
        const summary = section.locator('summary').nth(i);
        if (i) {
          await summary.focus();
          await page.keyboard.press('Enter');
          await page.waitForTimeout(200);
        }
        assert.equal(await section.locator('details[open]').count(), 1);
        assert.equal(await section.locator('details').nth(i).getAttribute('open'), '');
        const img = section.locator('details').nth(i).locator('figure img');
        await img.scrollIntoViewIfNeeded();
        await expectImage(img);
        const href = await section.locator('details').nth(i).locator('a').getAttribute('href');
        assert.ok((await page.request.get(new URL(href, base).href)).ok());
      }
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      assert.deepEqual(errors, []);
      console.log(`PASS ${width}px: images, exclusive disclosure, keyboard, detail links, no overflow or runtime errors`);
      await page.close();
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
async function expectImage(image) {
  await image.evaluate(el => el.decode());
  assert.ok(await image.evaluate(el => el.naturalWidth > 0));
}
