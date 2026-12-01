// While driving, businesses are on the map with their names (main and everyday places; the
// smallest only when browsing), and tapping one opens its card with "navigate instead" / "add a
// stop". Local server only (BASE).
const { chromium, devices } = require('playwright');
const B = process.env.BASE || 'http://127.0.0.1:8795';
const OUT = process.env.OUT || __dirname;
const checks = [];
const ok = (n, c, x = '') => { checks.push(!!c); console.log((c ? '  ✅ ' : '  ❌ ') + n + (x ? ' — ' + x : '')); };
(async () => {
  const br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const c = await br.newContext({ ...devices['Pixel 7'], locale: 'he-IL', geolocation: { latitude: 32.0853, longitude: 34.7818, accuracy: 8 }, permissions: ['geolocation'] });
  await c.addInitScript(() => { localStorage.setItem('hn_muted', 'true'); localStorage.setItem('hn_theme', '"light"'); });
  const p = await c.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(B + '/'); await p.waitForTimeout(2500);
  await p.evaluate(() => window.__hn.choose({ name: 'דיזנגוף סנטר', detail: 'תל אביב', lon: 34.7748, lat: 32.0754 }));
  await p.waitForTimeout(3500); await p.click('#go'); await p.waitForTimeout(2500);
  const st = await p.evaluate(() => { const m = window.__hnmap; return ['hn-poi-1', 'hn-poi-2', 'hn-poi-3'].map((id) => m.getLayer(id) ? m.getLayoutProperty(id, 'visibility') : 'missing').concat([JSON.stringify(m.getFilter('hn-poi-1')).includes('match')]); });
  ok('driving: main and everyday businesses shown, the smallest hidden', st[0] === 'visible' && st[1] === 'visible' && st[2] === 'none', st.slice(0, 3).join(','));
  ok('driving: not only fuel stations any more', st[3] === false);
  await p.evaluate(() => window.__hnmap.jumpTo({ zoom: 16.6 })); await p.waitForTimeout(2500);
  const names = await p.evaluate(() => window.__hnmap.queryRenderedFeatures({ layers: ['hn-poi-1', 'hn-poi-2'] }).map((f) => f.properties.name).filter(Boolean));
  ok('business names drawn on the map while driving', names.length > 3, names.slice(0, 8).join(', '));
  await p.screenshot({ path: `${OUT}/navpois.png` });
  // tap one
  // a business in the open map (not under the bars at the top or bottom)
  const pt = await p.evaluate(() => { for (const f of window.__hnmap.queryRenderedFeatures({ layers: ['hn-poi-1', 'hn-poi-2'] })) { if (!f.properties.name) continue; const q = window.__hnmap.project(f.geometry.coordinates); const el = document.elementFromPoint(q.x, q.y); if (el && el.tagName === 'CANVAS') return [q.x, q.y, f.properties.name]; } return null; });
  if (pt) { await p.mouse.click(pt[0], pt[1]); await p.waitForTimeout(800); }
  ok('tap a business: its card opens', await p.isVisible('#placesheet'), pt && pt[2]);
  ok('card while driving: "navigate here instead" and "add as a stop"', await p.isVisible('#plgo') && await p.isVisible('#plstop'), (await p.textContent('#plgo')) + ' / ' + (await p.textContent('#plstop')));
  ok('no page errors', !errs.length, errs.join(' | '));
  await br.close();
  const bad = checks.filter((x) => !x).length;
  console.log(bad ? `\n${bad} FAILED` : '\nALL OK');
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
