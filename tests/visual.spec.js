// The record of the approved front end. The snapshots in __screenshots__ were taken
// once, before any other change to site/, and are never updated.
const { test, expect } = require('@playwright/test');
const { SIZES, HOURS, watchErrors, load, shoot } = require('./helpers');

for (const size of SIZES) for (const hour of HOURS) {
  test(`baseline ${size.name} ${hour}`, async ({ page }) => {
    await page.setViewportSize({ width: size.width, height: size.height });
    const errors = watchErrors(page);
    await load(page, hour);
    await shoot(page, `${size.name}-${hour}`);
    expect(errors).toEqual([]);
  });
}
