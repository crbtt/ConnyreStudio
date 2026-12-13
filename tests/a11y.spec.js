// Accessibility: axe-core at both light settings, on desktop and phone, with the page,
// a work's panel and the wall tool in use. Runs on the real clock (axe needs timers).
// Fails on any violation except the known ones below, which need a visible change and
// are written up as proposals instead (see the launch report).
const { test, expect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];
// Proposal 1: on phones, "Wake the room" (white on the plaster, text-shadow) is 4.23:1.
const KNOWN = [{ rule: 'color-contrast', target: 'button[data-wake="room"]', width: 375 }];

const VIEWS = [{ name: 'desktop', width: 1440, height: 900 }, { name: 'phone', width: 375, height: 812 }];

async function audit(page, where, include) {
  let b = new AxeBuilder({ page }).withTags(TAGS);
  if (include) b = b.include(include);
  const r = await b.analyze();
  const width = page.viewportSize().width;
  return r.violations.flatMap(v => v.nodes.map(n => ({ rule: v.id, target: n.target.join(' '), width, where, impact: v.impact })))
    .filter(f => !KNOWN.some(k => k.rule === f.rule && k.target === f.target && k.width === f.width));
}

for (const v of VIEWS) for (const hour of ['noon', 'dusk']) {
  test(`axe: ${v.name} ${hour}`, async ({ page }) => {
    await page.setViewportSize(v);
    await page.addInitScript(h => localStorage.setItem('connyre-hour', h), hour);
    await page.goto('/', { waitUntil: 'networkidle' });
    await page.waitForTimeout(1000);
    const found = await audit(page, 'page');
    await page.locator('#studies-sheets [data-work="r1c1"]').click();
    found.push(...await audit(page, 'panel', '#panel'));
    await page.locator('#panel-viz').click();
    await page.waitForTimeout(800);
    found.push(...await audit(page, 'wall tool', '#casita'));
    expect(found).toEqual([]);
  });
}

test('the page outline: one h1, then h2s', async ({ page }) => {
  await page.goto('/');
  const levels = await page.locator('main h1, main h2, main h3, footer h2').evaluateAll(hs => hs.map(h => +h.tagName[1]));
  expect(levels[0]).toBe(1);
  expect(levels.filter(l => l === 1)).toHaveLength(1);
  levels.forEach((l, i) => i && expect(l - levels[i - 1]).toBeLessThanOrEqual(1));
});
