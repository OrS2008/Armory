// Traffic lights: the route's lights counted in the preview and drawn while driving; the ETA clock.
// Overpass isn't reachable from the test machine, so /api/signals answers with lights placed on the
// route every ~400 m (plus one off the route, which must not count).
const { chromium, devices } = require('playwright');
const B = process.env.BASE || 'http://127.0.0.1:8795';
const OUT = process.env.OUT || __dirname;
const checks = [];
const ok = (n, c, x = '') => { checks.push(!!c); console.log((c ? '  ✅ ' : '  ❌ ') + n + (x ? ' — ' + x : '')); };
const T = 0.05, tileOf = (p) => Math.floor(p[0] / T) + ':' + Math.floor(p[1] / T);
(async () => {
  const br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const c = await br.newContext({ ...devices['iPhone 13'], locale: 'he-IL', timezoneId: 'UTC', geolocation: { latitude: 32.0853, longitude: 34.7818, accuracy: 8 }, permissions: ['geolocation'] });
  await c.addInitScript(() => { localStorage.setItem('hn_muted', 'true'); localStorage.setItem('hn_theme', '"light"'); });
  let lights = [], junction = null;
  await c.route('**/api/route?*', async (route) => {
    const res = await route.fetch(); const d = await res.json();
    const g = (d.routes || [])[d.best ?? 0]?.geometry || [];
    let acc = 0; lights = [];
    for (let i = 1; i < g.length; i++) { const dx = (g[i][0] - g[i - 1][0]) * 94000, dy = (g[i][1] - g[i - 1][1]) * 111000; acc += Math.hypot(dx, dy); if (acc > 400) { lights.push(g[i]); acc = 0; } }
    // a junction the way OSM maps it: our approach, the opposite approach just past it, and a crossing
    // street 30 m to the side; only one light may show for it
    if (g.length > 40) { const j = g[Math.floor(g.length / 2)]; lights.push([j[0] + 0.0002, j[1] + 0.00003], [j[0] + 0.00035, j[1] + 0.0003]); junction = j; }
    lights.push([34.7, 32.2]); // far away: not on the route
    await route.fulfill({ response: res, json: d });
  });
  await c.route('**/api/signals?*', async (route) => {
    const tiles = new URL(route.request().url()).searchParams.get('tiles').split(';');
    const out = {}; for (const t of tiles) out[t] = lights.length ? lights.filter((p) => tileOf(p) === t) : null; // before the route: unknown
    await route.fulfill({ json: { ok: true, tiles: out } });
  });
  const p = await c.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(B + '/');
  await p.waitForFunction(() => document.querySelector('#gps')?.textContent?.includes('GPS'), null, { timeout: 30000 });
  await p.evaluate(() => window.__hn.choose({ name: 'קניון עזריאלי', detail: 'תל אביב', lon: 34.7925, lat: 32.0745 }));
  await p.waitForFunction(() => !document.querySelector('#go').disabled, null, { timeout: 40000 });
  await p.waitForFunction(() => document.querySelector('#psig') && !document.querySelector('#psig').hidden, null, { timeout: 15000 }).catch(() => {});
  const n = lights.length - 1 - (junction ? 2 : 0); // the junction's extra lights don't count twice
  const txt = await p.textContent('#psig').catch(() => '');
  ok('preview counts the lights on the route (not the one off it)', new RegExp('כ-' + n + ' רמזורים').test(txt), txt + ' (expected ' + n + ')');
  // ETA in Israel time even though this browser runs on UTC
  const eta = await p.evaluate(() => { const v = [...document.querySelectorAll('#psum .stat')].map((s) => s.textContent); return v.join(' | '); });
  const il = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jerusalem', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date());
  const ilHour = il.slice(0, 2), utcHour = String(new Date().getUTCHours()).padStart(2, '0');
  const arr = (eta.match(/(\d\d):(\d\d)/) || [])[1];
  ok('arrival time is in Israel time, not the device zone (UTC here)', arr && (arr === ilHour || +arr === (+ilHour + 1) % 24) && (ilHour === utcHour || arr !== utcHour), 'stats: ' + eta + ' · Israel now ' + il);
  await p.screenshot({ path: `${OUT}/sig-preview.png` });
  await p.evaluate(() => window.__hn.sim());
  await p.waitForTimeout(6000);
  const drawn = await p.evaluate(() => window.__hnmap.queryRenderedFeatures({ layers: ['sig-route'] }).length);
  ok('lights on the route are drawn while driving', drawn > 0, drawn + ' on screen');
  const src = await p.evaluate(() => window.__hnmap.querySourceFeatures('signals').filter((f) => f.properties.r === 1).map((f) => f.geometry.coordinates));
  const near = junction ? src.filter((q) => Math.hypot((q[0] - junction[0]) * 94000, (q[1] - junction[1]) * 111000) < 60).length : 1;
  ok('one light per junction (ours), not the crossing street or the other side', near <= 1, near + ' shown at the junction');
  await p.screenshot({ path: `${OUT}/sig-drive.png` });
  ok('no page errors', !errs.length, errs.join(' | '));
  await br.close();
  console.log(checks.every(Boolean) ? 'ALL OK' : 'SOME FAILED'); process.exit(checks.every(Boolean) ? 0 : 1);
})();
