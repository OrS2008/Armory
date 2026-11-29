import { readFileSync } from 'fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { COMPANIES, companyLists, current, parseList, refreshLists, type CoId } from '../src/fuelco';

const page = (id: CoId) => readFileSync(`test/fixtures/fuelco-${id}.txt`, 'utf8');

function memKV() {
  const m = new Map<string, string>();
  return { m, async get(k: string, t?: string) { const v = m.get(k); return v == null ? null : t === 'json' ? JSON.parse(v) : v; }, async put(k: string, v: string) { m.set(k, v); }, async delete(k: string) { m.delete(k); } } as unknown as KVNamespace & { m: Map<string, string> };
}

describe('fuel companies: published price lists', () => {
  it('reads each company page as published on 5.11.2026', () => {
    expect(parseList('delek', page('delek'))).toEqual({ updated: '2026-11-05', items: { f95: 8.11, b98: 10.16, dsl: 12.05, lpg: 4.4 } });
    expect(parseList('paz', page('paz'))).toEqual({ updated: '2026-11-05', items: { f95: 8.11, b98: 10.17, dsl: 19.73, lpg: 4.57 } });
    expect(parseList('doralon', page('doralon'))).toEqual({ updated: '2026-11-05', items: { s95: 7.85, f95: 8.11, b98: 10.34, dsl: 20.5, lpg: 5.71 } });
    expect(parseList('sonol', page('sonol'))).toEqual({ updated: '2026-11-05', items: { f95: 8.11, b98: 10.22, dsl: 13.12 } });
  });

  it('Paz: wholesale prices per tonne at the top of the page are never taken as pump prices', () => {
    const p = parseList('paz', page('paz'))!;
    expect(Object.values(p.items).every((v) => v < 35)).toBe(true);
  });

  it('a page that changed shape gives nothing (no guessing)', () => {
    expect(parseList('delek', '<html><body>מחירון בקרוב</body></html>')).toBeNull();
    expect(parseList('sonol', 'מעודכן לתאריך: 05.11.2026 בנזין גולד 95 בשירות מלא 811')).toBeNull(); // nonsense price
  });

  it('old lists are not shown', () => {
    const l = [{ id: 'paz' as const, url: '', updated: '2026-11-05', items: { f95: 8 }, fetched: 0 }];
    expect(current(l, Date.parse('2026-11-29'))).toHaveLength(1);
    expect(current(l, Date.parse('2027-03-01'))).toHaveLength(0);
  });

  afterEach(() => vi.unstubAllGlobals());

  it('refresh: a site that blocks or fails keeps its last good list; nothing is retried around the block', async () => {
    const kv = memKV();
    const asked: string[] = [];
    let block = false;
    vi.stubGlobal('fetch', vi.fn(async (u: string) => {
      asked.push(u);
      const c = COMPANIES.find((x) => x.url === u)!;
      if (block && c.id === 'sonol') return new Response('Request Rejected', { status: 403 });
      return new Response(page(c.id));
    }));
    expect((await refreshLists(kv, 'ua')).map((x) => x.id)).toEqual(['delek', 'paz', 'doralon', 'sonol']);
    block = true; asked.length = 0;
    const again = await refreshLists(kv, 'ua');
    expect(again.find((x) => x.id === 'sonol')!.items.f95).toBe(8.11); // the last good one
    expect(asked.filter((u) => u.includes('sonol'))).toHaveLength(1); // one request, no workaround
  });

  it('when every site fails, nothing is stored as fresh (the next visit tries again)', async () => {
    const kv = memKV();
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('down'); }));
    expect(await refreshLists(kv, 'ua')).toEqual([]);
    expect(kv.m.has('fuelco:v1')).toBe(false);
  });

  it('a company missing from the last read is asked again after an hour', async () => {
    const kv = memKV();
    vi.stubGlobal('fetch', vi.fn(async (u: string) => (u.includes('doralon') ? Promise.reject(new Error('down')) : new Response(page(COMPANIES.find((x) => x.url === u)!.id)))));
    expect(await companyLists(kv, 'ua')).toHaveLength(3);
    const stored = JSON.parse(kv.m.get('fuelco:v1')!); stored.at -= 2 * 36e5; kv.m.set('fuelco:v1', JSON.stringify(stored)); kv.m.delete('fuelcoq');
    vi.stubGlobal('fetch', vi.fn(async (u: string) => new Response(page(COMPANIES.find((x) => x.url === u)!.id))));
    const jobs: Promise<unknown>[] = [];
    await companyLists(kv, 'ua', (p) => jobs.push(p)); await Promise.all(jobs);
    expect(await companyLists(kv, 'ua')).toHaveLength(4);
  });

  it('the app gets the stored lists; a fresh copy is not fetched again', async () => {
    const kv = memKV();
    vi.stubGlobal('fetch', vi.fn(async (u: string) => new Response(page(COMPANIES.find((x) => x.url === u)!.id))));
    const first = await companyLists(kv, 'ua');
    expect(first).toHaveLength(4);
    const f = vi.fn(); vi.stubGlobal('fetch', f);
    expect(await companyLists(kv, 'ua')).toHaveLength(4);
    expect(f).not.toHaveBeenCalled();
  });
});
