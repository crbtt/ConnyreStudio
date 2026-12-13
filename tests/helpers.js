// Shared by the specs: the six captures, and a watch on errors.
//
// Under reduced motion the site still has a few small idle twitches on a timer (the
// snake's tongue, the coyote's tail and hat, candle flicker at Cocktail hour). To make
// captures repeatable the tests run the page on Playwright's paused fake clock and a
// seeded Math.random, and advance time by fixed amounts. Nothing in site/ changes.
const { expect } = require('@playwright/test');

const SIZES = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'laptop', width: 1024, height: 768 },
  { name: 'phone', width: 375, height: 812 },
];
const HOURS = ['noon', 'dusk'];
const T0 = new Date('2026-12-13T12:00:00Z');

// Collects console errors, page errors, failed requests and HTTP errors. `allow`
// lists URL fragments that a test fails on purpose (the mocked Storefront endpoint).
function watchErrors(page, allow = []) {
  const errors = [];
  const allowed = s => allow.some(a => s.includes(a));
  page.on('console', m => { if (m.type() === 'error' && !allowed(m.location().url || '') && !allowed(m.text())) errors.push(`console: ${m.text()}`); });
  page.on('pageerror', e => errors.push(`pageerror: ${e.message}`));
  page.on('requestfailed', r => { if (!allowed(r.url())) errors.push(`requestfailed: ${r.url()} ${r.failure() && r.failure().errorText}`); });
  page.on('response', r => { if (r.status() >= 400 && !allowed(r.url())) errors.push(`HTTP ${r.status()}: ${r.url()}`); });
  return errors;
}

// Opens the page at a light setting on a paused clock; `settle` then lets it load.
async function open(page, hour, path = '/') {
  await page.addInitScript(h => {
    try { localStorage.setItem('connyre-hour', h); } catch {}
    let s = 0x2f6b1d; // mulberry32
    Math.random = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }, hour);
  await page.clock.install({ time: T0 });
  await page.clock.pauseAt(T0);
  await page.goto(path, { waitUntil: 'load' });
}

async function load(page, hour, path) {
  await open(page, hour, path);
  await settle(page);
}

// Waits (polling from Node, since the page's own timers are paused) until every image
// the page asked for has loaded. Lazy images out of view (cards behind "See more",
// tray thumbnails scrolled off to the side) are never requested; network idle covers
// the lazy ones that were.
async function allImagesIn(page) {
  for (let i = 0; i < 300; i++) {
    const done = await page.evaluate(() => [...document.images].every(i => i.complete || i.loading === 'lazy'));
    if (done) return;
    await page.waitForTimeout(100);
  }
}

const idle = page => page.waitForLoadState('networkidle', { timeout: 20_000 }).catch(() => {});

// Scrolls through the whole page so anything lazy-loaded is in, then back to the top,
// advancing the fake clock by the same amounts every time.
async function settle(page) {
  await page.clock.runFor(1500);
  await idle(page);
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  const step = Math.max(200, Math.round(page.viewportSize().height * 0.8));
  for (let y = 0; y < height + step; y += step) {
    await page.evaluate(y => scrollTo(0, y), y);
    await page.waitForTimeout(40);
  }
  await idle(page);
  await allImagesIn(page);
  await page.evaluate(() => scrollTo(0, 0));
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(200);
  await page.clock.runFor(1500);
  await idle(page);
  await allImagesIn(page);
  await page.clock.runFor(3000);
}

async function shoot(page, name) {
  await expect(page).toHaveScreenshot(`${name}.png`, { fullPage: true, timeout: 60_000 });
}

module.exports = { SIZES, HOURS, watchErrors, open, load, settle, shoot };
