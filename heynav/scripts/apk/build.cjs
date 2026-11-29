#!/usr/bin/env node
/**
 * Builds the HeyNav Android app (APK): the live site in a WebView, with the phone's voice,
 * location and screen kept on. Nothing heavy inside: maps, routes and search come from the site.
 * No Gradle: aapt2, javac, d8, zipalign and apksigner from the Android SDK.
 *
 *   ANDROID_HOME=/home/user/android-sdk node scripts/apk/build.cjs     # -> $APK_OUT/HeyNav.apk
 */
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const esbuild = require('esbuild');

const ROOT = path.resolve(__dirname, '../..');
const SDK = process.env.ANDROID_HOME || '/home/user/android-sdk';
const OFF = process.env.OFFLINE || '/home/user/offline';
const OUT = process.env.APK_OUT || path.join(OFF, 'apk');
const BT = path.join(SDK, 'build-tools', fs.readdirSync(path.join(SDK, 'build-tools')).sort().pop());
const JAR = path.join(SDK, 'platforms', fs.readdirSync(path.join(SDK, 'platforms')).sort().pop(), 'android.jar');
const run = (cmd, args, opts = {}) => execFileSync(cmd, args, { stdio: 'inherit', ...opts });
const step = (s) => console.log('\n== ' + s);

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const A = path.join(OUT, 'assets');
fs.mkdirSync(A, { recursive: true });
// the launcher icon is drawn from the same SVG as the site's
const iconEntry = path.join(OUT, 'icon-entry.ts');
fs.writeFileSync(iconEntry, `import { iconSvg } from '${ROOT}/src/page'; import * as fs from 'fs'; fs.writeFileSync(process.argv[2], iconSvg());`);
esbuild.buildSync({ entryPoints: [iconEntry], bundle: true, platform: 'node', format: 'cjs', outfile: path.join(OUT, 'icon.cjs'), logLevel: 'error' });
run('node', [path.join(OUT, 'icon.cjs'), path.join(A, 'icon.svg')]);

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
  '--java', path.join(B, 'gen'), '--version-code', versionCode, '--version-name', '1.0.' + versionCode,
  path.join(B, 'res.zip')]);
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
// The signing key lives in the project's Cloudflare KV (key build:apk-keystore), so every build, in
// any environment, signs with the same key and installs as an update over the app on the phone.
if (!fs.existsSync(ks)) {
  try {
    const b64 = execFileSync('npx', ['wrangler', 'kv', 'key', 'get', 'build:apk-keystore', '--namespace-id=24c52f6fd89b4f5ab1f505ba37424c9d', '--remote'], { cwd: ROOT, maxBuffer: 1e6 }).toString().trim();
    if (b64.length > 100) fs.writeFileSync(ks, Buffer.from(b64, 'base64'));
  } catch { console.warn('signing key not found in KV: a new one will be made (the phone must uninstall the old app once)'); }
}
if (!fs.existsSync(ks)) run('keytool', ['-genkeypair', '-keystore', ks, '-alias', 'heynav', '-keyalg', 'RSA', '-keysize', '2048', '-validity', '10000', '-storepass', 'heynav-test', '-keypass', 'heynav-test', '-dname', 'CN=HeyNav test build']);
const apk = path.join(OUT, 'HeyNav.apk');
run(path.join(BT, 'apksigner'), ['sign', '--ks', ks, '--ks-pass', 'pass:heynav-test', '--key-pass', 'pass:heynav-test', '--out', apk, path.join(B, 'app.aligned.apk')]);
run(path.join(BT, 'apksigner'), ['verify', apk]);
// publish it with the site: the app checks /api/app and offers the update (same signing key only)
fs.mkdirSync(path.join(ROOT, 'public/app'), { recursive: true });
fs.copyFileSync(apk, path.join(ROOT, 'public/app/HeyNav.apk'));
fs.writeFileSync(path.join(ROOT, 'src/app-version.gen.ts'), `/** The Android app on the site (written by scripts/apk/build.cjs). */\nexport const APP_VERSION = { code: ${versionCode}, name: '1.0.${versionCode}' };\n`);
console.log('\nAPK:', apk, (fs.statSync(apk).size / 1e6).toFixed(1) + ' MB');
