// The fuel companies' price lists in the fuel sheet: the table (with source and date), and a
// station of a known brand without a driver report showing its company's list price, labelled.
// Local server only (BASE); stations are stubbed next to the route.
const { chromium, devices } = require('playwright');
const B = process.env.BASE || 'http://127.0.0.1:8795';
const OUT = process.env.OUT || __dirname;
const checks = [];
const ok = (n, c, x = '') => { checks.push(!!c); console.log((c ? '  ✅ ' : '  ❌ ') + n + (x ? ' — ' + x : '')); };
(async () => {
  const br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const c = await br.newContext({ ...devices['iPhone 13'], locale: 'he-IL', geolocation: { latitude: 32.0853, longitude: 34.7818, accuracy: 8 }, permissions: ['geolocation'] });
  await c.addInitScript(() => { localStorage.setItem('hn_muted', 'true'); localStorage.setItem('hn_theme', '"light"'); });
  await c.route('**/api/fuel?*', async (route) => {
    const line = new URL(route.request().url()).searchParams.get('line').split(';').map((x) => x.split(',').map(Number));
    const at = (i) => line[Math.min(i, line.length - 1)];
    await route.fulfill({ json: { ok: true, stations: [
      { id: 'n1', name: 'פז', brand: 'פז', lon: at(2)[0] + 0.0003, lat: at(2)[1] },
      { id: 'n2', name: 'דור אלון קריית שאול', brand: 'דור אלון', lon: at(4)[0], lat: at(4)[1] + 0.0003 },
      { id: 'n3', name: 'תחנת דלק השכונה', brand: '', lon: at(6)[0], lat: at(6)[1] + 0.0003 },
    ] } });
  });
  await c.route('**/api/prices?*', (r) => r.fulfill({ json: { ok: true, prices: [null, null, null], official: { from: '2026-11-05', self95: 7.85, full95: 8.11 } } }));
  const p = await c.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(B + '/'); await p.waitForTimeout(2200);
  await p.evaluate(() => window.__hn.choose({ name: 'עזריאלי', detail: 'תל אביב', lon: 34.7925, lat: 32.0745 }));
  await p.waitForTimeout(3500);
  await p.click('#pmore'); await p.click('#pfuel');
  await p.waitForSelector('#fuellist [role=listitem]', { timeout: 15000 }); await p.waitForTimeout(500);
  ok('company price lists shown in the fuel sheet', await p.isVisible('#fco'));
  await p.click('#fco summary'); await p.waitForTimeout(200);
  const tab = await p.textContent('#fcotab');
  ok('table: all four companies with their date', ['דלק · 05.11', 'פז · 05.11', 'דור אלון · 05.11', 'סונול · 05.11'].every((x) => tab.includes(x)), tab.slice(0, 120));
  ok('table: Dor Alon self-service 7.85 and Paz 98 10.17', tab.includes('7.85') && tab.includes('10.17'));
  ok('every company links to its own price page', await p.$$eval('#fcotab a', (a) => a.length === 4 && a.every((x) => x.href.startsWith('https://www.') && x.rel.includes('noopener'))));
  const rows = await p.$$eval('#fuellist [role=listitem] .prices', (e) => e.map((x) => x.textContent));
  ok('Paz station: "מחירון פז" with the list price, labelled full service', /מחירון פז₪8\.1195 מלא · 05\.11/.test(rows[0].replace(/\s/g, '')) || (rows[0].includes('מחירון פז') && rows[0].includes('8.11')), rows[0]);
  ok('Dor Alon station: self-service list price 7.85', rows[1].includes('מחירון דור אלון') && rows[1].includes('7.85'), rows[1]);
  ok('unknown brand: no company price, only the regulated maximum', !rows[2].includes('מחירון') && rows[2].includes('7.85'), rows[2]);
  await p.screenshot({ path: `${OUT}/fuelco.png` });
  ok('no page errors', !errs.length, errs.join(' | '));
  await br.close();
  const bad = checks.filter((x) => !x).length;
  console.log(bad ? `\n${bad} FAILED` : '\nALL OK');
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
