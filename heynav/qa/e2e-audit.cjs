// Audit checks in a real browser: sign-in form validation, search box (clear, whitespace, keyboard),
// voice search error states, dialogs (Escape, focus back), nearby categories, the Area A default,
// and no sideways scrolling at common widths. Local server only (BASE), fake speech recognizer.
const { chromium, devices } = require('playwright');
const B = process.env.BASE || 'http://127.0.0.1:8795';
const OUT = process.env.OUT || __dirname;
const checks = [];
const ok = (n, c, x = '') => { checks.push(!!c); console.log((c ? '  ✅ ' : '  ❌ ') + n + (x ? ' — ' + x : '')); };
const ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];

(async () => {
  const br = await chromium.launch({ args: ARGS });
  const ctx = await br.newContext({ ...devices['iPhone 13'], locale: 'he-IL', geolocation: { latitude: 32.0853, longitude: 34.7818, accuracy: 8 }, permissions: ['geolocation', 'microphone'] });
  await ctx.addInitScript(() => {
    localStorage.setItem('hn_muted', 'true'); localStorage.setItem('hn_theme', '"light"');
    // a speech recognizer that fails the way the test asks (window.__srErr)
    window.SpeechRecognition = window.webkitSpeechRecognition = class { start() { setTimeout(() => { if (window.__srErr) this.onerror && this.onerror({ error: window.__srErr }); else { this.onstart && this.onstart(); this.onresult && this.onresult({ results: [[{ transcript: 'עזריאלי' }]] }); } this.onend && this.onend(); }, 50); } abort() {} stop() {} };
  });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  const calls = []; p.on('request', (r) => { const u = new URL(r.url()); if (u.pathname.startsWith('/api/')) calls.push(u.pathname + u.search); });
  await p.goto(B + '/'); await p.waitForTimeout(2500);

  // --- Area A default: on for a new user
  await p.click('#openset'); await p.waitForTimeout(300);
  ok('Area A avoidance is on by default (setting and stored value agree)', (await p.getAttribute('#o-areas', 'aria-checked')) === 'true');
  // --- dialogs: Escape closes, focus returns to the button that opened it
  await p.keyboard.press('Escape'); await p.waitForTimeout(200);
  ok('Escape closes the settings sheet', await p.isHidden('#setsheet'));
  ok('focus goes back to the settings button', await p.evaluate(() => document.activeElement && document.activeElement.id === 'openset'));

  // --- sign-in validation: nothing is sent until the form makes sense
  await p.click('#openset'); await p.click('#acctbtn'); await p.waitForTimeout(200);
  ok('the account sheet focuses the email field', await p.evaluate(() => document.activeElement && document.activeElement.id === 'au'));
  const before = calls.filter((c) => c.startsWith('/api/auth')).length;
  await p.click('#ago'); await p.waitForTimeout(200);
  ok('empty email: clear inline error', /מייל/.test(await p.textContent('#au-e')) && (await p.getAttribute('#au', 'aria-invalid')) === 'true');
  ok('empty password: clear inline error', /סיסמה/.test(await p.textContent('#ap-e')));
  await p.fill('#au', 'not-an-email'); await p.fill('#ap', 'x'); await p.click('#ago'); await p.waitForTimeout(200);
  ok('invalid email rejected before any request', /לא תקינה/.test(await p.textContent('#au-e')) && calls.filter((c) => c.startsWith('/api/auth')).length === before);
  await p.fill('#au', 'qa@example.com'); await p.waitForTimeout(100);
  ok('typing clears the field error', await p.isHidden('#au-e'));
  await p.click('#apeye');
  ok('password visibility toggle shows the password', (await p.getAttribute('#ap', 'type')) === 'text' && (await p.getAttribute('#apeye', 'aria-pressed')) === 'true');
  await p.click('#apeye');
  ok('…and hides it again', (await p.getAttribute('#ap', 'type')) === 'password');
  await p.click('#aalt'); await p.waitForTimeout(200);
  await p.fill('#au', 'qa@example.com'); await p.fill('#ap', 'short'); await p.click('#ago'); await p.waitForTimeout(200);
  ok('sign-up: short password refused inline', /8 תווים/.test(await p.textContent('#ap-e')) && calls.filter((c) => c.startsWith('/api/auth')).length === before);
  await p.fill('#ap', 'wrong-password-123'); await p.click('#aalt'); await p.waitForTimeout(100); // back to sign-in
  await p.fill('#au', 'nobody-' + Date.now() + '@example.com'); await p.fill('#ap', 'wrong-password-123');
  const pending = p.waitForResponse((r) => r.url().includes('/api/auth/login'));
  await p.click('#ago');
  ok('while signing in the button is disabled (no double submit)', await p.evaluate(() => document.querySelector('#ago').disabled));
  await pending; await p.waitForTimeout(300);
  ok('wrong credentials: understandable message, password not shown', /המייל או הסיסמה שגויים/.test(await p.textContent('#aerr')) && !(await p.textContent('#aerr')).includes('wrong-password'));
  ok('…and the button works again', await p.evaluate(() => !document.querySelector('#ago').disabled));
  await p.screenshot({ path: `${OUT}/audit-1-login.png` });
  await p.keyboard.press('Escape'); await p.waitForTimeout(200);

  // --- search box
  const nSearch = () => calls.filter((c) => c.startsWith('/api/search')).length;
  const s0 = nSearch();
  await p.fill('#q', '   '); await p.waitForTimeout(600);
  ok('whitespace-only query sends nothing', nSearch() === s0);
  ok('clear button appears when there is text', await p.isVisible('#qx'));
  await p.fill('#q', 'דיזנגוף'); await p.waitForTimeout(150); await p.fill('#q', 'דיזנגוף סנטר'); await p.waitForTimeout(2500);
  ok('typing fast sends one search (debounced)', nSearch() - s0 === 1, String(nSearch() - s0));
  ok('results shown', await p.locator('#res button').count() > 0);
  await p.focus('#q'); await p.keyboard.press('ArrowDown');
  ok('arrow down moves into the results', await p.evaluate(() => document.activeElement && document.activeElement.closest('#res') !== null));
  await p.keyboard.press('Escape');
  ok('Escape returns to the search box', await p.evaluate(() => document.activeElement && document.activeElement.id === 'q'));
  await p.click('#qx'); await p.waitForTimeout(150);
  ok('clear empties the box and the results', (await p.inputValue('#q')) === '' && (await p.locator('#res button').count()) === 0 && await p.isHidden('#qx'));

  // --- voice search: each failure says what happened
  const toastAfter = async (err) => { await p.evaluate((e) => { window.__srErr = e; }, err); await p.click('#mic'); await p.waitForTimeout(250); return p.textContent('#toast'); };
  ok('mic permission denied: says so and how to fix', /הרשאה למיקרופון/.test(await toastAfter('not-allowed')));
  ok('no speech: asks to try again', /לא שמעתי/.test(await toastAfter('no-speech')));
  ok('speech service unreachable: explains, suggests typing', /שירות זיהוי הדיבור/.test(await toastAfter('network')));
  ok('no microphone: says so', /לא נמצא מיקרופון/.test(await toastAfter('audio-capture')));
  await p.evaluate(() => { window.__srErr = null; }); await p.click('#mic'); await p.waitForTimeout(400);
  ok('heard words go into the search box', (await p.inputValue('#q')) === 'עזריאלי');
  await p.click('#qx');

  // --- nearby categories
  const cats = await p.locator('#cats button').count();
  ok('all 16 nearby categories offered', cats === 16, String(cats));
  if (process.env.NEAR !== '0') {
    await p.click('#cats button:nth-child(6)'); // pharmacy
    await p.waitForSelector('#nearlist button, #nearlist .msg:not(:empty)', { timeout: 15000 }); await p.waitForTimeout(3000);
    const names = await p.$$eval('#nearlist .tx', (e) => e.map((x) => x.textContent));
    const failMsg = await p.textContent('#nearlist .msg').catch(() => '');
    if (!names.length && /לא זמין|נכשל/.test(failMsg || '')) ok('pharmacy: provider down is reported honestly (live data not checked this run)', true, failMsg);
    else ok('pharmacy list: no clothing, toy, salon or optics shops (the reported bug)', names.length > 0 && !names.some((n) => /fashion|toy|צעצוע|מספר|salon|אופטיק|optic|בגד|אופן|chocolat|גלריה|gallery/i.test(n)), names.slice(0, 10).join(', '));
    await p.screenshot({ path: `${OUT}/audit-2-pharmacy.png` });
    await p.keyboard.press('Escape');
  }
  ok('no page errors', errs.length === 0, errs.join(' | '));
  await ctx.close();

  // --- stored Area A off is shown as off
  const GEO = { geolocation: { latitude: 32.0853, longitude: 34.7818, accuracy: 8 }, permissions: ['geolocation'] };
  const c2 = await br.newContext({ viewport: { width: 400, height: 800 }, locale: 'he-IL', ...GEO });
  await c2.addInitScript(() => localStorage.setItem('hn_opts', JSON.stringify({ areas: false })));
  const p2 = await c2.newPage(); await p2.goto(B + '/'); await p2.waitForTimeout(1500);
  await p2.click('#openset'); await p2.waitForTimeout(200);
  ok('a driver who turned Area A off sees it off', (await p2.getAttribute('#o-areas', 'aria-checked')) === 'false');
  await c2.close();

  // --- responsive: no sideways scroll, search and settings reachable
  for (const w of [320, 375, 414, 768, 1024, 1440]) {
    const c = await br.newContext({ viewport: { width: w, height: w < 700 ? 740 : 900 }, locale: 'he-IL', ...GEO });
    const pg = await c.newPage(); await pg.goto(B + '/'); await pg.waitForTimeout(1500);
    const r = await pg.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
    await pg.click('#openset'); await pg.waitForTimeout(250);
    const sheet = await pg.evaluate(() => { const b = document.querySelector('#setsheet').getBoundingClientRect(); return { l: b.left, r: b.right, sw: document.documentElement.scrollWidth }; });
    ok(`${w}px: no horizontal overflow, settings fit`, r.sw <= r.cw && sheet.l >= -1 && sheet.r <= w + 1 && sheet.sw <= r.cw, JSON.stringify({ ...r, ...sheet }));
    if (w === 320) await pg.screenshot({ path: `${OUT}/audit-3-320.png` });
    await c.close();
  }
  await br.close();
  const bad = checks.filter((x) => !x).length;
  console.log(bad ? `\n${bad} FAILED` : '\nALL OK');
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
