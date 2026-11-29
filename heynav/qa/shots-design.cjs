// Screenshots of the main screens (phone and desktop) for a design review. No checks, just pictures.
const { chromium, devices } = require('playwright');
const B = process.env.BASE || 'http://127.0.0.1:8795';
const OUT = process.env.OUT || __dirname;
(async () => {
  const br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const sizes = { phone: { ...devices['iPhone 13'] }, desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 } };
  const theme = process.env.HN_THEME || 'light';
  for (const [name, dev] of Object.entries(sizes)) {
    const c = await br.newContext({ ...dev, locale: 'he-IL', geolocation: { latitude: 32.0853, longitude: 34.7818, accuracy: 8 }, permissions: ['geolocation'] });
    await c.addInitScript((t) => { try { localStorage.setItem('hn_muted', 'true'); localStorage.setItem('hn_theme', JSON.stringify(t));
      localStorage.setItem('hn_recent', JSON.stringify([{ name: 'דיזנגוף סנטר', detail: 'תל אביב', lon: 34.775, lat: 32.075 }, { name: 'נמל תל אביב', detail: '', lon: 34.774, lat: 32.098 }]));
      localStorage.setItem('hn_home', JSON.stringify({ name: 'בית', lon: 34.79, lat: 32.07 }));
      localStorage.setItem('hn_favs', JSON.stringify([{ name: 'קניון עזריאלי', detail: 'תל אביב', lon: 34.7925, lat: 32.0745 }])); } catch (e) {} }, theme);
    const p = await c.newPage();
    await p.goto(B + '/');
    await p.waitForFunction(() => document.querySelector('#gps')?.textContent?.includes('GPS'), null, { timeout: 30000 });
    await p.waitForTimeout(3500);
    await p.screenshot({ path: `${OUT}/d-${name}-1-home.png` });
    await p.click('#pfavs'); await p.waitForTimeout(500);
    await p.screenshot({ path: `${OUT}/d-${name}-2-favs.png` });
    await p.evaluate(() => window.__hnBack());
    await p.evaluate(() => window.__hn.choose({ name: 'מלון דן פנורמה', detail: 'קויפמן 10, תל אביב', lon: 34.7663, lat: 32.0627 }));
    await p.waitForFunction(() => !document.querySelector('#go').disabled, null, { timeout: 40000 });
    await p.waitForTimeout(2500);
    await p.screenshot({ path: `${OUT}/d-${name}-3-preview.png` });
    await p.evaluate(() => window.__hn.sim());
    await p.waitForTimeout(7000);
    await p.screenshot({ path: `${OUT}/d-${name}-4-drive.png` });
    await p.click('#morebtn'); await p.waitForTimeout(300);
    await p.screenshot({ path: `${OUT}/d-${name}-5-more.png` });
    await p.click('#morebtn');
    await p.evaluate(() => window.__hnBack());
    await p.evaluate(() => document.querySelector('#openset').click());
    await p.waitForTimeout(500);
    await p.screenshot({ path: `${OUT}/d-${name}-6-settings.png` });
    await c.close();
  }
  await br.close();
})();
