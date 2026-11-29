#!/usr/bin/env node
/**
 * Builds the HeyNav Android app (APK) with all of Israel inside it: the app page, map tiles
 * (MBTiles from Planetiler), the offline road graph and search index, map fonts and icons.
 * No Gradle: aapt2, javac, d8, zipalign and apksigner from the Android SDK.
 *
 *   ANDROID_HOME=/home/user/android-sdk OFFLINE=/home/user/offline node scripts/apk/build.cjs
 *
 * Needs (see scripts/offline/README.md): $OFFLINE/out/graph.bin, $OFFLINE/out/search.json,
 * $OFFLINE/israel.mbtiles, and network access to tiles.openfreemap.org for fonts and icons.
 */
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const esbuild = require('esbuild');

const ROOT = path.resolve(__dirname, '../..');
const SDK = process.env.ANDROID_HOME || '/home/user/android-sdk';
const OFF = process.env.OFFLINE || '/home/user/offline';
const OUT = process.env.APK_OUT || path.join(OFF, 'apk');
const BT = path.join(SDK, 'build-tools', fs.readdirSync(path.join(SDK, 'build-tools')).sort().pop());
const JAR = path.join(SDK, 'platforms', fs.readdirSync(path.join(SDK, 'platforms')).sort().pop(), 'android.jar');
const ORIGIN = 'https://appassets.androidplatform.net';
const OFM = 'https://tiles.openfreemap.org';
const run = (cmd, args, opts = {}) => execFileSync(cmd, args, { stdio: 'inherit', ...opts });
const get = (url) => execFileSync('curl', ['-sSfL', '--max-time', '60', url], { maxBuffer: 50e6 });
const step = (s) => console.log('\n== ' + s);

fs.rmSync(OUT, { recursive: true, force: true });
const A = path.join(OUT, 'assets');
fs.mkdirSync(path.join(A, 'offline'), { recursive: true });

step('app page, vendor files and offline bundle');
run('node', [path.join(ROOT, 'scripts/embed-assets.cjs')], { cwd: ROOT });
esbuild.buildSync({ entryPoints: [path.join(ROOT, 'src/offline/bundle.ts')], bundle: true, format: 'iife', platform: 'browser', target: 'es2020', minify: true, outfile: path.join(A, 'offline/offline.js') });
const render = path.join(OUT, 'render.cjs');
fs.writeFileSync(path.join(OUT, 'render-entry.ts'), `
import { appPage, iconSvg, manifest } from '${ROOT}/src/page';
import { ASSETS } from '${ROOT}/src/assets.gen';
import * as fs from 'fs';
const dir = process.argv[2];
for (const lang of ['he', 'en'] as const) {
  const html = appPage(lang, '${ORIGIN}').replaceAll('{{NONCE}}', 'apk')
    .replace('<script type="module"', '<script nonce="apk">window.HN_APK=1</script><script src="/offline/offline.js"></script><script nonce="apk">HNOffline.warm()</script><script type="module"');
  fs.writeFileSync(dir + '/index-' + lang + '.html', html);
}
fs.writeFileSync(dir + '/icon.svg', iconSvg());
fs.writeFileSync(dir + '/manifest.webmanifest', JSON.stringify(manifest('he')));
for (const [k, v] of Object.entries(ASSETS)) {
  fs.mkdirSync(dir + '/' + k.split('/').slice(0, -1).join('/'), { recursive: true });
  fs.writeFileSync(dir + '/' + k, v.b64 != null ? Buffer.from(v.b64, 'base64') : v.text!);
}
`);
esbuild.buildSync({ entryPoints: [path.join(OUT, 'render-entry.ts')], bundle: true, platform: 'node', format: 'cjs', outfile: render, logLevel: 'error' });
run('node', [render, A]);

step('map styles, fonts and icons (local copies)');
const fonts = new Set(['Noto Sans Regular']);
fs.mkdirSync(path.join(A, 'styles'), { recursive: true });
for (const name of ['positron', 'dark']) {
  const st = JSON.parse(get(`${OFM}/styles/${name}`).toString());
  st.sources = { openmaptiles: { type: 'vector', tiles: [`${ORIGIN}/tiles/{z}/{x}/{y}.pbf`], minzoom: 0, maxzoom: 14, attribution: '© OpenMapTiles © OpenStreetMap contributors' } };
  st.layers = st.layers.filter((l) => !l.source || l.source === 'openmaptiles');
  st.glyphs = `${ORIGIN}/glyphs/{fontstack}/{range}.pbf`;
  st.sprite = `${ORIGIN}/sprites/ofm`;
  for (const l of st.layers) for (const f of (l.layout && Array.isArray(l.layout['text-font']) ? l.layout['text-font'] : [])) fonts.add(f);
  fs.writeFileSync(path.join(A, 'styles', name + '.json'), JSON.stringify(st));
}
fs.mkdirSync(path.join(A, 'sprites'), { recursive: true });
for (const f of ['ofm.json', 'ofm.png', 'ofm@2x.json', 'ofm@2x.png']) fs.writeFileSync(path.join(A, 'sprites', f), get(`${OFM}/sprites/ofm_f384/${f}`));
// Latin, Hebrew, punctuation and symbols (Armenian, Cyrillic and Greek too, for names on the map)
const RANGES = [0, 256, 512, 768, 1024, 1280, 1536, 7936, 8192, 8448, 8704, 9472, 9728, 64256, 65024, 65280];
for (const font of fonts) {
  const dir = path.join(A, 'glyphs', font);
  fs.mkdirSync(dir, { recursive: true });
  for (const r of RANGES) {
    const range = `${r}-${r + 255}`;
    try { fs.writeFileSync(path.join(dir, range + '.pbf'), get(`${OFM}/fonts/${encodeURIComponent(font)}/${range}.pbf`)); } catch { /* not every range exists */ }
  }
}
console.log('fonts:', [...fonts].join(', '));

step('Israel: map tiles, road graph, search index');
fs.copyFileSync(path.join(OFF, 'israel.mbtiles'), path.join(A, 'israel.mbtiles'));
fs.copyFileSync(path.join(OFF, 'out/graph.bin'), path.join(A, 'offline/graph.bin'));
fs.copyFileSync(path.join(OFF, 'out/search.json'), path.join(A, 'offline/search.json'));

step('launcher icons');
const res = path.join(OUT, 'res');
fs.cpSync(path.join(ROOT, 'android/res'), res, { recursive: true });
const icons = path.join(OUT, 'icons.cjs');
fs.writeFileSync(icons, `
const { chromium } = require('playwright'); const fs = require('fs');
(async () => { const b = await chromium.launch(); const p = await b.newPage();
  const svg = fs.readFileSync(${JSON.stringify(path.join(A, 'icon.svg'))}, 'utf8');
  for (const [d, s] of [['mdpi', 48], ['hdpi', 72], ['xhdpi', 96], ['xxhdpi', 144], ['xxxhdpi', 192]]) {
    await p.setViewportSize({ width: s, height: s });
    await p.setContent('<style>html,body{margin:0;background:transparent}svg{width:' + s + 'px;height:' + s + 'px;display:block}</style>' + svg);
    fs.mkdirSync(${JSON.stringify(res)} + '/mipmap-' + d, { recursive: true });
    await p.screenshot({ path: ${JSON.stringify(res)} + '/mipmap-' + d + '/ic_launcher.png', omitBackground: true });
  }
  await b.close(); })();
`);
run('node', [icons]);

step('compile and package');
const B = path.join(OUT, 'build');
fs.mkdirSync(path.join(B, 'classes'), { recursive: true });
run(path.join(BT, 'aapt2'), ['compile', '--dir', res, '-o', path.join(B, 'res.zip')]);
const versionCode = String(Math.floor(Date.now() / 60000) % 2000000000);
run(path.join(BT, 'aapt2'), ['link', '-o', path.join(B, 'app.unaligned.apk'), '-I', JAR, '--manifest', path.join(ROOT, 'android/AndroidManifest.xml'),
  '-A', A, '--java', path.join(B, 'gen'), '--version-code', versionCode, '--version-name', '1.0.' + versionCode,
  '-0', 'mbtiles', '-0', 'bin', '-0', 'png', '-0', 'woff2', '-0', 'pbf', path.join(B, 'res.zip')]);
const srcs = [];
const walk = (d) => { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else if (p.endsWith('.java')) srcs.push(p); } };
walk(path.join(ROOT, 'android/src')); walk(path.join(B, 'gen'));
run('javac', ['-source', '11', '-target', '11', '-encoding', 'UTF-8', '-classpath', JAR, '-d', path.join(B, 'classes'), ...srcs]);
const classes = []; const walkc = (d) => { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walkc(p); else if (p.endsWith('.class')) classes.push(p); } };
walkc(path.join(B, 'classes'));
run(path.join(BT, 'd8'), ['--release', '--min-api', '24', '--lib', JAR, '--output', B, ...classes]);
run('zip', ['-q', '-j', path.join(B, 'app.unaligned.apk'), path.join(B, 'classes.dex')]);
run(path.join(BT, 'zipalign'), ['-f', '-p', '4', path.join(B, 'app.unaligned.apk'), path.join(B, 'app.aligned.apk')]);

step('sign');
const ks = process.env.APK_KEYSTORE || path.join(OFF, 'heynav-test.keystore');
if (!fs.existsSync(ks)) run('keytool', ['-genkeypair', '-keystore', ks, '-alias', 'heynav', '-keyalg', 'RSA', '-keysize', '2048', '-validity', '10000', '-storepass', 'heynav-test', '-keypass', 'heynav-test', '-dname', 'CN=HeyNav test build']);
const apk = path.join(OUT, 'HeyNav-Israel.apk');
run(path.join(BT, 'apksigner'), ['sign', '--ks', ks, '--ks-pass', 'pass:heynav-test', '--key-pass', 'pass:heynav-test', '--out', apk, path.join(B, 'app.aligned.apk')]);
run(path.join(BT, 'apksigner'), ['verify', apk]);
console.log('\nAPK:', apk, (fs.statSync(apk).size / 1e6).toFixed(1) + ' MB');
