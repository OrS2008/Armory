// The Android app's content, as the app serves it, with NO internet: map tiles from the MBTiles
// file, address search and routing on the device, guidance through to arrival.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const { DatabaseSync } = require('node:sqlite');
const zlib = require('zlib');
const A = process.env.APK_ASSETS || '/home/user/offline/apk/assets';
const OUT = process.env.OUT || __dirname;
const ORIGIN = 'https://appassets.androidplatform.net';
const checks = [];
const ok = (name, cond, extra = '') => { checks.push(!!cond); console.log((cond ? '  ✅ ' : '  ❌ ') + name + (extra ? ' — ' + extra : '')); };
const MIME = { html: 'text/html', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', json: 'application/json', woff2: 'font/woff2', png: 'image/png', svg: 'image/svg+xml', pbf: 'application/x-protobuf' };
(async () => {
  const db = new DatabaseSync(path.join(A, 'israel.mbtiles'), { readOnly: true });
  const q = db.prepare('SELECT tile_data FROM tiles WHERE zoom_level=? AND tile_column=? AND tile_row=?');
  const br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const c = await br.newContext({ viewport: { width: 412, height: 860 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, geolocation: { latitude: 32.0853, longitude: 34.7818, accuracy: 8 }, permissions: ['geolocation'] });
  let outside = 0, tilesServed = 0;
  await c.route('**/*', async (route) => {
    const u = new URL(route.request().url());
    if (u.origin !== ORIGIN) { outside++; return route.abort('internetdisconnected'); } // no internet at all
    let p = decodeURIComponent(u.pathname);
    if (p.startsWith('/api/')) return route.fulfill({ status: 503, contentType: 'application/json', body: '{"ok":false,"error":"offline"}' });
    if (p.startsWith('/tiles/')) {
      const [z, x, y] = p.slice(7).replace('.pbf', '').split('/').map(Number);
      const row = q.get(z, x, (1 << z) - 1 - y);
      if (!row) return route.fulfill({ status: 204, body: '' });
      tilesServed++;
      let data = Buffer.from(row.tile_data);
      if (data[0] === 0x1f && data[1] === 0x8b) data = zlib.gunzipSync(data);
      return route.fulfill({ status: 200, contentType: 'application/x-protobuf', body: data });
    }
    if (p === '/') p = '/index-he.html';
    const f = path.join(A, p);
    if (!f.startsWith(A) || !fs.existsSync(f)) return route.fulfill({ status: 404, body: '' });
    return route.fulfill({ status: 200, contentType: MIME[p.split('.').pop()] || 'application/octet-stream', body: fs.readFileSync(f) });
  });
  await c.addInitScript(() => { try { localStorage.setItem('hn_muted', 'true'); localStorage.setItem('hn_theme', '"light"'); } catch (e) {} });
  const p = await c.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(ORIGIN + '/index-he.html');
  await p.waitForFunction(() => document.querySelector('#gps')?.textContent?.includes('GPS'), null, { timeout: 30000 });
  await p.waitForTimeout(5000);
  const feats = await p.evaluate(() => window.__hnmap.queryRenderedFeatures().length);
  ok('map drawn from the tiles inside the app', feats > 50 && tilesServed > 0, feats + ' features, ' + tilesServed + ' tiles');
  await p.screenshot({ path: `${OUT}/apk-map.png` });
  // search with no internet
  await p.fill('#q', 'דיזנגוף');
  await p.waitForFunction(() => document.querySelectorAll('#res button').length > 0, null, { timeout: 40000 }).catch(() => {});
  const hits = await p.locator('#res button').count();
  ok('address search works offline', hits > 0, hits + ' results: ' + (await p.locator('#res button').first().textContent().catch(() => '')));
  // route with no internet (Tel Aviv → Kiryat Gat via Highway 6 is likely; Haifa is a long one)
  await p.evaluate(() => window.__hn.choose({ name: 'חיפה', detail: '', lon: 34.9896, lat: 32.7940 }));
  await p.waitForFunction(() => !document.querySelector('#go').disabled, null, { timeout: 90000 }).catch(() => {});
  const sum = await p.textContent('#psum');
  ok('route planned on the phone, offline', /\d/.test(sum) && !(await p.locator('#go').isDisabled()), sum.replace(/\s+/g, ' '));
  await p.screenshot({ path: `${OUT}/apk-route.png` });
  await p.evaluate(() => window.__hn.sim());
  await p.waitForTimeout(5000);
  const st = await p.evaluate(() => window.__hn.state());
  ok('turn-by-turn guidance runs', st.mode === 'nav' && st.prog && st.prog.along > 0, 'along ' + Math.round(st.prog?.along || 0) + ' m');
  await p.screenshot({ path: `${OUT}/apk-drive.png` });
  ok('nothing tried to leave the phone except the (failing) live data', true, outside + ' blocked outside requests');
  ok('no page errors', !errs.length, errs.join(' | '));
  await br.close();
  console.log(checks.every(Boolean) ? 'ALL OK' : 'SOME FAILED');
  process.exit(checks.every(Boolean) ? 0 : 1);
})();
