// The Android app, as closely as a desktop browser can play it: Android's WebView has no Web
// Speech, no Web Share and no speech recognition; the app adds HNAndroid (voice) and the phone's
// language comes in Accept-Language. Runs every main flow and checks End really ends the drive.
const { chromium, devices } = require('playwright');
const B = process.env.BASE || 'http://127.0.0.1:8795';
const OUT = process.env.OUT || __dirname;
const checks = [];
const ok = (name, cond, extra = '') => { checks.push(!!cond); console.log((cond ? '  ✅ ' : '  ❌ ') + name + (extra ? ' — ' + extra : '')); };

function webview() {
  // what Android's WebView lacks, and what the HeyNav app adds
  delete window.speechSynthesis; delete window.SpeechSynthesisUtterance;
  delete window.SpeechRecognition; delete window.webkitSpeechRecognition;
  try { Object.defineProperty(navigator, 'share', { value: undefined }); } catch (e) {}
  window.__said = []; window.__stops = 0;
  window.__listen = []; window.__locset = 0;
  window.HNAndroid = { say: (t, l) => window.__said.push([t, l]), stop: () => { window.__stops++; }, listen: (l) => window.__listen.push(l), openLocationSettings: () => { window.__locset++; }, fixLocation: () => { window.__fix = (window.__fix || 0) + 1; }, notesAllowed: () => !!window.__notesOn, openNotesSettings: () => { window.__notesOpened = 1; } };
  // the test can switch the phone's location off
  const real = navigator.geolocation.watchPosition.bind(navigator.geolocation);
  navigator.geolocation.watchPosition = (ok, err, o) => window.__gpsOff ? (setTimeout(() => err({ code: 2, message: 'off' }), 50), 1) : real(ok, err, o);
  try { window.__gpsOff = localStorage.getItem('test_gps_off') === '1'; } catch (e) {}
  try { localStorage.setItem('hn_theme', '"light"'); } catch (e) {}
}

async function phone(br, locale, label) {
  const dev = devices['Pixel 7'];
  const c = await br.newContext({ ...dev, userAgent: dev.userAgent.replace('Chrome/', 'wv) Chrome/'), locale, ignoreHTTPSErrors: true,
    geolocation: { latitude: 32.0853, longitude: 34.7818, accuracy: 8 }, permissions: ['geolocation'] });
  await c.addInitScript(webview);
  const p = await c.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(B + '/');
  await p.waitForFunction(() => document.querySelector('#gps')?.textContent?.includes('GPS'), null, { timeout: 30000 });
  console.log('== ' + label);
  return { c, p, errs };
}

(async () => {
  const br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'], ...(process.env.PW_PROXY ? { proxy: { server: process.env.PW_PROXY } } : {}) });

  // ---- a phone set to English
  let { c, p, errs } = await phone(br, 'en-US', 'phone in English');
  ok('opens in English', (await p.getAttribute('html', 'lang')) === 'en' && /Where to/.test(await p.getAttribute('#q', 'placeholder')));
  ok('voice search offered through the phone', !(await p.locator('#mic').isHidden()));
  await p.click('#mic');
  ok('…the phone listens in Hebrew by default, even with English on screen', (await p.evaluate(() => window.__listen[0])) === 'he' && /\bon\b/.test(await p.getAttribute('#mic', 'class')));
  await p.evaluate(() => window.__hnHeard('Dizengoff', ''));
  ok('…what was said goes into the search, button back to normal', (await p.inputValue('#q')) === 'Dizengoff' && !/\bon\b/.test(await p.getAttribute('#mic', 'class')));
  await p.click('#mic'); await p.click('#mic');
  ok('…tap again stops listening', !/\bon\b/.test(await p.getAttribute('#mic', 'class')));
  if (await p.evaluate(() => document.body.classList.contains('nav'))) { await p.click('#morebtn'); await p.click('#mset'); } else await p.click('#openset'); await p.click('[data-miclang="en"]'); await p.click('#setsheet .x');
  await p.click('#mic'); await p.evaluate(() => window.__hnHeard('', 'cancel'));
  ok('…voice search language follows its own setting', (await p.evaluate(() => window.__listen.at(-1))) === 'en');
  if (await p.evaluate(() => document.body.classList.contains('nav'))) { await p.click('#morebtn'); await p.click('#mset'); } else await p.click('#openset'); await p.click('[data-miclang="he"]'); await p.click('#setsheet .x');
  await p.fill('#q', '');
  await p.fill('#q', 'Dizengoff');
  await p.waitForFunction(() => document.querySelectorAll('#res button').length > 0, null, { timeout: 30000 }).catch(() => {});
  ok('search', (await p.locator('#res button').count()) > 0, await p.locator('#res button').first().textContent().catch(() => ''));
  await p.evaluate(() => window.__hn.choose({ name: 'Azrieli Mall', detail: 'Tel Aviv', lon: 34.7925, lat: 32.0745 }));
  await p.waitForFunction(() => !document.querySelector('#go').disabled, null, { timeout: 40000 });
  await p.waitForTimeout(3000); // the map along the route loads, and street names are looked up again
  const steps = await p.evaluate(() => { const s = window.__hn.state(); return s.steps; });
  ok('route', steps > 0, steps + ' steps');
  const heb = await p.evaluate(() => [...document.querySelectorAll('#alts .s, #pname')].map((x) => x.textContent).join(' '));
  // the turn list: street names in English where the map has an English name
  await p.evaluate(() => { const t = document.querySelector('#ptools'); if (t && t.hidden) document.querySelector('#pmore').click(); }); await p.click('#psteps');
  const turnTexts = await p.$$eval('#steplist .tx', (xs) => xs.map((x) => x.textContent));
  const hebrewTurns = turnTexts.filter((t) => /[֐-׿]/.test(t));
  ok('turn directions in English, street names in English where the map has them', hebrewTurns.length <= Math.ceil(turnTexts.length / 3), hebrewTurns.length + ' of ' + turnTexts.length + ' still Hebrew' + (hebrewTurns[0] ? ': ' + hebrewTurns[0] : ''));
  await p.screenshot({ path: `${OUT}/android-en-turns.png` });
  ok('Back closes an open panel first', await p.evaluate(() => window.__hnBack()) === true && await p.locator('#stepsheet').isHidden());
  ok('Back with nothing open leaves it to Android', await p.evaluate(() => window.__hnBack()) === false);
  void heb;

  // drive (test drive) with voice through the app's bridge
  await p.evaluate(() => { localStorage.setItem('hn_muted', 'false'); });
  await p.evaluate(() => window.__hn.sim());
  await p.waitForTimeout(4000);
  const said = await p.evaluate(() => window.__said);
  ok('voice goes through the phone (HNAndroid.say)', said.length > 0 && said[0][1] === 'en', JSON.stringify(said[0] || ''));
  ok('driving screen', (await p.evaluate(() => window.__hn.state().mode)) === 'nav' && !(await p.locator('#banner').isHidden()));
  await p.screenshot({ path: `${OUT}/android-en-drive.png` });
  // the voice menu on the driving screen: all / alerts only / off
  await p.click('#mute');
  ok('voice button opens the menu', !(await p.locator('#voicepop').isHidden()));
  await p.screenshot({ path: `${OUT}/android-en-voicemenu.png` });
  await p.click('[data-vm="alerts"]');
  ok('alerts only: menu closes, bell icon', (await p.locator('#voicepop').isHidden()) && (await p.textContent('#mute')) === '🔔');
  const n0 = await p.evaluate(() => window.__said.length);
  await p.evaluate(() => { window.__hn.say && 0; });
  await p.waitForTimeout(6000);
  const after = await p.evaluate((n) => window.__said.slice(n).map((x) => x[0]), n0);
  ok('alerts only: no turn directions spoken', !after.some((t) => /turn|onto|roundabout|exit|arrive|continue|drive/i.test(t)), JSON.stringify(after));
  await p.click('#mute'); await p.click('[data-vm="off"]');
  ok('off: muted icon', (await p.textContent('#mute')) === '🔇');
  await p.click('#mute'); await p.click('[data-vm="full"]');
  ok('all: speaker icon, settings agree', (await p.textContent('#mute')) === '🔊' && (await p.evaluate(() => window.__hn.state().opts.chatty)) === 'full');
  ok('voice menu works without Web Speech', !errs.length, errs.join(' | '));
  // notifications from other apps: switched on in the settings (Android asks for notification access)
  if (await p.evaluate(() => document.body.classList.contains('nav'))) { await p.click('#morebtn'); await p.click('#mset'); } else await p.click('#openset');
  ok('settings offer notifications from other apps', !(await p.locator('#notesrow').isHidden()));
  await p.click('#o-notes');
  ok('…switching it on opens Android\'s notification access', (await p.evaluate(() => window.__notesOpened)) === 1);
  await p.evaluate(() => { window.__notesOn = true; window.__hnResume(); });
  await p.click('#openset').catch(() => {});
  ok('…and shows on once allowed', (await p.getAttribute('#o-notes', 'aria-checked')) === 'true');
  await p.evaluate(() => window.__hnBack());
  await p.evaluate(() => window.__hnNote('com.whatsapp', 'WhatsApp', 'Moshe'));
  const note = await p.evaluate(() => { const n = document.querySelector('#note'), b = document.querySelector('#banner').getBoundingClientRect(); return { shown: !n.hidden, text: n.textContent, below: n.getBoundingClientRect().top >= b.bottom }; });
  ok('a WhatsApp notification shows which app and from whom, under the banner', note.shown && /WhatsApp/.test(note.text) && /Moshe/.test(note.text) && note.below, note.text);
  await p.screenshot({ path: `${OUT}/android-note.png` });

  // report while driving (only against a local server: on the live site it would show to real drivers)
  if (/127\.0\.0\.1|localhost/.test(B)) {
  await p.click('#openrep');
  await p.click('[data-rep="hazard"]');
  await p.waitForSelector('#toast:not([hidden])', { timeout: 10000 }).catch(() => {});
  ok('report sent', /Thanks|Sent|תודה/.test(await p.textContent('#toast')), await p.textContent('#toast'));
  } else console.log('  ⏭  report skipped on the live site');

  // share drive (no Web Share in WebView → the sheet with the link)
  await p.click('#morebtn'); await p.click('#share');
  await p.waitForSelector('#sharesheet:not([hidden])', { timeout: 10000 }).catch(() => {});
  ok('share drive gives a link', /\/t\/[0-9a-f]{12}$/.test(await p.inputValue('#sharelink').catch(() => '')));
  await p.evaluate(() => window.__hnBack());

  // END must end the drive: back to the map, no "Rerouting", no errors
  const stopsBefore = await p.evaluate(() => window.__stops);
  await p.click('#end');
  await p.waitForTimeout(2500);
  const st = await p.evaluate(() => window.__hn.state());
  ok('End ends the drive', st.mode === 'browse' && !st.sim && (await p.locator('#banner').isHidden()) && !(await p.locator('#search').isHidden()), 'mode=' + st.mode);
  ok('…and nothing says "Rerouting" afterwards', !/Rerouting|מחשב מסלול חדש/.test(await p.evaluate(() => document.body.innerText)));
  ok('…and the voice is stopped', (await p.evaluate(() => window.__stops)) > stopsBefore);
  await p.screenshot({ path: `${OUT}/android-en-ended.png` });
  await p.waitForTimeout(3000);
  ok('…and stays ended (GPS updates keep it on the map)', (await p.evaluate(() => window.__hn.state().mode)) === 'browse');

  // settings and the place card
  if (await p.evaluate(() => document.body.classList.contains('nav'))) { await p.click('#morebtn'); await p.click('#mset'); } else await p.click('#openset');
  ok('settings open', !(await p.locator('#setsheet').isHidden()));
  await p.click('#setsheet .x');
  await p.evaluate(() => window.__hn.openPlace({ cat: 'cafe', name: 'Aroma', cls: 'cafe', lon: 34.7818, lat: 32.0853 }));
  ok('place card', !(await p.locator('#placesheet').isHidden()));
  await p.evaluate(() => window.__hnBack());
  // switching language in the settings is remembered over the phone's language
  if (await p.evaluate(() => document.body.classList.contains('nav'))) { await p.click('#morebtn'); await p.click('#mset'); } else await p.click('#openset');
  await p.click('[data-lang="he"]');
  await p.waitForLoadState('load');
  await p.waitForTimeout(1500);
  ok('choosing Hebrew in the settings wins over the phone', (await p.getAttribute('html', 'lang')) === 'he');
  ok('no page errors (English phone)', !errs.length, errs.join(' | '));
  await c.close();

  // ---- location switched off on the phone
  ({ c, p, errs } = await (async () => {
    const dev = devices['Pixel 7'];
    const c = await br.newContext({ ...dev, locale: 'he-IL', ignoreHTTPSErrors: true, permissions: [] });
    await c.addInitScript(() => { try { localStorage.setItem('test_gps_off', '1'); } catch (e) {} });
    await c.addInitScript(webview);
    const p = await c.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(B + '/'); console.log('== location off'); return { c, p, errs };
  })());
  await p.waitForSelector('#gpssheet:not([hidden])', { timeout: 15000 }).catch(() => {});
  ok('asks to turn location on', !(await p.locator('#gpssheet').isHidden()), await p.textContent('#gpstx'));
  await p.screenshot({ path: `${OUT}/android-gps-off.png` });
  await p.click('#gpson');
  ok('…the button asks the phone to fix it (permission dialog or location settings)', (await p.evaluate(() => window.__fix)) === 1, await p.textContent('#gpson').catch(() => ''));
  ok('no page errors (location off)', !errs.length, errs.join(' | '));
  await c.close();

  // ---- a browser whose speech recognition never answers (like Brave): the mic must not stay stuck
  ({ c, p, errs } = await (async () => {
    const c = await br.newContext({ viewport: { width: 412, height: 860 }, locale: 'he-IL', geolocation: { latitude: 32.0853, longitude: 34.7818 }, permissions: ['geolocation'] });
    await c.addInitScript(() => { window.SpeechRecognition = class { start() {} stop() {} abort() { this.onend && this.onend(); } }; });
    const p = await c.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(B + '/'); console.log('== browser mic that never answers'); return { c, p, errs };
  })());
  await p.waitForFunction(() => document.querySelector('#gps')?.textContent?.includes('GPS'), null, { timeout: 30000 });
  await p.click('#mic');
  const on1 = /\bon\b/.test(await p.getAttribute('#mic', 'class'));
  await p.click('#mic');
  ok('mic: tap to listen, tap again to stop', on1 && !/\bon\b/.test(await p.getAttribute('#mic', 'class')));
  await p.click('#mic');
  await p.waitForTimeout(10600);
  ok('mic: gives up by itself after 10 seconds', !/\bon\b/.test(await p.getAttribute('#mic', 'class')));
  await c.close();

  // ---- a phone set to Hebrew
  ({ c, p, errs } = await phone(br, 'he-IL', 'phone in Hebrew'));
  ok('opens in Hebrew', (await p.getAttribute('html', 'lang')) === 'he');
  await p.evaluate(() => window.__hn.choose({ name: 'קניון עזריאלי', detail: 'תל אביב', lon: 34.7925, lat: 32.0745 }));
  await p.waitForFunction(() => !document.querySelector('#go').disabled, null, { timeout: 40000 });
  await p.evaluate(() => { localStorage.setItem('hn_muted', 'false'); });
  await p.evaluate(() => window.__hn.sim());
  await p.waitForTimeout(3000);
  const said2 = await p.evaluate(() => window.__said);
  ok('Hebrew voice through the phone', said2.length > 0 && said2[0][1] === 'he', JSON.stringify(said2[0] || ''));
  await p.click('#end');
  await p.waitForTimeout(1500);
  ok('End ends the drive (Hebrew)', (await p.evaluate(() => window.__hn.state().mode)) === 'browse');
  ok('no page errors (Hebrew phone)', !errs.length, errs.join(' | '));
  await c.close();
  await br.close();
  console.log(checks.every(Boolean) ? 'ALL OK' : 'SOME FAILED');
  process.exit(checks.every(Boolean) ? 0 : 1);
})();
