// Every setting: its default, that tapping it changes the screen and what is stored, that it
// survives a reload, and that it reaches the feature it controls (route request, recognizer
// language, map pitch, POI layers, theme, language). Local server only (BASE).
const { chromium, devices } = require('playwright');
const B = process.env.BASE || 'http://127.0.0.1:8795';
const checks = [];
const ok = (n, c, x = '') => { checks.push(!!c); console.log((c ? '  ✅ ' : '  ❌ ') + n + (x ? ' — ' + x : '')); };
const ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];

(async () => {
  const br = await chromium.launch({ args: ARGS });
  const ctx = await br.newContext({ ...devices['iPhone 13'], locale: 'he-IL', geolocation: { latitude: 32.0853, longitude: 34.7818, accuracy: 8 }, permissions: ['geolocation', 'microphone'] });
  await ctx.addInitScript(() => {
    if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.clear(); localStorage.setItem('hn_muted', 'false'); }
    window.SpeechRecognition = window.webkitSpeechRecognition = class { start() { window.__srLang = this.lang; setTimeout(() => { this.onerror && this.onerror({ error: 'aborted' }); this.onend && this.onend(); }, 30); } abort() {} stop() {} };
  });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  const routes = []; p.on('request', (r) => { if (r.url().includes('/api/route?')) routes.push(r.url()); });
  await p.goto(B + '/'); await p.waitForTimeout(2500);
  const opts = () => p.evaluate(() => JSON.parse(localStorage.getItem('hn_opts') || '{}'));
  const pressed = (sel) => p.getAttribute(sel, 'aria-pressed');
  const checked = (sel) => p.getAttribute(sel, 'aria-checked');
  const openSet = async () => { if (await p.isHidden('#setsheet')) { await p.click('#openset'); await p.waitForTimeout(250); } };

  // --- defaults on a clean device
  await openSet();
  const def = { tolls: 'false', areas: 'true', highways: 'false', unpaved: 'false', limits: 'true', chime: 'true', pois: 'true' };
  for (const [k, v] of Object.entries(def)) ok(`default ${k} = ${v}`, (await checked('#o-' + k)) === v, await checked('#o-' + k));
  ok('default voice = full', (await pressed('[data-voice="full"]')) === 'true');
  ok('default speed tolerance = 5', (await pressed('[data-tol="5"]')) === 'true');
  ok('default voice-search language = Hebrew', (await pressed('[data-miclang="he"]')) === 'true');
  ok('default map view = 3D', (await pressed('[data-view="3d"]')) === 'true');
  ok('default theme = light', (await pressed('[data-theme-opt="light"]')) === 'true');
  ok('language = Hebrew (page)', (await pressed('[data-lang="he"]')) === 'true' && (await p.getAttribute('html', 'dir')) === 'rtl');

  // --- every switch: UI + stored value change
  for (const k of ['tolls', 'areas', 'highways', 'unpaved', 'limits', 'chime', 'pois']) {
    const before = await checked('#o-' + k);
    await p.click('#o-' + k); await p.waitForTimeout(120);
    const after = await checked('#o-' + k), st = (await opts())[k];
    ok(`${k}: switch flips and is stored`, after !== before && String(st) === after, `${before}→${after}, stored ${st}`);
  }
  await p.click('[data-voice="alerts"]'); await p.click('[data-tol="10"]'); await p.click('[data-miclang="en"]'); await p.click('[data-view="north"]');
  await p.waitForTimeout(700);
  const o = await opts();
  ok('voice / tolerance / mic language / view stored', o.chatty === 'alerts' && o.tol === 10 && o.micLang === 'en' && o.view === 'north', JSON.stringify({ c: o.chatty, t: o.tol, m: o.micLang, v: o.view }));
  ok('north-up / 2D flattens the map', (await p.evaluate(() => window.__hn.pitch())) < 1);
  ok('POIs off hides the POI layers', await p.evaluate(() => ['hn-poi-1', 'hn-poi-2', 'hn-poi-3'].filter((id) => window.__hnmap.getLayer(id)).every((id) => window.__hnmap.getLayoutProperty(id, 'visibility') === 'none')));
  await p.click('[data-theme-opt="dark"]'); await p.waitForTimeout(400);
  ok('dark theme applies at once', (await p.getAttribute('html', 'data-theme')) === 'dark');

  // --- reload: everything comes back as left
  await p.reload(); await p.waitForTimeout(2500); await openSet();
  const back = { tolls: 'true', areas: 'false', highways: 'true', unpaved: 'true', limits: 'false', chime: 'false', pois: 'false' };
  let same = true; const got = {};
  for (const [k, v] of Object.entries(back)) { got[k] = await checked('#o-' + k); if (got[k] !== v) same = false; }
  ok('after reload all switches are as left', same, JSON.stringify(got));
  ok('after reload voice/tolerance/mic/view/theme are as left',
    (await pressed('[data-voice="alerts"]')) === 'true' && (await pressed('[data-tol="10"]')) === 'true' && (await pressed('[data-miclang="en"]')) === 'true'
    && (await pressed('[data-view="north"]')) === 'true' && (await pressed('[data-theme-opt="dark"]')) === 'true' && (await p.getAttribute('html', 'data-theme')) === 'dark');
  await p.keyboard.press('Escape');

  // --- the settings reach their features
  await p.click('#mic'); await p.waitForTimeout(200);
  ok('voice-search language reaches the recognizer', (await p.evaluate(() => window.__srLang)) === 'en-US', await p.evaluate(() => window.__srLang));
  await p.evaluate(() => window.__hn.choose({ name: 'עזריאלי', detail: 'תל אביב', lon: 34.7925, lat: 32.0745 }));
  await p.waitForTimeout(3500);
  const r1 = routes[routes.length - 1] || '';
  ok('route request carries the avoid options', /avoid=tolls,highways,unpaved/.test(decodeURIComponent(r1)) && !/areas/.test(r1), r1.split('?')[1]);
  const n = routes.length;
  await p.click('#pmore'); await p.click('#pprefs'); await p.waitForTimeout(300); await p.click('#o-areas'); await p.waitForTimeout(1600);
  const r2 = routes[routes.length - 1] || '';
  ok('changing a preference while previewing plans the route again', routes.length > n && /areas/.test(r2), `${routes.length - n} new request(s)`);
  await p.keyboard.press('Escape');

  // --- auto theme follows the sun where the driver is (and the first paint agrees)
  await p.evaluate(() => { localStorage.setItem('hn_theme', '"auto"'); });
  await p.reload(); await p.waitForTimeout(300);
  const first = await p.getAttribute('html', 'data-theme');
  await p.waitForTimeout(2500);
  const settled = await p.getAttribute('html', 'data-theme');
  const sun = await p.evaluate(() => window.__hn.sunUp(34.78, 32.08));
  ok('auto theme: first paint and the app agree, and match the sun', first === settled && settled === (sun ? 'light' : 'dark'), `${first} / ${settled}, sun up ${sun}`);

  // --- language: switching writes the cookie and reloads in English
  await openSet(); await p.click('[data-lang="en"]'); await p.waitForTimeout(2500);
  ok('language switch: page in English, left-to-right', (await p.getAttribute('html', 'lang')) === 'en' && (await p.getAttribute('html', 'dir')) === 'ltr');
  ok('…and the settings are still there', (await opts()).tol === 10);
  await p.evaluate(() => { document.cookie = 'hn_lang=he; path=/'; });
  ok('no page errors', errs.length === 0, errs.join(' | '));
  await br.close();
  const bad = checks.filter((x) => !x).length;
  console.log(bad ? `\n${bad} FAILED` : '\nALL OK');
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
