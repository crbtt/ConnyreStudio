// Head metadata, icons, and the one site address.
const { test, expect } = require('@playwright/test');
const fs = require('fs'), path = require('path');
const SITE = path.join(__dirname, '..', 'site');
const html = fs.readFileSync(path.join(SITE, 'index.html'), 'utf8');
const origin = new URL(html.match(/<link rel="canonical" href="([^"]+)"/)[1]).origin;

test('the site address is the same everywhere', () => {
  const files = ['index.html', 'robots.txt', 'sitemap.xml'].filter(f => fs.existsSync(path.join(SITE, f)));
  for (const f of files) {
    const text = fs.readFileSync(path.join(SITE, f), 'utf8').replace(/<!--[\s\S]*?-->/g, '');
    // every absolute URL that isn't a third party's
    const urls = [...text.matchAll(/https?:\/\/[^\s"'<>)]+/g)].map(m => m[0])
      .filter(u => !/fonts\.(googleapis|gstatic)\.com|sitemaps\.org|w3\.org|myshopify\.com/.test(u));
    for (const u of urls) expect(new URL(u).origin, `${f}: ${u}`).toBe(origin);
  }
});

test('head tags, icons and the share image', async ({ page, request }) => {
  await page.goto('/');
  const meta = async sel => page.locator(sel).getAttribute('content');
  expect(await meta('meta[property="og:title"]')).toBe(await page.title());
  expect(await meta('meta[property="og:description"]')).toBe(await meta('meta[name="description"]'));
  expect(await meta('meta[property="og:url"]')).toBe(`${origin}/`);
  for (const sel of ['meta[property="og:image"]', 'meta[name="twitter:image"]']) {
    const img = new URL(await meta(sel));
    expect(img.origin).toBe(origin);
    expect((await request.get(img.pathname)).ok(), img.pathname).toBe(true);
  }
  for (const href of await page.locator('link[rel~="icon"], link[rel="apple-touch-icon"]').evaluateAll(ls => ls.map(l => l.getAttribute('href')))) {
    const r = await request.get(href);
    expect(r.ok(), href).toBe(true);
  }
});

test('the toolbar colour follows the light setting', async ({ page }) => {
  await page.goto('/');
  const theme = () => page.locator('meta[name="theme-color"]').getAttribute('content');
  await page.locator('[data-set-hour="noon"]').click();
  await expect.poll(theme).toBe('#7FB4CC');
  await page.locator('[data-set-hour="dusk"]').click();
  await expect.poll(theme).toBe('#4E5F93');
});
