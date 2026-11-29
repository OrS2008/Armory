// New driver features: nearby categories, leave later, favourites, speed limits on the way,
// share my drive (+ the viewer page), less-chatty voice, 2D view, where I parked.
const { chromium } = require('playwright');
const B = process.env.BASE || 'http://127.0.0.1:8795';
const OUT = process.env.OUT || __dirname;
const checks = [];
const ok = (name, cond, extra = '') => { checks.push(!!cond); console.log((cond ? '  ✅ ' : '  ❌ ') + name + (extra ? ' — ' + extra : '')); };

(async () => {
  const br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const lang = process.env.HN_LANG || 'he';
  const c = await br.newContext({ viewport: { width: 1280, height: 860 }, geolocation: { latitude: 32.0853, longitude: 34.7818, accuracy: 8 }, permissions: ['geolocation'] });
  await c.addInitScript((t) => { try { localStorage.setItem('hn_muted', 'true'); if (t) localStorage.setItem('hn_theme', JSON.stringify(t)); } catch (e) {} }, process.env.HN_THEME || '');
  const p = await c.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(B + '/?lang=' + lang);
  await p.waitForFunction(() => document.querySelector('#gps')?.textContent?.includes('GPS'), null, { timeout: 20000 });
  await p.waitForTimeout(1500);
  ok('category row under the search (16 categories)', await p.locator('#cats button').count() === 16);
  await p.screenshot({ path: `${OUT}/feat-browse.png` });

  // Parking near me
  await p.locator('#cats button').first().click();
  await p.waitForFunction(() => document.querySelectorAll('#nearlist button').length > 0 || document.querySelector('#nearlist .msg:not(:empty)')?.textContent?.match(/נמצאו|Nothing|נכשל|failed/), null, { timeout: 20000 }).catch(() => {});
  const nparks = await p.locator('#nearlist button').count();
  ok('parking near me listed', nparks > 0, nparks + ' places · ' + (await p.textContent('#nearsrc')));
  await p.screenshot({ path: `${OUT}/feat-near.png` });
  await p.click('#nearsheet .x');

  // A destination → preview with the tools grid
  await p.evaluate(() => window.__hn.choose({ name: 'קניון איילון', detail: 'רמת גן', lon: 34.8022, lat: 32.1003 }));
  await p.waitForFunction(() => !document.querySelector('#go').disabled, null, { timeout: 30000 });
  ok('preview shows the 7 tools (incl. route preferences)', await p.locator('.tools button').count() === 7);
  await p.screenshot({ path: `${OUT}/feat-preview.png` });

  // Favourite
  await p.click('#pfav');
  ok('saved as favourite', (await p.getAttribute('#pfav', 'aria-pressed')) === 'true');

  // Leave later (tomorrow 08:00)
  await p.evaluate(() => { const t = document.querySelector('#ptools'); if (t && t.hidden) document.querySelector('#pmore').click(); }); await p.click('#pwhen');
  await p.click('[data-wday="1"]');
  await p.fill('#wtime', '08:00');
  await p.click('#wgo');
  await p.waitForFunction(() => !document.querySelector('#go').disabled && /08:00/.test(document.querySelector('#psum').textContent), null, { timeout: 30000 }).catch(() => {});
  const sum = await p.textContent('#psum');
  ok('leave later: summary shows the departure', /08:00/.test(sum), sum);
  ok('"leave later" marked on', (await p.getAttribute('#pwhen', 'aria-pressed')) === 'true');
  await p.evaluate(() => { const t = document.querySelector('#ptools'); if (t && t.hidden) document.querySelector('#pmore').click(); }); await p.click('#pwhen'); await p.click('#wnow');
  await p.waitForFunction(() => !document.querySelector('#go').disabled, null, { timeout: 30000 });

  // Avoid a road from the list of turns
  await p.evaluate(() => { const t = document.querySelector('#ptools'); if (t && t.hidden) document.querySelector('#pmore').click(); }); await p.click('#psteps');
  const avoidBtns = await p.locator('#steplist .btn.go').count();
  ok('turn list offers "avoid this road"', avoidBtns > 0, avoidBtns + ' roads');
  await p.click('#stepsheet .x');

  // Drive (test drive) → speed limits come in, sign shows
  await p.evaluate(() => window.__hn.sim());
  await p.waitForFunction(() => window.__hn.limits().limSegs.length > 0, null, { timeout: 30000 }).catch(() => {});
  const lim = await p.evaluate(() => window.__hn.limits());
  ok('speed limits loaded for the route', lim.limSegs.length > 0, lim.limSegs.length + ' stretches, e.g. ' + JSON.stringify(lim.limSegs.slice(0, 3).map((x) => x.kmh)));
  await p.waitForFunction(() => !document.querySelector('#lim').hidden, null, { timeout: 40000 }).catch(() => {});
  ok('limit sign on the speedometer', !(await p.locator('#lim').isHidden()), await p.textContent('#lim'));
  await p.screenshot({ path: `${OUT}/feat-drive.png` });

  // Share my drive
  await p.click('#morebtn'); await p.click('#share');
  await p.waitForSelector('#sharesheet:not([hidden])', { timeout: 10000 }).catch(() => {});
  const link = await p.inputValue('#sharelink').catch(() => '');
  ok('share link created', /\/t\/[0-9a-f]{12}$/.test(link), link);
  await p.screenshot({ path: `${OUT}/feat-share.png` });
  await p.click('#sharesheet .x');
  if (link) {
    const v = await c.newPage();
    await v.goto(link.replace(/^https?:\/\/[^/]+/, B));
    await v.waitForFunction(() => !/טוען|Loading/.test(document.querySelector('#dest').textContent), null, { timeout: 15000 }).catch(() => {});
    ok('viewer sees the destination and arrival time', /איילון/.test(await v.textContent('#dest')) && /\d\d:\d\d/.test(await v.textContent('#eta')), (await v.textContent('#dest')) + ' · ' + (await v.textContent('#eta')));
    await v.waitForTimeout(2500);
    await v.screenshot({ path: `${OUT}/feat-viewer.png` });
    await v.close();
  }

  // Settings: less chatty, 2D view
  if (await p.evaluate(() => document.body.classList.contains('nav'))) { await p.click('#morebtn'); await p.click('#mset'); } else await p.click('#openset');
  await p.click('[data-voice="less"]');
  await p.click('[data-view="2d"]');
  await p.screenshot({ path: `${OUT}/feat-settings.png`, fullPage: false });
  const st = await p.evaluate(() => window.__hn.state().opts);
  ok('settings saved (less chatty, 2D)', st.chatty === 'less' && st.view === '2d');
  await p.click('#setsheet .x');
  await p.waitForTimeout(3000);
  ok('2D view: map is flat while driving', (await p.evaluate(() => window.__hn.pitch())) < 5);

  // End: the share ends, the viewer says so
  await p.click('#end');
  await p.waitForTimeout(800);
  ok('ending the drive stops sharing', !(await p.evaluate(() => window.__hn.state().share)));

  // Where I parked (as if the drive had ended here)
  await p.evaluate(() => { localStorage.setItem('hn_parked', JSON.stringify({ lon: 34.8022, lat: 32.1003, t: Date.now() - 20 * 60000, name: 'קניון איילון' })); });
  await p.reload();
  await p.waitForFunction(() => document.querySelector('#gps')?.textContent?.includes('GPS'), null, { timeout: 20000 });
  ok('"where I parked" chip', /🅿/.test(await p.textContent('#chips')), (await p.textContent('#chips')).slice(0, 80));
  await p.click('#pfavs'); await p.waitForTimeout(300);
  ok('favourite in the favourites list', (await p.locator('#favlist > *').count()) > 0);
  await p.evaluate(() => window.__hnBack());
  ok('auto night: sun calculation', await p.evaluate(() => typeof window.__hn.sunUp(34.78, 32.08) === 'boolean'));
  ok('no page errors', errs.length === 0, errs.join(' | '));
  await br.close();
  console.log(checks.every(Boolean) ? 'ALL OK' : 'SOME FAILED');
  process.exit(checks.every(Boolean) ? 0 : 1);
})();
