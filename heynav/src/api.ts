import type { buildRoute } from './guidance';
import type { LaneSection } from './traffic';
import { core } from './core';
/** Input parsing and result shaping for the API (kept out of the entry module). */

/** "lon,lat" → [lon, lat], or null. */
export function lonLat(s: string | null): [number, number] | null {
  const m = /^(-?\d{1,3}(?:\.\d{1,9})?),(-?\d{1,2}(?:\.\d{1,9})?)$/.exec(s ?? '');
  if (!m) return null;
  const lon = Number(m[1]), lat = Number(m[2]);
  return Math.abs(lon) <= 180 && Math.abs(lat) <= 90 ? [lon, lat] : null;
}

export interface Place { name: string; detail: string; lon: number; lat: number }

export interface PhotonFeature {
  geometry: { coordinates: [number, number] };
  properties: Record<string, string | undefined>;
}

/** Text in a script that is neither Hebrew nor Latin (Armenian, Cyrillic, Georgian, Greek, Arabic, Asian…). */
export const FOREIGN = /[Ͱ-ϿЀ-ӿ԰-֏؀-ۿႠ-ჿ฀-๿぀-ヿ一-鿿가-힯]/;

/**
 * Photon has no Hebrew; its default answer is the local name (Armenian in Yerevan).
 * For a Hebrew user, take the English version of any place whose local name is in
 * a foreign script.
 */
export function preferReadable(local: PhotonFeature[], english: PhotonFeature[]): PhotonFeature[] {
  const byId = new Map(english.map((f) => [`${f.properties.osm_type}${f.properties.osm_id}`, f]));
  return local.map((f) => {
    const p = f.properties;
    const txt = [p.name, p.street, p.city, p.district, p.state, p.country].filter(Boolean).join(' ');
    if (!FOREIGN.test(txt)) return f;
    return byId.get(`${p.osm_type}${p.osm_id}`) ?? f;
  });
}

export function placeFromPhoton(f: PhotonFeature): Place {
  const p = f.properties;
  // OSM sometimes names internal roads by bare numbers ("1240"): useless to a driver.
  const street = p.street && !/^\d+$/.test(p.street) ? [p.street, p.housenumber].filter(Boolean).join(' ') : '';
  const name = p.name || street || p.city || p.state || '';
  const detail = [p.name && street && street !== p.name ? street : '', p.city && p.city !== name ? p.city : p.district ?? '', p.country && p.countrycode !== 'IL' ? p.country : '']
    .filter(Boolean).join(', ');
  return { name, detail, lon: f.geometry.coordinates[0], lat: f.geometry.coordinates[1] };
}


export type RouteOut = ReturnType<typeof buildRoute> & { traffic?: { seconds: number; delay: number; live?: boolean }; areas?: string[]; tolls?: boolean; limits?: [number, number, number, number, number][]; road6?: import('./tolls').Road6Cost; jams?: import('./traffic').Jam[] };

/** Fastest by traffic time when known (else the router's estimate); shortest by distance. */
export function rank(routes: RouteOut[]) {
  const time = (x: RouteOut) => x.traffic?.seconds ?? x.duration;
  let best = 0, shortest = 0;
  routes.forEach((x, i) => {
    if (time(x) < time(routes[best]!)) best = i;
    if (x.distance < routes[shortest]!.distance) shortest = i;
  });
  return { best, shortest };
}


/**
 * Photon ranks an exact name match first even when it is in another city. Blend its
 * order with distance from the driver: each ~8 km away costs one place in the list.
 */
export function nearFirst(places: Place[], lat: number, lon: number): Place[] {
  const km = (p: Place) => {
    const x = (p.lon - lon) * Math.cos(((p.lat + lat) / 2) * (Math.PI / 180)), y = p.lat - lat;
    return Math.sqrt(x * x + y * y) * 111.2;
  };
  return places.map((p, i) => ({ p, s: i + km(p) / 8 })).sort((a, b) => a.s - b.s).map((x) => x.p);
}

export interface NominatimHit { lat: string; lon: string; name?: string; display_name?: string; address?: Record<string, string | undefined> }

export function placeFromNominatim(h: NominatimHit): Place {
  const a = h.address ?? {};
  const street = a.road && !/^\d+$/.test(a.road) ? [a.road, a.house_number].filter(Boolean).join(' ') : '';
  const city = a.city ?? a.town ?? a.village ?? a.suburb ?? '';
  const name = h.name || street || (h.display_name ?? '').split(',')[0]!.trim() || city;
  const detail = [street && street !== name ? street : '', city && city !== name ? city : '', a.country_code && a.country_code !== 'il' ? a.country ?? '' : '']
    .filter(Boolean).join(', ');
  return { name, detail, lon: Number(h.lon), lat: Number(h.lat) };
}

/**
 * Puts lane guidance on the manoeuvre it belongs to: each lane section goes to the
 * first turn at or just after it (within ~800 m), and only if the lit lanes agree
 * with the turn's side (a "keep left" never shows right-hand lanes lit).
 */
export function attachLanes(r: RouteOut, sections: LaneSection[]) {
  if (!sections.length) return;
  const cum = core.cumulative(r.geometry);
  const sideOf = (k: string) => (k.includes('left') ? 'left' : k.includes('right') ? 'right' : k === 'uturn' ? 'left' : 'straight');
  const best = new Map<number, { gap: number; lanes: LaneSection['lanes'] }>();
  for (const x of sections) {
    const pr = core.project(r.geometry, cum, x.at);
    if (pr.offset > 40) continue;
    const i = r.steps.findIndex((st) => st.speak && st.type !== 'depart' && st.start >= pr.along - 30);
    const st = r.steps[i];
    if (!st || st.type === 'arrive' || st.type === 'waypoint' || st.start - pr.along > 800) continue;
    const turn = sideOf(st.icon);
    const lit = x.lanes.filter((l) => l.ok).flatMap((l) => l.d.map(sideOf));
    // keeping to one side at a fork is often "stay in the straight lanes"; a real turn is not
    const soft = st.icon.includes('fork');
    if (turn !== 'straight' && !lit.includes(turn) && !(soft && lit.includes('straight'))) continue;
    if (turn === 'straight' && !lit.includes('straight')) continue;
    const gap = st.start - pr.along;
    const cur = best.get(i);
    if (!cur || gap < cur.gap) best.set(i, { gap, lanes: x.lanes });
  }
  for (const [i, v] of best) r.steps[i]!.lanes = v.lanes;
}
