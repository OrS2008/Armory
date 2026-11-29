// Every main screen at phone, tablet and desktop sizes: nothing overlaps, nothing runs off screen.
const { chromium, devices } = require('playwright');
const B = process.env.BASE || 'http://127.0.0.1:8795';
const OUT = process.env.OUT || __dirname;
const checks = [];
const ok = (name, cond, extra = '') => { checks.push(!!cond); console.log((cond ? '  ✅ ' : '  ❌ ') + name + (extra ? ' — ' + extra : '')); };

const SIZES = {
  phone: { ...devices['iPhone 13'] },
  'phone-wide': { ...devices['Pixel 7'] },
  'phone-land': { viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  'phone-small': { viewport: { width: 360, height: 640 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  'tablet-mini': { viewport: { width: 744, height: 1133 }, deviceScaleFactor: 1, hasTouch: true },
  tablet: { viewport: { width: 820, height: 1180 }, deviceScaleFactor: 1, hasTouch: true },
  'tablet-land': { viewport: { width: 1180, height: 820 }, deviceScaleFactor: 1, hasTouch: true },
  desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
};

/** Visible boxes that leave the screen, and pairs of panels that overlap each other. */
function layout(ids) {
  const W = innerWidth, H = innerHeight, r = {};
  for (const id of ids) {
    const e = document.querySelector(id);
    if (!e || e.hidden || getComputedStyle(e).display === 'none') continue;
    const b = e.getBoundingClientRect();
    if (b.width && b.height) r[id] = { l: b.left, t: b.top, r: b.right, b: b.bottom };
  }
  const off = Object.entries(r).filter(([, b]) => b.l < -1 || b.t < -1 || b.r > W + 1 || b.b > H + 1).map(([k]) => k);
  const keys = Object.keys(r), clash = [];
  for (let i = 0; i < keys.length; i++) for (let j = i + 1; j < keys.length; j++) {
    const a = r[keys[i]], b = r[keys[j]];
    const ox = Math.min(a.r, b.r) - Math.max(a.l, b.l), oy = Math.min(a.b, b.b) - Math.max(a.t, b.t);
    if (ox > 4 && oy > 4) clash.push(keys[i] + '×' + keys[j]);
  }
  return { off, clash, hscroll: document.documentElement.scrollWidth > W + 1 };
}

(async () => {
  const br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const theme = process.env.HN_THEME || 'light';
  for (const [name, dev] of Object.entries(SIZES)) {
    console.log('== ' + name + ' ' + dev.viewport.width + '×' + dev.viewport.height);
    const c = await br.newContext({ ...dev, geolocation: { latitude: 32.0853, longitude: 34.7818, accuracy: 8 }, permissions: ['geolocation'] });
    await c.addInitScript((t) => { try { localStorage.setItem('hn_muted', 'true'); localStorage.setItem('hn_theme', JSON.stringify(t)); } catch (e) {} }, theme);
    const p = await c.newPage();
    const errs = [];
    p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(B + '/');
    await p.waitForFunction(() => document.querySelector('#gps')?.textContent?.includes('GPS'), null, { timeout: 20000 });
    await p.waitForTimeout(1200);
    let L = await p.evaluate(layout, ['#search', '#fabs', '#speedo']);
    const inner = await p.evaluate(() => { const b = document.querySelector('#search').getBoundingClientRect(); return ['#sf .sic', '#q', '#from'].filter((s) => { const r = document.querySelector(s).getBoundingClientRect(); return r.width > 0 && r.left < b.left - 1 || r.right > b.right + 1; }); });
    ok(name + ' · search box contents inside the panel', !inner.length, inner.join(', '));
    ok(name + ' · browse fits', !L.off.length && !L.clash.length && !L.hscroll, JSON.stringify(L));
    await p.screenshot({ path: `${OUT}/size-${name}-browse.png` });

    await p.evaluate(() => window.__hn.choose({ name: 'קניון איילון', detail: 'רמת גן', lon: 34.8022, lat: 32.1003 }));
    await p.waitForFunction(() => !document.querySelector('#go').disabled, null, { timeout: 30000 });
    await p.waitForTimeout(1000);
    L = await p.evaluate(layout, ['#preview']);
    const goVisible = await p.evaluate(() => { const b = document.querySelector('#go').getBoundingClientRect(); return b.top >= 0 && b.bottom <= innerHeight; });
    ok(name + ' · route preview fits, "go" button visible', !L.off.length && goVisible, JSON.stringify(L));
    await p.screenshot({ path: `${OUT}/size-${name}-preview.png` });

    await p.evaluate(() => window.__hn.sim());
    await p.waitForTimeout(4500);
    L = await p.evaluate(layout, ['#banner', '#navbar', '#speedo', '#fabs', '#simb']);
    ok(name + ' · driving screen fits', !L.off.length && !L.clash.filter((x) => !x.includes('#simb')).length, JSON.stringify(L));
    await p.screenshot({ path: `${OUT}/size-${name}-drive.png` });

    if (await p.evaluate(() => document.body.classList.contains('nav'))) { await p.click('#morebtn'); await p.click('#mset'); } else await p.click('#openset');
    await p.waitForTimeout(400);
    L = await p.evaluate(layout, ['#setsheet']);
    ok(name + ' · settings sheet fits', !L.off.length && !L.hscroll, JSON.stringify(L));
    await p.screenshot({ path: `${OUT}/size-${name}-settings.png` });
    await p.click('#setsheet .x');
    await p.click('#openrep');
    await p.waitForTimeout(300);
    L = await p.evaluate(layout, ['#repsheet']);
    ok(name + ' · report sheet fits', !L.off.length, JSON.stringify(L));
    await p.screenshot({ path: `${OUT}/size-${name}-report.png` });
    ok(name + ' · no page errors', !errs.length, errs.join(' | '));
    await c.close();
  }
  await br.close();
  console.log(checks.every(Boolean) ? 'ALL OK' : 'SOME FAILED');
  process.exit(checks.every(Boolean) ? 0 : 1);
})();
