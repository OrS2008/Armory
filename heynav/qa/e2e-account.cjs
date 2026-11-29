// Optional account: sign up with an email, confirm with the emailed code (MAIL_DEV keeps it in the
// local KV), favourites follow you to another device, forgot password, sign out.
const { chromium, devices } = require('playwright');
const { execFileSync } = require('child_process');
const devCode = (email) => JSON.parse(execFileSync('npx', ['wrangler', 'kv', 'key', 'get', 'devmail:' + email, '--binding', 'REPORTS', '--local'], { cwd: __dirname + '/..' }).toString()).code;
const B = process.env.BASE || 'http://127.0.0.1:8795';
const OUT = process.env.OUT || __dirname;
const checks = [];
const ok = (n, c, x = '') => { checks.push(!!c); console.log((c ? '  ✅ ' : '  ❌ ') + n + (x ? ' — ' + x : '')); };
(async () => {
  const br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const name = 'qa' + Date.now().toString(36), pw = 'qa-pass-' + Math.random().toString(36).slice(2), email = name + '@example.com';
  const dev = (favs) => br.newContext({ ...devices['iPhone 13'], locale: 'he-IL', geolocation: { latitude: 32.0853, longitude: 34.7818, accuracy: 8 }, permissions: ['geolocation'] })
    .then(async (c) => { await c.addInitScript((f) => { localStorage.setItem('hn_muted', 'true'); localStorage.setItem('hn_theme', '"light"'); if (f) localStorage.setItem('hn_favs', JSON.stringify(f)); }, favs); return c; });
  const c1 = await dev([{ name: 'קניון עזריאלי', detail: 'תל אביב', lon: 34.7925, lat: 32.0745 }]);
  const p = await c1.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(B + '/'); await p.waitForTimeout(2500);
  await p.click('#openset'); await p.waitForTimeout(300);
  ok('settings start with the account (not signed in)', /לא מחובר/.test(await p.textContent('#acctname')));
  await p.screenshot({ path: `${OUT}/acct-1-settings.png` });
  await p.click('#acctbtn'); await p.waitForTimeout(300);
  await p.click('#aalt'); await p.waitForTimeout(200);
  ok('sign-up asks for username, email, password', await p.isVisible('#ae') && await p.isVisible('#au') && await p.isVisible('#ap'));
  await p.fill('#au', name); await p.fill('#ae', email); await p.fill('#ap', 'short');
  await p.click('#ago'); await p.waitForTimeout(600);
  ok('short password refused with a clear message', /8 תווים/.test(await p.textContent('#aerr')));
  await p.screenshot({ path: `${OUT}/acct-2-form.png` });
  await p.fill('#ap', pw); await p.click('#ago'); await p.waitForTimeout(1500);
  ok('code screen: tells where the code went', await p.isVisible('#ac') && /na\*\*\*@example\.com|\*\*\*@example\.com/.test(await p.textContent('#amsg')), await p.textContent('#amsg'));
  await p.screenshot({ path: `${OUT}/acct-3-code.png` });
  await p.fill('#ac', devCode(email)); await p.click('#ago');
  await p.waitForFunction(() => document.querySelector('#acctsheet').hidden, null, { timeout: 15000 }).catch(() => {});
  await p.waitForTimeout(1500);
  await p.click('#openset'); await p.waitForTimeout(300);
  ok('confirmed and signed in: hello and points', new RegExp('שלום ' + name).test(await p.textContent('#acctname')) && /0 נקודות/.test(await p.textContent('#acctsub')));
  await p.screenshot({ path: `${OUT}/acct-4-signedin.png` });
  // another device, empty: sign in, the favourite arrives
  const c2 = await dev(null); const q = await c2.newPage();
  await q.goto(B + '/'); await q.waitForTimeout(2000);
  await q.click('#openset'); await q.click('#acctbtn'); await q.fill('#au', email); await q.fill('#ap', 'wrong-pass-xx'); await q.click('#ago'); await q.waitForTimeout(800);
  ok('wrong password refused', /שגויים/.test(await q.textContent('#aerr')));
  await q.fill('#ap', pw); await q.click('#ago'); await q.waitForTimeout(1500);
  const favs = await q.evaluate(() => JSON.parse(localStorage.getItem('hn_favs') || '[]'));
  ok('favourites follow the account to another device', favs.some((f) => f.name === 'קניון עזריאלי'), JSON.stringify(favs));
  await q.click('#openset'); await q.click('#acctbtn'); await q.waitForTimeout(800);
  ok('sign out', /לא מחובר/.test(await q.textContent('#acctname')));
  // forgot password → code by email → new password
  await q.click('#acctbtn'); await q.click('#aforgot'); await q.fill('#au', name); await q.click('#ago'); await q.waitForTimeout(1200);
  await q.screenshot({ path: `${OUT}/acct-5-reset.png` });
  await q.fill('#ac', devCode(email)); await q.fill('#ap', pw + '-new'); await q.click('#ago'); await q.waitForTimeout(1500);
  await q.click('#openset'); await q.waitForTimeout(300);
  ok('password reset with the emailed code signs in', new RegExp('שלום ' + name).test(await q.textContent('#acctname')));
  ok('no page errors', !errs.length, errs.join(' | '));
  await br.close();
  console.log(checks.every(Boolean) ? 'ALL OK' : 'SOME FAILED'); process.exit(checks.every(Boolean) ? 0 : 1);
})();
