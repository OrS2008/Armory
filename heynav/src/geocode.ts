/**
 * Street addresses with a house number ("הנרקיס 196 ראשון לציון"). OpenStreetMap has few
 * house numbers in Israel, so such queries also ask TomTom's geocoder, which knows the
 * buildings. Only exact building (or numbered range) hits are used; the rest comes from Photon.
 */
import type { Lang } from './i18n';
import type { Place } from './api';

const API = 'https://api.tomtom.com';

/** A street word and a house number, e.g. "המלאכה 14", "Herzl 5a, Tel Aviv". */
export function hasHouseNumber(q: string): boolean {
  return /\p{L}/u.test(q) && /(?:^|[\s,])\d{1,4}\p{L}?(?=$|[\s,/])/u.test(q);
}

interface TTAddr {
  type?: string;
  position: { lat: number; lon: number };
  address?: { streetName?: string; streetNumber?: string; municipality?: string; municipalitySubdivision?: string; countryCode?: string; country?: string };
}

export function placesFromTomTom(results: TTAddr[]): Place[] {
  return results
    .filter((r) => (r.type === 'Point Address' || r.type === 'Address Range') && r.address?.streetName && r.address.streetNumber)
    .map((r) => {
      const a = r.address!;
      return {
        name: `${a.streetName} ${a.streetNumber}`,
        detail: [a.municipality || a.municipalitySubdivision || '', a.countryCode && a.countryCode !== 'IL' ? a.country ?? '' : ''].filter(Boolean).join(', '),
        lon: r.position.lon, lat: r.position.lat,
      };
    });
}

export async function geocodeAddress(key: string, q: string, lang: Lang, lat: number | null, lon: number | null, base = API): Promise<Place[]> {
  const u = new URL(`${base}/search/2/geocode/${encodeURIComponent(q)}.json`);
  u.searchParams.set('key', key);
  u.searchParams.set('limit', '5');
  u.searchParams.set('language', lang === 'he' ? 'he-IL' : 'en-GB');
  if (lat != null && lon != null) { u.searchParams.set('lat', lat.toFixed(3)); u.searchParams.set('lon', lon.toFixed(3)); }
  const r = await fetch(u, { signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error(`geocode ${r.status}`);
  return placesFromTomTom(((await r.json()) as { results?: TTAddr[] }).results ?? []);
}
