/**
 * Traffic lights from OpenStreetMap (nodes tagged highway=traffic_signals), by tiles of 0.05°
 * (about 5 km). A tile is asked from Overpass once and kept for two weeks: lights rarely move.
 */
type LonLat = [number, number];
const OVERPASS = 'https://overpass-api.de/api/interpreter';
export const SIG_TILE = 0.05;
const KEEP_S = 14 * 864e2;
export const tileOf = (lon: number, lat: number) => `${Math.floor(lon / SIG_TILE)}:${Math.floor(lat / SIG_TILE)}`;
export const validTile = (t: string) => /^-?\d{1,4}:-?\d{1,4}$/.test(t) && Math.abs(Number(t.split(':')[0]) * SIG_TILE) <= 180 && Math.abs(Number(t.split(':')[1]) * SIG_TILE) <= 90;

export async function fetchTile(t: string, ua: string, base = OVERPASS): Promise<LonLat[]> {
  const [x, y] = t.split(':').map(Number) as [number, number];
  const s = (y * SIG_TILE).toFixed(3), w = (x * SIG_TILE).toFixed(3), n = ((y + 1) * SIG_TILE).toFixed(3), e = ((x + 1) * SIG_TILE).toFixed(3);
  const q = `[out:json][timeout:20];node["highway"="traffic_signals"](${s},${w},${n},${e});out skel qt 3000;`;
  const r = await fetch(base, { method: 'POST', headers: { 'user-agent': ua, 'content-type': 'application/x-www-form-urlencoded' }, body: 'data=' + encodeURIComponent(q), signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(`overpass ${r.status}`);
  const d = (await r.json()) as { elements?: { lat?: number; lon?: number }[] };
  return (d.elements ?? []).filter((el) => typeof el.lat === 'number' && typeof el.lon === 'number')
    .map((el) => [Math.round(el.lon! * 1e5) / 1e5, Math.round(el.lat! * 1e5) / 1e5] as LonLat);
}

/** Lights for the asked tiles: from KV when known; a few unknown tiles are fetched per call (the rest come back null, to ask again). */
export async function signalsFor(kv: KVNamespace | undefined, tiles: string[], ua: string, base?: string, maxFetch = 3) {
  const out: Record<string, LonLat[] | null> = {};
  let fetched = 0;
  for (const t of tiles) {
    const k = 'sig:v1:' + t;
    const hit = kv ? ((await kv.get(k, 'json')) as LonLat[] | null) : null;
    if (hit) { out[t] = hit; continue; }
    if (fetched >= maxFetch) { out[t] = null; continue; }
    fetched++;
    try {
      const list = await fetchTile(t, ua, base);
      out[t] = list;
      if (kv) await kv.put(k, JSON.stringify(list), { expirationTtl: KEEP_S });
    } catch (e) { console.error('signals', String(e)); out[t] = null; }
  }
  return out;
}
