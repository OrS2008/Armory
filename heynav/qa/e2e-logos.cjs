// Chain logos: badges on the map (Leumi, AM:PM, Aroma…), on the place card and in lists.
const { chromium } = require('playwright');
const B = process.env.BASE || 'http://127.0.0.1:8795';
const OUT = process.env.OUT || __dirname;
const checks = [];
const ok = (name, cond, extra = '') => { checks.push(!!cond); console.log((cond ? '  ✅ ' : '  ❌ ') + name + (extra ? ' — ' + extra : '')); };
(async () => {
  const br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const c = await br.newContext({ viewport: { width: 1280, height: 860 }, deviceScaleFactor: 2, geolocation: { latitude: 32.0786, longitude: 34.7740, accuracy: 8 }, permissions: ['geolocation'] });
  await c.addInitScript(() => { try { localStorage.setItem('hn_muted', 'true'); localStorage.setItem('hn_theme', '"light"'); } catch (e) {} });
  const p = await c.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(B + '/');
  await p.waitForFunction(() => document.querySelector('#gps')?.textContent?.includes('GPS'), null, { timeout: 20000 });
  await p.evaluate(() => window.__hnmap.jumpTo({ center: [34.7795, 32.0800], zoom: 17, pitch: 0, bearing: 0 }));
  await p.waitForTimeout(6000);
  const logos = await p.evaluate(() => window.__hn.logos());
  ok('chain logos drawn on the map', logos.length > 0, logos.join(', '));
  await p.screenshot({ path: `${OUT}/logos-map.png` });
  // a chain's card shows its logo
  await p.evaluate(() => window.__hn.openPlace({ cat: 'cafe', name: 'ארומה', cls: 'cafe', lon: 34.7795, lat: 32.08 }));
  await p.waitForSelector('#plhero .logo img', { timeout: 10000 }).catch(() => {});
  ok('place card shows the chain logo', await p.locator('#plhero .logo img').count() === 1);
  await p.screenshot({ path: `${OUT}/logos-card.png` });
  // a place that is not a chain keeps its category glyph
  await p.click('#placesheet .x');
  await p.evaluate(() => window.__hn.openPlace({ cat: 'cafe', name: 'בית קפה שכונתי', cls: 'cafe', lon: 34.7795, lat: 32.08 }));
  await p.waitForTimeout(1500);
  ok('other places keep their category icon', await p.locator('#plhero .logo').count() === 0 && await p.locator('#plhero svg').count() === 1);
  ok('no page errors', !errs.length, errs.join(' | '));
  await br.close();
  console.log(checks.every(Boolean) ? 'ALL OK' : 'SOME FAILED');
  process.exit(checks.every(Boolean) ? 0 : 1);
})();
