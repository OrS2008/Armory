/**
 * Traffic lights from OpenStreetMap (nodes tagged highway=traffic_signals), by tiles of 0.05°
 * (about 5 km). A tile is asked from Overpass once and kept for two weeks: lights rarely move.
 */
type LonLat = [number, number];
// Public Overpass servers with the same OpenStreetMap data; the main one often refuses Cloudflare's
// network, so the others are tried in turn.
const OVERPASS = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter', 'https://overpass.private.coffee/api/interpreter', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter'];
export const SIG_TILE = 0.05;
const KEEP_S = 14 * 864e2;
export const tileOf = (lon: number, lat: number) => `${Math.floor(lon / SIG_TILE)}:${Math.floor(lat / SIG_TILE)}`;
export const validTile = (t: string) => /^-?\d{1,4}:-?\d{1,4}$/.test(t) && Math.abs(Number(t.split(':')[0]) * SIG_TILE) <= 180 && Math.abs(Number(t.split(':')[1]) * SIG_TILE) <= 90;

/** The first server to answer wins (they are asked together: one slow server doesn't hold the rest). */
export async function fetchTile(t: string, ua: string, base?: string): Promise<LonLat[]> {
  try { return await Promise.any((base ? [base] : OVERPASS).map((u) => fetchFrom(u, t, ua))); }
  catch (e) { throw e instanceof AggregateError ? new Error(e.errors.map(String).join(' | ')) : e; }
}
async function fetchFrom(base: string, t: string, ua: string): Promise<LonLat[]> {
  const [x, y] = t.split(':').map(Number) as [number, number];
  const s = (y * SIG_TILE).toFixed(3), w = (x * SIG_TILE).toFixed(3), n = ((y + 1) * SIG_TILE).toFixed(3), e = ((x + 1) * SIG_TILE).toFixed(3);
  const q = `[out:json][timeout:20];node["highway"="traffic_signals"](${s},${w},${n},${e});out skel qt 3000;`;
  const r = await fetch(base, { method: 'POST', headers: { 'user-agent': ua, 'content-type': 'application/x-www-form-urlencoded' }, body: 'data=' + encodeURIComponent(q), signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error(`overpass ${new URL(base).host} ${r.status}`);
  const d = (await r.json()) as { elements?: { lat?: number; lon?: number }[]; remark?: string };
  if (!Array.isArray(d.elements) || /error|timed out|out of memory/i.test(d.remark ?? '')) throw new Error(`overpass ${new URL(base).host}: ${(d.remark ?? 'no data').slice(0, 80)}`);
  return (d.elements ?? []).filter((el) => typeof el.lat === 'number' && typeof el.lon === 'number')
    .map((el) => [Math.round(el.lon! * 1e5) / 1e5, Math.round(el.lat! * 1e5) / 1e5] as LonLat);
}

/** Lights for the asked tiles: from KV when known. Unknown tiles (two per call) are fetched in the
 * background, so they are saved even if the phone stops waiting; meanwhile they come back null
 * and the app asks again a few seconds later. */
export async function signalsFor(kv: KVNamespace | undefined, tiles: string[], ua: string, base?: string, wait?: (p: Promise<unknown>) => void, maxFetch = 2) {
  const out: Record<string, LonLat[] | null> = {};
  let started = 0;
  for (const t of tiles) {
    const k = 'sig:v1:' + t;
    const hit = kv ? ((await kv.get(k, 'json')) as LonLat[] | null) : null;
    if (hit) { out[t] = hit; continue; }
    out[t] = null;
    if (started >= maxFetch || (kv && (await kv.get('sigq:' + t)))) continue; // already on its way
    started++;
    const job = (async () => {
      if (kv) await kv.put('sigq:' + t, '1', { expirationTtl: 60 });
      try {
        const list = await fetchTile(t, ua, base);
        if (kv) await kv.put(k, JSON.stringify(list), { expirationTtl: KEEP_S });
        return list;
      } catch (e) { console.error('signals', String(e)); return null; }
    })();
    if (wait) wait(job); else out[t] = await job;
  }
  return out;
}
