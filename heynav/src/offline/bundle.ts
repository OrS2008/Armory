/**
 * The Android app's offline brain, bundled for the WebView (scripts/apk/build.cjs):
 * routes and address search on the phone, from the graph and index shipped inside the app.
 * Answers in the same shape as the Worker's /api/route and /api/search.
 */
import { loadGraph, route, type Avoid } from './router';
import { buildIndex, search } from './search';
import { road6Cost } from '../tolls';
import type { Lang } from '../i18n';

type LonLat = [number, number];
let G: ReturnType<typeof loadGraph> | null = null;
let IX: ReturnType<typeof buildIndex> | null = null;

async function graph() {
  G ??= loadGraph(await (await fetch('/offline/graph.bin')).arrayBuffer());
  return G;
}
async function index() {
  IX ??= buildIndex(await (await fetch('/offline/search.json')).json());
  return IX;
}

(globalThis as unknown as { HNOffline: unknown }).HNOffline = {
  async route(from: LonLat, to: LonLat, lang: Lang, avoid: Avoid, via: LonLat | null) {
    const r = route(await graph(), from, to, lang, avoid, via) as (ReturnType<typeof route> & { road6?: unknown }) | null;
    if (!r) return { ok: false, error: 'no_route' };
    const c = road6Cost(r.geometry);
    if (c) r.road6 = c;
    return { ok: true, routes: [r], best: 0, shortest: 0, route: r, offline: true };
  },
  async search(q: string, lang: Lang, near: LonLat | null) {
    return { ok: true, places: search(await index(), q, lang, near), offline: true };
  },
  // warm up in the background so the first route is quick
  warm() { void graph().catch(() => {}); void index().catch(() => {}); },
};
