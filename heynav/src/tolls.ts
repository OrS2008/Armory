/**
 * What a drive on Highway 6 costs. Finds where the route rides on the highway, counts the toll
 * sections between its entry and exit, and prices them with the published tariff for a private car.
 * Only the central, section-priced part is priced; the northern part past Ein Tut is tolled
 * separately (flagged, not priced).
 */
import { ROAD6_IC, ROAD6_LINE } from './road6.gen';

type LonLat = [number, number];

/**
 * Private car up to 4 t, incl. VAT, by sections travelled (up to 3 / 4 / 5 or more).
 * Tariffs change every April and October: update `from` and the prices then.
 */
export const ROAD6_TARIFF = {
  from: '2026-04-01',
  tag: [15.01, 20.01, 25.02],     // registered, with a transponder
  video: [19.6, 24.6, 29.61],     // registered, no transponder (number-plate recognition)
  casual: [24.2, 29.21, 34.21],   // not registered (bill by mail)
};

export interface Road6Cost {
  sections: number; km: number; north: boolean; from: string;
  price: { tag: number; video: number; casual: number };
}

const rad = Math.PI / 180;
function metres(a: LonLat, b: LonLat) {
  const x = (b[0] - a[0]) * rad * Math.cos(((a[1] + b[1]) / 2) * rad), y = (b[1] - a[1]) * rad;
  return Math.sqrt(x * x + y * y) * 6371008.8;
}

const CUM: number[] = [0];
for (let i = 1; i < ROAD6_LINE.length; i++) CUM.push(CUM[i - 1]! + metres(ROAD6_LINE[i - 1]!, ROAD6_LINE[i]!));
const BOX: [number, number, number, number] = [180, 90, -180, -90];
for (const p of ROAD6_LINE) { BOX[0] = Math.min(BOX[0], p[0]); BOX[1] = Math.min(BOX[1], p[1]); BOX[2] = Math.max(BOX[2], p[0]); BOX[3] = Math.max(BOX[3], p[1]); }

// segments bucketed by ~1 km cells, so a route point only checks the few segments near it
const CELL = 0.01;
const GRID = new Map<string, number[]>();
for (let i = 0; i < ROAD6_LINE.length - 1; i++) {
  const a = ROAD6_LINE[i]!, b = ROAD6_LINE[i + 1]!;
  for (let x = Math.floor(Math.min(a[0], b[0]) / CELL) - 1; x <= Math.floor(Math.max(a[0], b[0]) / CELL) + 1; x++)
    for (let y = Math.floor(Math.min(a[1], b[1]) / CELL) - 1; y <= Math.floor(Math.max(a[1], b[1]) / CELL) + 1; y++) {
      const k = `${x},${y}`;
      (GRID.get(k) ?? GRID.set(k, []).get(k)!).push(i);
    }
}

/** Distance from p to the highway (m) and how far along it (m), or null when far from it. */
export function onRoad6(p: LonLat): { off: number; along: number; seg: number } | null {
  if (p[0] < BOX[0] - 0.01 || p[0] > BOX[2] + 0.01 || p[1] < BOX[1] - 0.01 || p[1] > BOX[3] + 0.01) return null;
  const segs = GRID.get(`${Math.floor(p[0] / CELL)},${Math.floor(p[1] / CELL)}`);
  if (!segs) return null;
  const kx = Math.cos(p[1] * rad) * rad * 6371008.8, ky = rad * 6371008.8;
  let best: { off: number; along: number; seg: number } | null = null;
  for (const i of segs) {
    const a = ROAD6_LINE[i]!, b = ROAD6_LINE[i + 1]!;
    const ax = (a[0] - p[0]) * kx, ay = (a[1] - p[1]) * ky, dx = (b[0] - a[0]) * kx, dy = (b[1] - a[1]) * ky;
    const l2 = dx * dx + dy * dy;
    let t = l2 ? -(ax * dx + ay * dy) / l2 : 0;
    t = Math.max(0, Math.min(1, t));
    const off = Math.hypot(ax + dx * t, ay + dy * t);
    if (!best || off < best.off) best = { off, along: CUM[i]! + (CUM[i + 1]! - CUM[i]!) * t, seg: i };
  }
  return best;
}

/** Bearing of a→b in degrees. */
function bearing(a: LonLat, b: LonLat) {
  const y = Math.sin((b[0] - a[0]) * rad) * Math.cos(b[1] * rad);
  const x = Math.cos(a[1] * rad) * Math.sin(b[1] * rad) - Math.sin(a[1] * rad) * Math.cos(b[1] * rad) * Math.cos((b[0] - a[0]) * rad);
  return (Math.atan2(y, x) / rad + 360) % 360;
}

/** The cost of Highway 6 on this route, or null if the route doesn't use its central part. */
export function road6Cost(route: LonLat[]): Road6Cost | null {
  // the longest stretch where the route runs along the highway (close to it, and in its direction)
  let run: number[] = [], best: number[] = [];
  for (let i = 0; i < route.length - 1; i++) {
    const p = route[i]!, q = route[i + 1]!;
    if (metres(p, q) < 1) continue;
    const o = onRoad6(p);
    let along = false;
    if (o && o.off < 30) {
      const hb = bearing(ROAD6_LINE[o.seg]!, ROAD6_LINE[o.seg + 1]!), rb = bearing(p, q);
      const diff = Math.abs(((rb - hb + 540) % 360) - 180);
      along = diff < 35 || diff > 145; // either way along the highway (a crossing bridge is ~90°)
    }
    if (along) run.push(o!.along);
    else if (run.length) { if (spread(run) > spread(best)) best = run; run = []; }
  }
  if (spread(run) > spread(best)) best = run;
  if (best.length < 2) return null;
  const lo = Math.min(...best) / 1000, hi = Math.max(...best) / 1000;
  const first = ROAD6_IC[0]!, last = ROAD6_IC[ROAD6_IC.length - 1]!;
  const a = Math.max(lo, first), b = Math.min(hi, last);
  if (b - a < 1) return null; // not really on the priced part
  // sections = interchange intervals the drive covers (an interval touched for under 300 m doesn't count)
  let sections = 0;
  for (let i = 0; i < ROAD6_IC.length - 1; i++) {
    const s = ROAD6_IC[i]!, e = ROAD6_IC[i + 1]!;
    if (Math.min(b, e) - Math.max(a, s) > 0.3) sections++;
  }
  sections = Math.max(1, sections);
  const tier = sections <= 3 ? 0 : sections === 4 ? 1 : 2;
  const t = ROAD6_TARIFF;
  return { sections, km: Math.round((hi - lo) * 10) / 10, north: hi > last + 0.5, from: t.from, price: { tag: t.tag[tier]!, video: t.video[tier]!, casual: t.casual[tier]! } };
}
const spread = (xs: number[]) => (xs.length ? Math.max(...xs) - Math.min(...xs) : 0);
