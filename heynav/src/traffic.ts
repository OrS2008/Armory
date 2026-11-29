/**
 * Live traffic from TomTom (needs the TOMTOM_KEY secret; everything degrades
 * gracefully without it). The key never reaches the browser: tiles and
 * incidents are proxied, and travel times are computed here.
 */
type LonLat = [number, number];
const API = 'https://api.tomtom.com';

/** Evenly thinned copy of a line (keeps both ends), so requests stay small. */
export function thin(line: LonLat[], max: number): LonLat[] {
  if (line.length <= max) return line;
  const out: LonLat[] = [];
  const step = (line.length - 1) / (max - 1);
  for (let i = 0; i < max; i++) out.push(line[Math.round(i * step)]!);
  return out;
}

/** One lane at a junction, left to right: the ways it leads and whether to be in it. */
export interface Lane { d: string[]; ok: boolean }
/** Lane guidance for a stretch of road: where it starts (on TomTom's line) and its lanes. */
export interface LaneSection { at: LonLat; lanes: Lane[] }
/** A stretch with one posted limit: start lon/lat, end lon/lat, km/h (same shape as limits.ts). */
export type SpeedSeg = [number, number, number, number, number];
/** A slow stretch on the route (from TomTom's traffic sections): where it starts and ends, how much it costs. */
export interface Jam { a: LonLat; b: LonLat; delay: number; mag: number; kmh: number | null; cat: string }
export interface TrafficTime { seconds: number; delay: number; noTraffic: number; lanes: LaneSection[]; limits: SpeedSeg[]; jams: Jam[] }

const LANE_DIR: Record<string, string> = {
  STRAIGHT: 'straight', SLIGHT_RIGHT: 'slight-right', RIGHT: 'right', SHARP_RIGHT: 'sharp-right', RIGHT_U_TURN: 'uturn-right',
  SLIGHT_LEFT: 'slight-left', LEFT: 'left', SHARP_LEFT: 'sharp-left', LEFT_U_TURN: 'uturn',
};

interface TTSection { startPointIndex?: number; endPointIndex?: number; maxSpeedLimitInKmh?: number; sectionType?: string; simpleCategory?: string; magnitudeOfDelay?: number; delayInSeconds?: number; effectiveSpeedInKmh?: number; lanes?: { directions?: string[]; follow?: string }[] }
interface TTRoute {
  summary?: { travelTimeInSeconds?: number; trafficDelayInSeconds?: number; noTrafficTravelTimeInSeconds?: number };
  legs?: { points?: { latitude: number; longitude: number }[] }[];
  sections?: TTSection[];
}

/** Lane sections from a TomTom route: only junctions where some lanes are right and some are not. */
export function laneSections(r: TTRoute): LaneSection[] {
  const pts: LonLat[] = [];
  for (const l of r.legs ?? []) for (const p of l.points ?? []) pts.push([p.longitude, p.latitude]);
  const out: LaneSection[] = [];
  for (const s of r.sections ?? []) {
    if (s.sectionType !== 'LANES' || !s.lanes?.length || s.startPointIndex == null) continue;
    const at = pts[s.startPointIndex];
    if (!at) continue;
    const lanes = s.lanes.map((l) => ({ d: (l.directions ?? []).map((x) => LANE_DIR[x] ?? 'straight'), ok: !!l.follow }));
    if (lanes.length < 2 || lanes.every((l) => l.ok) || !lanes.some((l) => l.ok)) continue;
    out.push({ at, lanes });
  }
  return out;
}

/** Jams on a TomTom route (sectionType=traffic): only ones that cost time, longest delay first. */
export function jamSections(r: TTRoute): Jam[] {
  const pts: LonLat[] = [];
  for (const l of r.legs ?? []) for (const p of l.points ?? []) pts.push([p.longitude, p.latitude]);
  const out: Jam[] = [];
  for (const s of r.sections ?? []) {
    if (s.sectionType !== 'TRAFFIC' || s.startPointIndex == null || s.endPointIndex == null) continue;
    const a = pts[s.startPointIndex], b = pts[s.endPointIndex];
    if (!a || !b) continue;
    const delay = Math.round(s.delayInSeconds ?? 0);
    if (delay < 30 && s.simpleCategory !== 'ROAD_CLOSURE') continue;
    out.push({ a, b, delay, mag: s.magnitudeOfDelay ?? 0, kmh: s.effectiveSpeedInKmh ?? null, cat: (s.simpleCategory ?? 'JAM').toLowerCase() });
  }
  return out.slice(0, 30);
}

/** Posted speed limits from a TomTom route (sectionType=speedLimit), neighbours with the same limit merged. */
export function speedSections(r: TTRoute): SpeedSeg[] {
  const pts: LonLat[] = [];
  for (const l of r.legs ?? []) for (const p of l.points ?? []) pts.push([p.longitude, p.latitude]);
  const out: SpeedSeg[] = [];
  let prevEnd = -1;
  for (const s of r.sections ?? []) {
    if (s.sectionType !== 'SPEED_LIMIT' || s.startPointIndex == null || s.endPointIndex == null) continue;
    const kmh = Math.round(s.maxSpeedLimitInKmh ?? 0);
    const a = pts[s.startPointIndex], b = pts[s.endPointIndex];
    if (!a || !b || !(kmh > 0 && kmh <= 150)) { prevEnd = -1; continue; }
    const last = out[out.length - 1];
    if (last && last[4] === kmh && prevEnd === s.startPointIndex) { last[2] = b[0]; last[3] = b[1]; }
    else out.push([a[0], a[1], b[0], b[1], kmh]);
    prevEnd = s.endPointIndex;
  }
  return out;
}

/**
 * Travel time with live traffic along a given route: TomTom rebuilds the route
 * through our points (so it times *this* road choice) and returns the timing,
 * plus which lanes to be in at junctions along the way.
 */
export async function timeRoute(key: string, line: LonLat[], base = API, departAt?: number): Promise<TrafficTime | null> {
  if (line.length < 2) return null;
  const pts = thin(line, 150);
  const a = pts[0]!, b = pts[pts.length - 1]!;
  const u = new URL(`${base}/routing/1/calculateRoute/${a[1]},${a[0]}:${b[1]},${b[0]}/json`);
  u.searchParams.set('key', key);
  u.searchParams.set('traffic', 'true');
  u.searchParams.set('travelMode', 'car');
  u.searchParams.set('computeTravelTimeFor', 'all');
  u.searchParams.set('routeRepresentation', 'polyline');
  u.searchParams.append('sectionType', 'lanes');
  u.searchParams.append('sectionType', 'speedLimit');
  u.searchParams.append('sectionType', 'traffic');
  u.searchParams.set('instructionsType', 'coded'); // lane sections come only with instructions
  // a later departure: typical traffic for that day and hour
  if (departAt && departAt > Date.now() + 60e3) u.searchParams.set('departAt', new Date(departAt).toISOString().replace(/\.\d{3}Z$/, 'Z'));
  const body = JSON.stringify({ supportingPoints: pts.map(([lon, lat]) => ({ latitude: lat, longitude: lon })) });
  const go = () => fetch(u, { method: 'POST', headers: { 'content-type': 'application/json' }, body });
  let r = await go();
  // Should the speed-limit sections ever be refused, keep the travel times and lanes without them.
  if (r.status === 400) {
    console.error('tomtom route: retry without speed limits', (await r.text().catch(() => '')).slice(0, 200).replace(/key=[^&\s]+/g, 'key=…'));
    u.searchParams.delete('sectionType');
    u.searchParams.set('sectionType', 'lanes');
    r = await go();
  }
  if (!r.ok) { console.error('tomtom route', r.status, (await r.text().catch(() => '')).slice(0, 300).replace(/key=[^&\s]+/g, 'key=…')); return null; }
  const d = (await r.json().catch(() => null)) as { routes?: TTRoute[] } | null;
  const rt = d?.routes?.[0];
  const s = rt?.summary;
  if (!rt || !s || typeof s.travelTimeInSeconds !== 'number') return null;
  return { seconds: s.travelTimeInSeconds, delay: s.trafficDelayInSeconds ?? 0, noTraffic: s.noTrafficTravelTimeInSeconds ?? s.travelTimeInSeconds, lanes: laneSections(rt), limits: speedSections(rt), jams: jamSections(rt) };
}

/** Traffic-flow tile (PNG, transparent), coloured by speed relative to free flow. */
export async function trafficTile(key: string, z: number, x: number, y: number, dark: boolean, base = API): Promise<Response> {
  const style = dark ? 'relative0-dark' : 'relative0';
  const u = `${base}/traffic/map/4/tile/flow/${style}/${z}/${x}/${y}.png?key=${encodeURIComponent(key)}&tileSize=256`;
  const r = await fetch(u);
  return new Response(r.ok ? r.body : null, {
    status: r.ok ? 200 : r.status === 404 ? 404 : 502,
    headers: { 'content-type': 'image/png', 'cache-control': 'public, max-age=120' },
  });
}

export type IncidentKind = 'accident' | 'jam' | 'closed' | 'lane' | 'works' | 'danger' | 'weather' | 'broken' | 'other';
export interface Incident { kind: IncidentKind; lon: number; lat: number; delay: number; magnitude: number; line?: LonLat[]; road?: string }

const ICON: Record<number, IncidentKind> = { 1: 'accident', 2: 'weather', 3: 'danger', 4: 'weather', 5: 'weather', 6: 'jam', 7: 'lane', 8: 'closed', 9: 'works', 10: 'weather', 11: 'weather', 14: 'broken' };

export async function incidents(key: string, bbox: [number, number, number, number], base = API): Promise<Incident[]> {
  const u = new URL(`${base}/traffic/services/5/incidentDetails`);
  u.searchParams.set('key', key);
  u.searchParams.set('bbox', bbox.join(','));
  u.searchParams.set('fields', '{incidents{type,geometry{type,coordinates},properties{iconCategory,magnitudeOfDelay,delay,roadNumbers}}}');
  u.searchParams.set('timeValidityFilter', 'present');
  const r = await fetch(u);
  if (!r.ok) throw new Error(`incidents ${r.status}: ${(await r.text().catch(() => '')).slice(0, 160)}`);
  const d = (await r.json().catch(() => null)) as { incidents?: { geometry?: { type: string; coordinates: unknown }; properties?: { iconCategory?: number; magnitudeOfDelay?: number; delay?: number; roadNumbers?: string[] } }[] } | null;
  const out: Incident[] = [];
  for (const i of d?.incidents ?? []) {
    const g = i.geometry;
    if (!g) continue;
    let line: LonLat[] | undefined;
    let pt: LonLat | undefined;
    if (g.type === 'Point') pt = g.coordinates as LonLat;
    else if (g.type === 'LineString') { line = g.coordinates as LonLat[]; pt = line[0]; }
    if (!pt) continue;
    const p = i.properties ?? {};
    out.push({
      kind: ICON[p.iconCategory ?? 0] ?? 'other', lon: pt[0], lat: pt[1], delay: p.delay ?? 0, magnitude: p.magnitudeOfDelay ?? 0,
      line: line && line.length > 1 ? thin(line, 40) : undefined, road: p.roadNumbers?.[0],
    });
  }
  return out.slice(0, 300);
}
