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

const norm = (s: string) => s.replace(/^(?:רחוב|רח'|רח׳)\s+/, '').replace(/["'׳״\-.]/g, '').replace(/\s+/g, ' ').trim();
/** The street as typed: the words before the house number ("הנרקיס" in "הנרקיס 196 ראשון לציון"). */
export function typedStreet(q: string): string {
  const m = q.match(/^(.*?)(?:^|[\s,])\d{1,4}\p{L}?(?=$|[\s,/])/u);
  return m ? norm((m[1] ?? '').replace(/,/g, ' ')) : '';
}
/** TomTom sometimes answers with another street that has the number; keep only the typed one. */
function sameStreet(typed: string, street: string): boolean {
  if (!typed || !/[\u0590-\u05FF]/.test(typed)) return true; // typed in English: TomTom answers in Hebrew
  const a = norm(street), b = typed;
  const bare = (x: string) => x.replace(/^ה/, '');
  return a === b || bare(a) === bare(b) || a.includes(b) || b.includes(a);
}

export function placesFromTomTom(results: TTAddr[], q = ''): Place[] {
  const typed = typedStreet(q);
  return results
    .filter((r) => (r.type === 'Point Address' || r.type === 'Address Range') && r.address?.streetName && r.address.streetNumber && sameStreet(typed, r.address.streetName))
    .map((r) => {
      const a = r.address!;
      return {
        name: `${norm(a.streetName!)} ${a.streetNumber}`,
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
  return placesFromTomTom(((await r.json()) as { results?: TTAddr[] }).results ?? [], q);
}

/**
 * Businesses by name with a place in the query ("סופר פארם קריית אריה"): when the free search
 * has nothing matching every word, TomTom's business search is asked too (it knows shops and
 * neighbourhoods). Only for such queries, so the daily TomTom allowance is not spent on typing.
 */
const fold = (s: string) => s.toLowerCase().replace(/["'׳״`.\-–,()]/g, ' ').replace(/יי/g, 'י').replace(/וו/g, 'ו').replace(/\s+/g, ' ').trim();
/** The words of a query that carry meaning (two letters or more). */
export function queryWords(q: string): string[] { return fold(q).split(' ').filter((w) => w.length >= 2); }
/** Does the place mention every word (name, address, neighbourhood; spaces ignored)? */
export function fitsAll(words: string[], p: { name: string; detail: string }): boolean {
  const h = fold(`${p.name} ${p.detail}`), flat = h.replace(/ /g, '');
  return words.every((w) => h.includes(w) || flat.includes(w));
}

interface TTPoi { position: { lat: number; lon: number }; poi?: { name?: string }; address?: { streetName?: string; streetNumber?: string; municipality?: string; municipalitySubdivision?: string; countryCode?: string; country?: string } }

export function placesFromPoi(results: TTPoi[]): Place[] {
  return results.filter((r) => r.poi?.name && r.position).map((r) => {
    const a = r.address ?? {};
    const street = [a.streetName, a.streetNumber].filter(Boolean).join(' ');
    const area = a.municipalitySubdivision && a.municipalitySubdivision !== a.municipality ? a.municipalitySubdivision : '';
    return { name: r.poi!.name!.trim(), detail: [street, area, a.municipality ?? '', a.countryCode && a.countryCode !== 'IL' ? a.country ?? '' : ''].filter(Boolean).join(', '), lon: r.position.lon, lat: r.position.lat };
  });
}

export async function searchBusinesses(key: string, q: string, lang: Lang, lat: number | null, lon: number | null, base = API): Promise<Place[]> {
  const u = new URL(`${base}/search/2/poiSearch/${encodeURIComponent(q)}.json`);
  u.searchParams.set('key', key);
  u.searchParams.set('limit', '6');
  u.searchParams.set('language', lang === 'he' ? 'he-IL' : 'en-GB');
  if (lat != null && lon != null) { u.searchParams.set('lat', lat.toFixed(3)); u.searchParams.set('lon', lon.toFixed(3)); }
  const r = await fetch(u, { signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error(`poiSearch ${r.status}`);
  return placesFromPoi(((await r.json()) as { results?: TTPoi[] }).results ?? []);
}
