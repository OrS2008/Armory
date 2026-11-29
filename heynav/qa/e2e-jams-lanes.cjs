// Jams painted on the route with their delay, the jam alert while driving, and the new lane guidance.
// The local server has no TomTom key, so the route answer is given lanes and a jam the way TomTom
// returns them (as it does live abroad, e.g. a 9-minute jam in Paris).
const { chromium, devices } = require('playwright');
const B = process.env.BASE || 'http://127.0.0.1:8795';
const OUT = process.env.OUT || __dirname;
const checks = [];
const ok = (name, cond, extra = '') => { checks.push(!!cond); console.log((cond ? '  ✅ ' : '  ❌ ') + name + (extra ? ' — ' + extra : '')); };
const side = (k) => (k.includes('left') || k === 'uturn' ? 'left' : k.includes('right') ? 'right' : 'straight');

(async () => {
  const br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const theme of ['light', 'dark']) {
    const c = await br.newContext({ ...devices['Pixel 7'], locale: 'he-IL', geolocation: { latitude: 32.0853, longitude: 34.7818, accuracy: 8 }, permissions: ['geolocation'] });
    await c.addInitScript((t) => { try { localStorage.setItem('hn_muted', 'true'); localStorage.setItem('hn_theme', JSON.stringify(t)); } catch (e) {} }, theme);
    await c.route('**/api/route?*', async (route) => {
      const res = await route.fetch();
      const d = await res.json();
      for (const r of d.routes || []) {
        const g = r.geometry, n = g.length;
        r.jams = [{ a: g[Math.floor(n * 0.2)], b: g[Math.floor(n * 0.45)], delay: 540, mag: 3, kmh: 8, cat: 'jam' }];
        const st = r.steps.find((s) => s.type === 'turn' && s.speak && s.start > 150);
        if (st) {
          const w = side(st.icon);
          st.lanes = w === 'left'
            ? [{ d: ['left'], ok: true }, { d: ['left', 'straight'], ok: true }, { d: ['straight'], ok: false }, { d: ['straight', 'right'], ok: false }]
            : [{ d: ['left'], ok: false }, { d: ['straight'], ok: false }, { d: ['straight', 'right'], ok: true }, { d: ['right'], ok: true }];
        }
      }
      if (d.route) d.route = d.routes[d.best ?? 0];
      await route.fulfill({ response: res, json: d });
    });
    const p = await c.newPage();
    const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(B + '/');
    await p.waitForFunction(() => document.querySelector('#gps')?.textContent?.includes('GPS'), null, { timeout: 30000 });
    console.log('== ' + theme);
    await p.evaluate(() => window.__hn.choose({ name: 'קניון עזריאלי', detail: 'תל אביב', lon: 34.7925, lat: 32.0745 }));
    await p.waitForFunction(() => !document.querySelector('#go').disabled, null, { timeout: 40000 });
    await p.waitForTimeout(2500);
    const jams = await p.evaluate(() => window.__hn.jams());
    const kinds = await p.evaluate(() => window.__hnmap.querySourceFeatures('jams').map((f) => f.geometry.type));
    ok('jam painted red on the route (no text on the map)', jams.length === 1 && jams[0].delay === 540 && kinds.length > 0 && kinds.every((k) => k === 'LineString'), JSON.stringify(kinds));
    ok('preview says how much the jams cost', /9 דק׳/.test(await p.textContent('#pextra')), (await p.textContent('#pextra')).slice(0, 80));
    await p.screenshot({ path: `${OUT}/jam-preview-${theme}.png` });
    await p.evaluate(() => { const t = document.querySelector('#ptools'); if (t && t.hidden) document.querySelector('#pmore').click(); }); await p.click('#psteps');
    await p.waitForTimeout(400);
    ok('turn list shows the lanes', (await p.locator('#steplist .lanes').count()) > 0);
    await p.screenshot({ path: `${OUT}/lanes-list-${theme}.png` });
    await p.evaluate(() => window.__hnBack());
    await p.evaluate(() => window.__hn.sim());
    await p.waitForFunction(() => !document.querySelector('#blanes').hidden, null, { timeout: 60000 }).catch(() => {});
    const lanes = await p.evaluate(() => ({ n: document.querySelectorAll('#blanes .ln').length, on: document.querySelectorAll('#blanes .ln.on').length, head: document.querySelector('#blanes .lnh')?.textContent }));
    ok('lanes on the driving screen: the strip, the lanes to take lit, distance', lanes.n === 4 && lanes.on === 2 && /בעוד/.test(lanes.head || ''), JSON.stringify(lanes));
    await p.screenshot({ path: `${OUT}/lanes-drive-${theme}.png` });
    await p.waitForFunction(() => !document.querySelector('#bjam').hidden, null, { timeout: 90000 }).catch(() => {});
    ok('jam status bar ahead: distance, delay, length, progress', await p.locator('#bjam').isVisible() && /פקק בעוד/.test(await p.textContent('#bjam')) && /9 דק׳ עיכוב/.test(await p.textContent('#bjam')), await p.textContent('#bjam').catch(() => ''));
    await p.screenshot({ path: `${OUT}/jam-drive-${theme}.png` });
    await p.waitForFunction(() => document.querySelector('#bjam.in'), null, { timeout: 200000 }).catch(() => {});
    ok('inside the jam: how much is left', await p.locator('#bjam.in').isVisible(), await p.textContent('#bjam').catch(() => ''));
    await p.screenshot({ path: `${OUT}/jam-inside-${theme}.png` });
    await p.click('#morebtn'); await p.click('#overview'); await p.waitForTimeout(2500);
    await p.screenshot({ path: `${OUT}/jam-overview-${theme}.png` });
    ok('no page errors', !errs.length, errs.join(' | '));
    await c.close();
  }
  await br.close();
  console.log(checks.every(Boolean) ? 'ALL OK' : 'SOME FAILED');
  process.exit(checks.every(Boolean) ? 0 : 1);
})();
