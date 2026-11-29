import { describe, expect, it, vi, afterEach } from 'vitest';
import { CATEGORIES, CATS, fromPhoton, fromTomTom, nearby, tidy, ttFits, type Cat, type TTRes } from '../src/near';

const at: [number, number] = [34.78, 32.08];
const tt = (name: string, code: string, cats: string[] = [], dLon = 0.001): TTRes => ({
  position: { lat: at[1], lon: at[0] + dLon }, poi: { name, categories: cats, classifications: [{ code, names: cats.map((n) => ({ name: n })) }] },
  address: { streetName: 'Ibn Gabirol', municipality: 'Tel Aviv' },
});

describe('nearby categories: one table, strict relevance', () => {
  it('every category has TomTom codes, OSM tags and a client label', async () => {
    const { dict } = await import('../src/i18n');
    for (const c of CATS) {
      const d = CATEGORIES[c];
      expect(d.codes.length, c).toBeGreaterThan(0);
      expect(d.osm.length, c).toBeGreaterThan(0);
      expect((dict('he') as Record<string, string>)['cat_' + c], c).toBeTruthy();
      expect((dict('en') as Record<string, string>)['cat_' + c], c).toBeTruthy();
    }
  });

  it('pharmacy keeps pharmacies and drops clothing, toy shops and salons', () => {
    const res = [
      tt('Super-Pharm', 'PHARMACY', ['pharmacy']),
      tt('Kiki-Fashion', 'SHOP', ['clothing shop']),
      tt('Asher Toys', 'SHOP', ['toy shop']),
      tt('מספרה יואל', 'BEAUTY_SALON', ['hairdresser']),
      { position: { lat: at[1], lon: at[0] }, poi: { name: 'No class at all' } },
    ];
    expect(fromTomTom(res, at, 'pharmacy').map((x) => x.name)).toEqual(['Super-Pharm']);
  });

  const cases: [Cat, TTRes, TTRes][] = [
    ['parking', tt('Lot', 'OPEN_PARKING_AREA'), tt('Car wash', 'CAR_WASH')],
    ['fuel', tt('Paz', 'PETROL_STATION'), tt('Garage', 'REPAIR_FACILITY')],
    ['charge', tt('EV', 'ELECTRIC_VEHICLE_STATION'), tt('Paz', 'PETROL_STATION')],
    ['food', tt('Falafel', 'RESTAURANT', ['restaurant']), tt('Bakery shop', 'SHOP', ['bakery'])],
    ['cafe', tt('Aroma', 'CAFE_PUB', ['café']), tt('Molly Bloom', 'CAFE_PUB', ['pub'])],
    ['pharmacy', tt('Be', 'PHARMACY'), tt('Optics', 'SHOP', ['optician'])],
    ['atm', tt('ATM', 'CASH_DISPENSER'), tt('Bank', 'BANK')],
    ['grocery', tt('Shufersal', 'MARKET', ['supermarkets & hypermarkets']), tt('Flea market', 'MARKET', ['market'])],
    ['hotel', tt('Dan', 'HOTEL_MOTEL'), tt('Hostel bar', 'NIGHTLIFE', ['bar'])],
    ['mall', tt('Azrieli', 'SHOPPING_CENTER'), tt('Kiosk', 'SHOP')],
    ['hospital', tt('Ichilov', 'HOSPITAL_POLYCLINIC'), tt('Dentist', 'DENTIST')],
    ['attraction', tt('Museum', 'IMPORTANT_TOURIST_ATTRACTION'), tt('Shop', 'SHOP')],
    ['bar', tt('Bar', 'NIGHTLIFE', ['bar']), tt('Aroma', 'CAFE_PUB', ['café'])],
    ['bank', tt('Leumi', 'BANK'), tt('ATM', 'CASH_DISPENSER')],
    ['school', tt('Tichon', 'SCHOOL', ['school']), tt('Or Yarok', 'SCHOOL', ['driving school'])],
    ['synagogue', tt('Great Synagogue', 'PLACE_OF_WORSHIP', ['synagogue']), tt('Church', 'PLACE_OF_WORSHIP', ['church'])],
  ];
  it.each(cases)('%s: a real match passes, a look-alike does not', (cat, yes, no) => {
    expect(ttFits(cat, yes)).toBe(true);
    expect(ttFits(cat, no)).toBe(false);
  });

  it('OSM: wrong tags, and churches or mosques under "synagogue", are dropped', () => {
    const f = (name: string, k: string, v: string) => ({ geometry: { coordinates: [at[0] + 0.001, at[1]] as [number, number] }, properties: { name, osm_key: k, osm_value: v } });
    expect(fromPhoton([f('Be', 'amenity', 'pharmacy'), f('Zara', 'shop', 'clothes')], at, 'pharmacy').map((x) => x.name)).toEqual(['Be']);
    expect(fromPhoton([f('בית כנסת אוהל מועד', 'amenity', 'place_of_worship'), f('ישורון', 'amenity', 'place_of_worship'), f('St. Peter Church', 'amenity', 'place_of_worship'), f('תפארת ישוע', 'amenity', 'place_of_worship'), f('מסגד חסן בק', 'amenity', 'place_of_worship')], at, 'synagogue').map((x) => x.name)).toEqual(['בית כנסת אוהל מועד', 'ישורון']);
  });

  it('a place without a name gets no made-up name; missing address stays empty', () => {
    const [p] = fromTomTom([{ position: { lat: at[1], lon: at[0] }, poi: { classifications: [{ code: 'PHARMACY' }] } }], at, 'pharmacy');
    expect(p!.name).toBe('');
    expect(p!.detail).toBe('');
  });

  it('tidy: sorted by distance, duplicates (same spot or same name within 40 m) removed, capped', () => {
    const list = [
      { name: 'B', detail: '', lon: at[0] + 0.01, lat: at[1], dist: 900 },
      { name: 'A', detail: '', lon: at[0] + 0.001, lat: at[1], dist: 90 },
      { name: 'A', detail: '', lon: at[0] + 0.0012, lat: at[1], dist: 110 },
      { name: 'C', detail: '', lon: at[0] + 0.001, lat: at[1], dist: 90 },
    ];
    expect(tidy(list).map((x) => x.name)).toEqual(['A', 'B']);
    const many = Array.from({ length: 50 }, (_, i) => ({ name: 'P' + i, detail: '', lon: at[0] + i * 0.001, lat: at[1], dist: i * 90 }));
    expect(tidy(many)).toHaveLength(30);
  });
});

describe('nearby(): providers', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('TomTom with nothing relevant falls back to OpenStreetMap', async () => {
    const urls: string[] = [];
    vi.stubGlobal('fetch', vi.fn(async (u: URL | string) => {
      urls.push(String(u));
      if (String(u).includes('tomtom')) return new Response(JSON.stringify({ results: [tt('Zara', 'SHOP', ['clothing'])] }));
      return new Response(JSON.stringify({ features: [{ geometry: { coordinates: [34.781, 32.08] }, properties: { name: 'Be', osm_key: 'amenity', osm_value: 'pharmacy' } }] }));
    }));
    const r = await nearby('pharmacy', at, 'he', 'test', 'KEY', 'https://photon.test/', 'https://tomtom.test');
    expect(r.source).toBe('OpenStreetMap');
    expect(r.places.map((x) => x.name)).toEqual(['Be']);
    expect(urls[0]).toContain('categorySet=7326');
    expect(urls[1]).toContain('osm_tag=amenity%3Apharmacy');
  });

  it('every provider down: reported as a failure, not as "nothing nearby"', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('x', { status: 503 })));
    const r = await nearby('fuel', at, 'he', 'test', 'KEY', 'https://photon.test/', 'https://tomtom.test');
    expect(r.failed).toBe(true);
  });
});
