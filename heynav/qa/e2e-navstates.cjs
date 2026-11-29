// Navigation states with a GPS the test controls: permission denied, route preview, driving,
// off route → new route, the routing service failing, GPS lost while moving (not while stopped),
// no internet, cancel; GPS stops in the background outside navigation. Local server only (BASE).
const { chromium, devices } = require('playwright');
const B = process.env.BASE || 'http://127.0.0.1:8795';
const checks = [];
const ok = (n, c, x = '') => { checks.push(!!c); console.log((c ? '  ✅ ' : '  ❌ ') + n + (x ? ' — ' + x : '')); };
const ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const FAKE_GPS = () => {
  const w = new Map(); let n = 0;
  window.__gps = { watches: w, cleared: 0, fix(lon, lat, speed, heading) { for (const [, x] of w) x.ok({ coords: { longitude: lon, latitude: lat, accuracy: 6, speed, heading }, timestamp: Date.now() }); }, deny() { for (const [, x] of w) x.err && x.err({ code: 1, message: 'denied' }); } };
  Object.defineProperty(navigator, 'geolocation', { value: { watchPosition(ok, err) { n++; w.set(n, { ok, err }); return n; }, clearWatch(id) { if (w.delete(id)) window.__gps.cleared++; }, getCurrentPosition(ok) { ok({ coords: { longitude: 34.7818, latitude: 32.0853, accuracy: 6 }, timestamp: Date.now() }); } } });
};

(async () => {
  const br = await chromium.launch({ args: ARGS });
  // --- permission denied: clear explanation, the app still works (search by hand)
  {
    const c = await br.newContext({ ...devices['iPhone 13'], locale: 'he-IL' });
    await c.addInitScript(FAKE_GPS);
    const p = await c.newPage(); await p.goto(B + '/'); await p.waitForTimeout(1500);
    await p.evaluate(() => window.__gps.deny()); await p.waitForTimeout(400);
    ok('GPS denied: explains how to allow it', await p.isVisible('#gpssheet') && (await p.textContent('#gpstx')).length > 10, await p.textContent('#gpstx'));
    ok('GPS denied: the status line says so', /מיקום/.test(await p.textContent('#gps')), await p.textContent('#gps'));
    await c.close();
  }
  const c = await br.newContext({ ...devices['iPhone 13'], locale: 'he-IL' });
  await c.addInitScript(FAKE_GPS);
  await c.addInitScript(() => { localStorage.setItem('hn_muted', 'true'); });
  let failRoutes = false; const routeCalls = [];
  await c.route('**/api/route?*', async (route) => { routeCalls.push(route.request().url()); if (failRoutes) return route.fulfill({ status: 503, json: { ok: false, error: 'upstream' } }); return route.continue(); });
  const p = await c.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(B + '/'); await p.waitForTimeout(1200);
  await p.evaluate(() => window.__gps.fix(34.7818, 32.0853, 0, null)); await p.waitForTimeout(1200);
  ok('browse: located', /GPS/.test(await p.textContent('#gps')));
  await p.evaluate(() => window.__hn.choose({ name: 'עזריאלי', detail: 'תל אביב', lon: 34.7925, lat: 32.0745 }));
  await p.waitForTimeout(3500);
  ok('route preview with time, distance and ETA', (await p.evaluate(() => window.__hn.state().mode)) === 'preview' && /דק/.test(await p.textContent('#psum')));
  await p.click('#go'); await p.waitForTimeout(800);
  ok('navigation active: next turn shown', (await p.evaluate(() => window.__hn.state().mode)) === 'nav' && (await p.textContent('#bt')).length > 0);
  // drive a little along the route
  const line = await p.evaluate(() => window.__hn.geom());
  ok('route line on the map', !!line && line.length > 5);
  for (let i = 1; i <= 4; i++) { const q = line[Math.min(i, line.length - 1)]; await p.evaluate(([x, y]) => window.__gps.fix(x, y, 10, null), q); await p.waitForTimeout(700); }
  ok('driving: progress updates the remaining distance', /ק["״]מ|מ['׳]/.test(await p.textContent('#etaD')), await p.textContent('#etaD'));
  ok('no status warning while all is well', await p.isHidden('#navstat'));
  // GPS lost while moving: after 15 s the driver is told, and it clears when fixes return
  await p.waitForTimeout(17500);
  ok('GPS lost while moving: driver is told', await p.isVisible('#navstat') && /GPS/.test(await p.textContent('#navstat')), await p.textContent('#navstat'));
  const q = line[Math.min(5, line.length - 1)]; await p.evaluate(([x, y]) => window.__gps.fix(x, y, 0, null), q); await p.waitForTimeout(3500);
  ok('fix back: the warning clears', await p.isHidden('#navstat'));
  await p.waitForTimeout(17000);
  ok('standing still without fixes (red light): no false GPS warning', await p.isHidden('#navstat'));
  // no internet
  await c.setOffline(true); await p.evaluate(() => window.dispatchEvent(new Event('offline'))); await p.waitForTimeout(3500);
  ok('offline: driver told guidance continues on the loaded route', /אינטרנט/.test(await p.textContent('#navstat') || ''), await p.textContent('#navstat'));
  await c.setOffline(false); await p.evaluate(() => window.dispatchEvent(new Event('online'))); await p.waitForTimeout(3500);
  ok('back online: warning clears', await p.isHidden('#navstat'));
  // off route while the routing service fails: tries again and says so after two failures
  failRoutes = true; const before = routeCalls.length;
  for (let i = 0; i < 4; i++) { await p.evaluate((k) => window.__gps.fix(34.80 + k * 0.0004, 32.09, 10, 90), i); await p.waitForTimeout(600); }
  await p.waitForTimeout(18000);
  for (let i = 4; i < 7; i++) { await p.evaluate((k) => window.__gps.fix(34.80 + k * 0.0004, 32.09, 10, 90), i); await p.waitForTimeout(600); }
  await p.waitForTimeout(3500);
  ok('off route: a new route is asked for', routeCalls.length > before, `${routeCalls.length - before} request(s)`);
  ok('new route failing twice: driver told it keeps trying', /מנסה שוב/.test(await p.textContent('#navstat') || ''), await p.textContent('#navstat'));
  failRoutes = false;
  for (let i = 7; i < 10; i++) { await p.evaluate((k) => window.__gps.fix(34.80 + k * 0.0004, 32.09, 10, 90), i); await p.waitForTimeout(600); }
  await p.waitForTimeout(10000);
  await p.evaluate(() => window.__gps.fix(34.8040, 32.0900, 10, 90)); await p.waitForTimeout(3500);
  ok('service back: new route taken, warning clears', await p.isHidden('#navstat'), await p.textContent('#navstat'));
  // cancel
  await p.click('#end'); await p.waitForTimeout(800);
  ok('cancel: back to browsing, route removed', (await p.evaluate(() => window.__hn.state().mode)) === 'browse' && await p.isHidden('#navbar'));
  // background outside navigation: GPS stops, starts again on return
  const watching = () => p.evaluate(() => window.__gps.watches.size);
  await p.evaluate(() => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); document.dispatchEvent(new Event('visibilitychange')); });
  const hidden = await watching();
  await p.evaluate(() => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' }); document.dispatchEvent(new Event('visibilitychange')); });
  ok('in the background (not navigating) GPS stops; back in front it starts again', hidden === 0 && (await watching()) === 1, `hidden ${hidden}, visible ${await watching()}`);
  ok('no page errors', !errs.length, errs.join(' | '));
  await br.close();
  const bad = checks.filter((x) => !x).length;
  console.log(bad ? `\n${bad} FAILED` : '\nALL OK');
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
