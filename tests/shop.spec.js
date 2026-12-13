// The Shopify wiring, against a mocked Storefront API. The real store is never
// contacted: js/shop.js is served with a test domain and token filled in, and every
// request to that domain is answered here.
const { test, expect } = require('@playwright/test');
const fs = require('fs'), path = require('path'), vm = require('vm');
const { PNG } = require('pngjs');
const { SIZES, HOURS, watchErrors, load, shoot } = require('./helpers');

const DOMAIN = 'connyre-test.myshopify.com';
const API = `https://${DOMAIN}/api/`;
const CHECKOUT = `https://${DOMAIN}/cart/c/test-cart?key=test`;
const SITE = path.join(__dirname, '..', 'site');

// Today's data, read from data.js itself, so the fixture can't drift from it.
const today = vm.runInNewContext(fs.readFileSync(path.join(SITE, 'js/data.js'), 'utf8') + ';({ WORKS, TITLES, SOLD })');
const variantOf = w => `gid://shopify/ProductVariant/${1000 + w.n}`;
function product(w, { sold = w.sold } = {}) {
  return {
    handle: `plate-${w.n}`, title: today.TITLES[w.id] || `Plate ${w.n}`, availableForSale: !sold,
    medium: { value: w.medium }, size: { value: String(w.size) }, year: { value: String(w.year) }, plate: { value: w.id },
    featuredImage: { url: `https://cdn.shopify.com/s/files/test/${w.id}.png`, altText: '' },
    variants: { nodes: [{ id: variantOf(w), availableForSale: !sold }] },
  };
}
// A catalogue that mirrors data.js: all 30 studies, the same ten sold.
function mirror({ soldToo = [], drop = [], extra = [] } = {}) {
  const studies = today.WORKS.filter(w => !drop.includes(w.id)).map(w => product(w, { sold: w.sold || soldToo.includes(w.id) }));
  return { data: {
    paintings: { products: { nodes: extra } },
    studies: { products: { nodes: studies } },
    fiber: { products: { nodes: [] } },
  } };
}

const json = body => ({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(body) });

// Serves shop.js configured for the test store, and answers the Storefront API.
// `catalogue` is the response body, or 'fail' to break the request.
async function mockShop(page, { catalogue = mirror(), cart } = {}) {
  const calls = { catalogue: 0, carts: [] };
  await page.route('**/js/shop.js', async route => {
    const res = await route.fetch();
    let body = await res.text();
    const configured = body.replace("const STORE_DOMAIN = '';", `const STORE_DOMAIN = '${DOMAIN}';`).replace("const PUBLIC_TOKEN = '';", "const PUBLIC_TOKEN = 'test-public-token';");
    if (configured === body || !configured.includes(DOMAIN) || !configured.includes('test-public-token')) throw new Error('shop.js placeholders not found');
    await route.fulfill({ response: res, body: configured });
  });
  await page.route(`${API}**`, async route => {
    const req = route.request();
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': 'POST' } });
    expect(req.headers()['x-shopify-storefront-access-token']).toBe('test-public-token');
    const { query, variables } = req.postDataJSON();
    if (/cartCreate/.test(query)) { calls.carts.push({ query, variables }); return route.fulfill(json(cart ? await cart(variables) : { data: { cartCreate: { cart: { checkoutUrl: CHECKOUT, totalQuantity: 1 }, userErrors: [], warnings: [] } } })); }
    calls.catalogue++;
    if (catalogue === 'fail') return route.abort('failed');
    return route.fulfill(json(catalogue));
  });
  await page.route('https://cdn.shopify.com/**', route => {
    const id = route.request().url().match(/(r\dc\d)\.png/);
    return route.fulfill({ status: 200, contentType: 'image/png', headers: { 'Access-Control-Allow-Origin': '*' }, body: fs.readFileSync(path.join(SITE, 'art', `${id ? id[1] : 'r1c1'}.png`)) });
  });
  return calls;
}

async function openWork(page, id) {
  await page.locator(`#studies-sheets [data-work="${id}"]`).click();
  await expect(page.locator('#panel')).toBeVisible();
}

test.describe('a catalogue that mirrors today’s data', () => {
  for (const size of SIZES) for (const hour of HOURS) {
    test(`matches the baseline: ${size.name} ${hour}`, async ({ page }) => {
      await page.setViewportSize(size);
      const errors = watchErrors(page);
      const calls = await mockShop(page);
      await load(page, hour);
      expect(calls.catalogue).toBe(1);
      await expect(page.locator('#studies-sheets .sold-tag')).toHaveCount(10);
      await shoot(page, `${size.name}-${hour}`);
      expect(errors).toEqual([]);
    });
  }
});

test('one more work sold: only its card changes', async ({ page }) => {
  await page.setViewportSize(SIZES[0]);
  const errors = watchErrors(page);
  await mockShop(page, { catalogue: mirror({ soldToo: ['r1c1'] }) });
  await load(page, 'noon');
  const card = page.locator('#studies-sheets [data-work="r1c1"]');
  await expect(card.locator('.sold-tag')).toHaveCount(1);
  await expect(card.locator('.avail')).toHaveCount(0);
  await expect(card).toHaveAttribute('aria-label', / Sold\./);
  await expect(page.locator('#studies-sheets .sold-tag')).toHaveCount(11);

  // the card plus its tag (which hangs over the card's edge) and the tag's shadow
  const [c, t] = [await card.boundingBox(), await card.locator('.sold-tag').boundingBox()];
  const m = 6, box = { x: Math.min(c.x, t.x) - m, y: Math.min(c.y, t.y) - m };
  box.width = Math.max(c.x + c.width, t.x + t.width) + m - box.x; box.height = Math.max(c.y + c.height, t.y + t.height) + m - box.y;
  const shot = PNG.sync.read(await page.screenshot({ fullPage: true, animations: 'disabled', caret: 'hide' }));
  const base = PNG.sync.read(fs.readFileSync(path.join(__dirname, '__screenshots__', 'desktop-noon.png')));
  expect([shot.width, shot.height]).toEqual([base.width, base.height]);
  let x0 = Infinity, y0 = Infinity, x1 = -1, y1 = -1;
  for (let y = 0; y < base.height; y++) for (let x = 0; x < base.width; x++) {
    const i = (y * base.width + x) * 4;
    if (Math.max(Math.abs(shot.data[i] - base.data[i]), Math.abs(shot.data[i + 1] - base.data[i + 1]), Math.abs(shot.data[i + 2] - base.data[i + 2])) > 24) {
      x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
    }
  }
  expect(x1, 'something changed').toBeGreaterThanOrEqual(0);
  // every changed pixel lies inside that card
  expect(x0).toBeGreaterThanOrEqual(Math.floor(box.x));
  expect(y0).toBeGreaterThanOrEqual(Math.floor(box.y));
  expect(x1).toBeLessThanOrEqual(Math.ceil(box.x + box.width));
  expect(y1).toBeLessThanOrEqual(Math.ceil(box.y + box.height));
  expect(errors).toEqual([]);
});

test.describe('a failing request', () => {
  for (const size of SIZES) for (const hour of HOURS) {
    test(`matches the baseline: ${size.name} ${hour}`, async ({ page }) => {
      await page.setViewportSize(size);
      const errors = watchErrors(page, [DOMAIN]);
      const calls = await mockShop(page, { catalogue: 'fail' });
      await load(page, hour);
      expect(calls.catalogue).toBe(1);
      await shoot(page, `${size.name}-${hour}`);
      // no product is known, so Buy now stays hidden, and never falls back to email
      await openWork(page, 'r1c1');
      await expect(page.locator('#panel-avail')).toBeVisible();
      await expect(page.locator('#panel-buy')).toBeHidden();
      expect(errors).toEqual([]);
    });
  }
});

test.describe('Buy now', () => {
  test('sends one cartCreate for quantity 1 and goes to checkout', async ({ page }) => {
    await page.setViewportSize(SIZES[0]);
    const errors = watchErrors(page);
    const calls = await mockShop(page);
    await page.route(CHECKOUT, route => route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>Checkout</title>' }));
    await load(page, 'noon');
    await openWork(page, 'r1c1');
    const buy = page.locator('#panel-buy');
    await expect(buy).toBeVisible();
    expect(errors).toEqual([]);
    await Promise.all([page.waitForURL(CHECKOUT), buy.dblclick()]);
    expect(calls.carts).toHaveLength(1);
    expect(calls.carts[0].query).toMatch(/quantity:\s*1\b/);
    expect(calls.carts[0].variables).toEqual({ id: variantOf(today.WORKS[0]) });
  });

  test('says it is busy while the cart is made', async ({ page }) => {
    await page.setViewportSize(SIZES[0]);
    let release;
    const held = new Promise(r => { release = r; });
    await mockShop(page, { cart: () => held });
    await load(page, 'noon');
    await openWork(page, 'r1c1');
    const buy = page.locator('#panel-buy');
    await buy.click();
    await expect(buy).toHaveAttribute('aria-busy', 'true');
    await expect(buy).toHaveAttribute('aria-disabled', 'true');
    release({ data: { cartCreate: { cart: null, userErrors: [{ code: 'INVALID', message: 'Something else went wrong.' }], warnings: [] } } });
    await expect(buy).not.toHaveAttribute('aria-busy', 'true');
    await expect(buy).toBeVisible(); // an unrelated error leaves it for sale
  });

  for (const [name, reply] of [
    ['userErrors', { data: { cartCreate: { cart: null, userErrors: [{ code: 'MERCHANDISE_OUT_OF_STOCK', message: 'The product is no longer available.' }], warnings: [] } } }],
    ['warnings and an empty cart', { data: { cartCreate: { cart: { checkoutUrl: CHECKOUT, totalQuantity: 0 }, userErrors: [], warnings: [{ code: 'MERCHANDISE_NOT_ENOUGH_STOCK', message: 'Not enough stock.' }] } } }],
  ]) {
    test(`"no longer available" (${name}) turns the work Sold`, async ({ page }) => {
      await page.setViewportSize(SIZES[0]);
      const errors = watchErrors(page);
      const calls = await mockShop(page, { cart: () => reply });
      await load(page, 'noon');
      await openWork(page, 'r1c1');
      await page.locator('#panel-buy').click();
      await expect(page.locator('#panel-sold-tag')).toBeVisible();
      await expect(page.locator('#panel-avail')).toBeHidden();
      await expect(page.locator('#panel-buy')).toBeHidden();
      await expect(page.locator('#studies-sheets [data-work="r1c1"] .sold-tag')).toHaveCount(1);
      expect(calls.carts).toHaveLength(1);
      expect(page.url()).not.toContain('/cart/');
      expect(errors).toEqual([]);
    });
  }
});

test.describe('more wiring', () => {
  test('with no store set up, Buy now is the prefilled email, as before', async ({ page }) => {
    await page.setViewportSize(SIZES[0]);
    let shopRequests = 0;
    page.on('request', r => { if (/graphql\.json/.test(r.url())) shopRequests++; });
    await load(page, 'noon');
    await openWork(page, 'r1c1');
    await expect(page.locator('#panel-buy')).toHaveAttribute('href', /^mailto:howdy@connyre\.studio\?subject=Buy/);
    expect(shopRequests).toBe(0);
  });

  test('a painting with no product shows Sold with no Buy now', async ({ page }) => {
    await page.setViewportSize(SIZES[0]);
    await mockShop(page, { catalogue: mirror({ drop: ['r1c2'] }) });
    await load(page, 'noon');
    await openWork(page, 'r1c2');
    await expect(page.locator('#panel-sold-tag')).toBeVisible();
    await expect(page.locator('#panel-buy')).toBeHidden();
  });

  test('a new piece with no plate joins its dropdown, with its title escaped', async ({ page }) => {
    await page.setViewportSize(SIZES[0]);
    const errors = watchErrors(page);
    const title = '<img src=x onerror=alert(1)> Rodeo & Co.';
    const extra = [{ handle: 'rodeo', title, availableForSale: true, medium: { value: 'Acrylic on panel' }, size: { value: '24' }, year: { value: '2027' }, plate: null,
      featuredImage: { url: 'https://cdn.shopify.com/s/files/test/new.png', altText: 'A rodeo' }, variants: { nodes: [{ id: 'gid://shopify/ProductVariant/9', availableForSale: true }] } }];
    await mockShop(page, { catalogue: mirror({ extra }) });
    page.on('dialog', d => { errors.push('dialog opened'); d.dismiss(); });
    await load(page, 'noon');
    await page.locator('#paintings summary').click();
    const card = page.locator('#paintings-sheets [data-work="shop-rodeo"]');
    await expect(card.locator('.sheet-cap span')).toHaveText(title);
    await card.click();
    await expect(page.locator('#panel-title')).toHaveText(title);
    await expect(page.locator('#panel-specs')).toHaveText('Acrylic on panel · 24″ × 24″ · 2027');
    await expect(page.locator('#panel-buy')).toBeVisible();
    await expect(page.locator('#viz-tray button[aria-label="Hang ' + title.replace(/"/g, '\\"') + '"]')).toHaveCount(1);
    expect(errors).toEqual([]);
  });
});
