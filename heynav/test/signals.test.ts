import { afterEach, describe, expect, it, vi } from 'vitest';
import { signalsFor, tileOf, validTile } from '../src/signals';
import worker from '../src/index';

const ctx = { waitUntil() {}, passThroughOnException() {} } as unknown as ExecutionContext;
function memKV() {
  const m = new Map<string, string>();
  return { m, async get(k: string, t?: string) { const v = m.get(k); return v == null ? null : t === 'json' ? JSON.parse(v) : v; }, async put(k: string, v: string) { m.set(k, v); }, async delete(k: string) { m.delete(k); } } as unknown as KVNamespace & { m: Map<string, string> };
}
afterEach(() => vi.unstubAllGlobals());

describe('traffic lights from OpenStreetMap', () => {
  it('tiles of 0.05°', () => {
    expect(tileOf(34.7818, 32.0853)).toBe('695:641');
    expect(validTile('695:641')).toBe(true);
    expect(validTile('695:641;drop')).toBe(false);
    expect(validTile('99999:1')).toBe(false);
  });
  it('asks Overpass once per tile, then serves it from storage', async () => {
    const calls: string[] = [];
    vi.stubGlobal('fetch', vi.fn(async (_u: string, init: RequestInit) => { calls.push(decodeURIComponent(String(init.body))); return Response.json({ elements: [{ type: 'node', lat: 32.08531234, lon: 34.78181234 }, { type: 'node' }] }); }));
    const kv = memKV();
    const a = await signalsFor(kv, ['695:641'], 'ua');
    expect(a['695:641']).toEqual([[34.78181, 32.08531]]);
    expect(calls[0]).toContain('node["highway"="traffic_signals"](32.050,34.750,32.100,34.800)');
    const n = calls.length; // the mirrors are asked together
    expect(n).toBeGreaterThanOrEqual(1);
    await signalsFor(kv, ['695:641'], 'ua');
    expect(calls.length).toBe(n);
  });
  it('a failed or over-budget tile comes back null (asked again later), never cached', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('busy', { status: 429 })));
    const kv = memKV();
    const r = await signalsFor(kv, ['1:1', '2:2', '3:3', '4:4'], 'ua');
    expect(Object.values(r)).toEqual([null, null, null, null]);
    expect([...kv.m.keys()].filter((k) => k.startsWith('sig:'))).toEqual([]);
  });
  it('in the server, a new tile is fetched in the background and saved even if nobody waits', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ elements: [{ lat: 32.1, lon: 34.8 }] })));
    const kv = memKV(), jobs: Promise<unknown>[] = [];
    const first = await signalsFor(kv, ['696:642'], 'ua', undefined, (j) => jobs.push(j));
    expect(first['696:642']).toBeNull();
    await Promise.all(jobs);
    expect((await signalsFor(kv, ['696:642'], 'ua', undefined, (j) => jobs.push(j)))['696:642']).toEqual([[34.8, 32.1]]);
  });
  it('API: checks the tiles it is asked for', async () => {
    const env = { REPORTS: memKV() };
    const bad = await worker.fetch(new Request('https://x.test/api/signals?tiles=../../x', { headers: { 'x-hn': '1' } }), env as never, ctx);
    expect(bad.status).toBe(400);
    const many = Array.from({ length: 13 }, (_, i) => `${i}:1`).join(';');
    expect((await worker.fetch(new Request('https://x.test/api/signals?tiles=' + many, { headers: { 'x-hn': '1' } }), env as never, ctx)).status).toBe(400);
  });
});
