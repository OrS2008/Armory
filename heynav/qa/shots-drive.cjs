// Screenshots of the driving screen with everything that shows up only when it matters:
// lane guidance, a jam ahead (and inside it), the voice menu. Lanes and a jam are injected the way
// TomTom returns them, since the local server has no key. Pictures only, for a design review.
const { chromium, devices } = require('playwright');
const B = process.env.BASE || 'http://127.0.0.1:8795';
const OUT = process.env.OUT || __dirname;
const side = (k) => (k.includes('left') || k === 'uturn' ? 'left' : k.includes('right') ? 'right' : 'straight');
(async () => {
  const br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const theme = process.env.HN_THEME || 'light';
  const c = await br.newContext({ ...devices['iPhone 13'], locale: 'he-IL', geolocation: { latitude: 32.0853, longitude: 34.7818, accuracy: 8 }, permissions: ['geolocation'] });
  await c.addInitScript((t) => { try { localStorage.setItem('hn_muted', 'true'); localStorage.setItem('hn_theme', JSON.stringify(t)); } catch (e) {} }, theme);
  await c.route('**/api/route?*', async (route) => {
    const res = await route.fetch(); const d = await res.json();
    for (const r of d.routes || []) {
      const g = r.geometry, n = g.length;
      r.jams = [{ a: g[Math.floor(n * 0.2)], b: g[Math.floor(n * 0.45)], delay: 540, mag: 3, kmh: 8, cat: 'jam' }];
      const st = r.steps.find((s) => s.type === 'turn' && s.speak && s.start > 150);
      if (st) st.lanes = side(st.icon) === 'left'
        ? [{ d: ['left'], ok: true }, { d: ['left', 'straight'], ok: true }, { d: ['straight'], ok: false }, { d: ['straight', 'right'], ok: false }]
        : [{ d: ['left'], ok: false }, { d: ['straight'], ok: false }, { d: ['straight', 'right'], ok: true }, { d: ['right'], ok: true }];
    }
    if (d.route) d.route = d.routes[d.best ?? 0];
    await route.fulfill({ response: res, json: d });
  });
  const p = await c.newPage();
  await p.goto(B + '/');
  await p.waitForFunction(() => document.querySelector('#gps')?.textContent?.includes('GPS'), null, { timeout: 30000 });
  await p.evaluate(() => window.__hn.choose({ name: 'קניון עזריאלי', detail: 'תל אביב', lon: 34.7925, lat: 32.0745 }));
  await p.waitForFunction(() => !document.querySelector('#go').disabled, null, { timeout: 40000 });
  await p.waitForTimeout(2000);
  await p.evaluate(() => window.__hn.sim());
  await p.waitForFunction(() => !document.querySelector('#blanes').hidden, null, { timeout: 60000 }).catch(() => {});
  await p.waitForTimeout(1500);
  await p.screenshot({ path: `${OUT}/v-1-lanes.png` });
  await p.click('#mute'); await p.waitForTimeout(300);
  await p.screenshot({ path: `${OUT}/v-2-voice.png` });
  await p.click('#mute');
  await p.waitForFunction(() => !document.querySelector('#bjam').hidden, null, { timeout: 90000 }).catch(() => {});
  await p.waitForTimeout(1000);
  await p.screenshot({ path: `${OUT}/v-3-jam.png` });
  await p.waitForFunction(() => document.querySelector('#bjam.in'), null, { timeout: 200000 }).catch(() => {});
  await p.waitForTimeout(800);
  await p.screenshot({ path: `${OUT}/v-4-injam.png` });
  await br.close();
})();
