// Image delivery: lossless WebP where it's safe, PNG for the art read pixel by pixel.
const { test, expect } = require('@playwright/test');
const fs = require('fs'), path = require('path');
const { PNG } = require('pngjs');
const { load } = require('./helpers');
const ART = path.join(__dirname, '..', 'site', 'art');

// A canvas that holds both see-through and solid pixels: something cut out of a painting.
const cutOut = page => page.evaluate(() => [...document.querySelectorAll('.cat-head, .hares canvas')].map(c => {
  const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
  let solid = 0, clear = 0;
  for (let i = 3; i < d.length; i += 4) d[i] > 200 ? solid++ : d[i] === 0 && clear++;
  return { cls: c.className, solid, clear };
}));

test('the cat and the hares still cut out of their PNGs', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const asked = [];
  page.on('request', r => asked.push(new URL(r.url()).pathname));
  await load(page, 'noon');
  const parts = await cutOut(page);
  expect(parts.length).toBe(4); // the cat's head, two hares, the pow
  for (const p of parts) { expect(p.solid, p.cls).toBeGreaterThan(200); expect(p.clear, p.cls).toBeGreaterThan(200); }
  expect(asked).toContain('/art/r1c3.png');
  expect(asked).toContain('/art/r2c2.png');
  for (const f of ['r1c3', 'r2c2']) expect(fs.existsSync(path.join(ART, `${f}.webp`)), `${f}.webp must not exist`).toBe(false);
});

test('the hares box when motion is allowed', async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: 'no-preference', viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  await page.goto('/');
  await page.locator('#about').scrollIntoViewIfNeeded();
  await expect.poll(() => page.locator('.hares canvas').count()).toBe(3);
  const pose = () => page.locator('.hares canvas').evaluateAll(cs => cs.map(c => getComputedStyle(c).transform).join('|'));
  const a = await pose();
  await expect.poll(pose, { timeout: 10_000 }).not.toBe(a);
  await ctx.close();
});

// The files are lossless: decoded with libwebp and libpng they're identical. In Chrome,
// solid pixels (all of every painting) come out identical; on the soft edges of the
// cut-outs and wordmarks, Chrome's WebP decoder rounds alpha premultiplication
// differently, so what shows can differ by up to 2/255 there. That's the bound here.
test('every .webp shows the same pixels as its PNG', async ({ page }) => {
  const webps = [];
  const walk = d => fs.readdirSync(d, { withFileTypes: true }).forEach(e => e.isDirectory() ? walk(path.join(d, e.name)) : e.name.endsWith('.webp') && webps.push(path.relative(path.join(ART, '..'), path.join(d, e.name))));
  walk(ART);
  expect(webps.length).toBeGreaterThan(40);
  await page.goto('/');
  const differing = await page.evaluate(async files => {
    const pixels = async src => {
      const i = new Image(); i.src = '/' + src; await i.decode();
      const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight;
      const g = c.getContext('2d', { colorSpace: 'srgb' }); g.drawImage(i, 0, 0);
      return g.getImageData(0, 0, c.width, c.height).data;
    };
    const bad = [];
    for (const w of files) {
      const [a, b] = await Promise.all([pixels(w), pixels(w.replace(/\.webp$/, '.png'))]);
      if (a.length !== b.length) { bad.push(`${w}: size`); continue; }
      let opaque = 0, edge = 0;
      for (let k = 0; k < a.length; k += 4) {
        const d = Math.max(Math.abs(a[k] - b[k]), Math.abs(a[k + 1] - b[k + 1]), Math.abs(a[k + 2] - b[k + 2]), Math.abs(a[k + 3] - b[k + 3]));
        // what shows is colour × alpha; at alpha 1 any colour is invisible
        const shown = Math.max(...[0, 1, 2].map(c => Math.abs(a[k + c] * a[k + 3] - b[k + c] * b[k + 3]) / 255), Math.abs(a[k + 3] - b[k + 3]));
        if (b[k + 3] === 255 || a[k + 3] !== b[k + 3]) opaque = Math.max(opaque, d); else edge = Math.max(edge, shown);
      }
      if (opaque || edge > 2) bad.push(`${w}: opaque ${opaque}, edge ${edge}`);
    }
    return bad;
  }, webps);
  expect(differing).toEqual([]);
});

test('WebP is used, and script-made images fall back to PNG if WebP fails', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await load(page, 'noon');
  const src = sel => page.locator(sel).first().evaluate(i => ({ src: i.currentSrc, ok: i.complete && i.naturalWidth > 0 }));
  expect((await src('.wm-day')).src).toMatch(/\.webp$/);
  expect((await src('.hang .layer')).src).toMatch(/\.webp$/);

  const page2 = await page.context().newPage();
  await page2.setViewportSize({ width: 1440, height: 900 });
  await page2.route('**/*.webp', r => r.fulfill({ status: 415, body: '' }));
  await page2.goto('/', { waitUntil: 'load' });
  await page2.locator('#long-room').scrollIntoViewIfNeeded();
  await expect.poll(() => page2.locator('.hang .layer').first().evaluate(i => i.complete && i.naturalWidth > 0 && i.currentSrc)).toMatch(/\.png$/);
  await expect.poll(() => page2.locator('.rig-clip img').first().evaluate(i => i.complete && i.naturalWidth > 0 && i.currentSrc)).toMatch(/\.png$/);
});
