// Page weight and load time, on a throttled connection (about 4G: 9 Mbps down, 40 ms RTT).
// Serve the site first (python3 -m http.server 5178 --directory site), then: node measure.js
// Prints the median of three cold loads per viewport: load event, LCP, KB from the site by
// the load event, and KB after scrolling the whole page.
const { chromium } = require('@playwright/test');
const VIEWS = [{ name: 'desktop', width: 1440, height: 900 }, { name: 'phone', width: 375, height: 812 }];
(async () => {
  const browser = await chromium.launch();
  const out = {};
  for (const v of VIEWS) {
    const runs = [];
    for (let k = 0; k < 3; k++) {
      const ctx = await browser.newContext({ viewport: { width: v.width, height: v.height } });
      const page = await ctx.newPage();
      const cdp = await ctx.newCDPSession(page);
      await cdp.send('Network.enable');
      await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
      await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 40, downloadThroughput: 9e6 / 8, uploadThroughput: 1.5e6 / 8 });
      let bytes = 0, local = 0; const byType = {};
      cdp.on('Network.loadingFinished', e => { bytes += e.encodedDataLength; });
      page.on('response', async r => { if (r.url().startsWith('http://localhost')) { const t = r.url().split('?')[0].split('.').pop(); const len = +(r.headers()['content-length'] || 0); local += len; byType[t] = (byType[t] || 0) + len; } });
      const t0 = Date.now();
      await page.goto('http://localhost:5178/', { waitUntil: 'load', timeout: 120000 });
      const loadMs = Date.now() - t0;
      const lcp = await page.evaluate(() => new Promise(r => { new PerformanceObserver(l => { const e = l.getEntries(); r(Math.round(e[e.length - 1].startTime)); }).observe({ type: 'largest-contentful-paint', buffered: true }); setTimeout(() => r(null), 3000); }));
      const atLoad = bytes, localAtLoad = local;
      await page.evaluate(async () => { for (let y = 0; y < document.documentElement.scrollHeight; y += 600) { scrollTo(0, y); await new Promise(r => setTimeout(r, 150)); } });
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(1500);
      runs.push({ loadMs, lcp, atLoadKB: Math.round(atLoad / 1024), afterScrollKB: Math.round(bytes / 1024), localAtLoadKB: Math.round(localAtLoad / 1024), localTotalKB: Math.round(local / 1024), byTypeKB: Object.fromEntries(Object.entries(byType).map(([k, v]) => [k, Math.round(v / 1024)])) });
      await ctx.close();
    }
    const med = key => runs.map(r => r[key]).sort((a, b) => a - b)[1];
    out[v.name] = { loadMs: med('loadMs'), lcpMs: med('lcp'), siteKBatLoad: med('localAtLoadKB'), siteKBtotal: med('localTotalKB'), byTypeKB: runs[1].byTypeKB };
  }
  console.log(JSON.stringify(out, null, 1));
  await browser.close();
})();
