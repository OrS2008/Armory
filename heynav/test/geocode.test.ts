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
