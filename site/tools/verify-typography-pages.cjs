const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..');
const base = process.env.VERIFY_URL || 'http://127.0.0.1:3000/dist/';
const output = path.join(root, 'doc/verify/typography-pages');
fs.mkdirSync(output, { recursive: true });

async function main() {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => {
      if (response.url().startsWith(base) && response.status() >= 400) errors.push(`${response.status()} ${response.url()}`);
    });
    const standalone = ['about.html', 'skills.html', 'contact.html'];
    for (const file of standalone) {
      for (const width of [1440, 768, 390, 320]) {
        await page.setViewportSize({ width, height: 900 });
        const response = await page.goto(new URL(file, base).href);
        assert.equal(response.status(), 200, file);
        await page.evaluate(() => document.fonts.ready);
        await page.waitForTimeout(1100);
        assert.equal(await page.locator('h1').count(), 1);
        assert.equal(await page.locator('[aria-current="page"]').count(), 1);
        const dimensions = await page.evaluate(() => ({ width: innerWidth, document: document.documentElement.scrollWidth }));
        assert(dimensions.document <= dimensions.width, `${file} overflow at ${width}: ${JSON.stringify(dimensions)}`);
        const nav = await page.locator('.project-main-navigation a').evaluateAll(links => links.map(link => {
          const rect = link.getBoundingClientRect();
          return { left: rect.left, right: rect.right, top: rect.top, text: link.textContent };
        }));
        assert(nav.every(link => link.left >= 0 && link.right <= width), `${file} navigation outside viewport at ${width}`);
        assert(nav.every(link => Math.abs(link.top - nav[0].top) < 2), `${file} navigation wrapped at ${width}`);
        await page.screenshot({ path: path.join(output, `${file.replace('.html', '')}-${width}.png`), fullPage: true });
      }
    }

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(new URL('skills.html', base).href);
    await page.locator('.type-reel').waitFor();
    await page.waitForFunction(() => document.querySelector('[data-type-panel]').classList.contains('is-type-visible'));
    const first = await page.locator('.type-reel').evaluate(element => getComputedStyle(element).transform);
    await page.waitForTimeout(250);
    const second = await page.locator('.type-reel').evaluate(element => getComputedStyle(element).transform);
    assert.notEqual(first, second, 'Lettering must animate');
    const context = page.locator('.type-panel--context');
    await context.scrollIntoViewIfNeeded();
    const rect = await context.boundingBox();
    await page.mouse.move(rect.x + rect.width * .8, rect.y + rect.height * .3);
    assert.notEqual(await context.evaluate(element => element.style.getPropertyValue('--type-x')), '', 'Pointer typography responds');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    assert.equal(await page.locator('.type-reel').evaluate(element => getComputedStyle(element).animationName), 'none');
    await page.emulateMedia({ reducedMotion: 'no-preference' });

    await page.goto(new URL('index.html', base).href);
    await page.waitForFunction(() => getComputedStyle(document.querySelector('#loader')).visibility === 'hidden', null, { timeout: 60000 });
    await page.evaluate(() => document.fonts.ready);
    assert.equal(await page.locator('.interactive-lab, .side-projects, .skills-showcase, .skills-orbit').count(), 0, 'Rejected sections must stay removed');
    assert.equal(await page.locator('.typographic-practice .type-panel').count(), 3);
    const baseline = execFileSync('git', ['show', '8292412:site/index.html'], { cwd: path.join(root, '.deploy/portfolio'), encoding: 'utf8' });
    // Animated scripts change live styles; compare the saved release source.
    const source = await (await page.request.get(new URL('index.html', base).href)).text();
    const sourceRestored = await page.evaluate(({ source, baseline }) => {
      const current = new DOMParser().parseFromString(source, 'text/html');
      const previous = new DOMParser().parseFromString(baseline, 'text/html');
      return ['.process-study', '.spotlight-story', '.personal-intro'].map(selector => ({ selector, matches: current.querySelector(selector).outerHTML === previous.querySelector(selector).outerHTML }));
    }, { source, baseline });
    assert(sourceRestored.every(item => item.matches), `Original home sections changed: ${JSON.stringify(sourceRestored)}`);
    await page.screenshot({ path: path.join(output, 'home-1440.png') });
    await page.evaluate(() => {
      let y = 0;
      for (let node = document.querySelector('#working-set'); node; node = node.offsetParent) y += node.offsetTop;
      scrollTo({ top: y - 100, behavior: 'instant' });
    });
    await page.waitForFunction(() => {
      const transform = getComputedStyle(document.querySelector('#t')).transform;
      return transform === 'none' || Math.abs(new DOMMatrix(transform).m42 + scrollY) < 2;
    }, null, { timeout: 30000 });
    await page.screenshot({ path: path.join(output, 'home-typography-1440.png') });
    assert(await page.locator('#working-set').evaluate(element => {
      const rect = element.getBoundingClientRect();
      return rect.top >= 0 && rect.bottom <= innerHeight;
    }), 'Home typography must be fully framed on desktop');
    await page.locator('.type-panel--learn').hover();
    assert.equal(await page.locator('.type-panel--learn').evaluate(element => getComputedStyle(element).color), 'rgb(255, 255, 255)', 'Hover must retain readable white lettering');
    for (const width of [390, 320]) {
      await page.setViewportSize({ width, height: 844 });
      await page.waitForTimeout(800);
      await page.evaluate(() => {
        let y = 0;
        for (let node = document.querySelector('#working-set'); node; node = node.offsetParent) y += node.offsetTop;
        scrollTo({ top: y - 72, behavior: 'instant' });
      });
      await page.waitForFunction(() => {
        const transform = getComputedStyle(document.querySelector('#t')).transform;
        return transform === 'none' || Math.abs(new DOMMatrix(transform).m42 + scrollY) < 2;
      }, null, { timeout: 30000 });
      assert(await page.locator('#header nav a').evaluateAll(links => links.every(link => {
        const rect = link.getBoundingClientRect();
        return rect.width > 0 && rect.left >= 0 && rect.right <= innerWidth;
      })), `Home navigation must remain visible at ${width}`);
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `Home must fit at ${width}`);
      await page.screenshot({ path: path.join(output, `home-typography-${width}.png`) });
      await page.locator('.type-panel-grid').evaluate(element => { element.scrollLeft = element.scrollWidth; });
      await page.waitForTimeout(450);
      assert(await page.locator('.type-panel--build').evaluate(element => {
        const rect = element.getBoundingClientRect();
        return rect.left >= 0 && rect.right <= innerWidth;
      }), 'Last type panel must be reachable on mobile');
    }
    await page.setViewportSize({ width: 1440, height: 900 });
    const targets = ['projects.html', 'about.html', 'skills.html', 'contact.html'];
    for (let i = 0; i < targets.length; i++) {
      if (i) await page.goto(new URL('index.html', base).href);
      await page.waitForFunction(() => getComputedStyle(document.querySelector('#loader')).visibility === 'hidden', null, { timeout: 60000 });
      await page.locator('#header nav a').nth(i).click();
      await page.waitForURL(url => url.pathname.endsWith(targets[i]));
      assert.equal(new URL(page.url()).hash, '', 'Navigation must open a separate page, not a home anchor');
    }
    assert.equal(await page.locator('.editorial-email').getAttribute('href'), 'mailto:abdelkarim.douadjia@gmail.com');
    assert.deepEqual(errors, [], 'No browser or local asset errors');
    console.log(JSON.stringify({ status: 'passed', standalonePages: standalone, viewports: [1440, 768, 390, 320], restored: sourceRestored, animation: 'running; pointer response; reduced-motion fallback', navigation: 'four distinct document paths', screenshots: output }, null, 2));
  } finally {
    await browser.close();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
