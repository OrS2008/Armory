// Optional account: sign up with email + password, confirm with the emailed code (MAIL_DEV keeps it
// in the local KV), then the profile (nickname, avatar); favourites follow to another device;
// forgot password; delete the account.
const { chromium, devices } = require('playwright');
const { execFileSync } = require('child_process');
const devCode = (email) => JSON.parse(execFileSync('npx', ['wrangler', 'kv', 'key', 'get', 'devmail:' + email, '--binding', 'REPORTS', '--local'], { cwd: __dirname + '/..' }).toString()).code;
const B = process.env.BASE || 'http://127.0.0.1:8795';
const OUT = process.env.OUT || __dirname;
const checks = [];
const ok = (n, c, x = '') => { checks.push(!!c); console.log((c ? '  ✅ ' : '  ❌ ') + n + (x ? ' — ' + x : '')); };
(async () => {
  const br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const email = 'qa' + Date.now().toString(36) + '@example.com', pw = 'qa-pass-' + Math.random().toString(36).slice(2);
  const dev = (favs) => br.newContext({ ...devices['iPhone 13'], locale: 'he-IL', geolocation: { latitude: 32.0853, longitude: 34.7818, accuracy: 8 }, permissions: ['geolocation'] })
    .then(async (c) => { await c.addInitScript((f) => { localStorage.setItem('hn_muted', 'true'); localStorage.setItem('hn_theme', '"light"'); if (f) localStorage.setItem('hn_favs', JSON.stringify(f)); }, favs); return c; });
  const c1 = await dev([{ name: 'קניון עזריאלי', detail: 'תל אביב', lon: 34.7925, lat: 32.0745 }]);
  const p = await c1.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(B + '/'); await p.waitForTimeout(2500);
  await p.click('#openset'); await p.waitForTimeout(300);
  ok('settings start with the account (not signed in)', /לא מחובר/.test(await p.textContent('#acctname')));
  await p.click('#acctbtn'); await p.click('#aalt'); await p.waitForTimeout(200);
  const vis = await p.evaluate(() => [...document.querySelectorAll('#acctform label')].filter((l) => !l.hidden).map((l) => l.querySelector('input').id));
  ok('sign-up is only email and password', JSON.stringify(vis) === '["au","ap"]', JSON.stringify(vis));
  await p.fill('#au', email); await p.fill('#ap', 'short'); await p.click('#ago'); await p.waitForTimeout(600);
  ok('short password refused with a clear message', /8 תווים/.test(await p.textContent('#aerr')));
  await p.fill('#ap', pw);
  await p.screenshot({ path: `${OUT}/acct-1-signup.png` });
  await p.click('#ago'); await p.waitForTimeout(1500);
  ok('code screen: tells where the code went', await p.isVisible('#ac') && /qa\*\*\*@example\.com/.test(await p.textContent('#amsg')), await p.textContent('#amsg'));
  await p.screenshot({ path: `${OUT}/acct-2-code.png` });
  await p.fill('#ac', devCode(email)); await p.click('#ago'); await p.waitForTimeout(1500);
  ok('confirmed: the profile opens with a welcome', await p.isVisible('#profsheet') && await p.isVisible('#pwelcome'));
  await p.fill('#pn', 'אור הנהג');
  await p.click('#avemoji button:nth-child(9)'); await p.click('#avcolor button:nth-child(3)'); await p.waitForTimeout(200);
  await p.screenshot({ path: `${OUT}/acct-3-profile.png` });
  await p.click('#profform button[type=submit]'); await p.waitForTimeout(1200);
  await p.click('#openset'); await p.waitForTimeout(300);
  ok('settings show the avatar, nickname and points', (await p.textContent('#acctname')) === 'אור הנהג' && (await p.textContent('#acctav')) === '🦊' && /0 נקודות/.test(await p.textContent('#acctsub')));
  await p.screenshot({ path: `${OUT}/acct-4-settings.png` });
  // another device, empty: sign in, favourites and profile arrive
  const c2 = await dev(null); const q = await c2.newPage();
  await q.goto(B + '/'); await q.waitForTimeout(2000);
  await q.click('#openset'); await q.click('#acctbtn'); await q.fill('#au', email); await q.fill('#ap', 'wrong-pass-xx'); await q.click('#ago'); await q.waitForTimeout(800);
  ok('wrong password refused', /שגויים/.test(await q.textContent('#aerr')));
  await q.fill('#ap', pw); await q.click('#ago'); await q.waitForTimeout(1500);
  const favs = await q.evaluate(() => JSON.parse(localStorage.getItem('hn_favs') || '[]'));
  ok('favourites follow the account to another device', favs.some((f) => f.name === 'קניון עזריאלי'), JSON.stringify(favs));
  await q.click('#openset'); await q.waitForTimeout(200);
  ok('…and the profile too', (await q.textContent('#acctname')) === 'אור הנהג');
  await q.click('#acctbtn'); await q.waitForTimeout(300); await q.click('#psignout'); await q.waitForTimeout(800);
  await q.click('#openset'); await q.waitForTimeout(200);
  ok('sign out from the profile', /לא מחובר/.test(await q.textContent('#acctname')));
  // forgot password → code by email → new password
  await q.click('#acctbtn'); await q.click('#aforgot'); await q.fill('#au', email); await q.click('#ago'); await q.waitForTimeout(1200);
  await q.fill('#ac', devCode(email)); await q.fill('#ap', pw + '-new'); await q.click('#ago'); await q.waitForTimeout(1500);
  await q.click('#openset'); await q.waitForTimeout(300);
  ok('password reset with the emailed code signs in', (await q.textContent('#acctname')) === 'אור הנהג');
  // delete the account
  await q.click('#acctbtn'); await q.waitForTimeout(300);
  await q.click('#profsheet details.danger summary'); await q.fill('#pdel', pw + '-new'); await q.click('#delform button[type=submit]'); await q.waitForTimeout(1200);
  await q.click('#openset'); await q.waitForTimeout(200);
  ok('account deleted', /לא מחובר/.test(await q.textContent('#acctname')));
  ok('no page errors', !errs.length, errs.join(' | '));
  await br.close();
  console.log(checks.every(Boolean) ? 'ALL OK' : 'SOME FAILED'); process.exit(checks.every(Boolean) ? 0 : 1);
})();
