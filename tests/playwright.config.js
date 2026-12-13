// Playwright setup for the Connyre Studio site. Run from tests/: npx playwright test
const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  testDir: '.',
  timeout: 120_000,
  expect: { timeout: 30_000 },
  fullyParallel: true,
  // The python server is single-process; more workers than this can starve it.
  workers: 3,
  reporter: [['list']],
  // Every spec compares against the one baseline taken before any change to site/.
  snapshotPathTemplate: '{testDir}/__screenshots__/{arg}{ext}',
  use: {
    baseURL: 'http://localhost:5178',
    reducedMotion: 'reduce',
    trace: 'off',
  },
  webServer: {
    command: 'python3 -m http.server 5178 --directory site',
    cwd: '..',
    url: 'http://localhost:5178',
    reuseExistingServer: true,
    stdout: 'ignore',
    stderr: 'ignore',
  },
});
