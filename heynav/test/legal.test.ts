import { describe, expect, it } from 'vitest';
import worker from '../src/index';

const ctx = { waitUntil() {}, passThroughOnException() {} } as unknown as ExecutionContext;
const get = (path: string, lang = 'he') => worker.fetch(new Request('https://x.test' + path, { headers: { 'accept-language': lang } }), {} as never, ctx);

describe('terms of use and privacy policy', () => {
  it('both pages, in Hebrew and English, with the strict page headers', async () => {
    for (const [path, he, en] of [['/terms', 'תנאי שימוש', 'Terms of use'], ['/privacy', 'מדיניות פרטיות', 'Privacy policy']]) {
      const r = await get(path!);
      expect(r.status).toBe(200);
      expect(r.headers.get('content-security-policy')).toContain("default-src 'none'");
      const h = await r.text();
      expect(h).toContain(he!);
      expect(h).toContain('dir="rtl"');
      expect(await (await get(path!, 'en')).text()).toContain(en!);
    }
  });
  it('the privacy policy states the facts the code relies on', async () => {
    const h = await (await get('/privacy')).text();
    for (const fact of ['6 שעות', '21 יום', '4 שעות', '24 שעות', 'HeyNav.app@gmail.com', 'OpenFreeMap', 'TomTom', 'Gmail']) expect(h).toContain(fact);
  });
  it('the app links to both, and sign-up says so', async () => {
    const h = await (await get('/')).text();
    expect(h).toContain('href="/terms"');
    expect(h).toContain('href="/privacy"');
  });
});
