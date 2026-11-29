/**
 * Posted speed limits along a stretch of road, from OpenStreetMap through
 * Valhalla's map matching (trace_attributes). Only roads that are actually
 * tagged with a limit get one: nothing is guessed.
 */
import { decode6 } from './valhalla';

type LonLat = [number, number];
const TRACE = 'https://valhalla1.openstreetmap.de/trace_attributes';

/** One stretch with the same limit: where it starts and ends (on the matched road) and km/h. */
export type LimitSeg = [number, number, number, number, number];

function metres(a: LonLat, b: LonLat) {
  const rad = Math.PI / 180, x = (b[0] - a[0]) * rad * Math.cos(((a[1] + b[1]) / 2) * rad), y = (b[1] - a[1]) * rad;
  return Math.sqrt(x * x + y * y) * 6371008.8;
}

/**
 * Points for map matching: drops points closer than `gap` metres to the last kept one
 * and stops after `maxLen` metres, so a long route stays a reasonable request.
 */
export function resample(line: LonLat[], gap = 20, maxLen = 120000, maxPts = 2500): LonLat[] {
  const out: LonLat[] = [];
  let len = 0;
  for (const p of line) {
    const q = out[out.length - 1];
    if (!q) { out.push(p); continue; }
    const d = metres(q, p);
    if (d < gap) continue;
    len += d;
    out.push(p);
    if (len >= maxLen || out.length >= maxPts) break;
  }
  const last = line[line.length - 1];
  if (out.length === 1 && last && last !== out[0]) out.push(last);
  return out;
}

interface VEdge { speed_limit?: number | string; begin_shape_index?: number; end_shape_index?: number }

/** Valhalla edges → merged stretches with a known limit. */
export function segmentsFrom(shape: LonLat[], edges: VEdge[]): LimitSeg[] {
  const out: LimitSeg[] = [];
  let prevEnd = -1;
  for (const e of edges) {
    const kmh = typeof e.speed_limit === 'number' && e.speed_limit > 0 && e.speed_limit <= 150 ? Math.round(e.speed_limit) : 0;
    const a = shape[e.begin_shape_index ?? -1], b = shape[e.end_shape_index ?? -1];
    if (!a || !b) { prevEnd = -1; continue; }
    const last = out[out.length - 1];
    if (kmh && last && last[4] === kmh && prevEnd === e.begin_shape_index) { last[2] = b[0]; last[3] = b[1]; }
    else if (kmh) out.push([round(a[0]), round(a[1]), round(b[0]), round(b[1]), kmh]);
    prevEnd = e.end_shape_index ?? -1;
  }
  return out.map((s) => [round(s[0]), round(s[1]), round(s[2]), round(s[3]), s[4]]);
}
const round = (v: number) => Math.round(v * 1e6) / 1e6;

export async function speedLimits(line: LonLat[], ua: string, base = TRACE): Promise<LimitSeg[]> {
  const pts = resample(line);
  if (pts.length < 2) return [];
  try {
    return await trace(pts, ua, base);
  } catch (e) {
    // One bad stretch (a point off any road) fails the whole match: try it in pieces instead.
    if (pts.length < 300) throw e;
    const size = Math.ceil(pts.length / 4), out: LimitSeg[] = [];
    for (let i = 0; i < pts.length - 1; i += size) out.push(...(await trace(pts.slice(i, i + size + 1), ua, base).catch(() => [])));
    return out;
  }
}

async function trace(pts: LonLat[], ua: string, base: string): Promise<LimitSeg[]> {
  const body = {
    shape: pts.map(([lon, lat]) => ({ lat, lon })),
    costing: 'auto',
    shape_match: 'map_snap',
    units: 'kilometers',
    trace_options: { search_radius: 25 },
    filters: { attributes: ['edge.speed_limit', 'edge.begin_shape_index', 'edge.end_shape_index', 'shape'], action: 'include' },
  };
  const r = await fetch(base, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'user-agent': ua },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
  });
  if (!r.ok) throw new Error(`trace ${r.status}: ${(await r.text().catch(() => '')).slice(0, 160)}`);
  const d = (await r.json()) as { shape?: string; edges?: VEdge[] };
  if (!d.shape || !d.edges) return [];
  return segmentsFrom(decode6(d.shape), d.edges);
}
