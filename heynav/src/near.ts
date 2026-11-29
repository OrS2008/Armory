/**
 * "What's near me" by category: TomTom's category search when the key is set, else OpenStreetMap
 * through Photon.
 *
 * CATEGORIES is the one place that says what each category means for every provider. A provider's
 * own category filter is not trusted on its own: every result is checked again against the kinds
 * of place the category allows (TomTom's classification codes and category names, OSM's tag), so a
 * wrong or too-wide provider category can never show clothing shops under "pharmacy". When TomTom
 * has nothing that passes, OpenStreetMap is asked instead.
 */
import type { Lang } from './i18n';

type LonLat = [number, number];

interface CatDef {
  /** TomTom categorySet ids sent with the request. */
  tt: string;
  /** TomTom classification codes a result may carry (poi.classifications[].code). */
  codes: string[];
  /** When set, a TomTom result must also have a category name matching this (narrows a wide code). */
  ttName?: RegExp;
  /** A TomTom result whose category names match this is left out. */
  ttNot?: RegExp;
  /** OSM tags (key:value) asked from Photon. */
  osm: string[];
  /** An OSM result whose name matches this is left out (for tags wider than the category). */
  osmNot?: RegExp;
}

export const CATEGORIES = {
  parking: { tt: '7369,7313', codes: ['OPEN_PARKING_AREA', 'PARKING_GARAGE'], osm: ['amenity:parking'] },
  fuel: { tt: '7311', codes: ['PETROL_STATION'], osm: ['amenity:fuel'] },
  charge: { tt: '7309', codes: ['ELECTRIC_VEHICLE_STATION'], osm: ['amenity:charging_station'] },
  food: { tt: '7315', codes: ['RESTAURANT'], osm: ['amenity:restaurant', 'amenity:fast_food'] },
  cafe: { tt: '9376', codes: ['CAFE_PUB'], ttName: /caf|coffee|tea/i, osm: ['amenity:cafe'] },
  pharmacy: { tt: '7326', codes: ['PHARMACY'], osm: ['amenity:pharmacy'] },
  atm: { tt: '7397', codes: ['CASH_DISPENSER'], osm: ['amenity:atm'] },
  grocery: { tt: '7332005', codes: ['MARKET'], ttName: /supermarket|hypermarket/i, osm: ['shop:supermarket'] },
  hotel: { tt: '7314', codes: ['HOTEL_MOTEL'], osm: ['tourism:hotel', 'tourism:motel', 'tourism:guest_house'] },
  mall: { tt: '7373', codes: ['SHOPPING_CENTER'], osm: ['shop:mall'] },
  hospital: { tt: '7321', codes: ['HOSPITAL_POLYCLINIC'], osm: ['amenity:hospital'] },
  attraction: { tt: '7376,9927', codes: ['TOURIST_ATTRACTION', 'IMPORTANT_TOURIST_ATTRACTION'], osm: ['tourism:attraction', 'tourism:museum', 'tourism:viewpoint'] },
  bar: { tt: '9379', codes: ['NIGHTLIFE', 'CAFE_PUB'], ttName: /bar|pub/i, osm: ['amenity:bar', 'amenity:pub'] },
  bank: { tt: '7328', codes: ['BANK'], osm: ['amenity:bank'] },
  school: { tt: '7372', codes: ['SCHOOL'], ttNot: /driving|language|dance|music|art school/i, osm: ['amenity:school'] },
  synagogue: { tt: '7339', codes: ['PLACE_OF_WORSHIP'], ttName: /synagogue/i, osm: ['amenity:place_of_worship'], osmNot: /church|chapel|cathedral|basilica|monastery|convent|mosque|masjid|כנסי|מנזר|קתדרל|ישוע|מסגד|ג'אמע|كنيس|مسجد|جامع|دير/i },
} satisfies Record<string, CatDef>;

export type Cat = keyof typeof CATEGORIES;
export const CATS = Object.keys(CATEGORIES) as Cat[];
const DEF: Record<Cat, CatDef> = CATEGORIES;

export interface Near { name: string; detail: string; lon: number; lat: number; dist: number }
export const NEAR_MAX = 30;

function metres(a: LonLat, b: LonLat) {
  const rad = Math.PI / 180, x = (b[0] - a[0]) * rad * Math.cos(((a[1] + b[1]) / 2) * rad), y = (b[1] - a[1]) * rad;
  return Math.sqrt(x * x + y * y) * 6371008.8;
}

export interface TTRes {
  position?: { lat: number; lon: number };
  poi?: { name?: string; categories?: string[]; classifications?: { code?: string; names?: { name?: string }[] }[] };
  address?: { streetName?: string; streetNumber?: string; municipality?: string };
}

/** Does this TomTom result really belong to the category? */
export function ttFits(cat: Cat, x: TTRes): boolean {
  const d = DEF[cat], poi = x.poi;
  if (!poi) return false;
  const cls = poi.classifications ?? [];
  if (!cls.some((c) => c.code && d.codes.includes(c.code))) return false;
  const names = [...(poi.categories ?? []), ...cls.flatMap((c) => (c.names ?? []).map((n) => n.name ?? ''))].join(' | ');
  if (d.ttName && !d.ttName.test(names)) return false;
  if (d.ttNot && d.ttNot.test(names)) return false;
  return true;
}

export function fromTomTom(res: TTRes[], at: LonLat, cat?: Cat): Near[] {
  const out: Near[] = [];
  for (const x of res) {
    if (!x.position || (cat && !ttFits(cat, x))) continue;
    const a = x.address ?? {};
    const street = [a.streetName, a.streetNumber].filter(Boolean).join(' ');
    // no name: left empty (the app shows the category), never made up from the street
    out.push({ name: (x.poi?.name ?? '').trim(), detail: [street, a.municipality].filter(Boolean).join(', '), lon: x.position.lon, lat: x.position.lat, dist: Math.round(metres(at, [x.position.lon, x.position.lat])) });
  }
  return out;
}

export interface PhotonF { geometry: { coordinates: LonLat }; properties: Record<string, string | undefined> }

/** OSM results; with a category, only those whose tag (and name, where required) fit it. */
export function fromPhoton(feats: PhotonF[], at: LonLat, cat?: Cat): Near[] {
  const d = cat ? DEF[cat] : null;
  return feats.filter((f) => {
    if (!d) return true;
    const p = f.properties;
    if (p.osm_key && p.osm_value && !d.osm.includes(`${p.osm_key}:${p.osm_value}`)) return false;
    return !d.osmNot || !d.osmNot.test(p.name ?? '');
  }).map((f) => {
    const p = f.properties;
    const street = p.street && !/^\d+$/.test(p.street) ? [p.street, p.housenumber].filter(Boolean).join(' ') : '';
    return { name: (p.name ?? '').trim(), detail: [street, p.city].filter(Boolean).join(', '), lon: f.geometry.coordinates[0], lat: f.geometry.coordinates[1], dist: Math.round(metres(at, f.geometry.coordinates)) };
  });
}

/** Closest first; the same place twice (same spot, or same name within 40 m) kept once. */
export function tidy(list: Near[], max = NEAR_MAX): Near[] {
  const seen = new Set<string>();
  const kept: Near[] = [];
  for (const x of [...list].sort((a, b) => a.dist - b.dist)) {
    const k = `${x.lon.toFixed(4)},${x.lat.toFixed(4)}`;
    if (seen.has(k)) continue;
    const nm = x.name.toLowerCase();
    if (nm && kept.some((y) => y.name.toLowerCase() === nm && metres([x.lon, x.lat], [y.lon, y.lat]) < 40)) continue;
    seen.add(k);
    kept.push(x);
    if (kept.length >= max) break;
  }
  return kept;
}

export async function nearby(cat: Cat, at: LonLat, lang: Lang, ua: string, key?: string, photon = 'https://photon.komoot.io/', tomtom = 'https://api.tomtom.com'): Promise<{ places: Near[]; source: string; failed?: boolean }> {
  const d = DEF[cat];
  let failures = 0, tries = 0;
  if (key) {
    tries++;
    const u = new URL(`${tomtom}/search/2/nearbySearch/.json`);
    u.searchParams.set('key', key);
    u.searchParams.set('lat', String(at[1]));
    u.searchParams.set('lon', String(at[0]));
    u.searchParams.set('radius', '3000');
    u.searchParams.set('limit', '60');
    u.searchParams.set('categorySet', d.tt);
    u.searchParams.set('language', lang === 'he' ? 'he-IL' : 'en-GB');
    const r = await fetch(u, { signal: AbortSignal.timeout(10000) }).catch(() => null);
    if (r?.ok) {
      const j = (await r.json().catch(() => null)) as { results?: TTRes[] } | null;
      const places = tidy(fromTomTom(j?.results ?? [], at, cat));
      if (places.length) return { places, source: 'TomTom' };
    } else failures++;
  }
  // Photon: reverse lookup around the point, filtered by OSM tag (radius in km)
  const all: Near[] = [];
  for (const tag of d.osm) {
    tries++;
    const u = new URL('reverse', photon.endsWith('/') ? photon : photon + '/');
    u.searchParams.set('lat', String(at[1]));
    u.searchParams.set('lon', String(at[0]));
    u.searchParams.set('osm_tag', tag);
    u.searchParams.set('radius', '3');
    u.searchParams.set('limit', String(NEAR_MAX));
    if (lang === 'en') u.searchParams.set('lang', 'en');
    const get = () => fetch(u, { headers: { 'user-agent': ua, accept: 'application/json' }, signal: AbortSignal.timeout(8000) }).catch(() => null);
    // the public server sometimes drops a connection: one more try before giving up
    let r = await get();
    if (!r?.ok && (!r || r.status >= 500)) r = await get();
    if (!r?.ok) { failures++; continue; }
    const j = (await r.json().catch(() => null)) as { features?: PhotonF[] } | null;
    all.push(...fromPhoton(j?.features ?? [], at, cat));
  }
  const places = tidy(all);
  // every provider failed: say so (the app shows "search failed", not "nothing nearby")
  return { places, source: 'OpenStreetMap', ...(failures === tries && !places.length ? { failed: true } : {}) };
}
