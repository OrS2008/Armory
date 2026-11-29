// Saved places: favourites (add, no duplicates, rename, remove, a full list refuses instead of
// dropping one), home and work (set, rename, remove), all kept after a reload; with an account,
// a place removed on one device does not come back from another. Local server only (BASE),
// MAIL_DEV keeps the sign-up code in the local KV.
const { chromium, devices } = require('playwright');
const { execFileSync } = require('child_process');
const devCode = (email) => JSON.parse(execFileSync('npx', ['wrangler', 'kv', 'key', 'get', 'devmail:' + email, '--binding', 'REPORTS', '--local'], { cwd: __dirname + '/..' }).toString()).code;
const B = process.env.BASE || 'http://127.0.0.1:8795';
const checks = [];
const ok = (n, c, x = '') => { checks.push(!!c); console.log((c ? '  ✅ ' : '  ❌ ') + n + (x ? ' — ' + x : '')); };
const ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const AZ = { name: 'קניון עזריאלי', detail: 'תל אביב', lon: 34.7925, lat: 32.0745 };
const DZ = { name: 'דיזנגוף סנטר', detail: 'תל אביב', lon: 34.7748, lat: 32.0754 };

(async () => {
  const br = await chromium.launch({ args: ARGS });
  const device = async (seed) => {
    const c = await br.newContext({ ...devices['iPhone 13'], locale: 'he-IL', geolocation: { latitude: 32.0853, longitude: 34.7818, accuracy: 8 }, permissions: ['geolocation'] });
    await c.addInitScript((s) => { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.clear(); localStorage.setItem('hn_muted', 'true'); for (const [k, v] of Object.entries(s || {})) localStorage.setItem(k, JSON.stringify(v)); } }, seed);
    const p = await c.newPage(); p.errs = []; p.on('pageerror', (e) => p.errs.push(e.message));
    await p.goto(B + '/'); await p.waitForTimeout(2200); return p;
  };
  const ls = (p, k) => p.evaluate((x) => JSON.parse(localStorage.getItem(x) || 'null'), k);
  const pick = async (p, place) => { await p.evaluate((x) => window.__hn.choose(x), place); await p.waitForTimeout(2500); };

  const p = await device();
  await p.click('#pfavs'); await p.waitForTimeout(250);
  ok('empty state explains how to save, and that places stay on this device', /עוד אין מועדפים/.test(await p.textContent('#favlist')) && /רק במכשיר הזה/.test(await p.textContent('#favlist')));
  await p.keyboard.press('Escape');
  await pick(p, AZ); await p.click('#pfav'); await p.waitForTimeout(200);
  ok('save a favourite', (await ls(p, 'hn_favs')).length === 1 && (await p.getAttribute('#pfav', 'aria-pressed')) === 'true');
  await p.click('#pmore'); await p.click('#sethome'); await p.waitForTimeout(200);
  ok('set home from the destination', (await ls(p, 'hn_home'))?.name === AZ.name);
  await p.click('#pfav'); await p.waitForTimeout(150); await p.click('#pfav'); await p.waitForTimeout(150);
  ok('saving the same place again is not a duplicate', (await ls(p, 'hn_favs')).length === 1);
  await p.evaluate(() => window.__hn.cancel && window.__hn.cancel()); await p.goto(B + '/'); await p.waitForTimeout(2000);

  await p.click('#pfavs'); await p.waitForTimeout(250);
  const rows = await p.$$eval('#favlist .frow .tx', (e) => e.map((x) => x.textContent));
  ok('sheet lists home and the favourite (kept after reload)', rows.includes(AZ.name) && rows.length >= 2, rows.join(' | '));
  // rename the favourite (second row: first is home)
  await p.click('#favlist .frow:nth-of-type(3) .fa:nth-of-type(1)').catch(async () => { const b = await p.$$('#favlist .frow'); await (await b[b.length - 1].$('.fa')).click(); });
  await p.waitForTimeout(150);
  await p.fill('#favlist .frename', 'הקניון שלי'); await p.keyboard.press('Enter'); await p.waitForTimeout(250);
  ok('rename a favourite', (await ls(p, 'hn_favs'))[0].name === 'הקניון שלי', (await ls(p, 'hn_favs'))[0].name);
  ok('the sheet stays open after renaming', await p.isVisible('#favsheet'));
  // rename home, then remove it
  await (await p.$$('#favlist .frow'))[0].$('.fa').then((b) => b.click()); await p.waitForTimeout(150);
  await p.fill('#favlist .frename', 'הבית'); await p.keyboard.press('Enter'); await p.waitForTimeout(250);
  ok('rename home', (await ls(p, 'hn_home'))?.name === 'הבית');
  await (await p.$$('#favlist .frow'))[0].$$('.fa').then((b) => b[1].click()); await p.waitForTimeout(250);
  ok('remove home', (await ls(p, 'hn_home')) === null && /כדי לקבוע בית/.test(await p.textContent('#favlist')));
  const favRow = (await p.$$('#favlist .frow')).find(Boolean);
  await favRow.$$('.fa').then((b) => b[1].click()); await p.waitForTimeout(250);
  ok('remove a favourite', (await ls(p, 'hn_favs')).length === 0);
  ok('action buttons are real buttons with names (keyboard and screen readers)', await p.evaluate(() => [...document.querySelectorAll('#favlist .fa')].every((b) => b.tagName === 'BUTTON' && b.getAttribute('aria-label'))));
  await p.keyboard.press('Escape');
  for (const e of p.errs) console.log('   page error:', e);
  ok('no page errors', !p.errs.length);

  // full list: refuses, never drops an old one
  const many = Array.from({ length: 50 }, (_, i) => ({ name: 'P' + i, detail: '', lon: 34.7 + i * 0.001, lat: 32.0 }));
  const q = await device({ hn_favs: many });
  await pick(q, DZ); await q.click('#pfav'); await q.waitForTimeout(250);
  const after = await ls(q, 'hn_favs');
  ok('a full list (50) refuses a new favourite with a message, keeps all 50', after.length === 50 && after[49].name === 'P49' && /הסר אחד/.test(await q.textContent('#toast')));

  // account: a place removed on device 2 does not come back from device 1
  const email = 'fav' + Date.now().toString(36) + '@example.com', pw = 'fav-pass-' + Math.random().toString(36).slice(2);
  const a = await device({ hn_favs: [AZ, DZ] });
  await a.click('#openset'); await a.click('#acctbtn'); await a.click('#aalt');
  await a.fill('#au', email); await a.fill('#ap', pw); await a.click('#ago'); await a.waitForTimeout(1500);
  await a.fill('#ac', devCode(email)); await a.click('#ago'); await a.waitForTimeout(1500);
  await a.keyboard.press('Escape');
  const signIn = async (pg) => { await pg.click('#openset'); await pg.click('#acctbtn'); await pg.fill('#au', email); await pg.fill('#ap', pw); await pg.click('#ago'); await pg.waitForTimeout(1800); await pg.keyboard.press('Escape'); };
  const b = await device();
  await signIn(b);
  ok('second device gets both favourites from the account', (await ls(b, 'hn_favs')).length === 2);
  await b.click('#pfavs'); await b.waitForTimeout(200);
  ok('signed in: the sheet says places follow the account', /בכל מכשיר שמחובר/.test(await b.textContent('#favlist')));
  const r = (await b.$$('#favlist .frow')).filter(Boolean);
  await r[r.length - 1].$$('.fa').then((x) => x[1].click()); await b.waitForTimeout(1500); // pushed after 0.8 s
  ok('removed on device 2', (await ls(b, 'hn_favs')).length === 1);
  await a.reload(); await a.waitForTimeout(2500);
  ok('device 1 reloads: the removed place does not come back', (await ls(a, 'hn_favs')).length === 1, JSON.stringify((await ls(a, 'hn_favs')).map((x) => x.name)));
  await b.reload(); await b.waitForTimeout(2500);
  ok('device 2 reloads: still one', (await ls(b, 'hn_favs')).length === 1);
  // clean up the test account
  await b.click('#openset'); await b.click('#acctbtn'); await b.waitForTimeout(300);
  await b.fill('#pdel', pw); await b.click('#delform button[type=submit]'); await b.waitForTimeout(1200);
  await br.close();
  const bad = checks.filter((x) => !x).length;
  console.log(bad ? `\n${bad} FAILED` : '\nALL OK');
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
