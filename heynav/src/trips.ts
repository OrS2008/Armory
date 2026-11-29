/**
 * "Share my drive": the driver sends a link; whoever opens it sees where the car is,
 * where it is going and when it will arrive, until the drive ends. Stored in KV with
 * a short life; only the driver (holding the secret token) can update it.
 */

export interface Trip {
  tok: string; t: number; upd: number; done: boolean;
  dest: { name: string; lon: number; lat: number };
  pos: [number, number] | null; eta: number | null; rem: number | null;
}
export type PublicTrip = Omit<Trip, 'tok'>;

const LIFE_S = 4 * 3600;
const key = (id: string) => `trip:${id}`;
export const validId = (s: unknown): s is string => typeof s === 'string' && /^[0-9a-f]{12}$/.test(s);

function hex(n: number) {
  const b = new Uint8Array(n);
  crypto.getRandomValues(b);
  return [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
}

const clampPos = (p: unknown): [number, number] | null => {
  if (!Array.isArray(p) || p.length !== 2) return null;
  const lon = Number(p[0]), lat = Number(p[1]);
  return Math.abs(lon) <= 180 && Math.abs(lat) <= 90 ? [Math.round(lon * 1e5) / 1e5, Math.round(lat * 1e5) / 1e5] : null;
};
const clampNum = (v: unknown, lo: number, hi: number) => { const n = Number(v); return Number.isFinite(n) && n >= lo && n <= hi ? Math.round(n) : null; };

export async function createTrip(kv: KVNamespace, body: Record<string, unknown>, now = Date.now()) {
  const d = body.dest as Record<string, unknown> | undefined;
  const dp = clampPos([d?.lon, d?.lat]);
  if (!d || !dp) return null;
  const id = hex(6), tok = hex(12);
  const trip: Trip = {
    tok, t: now, upd: now, done: false,
    dest: { name: String(d.name ?? '').slice(0, 80), lon: dp[0], lat: dp[1] },
    pos: clampPos(body.pos), eta: clampNum(body.eta, now, now + 48 * 3600e3), rem: clampNum(body.rem, 0, 5e6),
  };
  await kv.put(key(id), JSON.stringify(trip), { expirationTtl: LIFE_S });
  return { id, tok };
}

export async function updateTrip(kv: KVNamespace, id: string, body: Record<string, unknown>, now = Date.now()) {
  const trip = (await kv.get(key(id), 'json')) as Trip | null;
  if (!trip || typeof body.tok !== 'string' || body.tok !== trip.tok) return null;
  if (body.done) trip.done = true;
  const pos = clampPos(body.pos);
  if (pos) trip.pos = pos;
  const eta = clampNum(body.eta, now - 3600e3, now + 48 * 3600e3);
  if (eta != null) trip.eta = eta;
  const rem = clampNum(body.rem, 0, 5e6);
  if (rem != null) trip.rem = rem;
  trip.upd = now;
  // a finished drive stays readable a little while ("arrived"), then disappears
  await kv.put(key(id), JSON.stringify(trip), { expirationTtl: trip.done ? 1800 : LIFE_S });
  return true;
}

export async function readTrip(kv: KVNamespace, id: string): Promise<PublicTrip | null> {
  const trip = (await kv.get(key(id), 'json')) as Trip | null;
  if (!trip) return null;
  const { tok: _tok, ...pub } = trip;
  void _tok;
  return pub;
}
