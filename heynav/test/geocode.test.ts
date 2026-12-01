import { afterEach, describe, expect, it, vi } from 'vitest';
import { hasHouseNumber, placesFromTomTom, typedStreet } from '../src/geocode';
import worker from '../src/index';

const ctx = { waitUntil() {}, passThroughOnException() {} } as unknown as ExecutionContext;
afterEach(() => vi.unstubAllGlobals());

describe('addresses with a house number', () => {
  it('spots a house number', () => {
    expect(hasHouseNumber('הנרקיס 196 ראשון לציון')).toBe(true);
    expect(hasHouseNumber('המלאכה 14, ראש העין')).toBe(true);
    expect(hasHouseNumber('Herzl 5a Tel Aviv')).toBe(true);
    expect(hasHouseNumber('קניון עזריאלי')).toBe(false);
    expect(hasHouseNumber('כביש 6')).toBe(true); // harmless: TomTom has no building there, Photon answers
    expect(hasHouseNumber('2026')).toBe(false);
  });
  it('keeps only building-level hits', () => {
    const got = placesFromTomTom([
      { type: 'Point Address', position: { lat: 31.97, lon: 34.78 }, address: { streetName: 'הנרקיס', streetNumber: '196', municipality: 'ראשון לציון', countryCode: 'IL' } },
      { type: 'Street', position: { lat: 31.97, lon: 34.78 }, address: { streetName: 'הנרקיס', municipality: 'ראשון לציון', countryCode: 'IL' } },
    ]);
    expect(got).toEqual([{ name: 'הנרקיס 196', detail: 'ראשון לציון', lon: 34.78, lat: 31.97 }]);
  });
  it('drops another street with the same number, and the word "רחוב"', () => {
    const hit = (street: string, city: string) => ({ type: 'Point Address', position: { lat: 32, lon: 34.8 }, address: { streetName: street, streetNumber: '19', municipality: city, countryCode: 'IL' } });
    const got = placesFromTomTom([hit('רחוב ראשון לציון', 'תל אביב יפו'), hit('רחוב הנרקיס', 'ראשון לציון')], 'הנרקיס 19 ראשון לציון');
    expect(got.map((p) => p.name)).toEqual(['הנרקיס 19']);
    expect(typedStreet('המלאכה 14, ראש העין')).toBe('המלאכה');
    expect(placesFromTomTom([hit('רחוב הנרקיס', 'ראשון לציון')], 'נרקיס 19').length).toBe(1);
  });
  it('search puts the exact building first, then the map results', async () => {
    const seen: string[] = [];
    vi.stubGlobal('fetch', vi.fn(async (u: string | URL) => {
      const s = String(u); seen.push(s);
      if (s.includes('/search/2/geocode/')) return Response.json({ results: [{ type: 'Point Address', position: { lat: 32.0921, lon: 34.9604 }, address: { streetName: 'המלאכה', streetNumber: '14', municipality: 'ראש העין', countryCode: 'IL' } }] });
      return Response.json({ features: [{ geometry: { coordinates: [34.9655, 32.1093] }, properties: { name: 'המלאכה', city: 'ראש העין' } }] });
    }));
    const env = { TOMTOM_KEY: 'k', TOMTOM_BASE: 'https://tt.test', SEARCH_BASE: 'https://ph.test/api' };
    const r = await worker.fetch(new Request('https://x.test/api/search?q=' + encodeURIComponent('המלאכה 14 ראש העין') + '&lat=32.0&lon=34.8', { headers: { 'x-hn': '1' } }), env as never, ctx);
    const d = (await r.json()) as { places: { name: string; detail: string }[] };
    expect(d.places.map((p) => p.name)).toEqual(['המלאכה 14', 'המלאכה']);
    expect(seen.some((s) => s.startsWith('https://tt.test/search/2/geocode/'))).toBe(true);
  });
});

describe('businesses by name, with a place in the query', () => {
  const photon = (list: [string, string, string][]) => ({ features: list.map(([name, street, city], i) => ({ geometry: { coordinates: [34.8 + i * 0.01, 32.0] }, properties: { name, street, city, osm_key: 'shop', osm_value: 'chemist' } })) });
  const get = (q: string, env: object) => worker.fetch(new Request(`https://heynav.test/api/search?q=${encodeURIComponent(q)}&lat=32.106&lon=34.865`, { headers: { 'x-hn': '1' } }), env as never, ctx);

  it('words and matching: hyphens, quotes and double letters do not matter', async () => {
    const { queryWords, fitsAll } = await import('../src/geocode');
    expect(queryWords('סופר פארם קרית אריה')).toEqual(['סופר', 'פארם', 'קרית', 'אריה']);
    expect(fitsAll(queryWords('סופר פארם קריית אריה'), { name: 'סופר-פארם', detail: 'ז\'בוטינסקי 99, קרית אריה, פתח תקווה' })).toBe(true);
    expect(fitsAll(queryWords('מקדונלדס'), { name: "מקדונלד'ס", detail: '' })).toBe(true);
    expect(fitsAll(queryWords('סופר פארם קריית אריה'), { name: 'סופר-פארם', detail: 'חיים ויצמן 43, חולון' })).toBe(false);
  });

  it('a branch in the named area comes first, from TomTom business search', async () => {
    const asked: string[] = [];
    vi.stubGlobal('fetch', vi.fn(async (u: URL | string) => {
      const s = String(u); asked.push(s);
      if (s.includes('/poiSearch/')) return new Response(JSON.stringify({ results: [
        { position: { lat: 32.106, lon: 34.862 }, poi: { name: 'סופר-פארם' }, address: { streetName: 'ז\'בוטינסקי', streetNumber: '99', municipalitySubdivision: 'קריית אריה', municipality: 'פתח תקווה', countryCode: 'IL' } },
      ] }));
      return new Response(JSON.stringify(photon([['סופר-פארם', 'חיים ויצמן 43', 'חולון'], ['סופר-פארם', 'בני גאון', 'נתניה']])));
    }));
    const d = await (await get('סופר פארם קריית אריה', { TOMTOM_KEY: 'K', TOMTOM_BASE: 'https://tt.test', SEARCH_BASE: 'https://photon.test/api' })).json() as { places: { name: string; detail: string }[] };
    expect(d.places[0]).toMatchObject({ name: 'סופר-פארם', detail: "ז'בוטינסקי 99, קריית אריה, פתח תקווה" });
    expect(d.places.length).toBe(3);
    expect(asked.some((x) => x.includes('/poiSearch/'))).toBe(true);
  });

  it('TomTom is not asked when the free search already matches, or for a single word', async () => {
    const asked: string[] = [];
    vi.stubGlobal('fetch', vi.fn(async (u: URL | string) => { asked.push(String(u)); return new Response(JSON.stringify(photon([['ארומה', 'ראש פינה', 'פתח תקווה']]))); }));
    await get('ארומה פתח תקווה', { TOMTOM_KEY: 'K', TOMTOM_BASE: 'https://tt.test', SEARCH_BASE: 'https://photon.test/api' });
    await get('ארומה', { TOMTOM_KEY: 'K', TOMTOM_BASE: 'https://tt.test', SEARCH_BASE: 'https://photon.test/api' });
    expect(asked.some((x) => x.includes('tt.test'))).toBe(false);
  });
});
