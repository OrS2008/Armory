import { describe, expect, it } from 'vitest';
import { resample, segmentsFrom, speedLimits } from '../src/limits';
import { fromPhoton, fromTomTom, tidy } from '../src/near';
import { createTrip, readTrip, updateTrip, validId } from '../src/trips';
import { tripPage } from '../src/share';
import { KINDS } from '../src/reports';
import { dict } from '../src/i18n';
import { appPage } from '../src/page';

/** In-memory KV good enough for get/put with json. */
function fakeKV() {
  const m = new Map<string, string>();
  return {
    m,
    async get(k: string, t?: string) { const v = m.get(k); return v == null ? null : t === 'json' ? JSON.parse(v) : v; },
    async put(k: string, v: string) { m.set(k, v); },
    async delete(k: string) { m.delete(k); },
  } as unknown as KVNamespace & { m: Map<string, string> };
}

describe('speed limits', () => {
  it('resample keeps spacing and both ends, and caps the length', () => {
    const line: [number, number][] = [];
    for (let i = 0; i <= 1000; i++) line.push([34.78 + i * 0.0001, 32.08]); // ~9.4 m apart, ~9.4 km
    const r = resample(line, 20);
    expect(r[0]).toEqual(line[0]);
    expect(r.length).toBeGreaterThan(300); // every third point (~28 m)
    expect(r.length).toBeLessThan(400);
    expect(resample(line, 20, 2000).length).toBeLessThan(110);
  });
  it('merges neighbouring edges with the same limit and skips unknown ones', () => {
    const shape: [number, number][] = [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [5, 0]];
    const segs = segmentsFrom(shape, [
      { speed_limit: 50, begin_shape_index: 0, end_shape_index: 1 },
      { speed_limit: 50, begin_shape_index: 1, end_shape_index: 2 },
      { begin_shape_index: 2, end_shape_index: 3 },
      { speed_limit: 90, begin_shape_index: 3, end_shape_index: 5 },
      { speed_limit: 'unlimited', begin_shape_index: 5, end_shape_index: 5 },
    ]);
    expect(segs).toEqual([[0, 0, 2, 0, 50], [3, 0, 5, 0, 90]]);
  });
});

describe('nearby places', () => {
  it('Photon and TomTom results become distance-sorted, de-duplicated places', () => {
    const at: [number, number] = [34.78, 32.08];
    const p = fromPhoton([
      { geometry: { coordinates: [34.79, 32.08] }, properties: { name: 'Far lot', street: 'Herzl', city: 'TLV' } },
      { geometry: { coordinates: [34.781, 32.08] }, properties: { name: 'Near lot', street: '1184' } },
      { geometry: { coordinates: [34.781, 32.08] }, properties: { name: 'Dup' } },
    ], at);
    const t = fromTomTom([{ position: { lat: 32.0805, lon: 34.78 }, poi: { name: 'TT' }, address: { streetName: 'Ibn Gabirol', streetNumber: '5', municipality: 'Tel Aviv' } }], at);
    const out = tidy([...p, ...t]);
    expect(out.map((x) => x.name)).toEqual(['TT', 'Near lot', 'Far lot']);
    expect(out[1]!.detail).toBe(''); // a bare-number street is no use to a driver
    expect(out[0]!.detail).toBe('Ibn Gabirol 5, Tel Aviv');
    expect(out[2]!.dist).toBeGreaterThan(900);
  });
});

describe('share my drive', () => {
  it('creates, updates only with the token, hides the token, ends', async () => {
    const kv = fakeKV();
    const now = Date.now();
    const t = await createTrip(kv, { dest: { name: 'Home', lon: 34.8, lat: 32.1 }, pos: [34.78, 32.08], eta: now + 600e3, rem: 5000 }, now);
    expect(t && validId(t.id)).toBe(true);
    expect(await updateTrip(kv, t!.id, { tok: 'nope', pos: [1, 1] })).toBeNull();
    expect(await updateTrip(kv, t!.id, { tok: t!.tok, pos: [34.79, 32.09], rem: 1200 })).toBe(true);
    const pub = await readTrip(kv, t!.id);
    expect(pub && 'tok' in pub).toBe(false);
    expect(pub!.pos).toEqual([34.79, 32.09]);
    expect(pub!.rem).toBe(1200);
    await updateTrip(kv, t!.id, { tok: t!.tok, done: true });
    expect((await readTrip(kv, t!.id))!.done).toBe(true);
    expect(await createTrip(kv, { dest: { name: 'x', lon: 999, lat: 0 } })).toBeNull();
    expect(validId('../../x')).toBe(false);
  });
  it('the viewer page carries the id and no secrets', () => {
    const html = tripPage('he', 'abcdef123456');
    expect(html).toContain('"abcdef123456"');
    expect(html).toContain('{{NONCE}}');
    expect(html).not.toMatch(/tok/);
  });
});

describe('client and strings', () => {
  it('every new report kind has a label in both languages', () => {
    for (const k of KINDS) { expect(dict('he')[`rep_${k}` as never]).toBeTruthy(); expect(dict('en')[`rep_${k}` as never]).toBeTruthy(); }
  });
  it('the page script has no unresolved template text and parses', () => {
    for (const lang of ['he', 'en'] as const) {
      const html = appPage(lang, 'https://x');
      expect(html).not.toContain('undefined</');
      expect(html).not.toMatch(/\$\{t\./);
      const js = html.split('<script type="module" nonce="{{NONCE}}">')[1]!.split('</script>')[0]!.replace(/^import .*$/m, '');
      expect(() => new Function('ml', js)).not.toThrow();
    }
  });
});

describe.skipIf(!process.env.NODE_USE_ENV_PROXY)('speed limits (live Valhalla)', () => {
  it('Ayalon / Namir in Tel Aviv have posted limits', async () => {
    const r = await fetch('https://router.project-osrm.org/route/v1/driving/34.7818,32.0853;34.8380,32.1090?overview=full&geometries=geojson');
    const line = ((await r.json()) as { routes: { geometry: { coordinates: [number, number][] } }[] }).routes[0]!.geometry.coordinates;
    const segs = await speedLimits(line, 'HeyNav-test');
    console.log(JSON.stringify(segs));
    expect(segs.length).toBeGreaterThan(0);
    expect(segs.every((x) => x[4] >= 20 && x[4] <= 120)).toBe(true);
  }, 30000);
});
