/**
 * "What's near me" by category (parking, fuel, chargers, food, coffee, pharmacy, ATM):
 * TomTom's category search when the key is set, else OpenStreetMap through Photon.
 */
import type { Lang } from './i18n';

type LonLat = [number, number];

export const CATS = ['parking', 'fuel', 'charge', 'food', 'cafe', 'pharmacy', 'atm', 'grocery'] as const;
export type Cat = (typeof CATS)[number];

// TomTom category ids; OSM tags for Photon
const TT: Record<Cat, string> = {
  parking: '7369,7313', fuel: '7311', charge: '7309', food: '7315', cafe: '9376', pharmacy: '9361', atm: '7397', grocery: '7332005',
};
const OSM: Record<Cat, string[]> = {
  parking: ['amenity:parking'], fuel: ['amenity:fuel'], charge: ['amenity:charging_station'], food: ['amenity:restaurant', 'amenity:fast_food'],
  cafe: ['amenity:cafe'], pharmacy: ['amenity:pharmacy'], atm: ['amenity:atm'], grocery: ['shop:supermarket'],
};

export interface Near { name: string; detail: string; lon: number; lat: number; dist: number }

function metres(a: LonLat, b: LonLat) {
  const rad = Math.PI / 180, x = (b[0] - a[0]) * rad * Math.cos(((a[1] + b[1]) / 2) * rad), y = (b[1] - a[1]) * rad;
  return Math.sqrt(x * x + y * y) * 6371008.8;
}

interface TTRes { position?: { lat: number; lon: number }; poi?: { name?: string }; address?: { streetName?: string; streetNumber?: string; municipality?: string } }

export function fromTomTom(res: TTRes[], at: LonLat): Near[] {
  const out: Near[] = [];
  for (const x of res) {
    if (!x.position) continue;
    const a = x.address ?? {};
    const street = [a.streetName, a.streetNumber].filter(Boolean).join(' ');
    out.push({ name: x.poi?.name ?? street, detail: [street, a.municipality].filter(Boolean).join(', '), lon: x.position.lon, lat: x.position.lat, dist: Math.round(metres(at, [x.position.lon, x.position.lat])) });
  }
  return out;
}

interface PhotonF { geometry: { coordinates: LonLat }; properties: Record<string, string | undefined> }

export function fromPhoton(feats: PhotonF[], at: LonLat): Near[] {
  return feats.map((f) => {
    const p = f.properties;
    const street = p.street && !/^\d+$/.test(p.street) ? [p.street, p.housenumber].filter(Boolean).join(' ') : '';
    return { name: p.name ?? street, detail: [street, p.city].filter(Boolean).join(', '), lon: f.geometry.coordinates[0], lat: f.geometry.coordinates[1], dist: Math.round(metres(at, f.geometry.coordinates)) };
  });
}

/** Closest first, nameless duplicates (same spot) dropped. */
export function tidy(list: Near[], max = 15): Near[] {
  const seen = new Set<string>();
  return list
    .filter((x) => { const k = `${x.lon.toFixed(4)},${x.lat.toFixed(4)}`; if (seen.has(k)) return false; seen.add(k); return true; })
    .sort((a, b) => a.dist - b.dist)
    .slice(0, max);
}

export async function nearby(cat: Cat, at: LonLat, lang: Lang, ua: string, key?: string, photon = 'https://photon.komoot.io/', tomtom = 'https://api.tomtom.com'): Promise<{ places: Near[]; source: string }> {
  if (key) {
    const u = new URL(`${tomtom}/search/2/nearbySearch/.json`);
    u.searchParams.set('key', key);
    u.searchParams.set('lat', String(at[1]));
    u.searchParams.set('lon', String(at[0]));
    u.searchParams.set('radius', '3000');
    u.searchParams.set('limit', '20');
    u.searchParams.set('categorySet', TT[cat]);
    u.searchParams.set('language', lang === 'he' ? 'he-IL' : 'en-GB');
    const r = await fetch(u, { signal: AbortSignal.timeout(10000) }).catch(() => null);
    if (r?.ok) {
      const d = (await r.json().catch(() => null)) as { results?: TTRes[] } | null;
      const places = tidy(fromTomTom(d?.results ?? [], at));
      if (places.length) return { places, source: 'TomTom' };
    }
  }
  // Photon: reverse lookup around the point, filtered by OSM tag (radius in km)
  const all: Near[] = [];
  for (const tag of OSM[cat]) {
    const u = new URL('reverse', photon.endsWith('/') ? photon : photon + '/');
    u.searchParams.set('lat', String(at[1]));
    u.searchParams.set('lon', String(at[0]));
    u.searchParams.set('osm_tag', tag);
    u.searchParams.set('radius', '3');
    u.searchParams.set('limit', '15');
    if (lang === 'en') u.searchParams.set('lang', 'en');
    const r = await fetch(u, { headers: { 'user-agent': ua, accept: 'application/json' }, signal: AbortSignal.timeout(10000) }).catch(() => null);
    if (!r?.ok) continue;
    const d = (await r.json().catch(() => null)) as { features?: PhotonF[] } | null;
    all.push(...fromPhoton(d?.features ?? [], at));
  }
  return { places: tidy(all), source: 'OpenStreetMap' };
}
