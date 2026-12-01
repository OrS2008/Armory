/**
 * HeyNav: turn-by-turn navigation for the car's browser.
 *
 * The Worker serves the app and proxies address search (Photon) and routing
 * (OSRM): the browser never talks to those services directly, so they don't see
 * the driver's IP, requests carry an honest User-Agent, and there is a per-IP
 * limit in front of them. Map tiles come straight from OpenFreeMap.
 * Live traffic (TomTom) and speed cameras are optional extras on top.
 */
import { ASSETS } from './assets.gen';
import { buildRoute, type OsrmRoute } from './guidance';
import { pickLang, type Lang } from './i18n';
import { BUILD, appPage, iconSvg, manifest } from './page';
import { APP_VERSION } from './app-version.gen';
import { FOREIGN, attachLanes, lonLat, nearFirst, preferReadable, placeFromNominatim, placeFromPhoton, rank, type NominatimHit, type PhotonFeature, type Place, type RouteOut } from './api';
import { getCameras } from './cameras';
import { incidents, timeRoute, trafficTile } from './traffic';
import { fuelOnRoute, fuelTomTom } from './fuel';
import { placeInfo, placePhoto } from './place';
import { geocodeAddress, hasHouseNumber, fitsAll, queryWords, searchBusinesses } from './geocode';
import { addPoints, mailAllowed, changePassword, cleanData, deleteAccount, login, logout, me, register, resendCode, resetPassword, saveData, saveProfile, sessionCookie, verify } from './accounts';
import { canMail, sendCode } from './mail';
import { legalPage } from './legal';
import { signalsFor, validTile } from './signals';
import { FUELS, official, pricesAt, setPrice, validPrice, type Fuel } from './prices';
import { areasOnRoute, valhallaRoutes } from './valhalla';
import { KINDS, addReport, listReports, vote, type Kind } from './reports';
import { speedLimits } from './limits';
import { CATS, nearby, type Cat } from './near';
import { createTrip, readTrip, updateTrip, validId } from './trips';
import { tripPage } from './share';
import { validHost } from './brands';
import { findLogo } from './logo';
import { road6Cost } from './tolls';
import { companyLists, refreshLists } from './fuelco';

export interface Env {
  RL_API?: RateLimit;
  ROUTER_BASE?: string;  // dev/tests only
  SEARCH_BASE?: string;  // dev/tests only
  NOMINATIM_BASE?: string; // dev/tests only
  TOMTOM_KEY?: string;   // secret: enables live traffic
  TOMTOM_BASE?: string;  // dev/tests only
  CAMERAS_URL?: string;  // dev/tests only
  VALHALLA_BASE?: string; // dev/tests only
  TRACE_BASE?: string;    // dev/tests only
  LOGO_BASE?: string;     // dev/tests only
  OVERPASS_BASE?: string; // dev/tests only
  REPORTS?: KVNamespace; // driver reports
  GMAIL_USER?: string;   // the Gmail address the account emails come from
  GMAIL_APP_PASSWORD?: string; // secret: a Google app password for it
  SMTP_HOST?: string;    // dev/tests only
  SMTP_PORT?: string;    // dev/tests only
  RESEND_KEY?: string;   // secret: sends the account emails (codes)
  MAIL_FROM?: string;    // the sender, on a domain verified at Resend
  MAIL_DEV?: string;     // dev/tests only: codes kept in KV instead of sent
  RESEND_BASE?: string;  // dev/tests only
  RL_REPORT?: RateLimit;
}

const ROUTER = 'https://router.project-osrm.org/route/v1/driving/';
const SEARCH = 'https://photon.komoot.io/api/';
const NOMINATIM = 'https://nominatim.openstreetmap.org/search';
const TILES = 'https://tiles.openfreemap.org';
const UA = 'HeyNav/1.0 (+https://heynav.ors2008.workers.dev)';

const BASE_HEADERS: Record<string, string> = {
  'strict-transport-security': 'max-age=63072000; includeSubDomains; preload',
  'x-content-type-options': 'nosniff',
  'x-frame-options': 'DENY',
  'referrer-policy': 'no-referrer',
  'permissions-policy': 'geolocation=(self), screen-wake-lock=(self), camera=(), microphone=(self), payment=(), usb=(), interest-cohort=()',
  'cross-origin-opener-policy': 'same-origin',
  'x-robots-tag': 'noindex, nofollow',
};

function page(body: string): Response {
  const nonce = rand();
  const csp = [
    "default-src 'none'",
    `script-src 'nonce-${nonce}' 'self'`,
    "worker-src 'self' blob:",
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob: ${TILES}`,
    "font-src 'self'",
    `connect-src 'self' ${TILES}`,
    "manifest-src 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "base-uri 'none'",
  ].join('; ');
  return new Response(body.replaceAll('{{NONCE}}', nonce), {
    headers: { ...BASE_HEADERS, 'content-type': 'text/html; charset=utf-8', 'content-security-policy': csp, 'cache-control': 'no-store' },
  });
}

const json = (data: unknown, status = 200, cache = 'no-store') =>
  new Response(JSON.stringify(data), { status, headers: { ...BASE_HEADERS, 'content-type': 'application/json; charset=utf-8', 'cache-control': cache } });

function rand() {
  const b = new Uint8Array(16);
  crypto.getRandomValues(b);
  return btoa(String.fromCharCode(...b)).replace(/[+/=]/g, '');
}

const num = (s: string | null, lo: number, hi: number) => {
  if (s == null || s === '' || !/^-?\d{1,3}(\.\d{1,9})?$/.test(s)) return null;
  const n = Number(s);
  return n >= lo && n <= hi ? n : null;
};

async function limited(env: Env, req: Request, kind: string) {
  if (!env.RL_API) return false;
  const ip = req.headers.get('cf-connecting-ip') ?? 'local';
  const { success } = await env.RL_API.limit({ key: `${kind}:${ip}` });
  return !success;
}

async function search(req: Request, env: Env, url: URL, lang: Lang, ctx: ExecutionContext) {
  const q = (url.searchParams.get('q') ?? '').trim();
  if (q.length < 2 || q.length > 120) return json({ ok: false, error: 'bad_query' }, 400);
  if (await limited(env, req, 's')) return json({ ok: false, error: 'rate_limited' }, 429);
  const lat = num(url.searchParams.get('lat'), -90, 90), lon = num(url.searchParams.get('lon'), -180, 180);
  const u = new URL(env.SEARCH_BASE ?? SEARCH);
  u.searchParams.set('q', q);
  u.searchParams.set('limit', '7');
  if (lang === 'en') u.searchParams.set('lang', 'en'); // Photon has no Hebrew option; its default is the local name
  if (lat != null && lon != null) { u.searchParams.set('lat', lat.toFixed(2)); u.searchParams.set('lon', lon.toFixed(2)); }

  const cache = (globalThis as { caches?: CacheStorage & { default?: Cache } }).caches?.default;
  const key = new Request(`https://cache.heynav/search/v7?${u.searchParams}`);
  const hit = cache ? await cache.match(key) : undefined;
  if (hit) return json(await hit.json(), 200, 'private, max-age=300');

  // Photon's origin intermittently refuses Workers traffic (HTTP 521): retry a couple
  // of times, then fall back to Nominatim (OpenStreetMap's own geocoder).
  // a house number: TomTom knows the buildings (asked alongside Photon, not after it)
  const houses = env.TOMTOM_KEY && hasHouseNumber(q)
    ? geocodeAddress(env.TOMTOM_KEY, q, lang, lat, lon, env.TOMTOM_BASE).catch((e) => { console.error('search: geocode', String(e)); return [] as Place[]; })
    : Promise.resolve([] as Place[]);
  let places: Place[] | null = null;
  for (let attempt = 0; attempt < 3 && !places; attempt++) {
    if (attempt) await new Promise((res) => setTimeout(res, attempt * 200));
    const r = await fetch(u, { headers: { 'user-agent': UA, accept: 'application/json' } }).catch(() => null);
    if (r?.ok) {
      let feats = ((await r.json()) as { features?: PhotonFeature[] }).features ?? [];
      // Hebrew user abroad: local names in another script get their English version
      if (lang === 'he' && feats.some((f) => FOREIGN.test(JSON.stringify(f.properties)))) {
        const ue = new URL(u);
        ue.searchParams.set('lang', 'en');
        const re = await fetch(ue, { headers: { 'user-agent': UA, accept: 'application/json' } }).catch(() => null);
        if (re?.ok) feats = preferReadable(feats, ((await re.json()) as { features?: PhotonFeature[] }).features ?? []);
      }
      places = feats.map(placeFromPhoton);
    } else console.error('search: photon', r?.status ?? 'network');
  }
  if (!places) places = await nominatim(env, q, lang, lat, lon);
  const exact = await houses;
  if (!places && !exact.length) return json({ ok: false, error: 'upstream' }, 502);
  // a business with a place ("סופר פארם קריית אריה"): if nothing found so far has every word, TomTom's business search too
  const words = queryWords(q);
  let biz: Place[] = [];
  if (env.TOMTOM_KEY && !exact.length && words.length >= 2 && !(places ?? []).slice(0, 3).some((p) => fitsAll(words, p))) {
    biz = await searchBusinesses(env.TOMTOM_KEY, q, lang, lat, lon, env.TOMTOM_BASE).catch((e) => { console.error('search: business', String(e)); return [] as Place[]; });
  }
  // places that mention every word come first (in the order the services gave them)
  const all = [...biz, ...(places ?? [])];
  places = [...exact, ...all.filter((p) => fitsAll(words, p)), ...all.filter((p) => !fitsAll(words, p))];
  const seen = new Set<string>();
  places = places.filter((p) => {
    const k = `${p.name}|${p.detail}`;
    if (!p.name || seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  // exact addresses first; then places with every word, then the rest, each group nearest first
  const near = (l: Place[]) => (lat != null && lon != null ? nearFirst(l, lat, lon) : l);
  const rest = places.filter((p) => !exact.includes(p));
  const body = { ok: true, places: [...places.filter((p) => exact.includes(p)), ...near(rest.filter((p) => fitsAll(words, p))), ...near(rest.filter((p) => !fitsAll(words, p)))] };
  if (cache) ctx.waitUntil(cache.put(key, new Response(JSON.stringify(body), { headers: { 'cache-control': 'max-age=86400' } })));
  return json(body, 200, 'private, max-age=300');
}

async function nominatim(env: Env, q: string, lang: Lang, lat: number | null, lon: number | null): Promise<Place[] | null> {
  const u = new URL(env.NOMINATIM_BASE ?? NOMINATIM);
  u.searchParams.set('q', q);
  u.searchParams.set('format', 'jsonv2');
  u.searchParams.set('limit', '7');
  u.searchParams.set('addressdetails', '1');
  u.searchParams.set('accept-language', lang === 'he' ? 'he,en' : 'en,he');
  if (lat != null && lon != null) u.searchParams.set('viewbox', `${(lon - 0.6).toFixed(2)},${(lat + 0.6).toFixed(2)},${(lon + 0.6).toFixed(2)},${(lat - 0.6).toFixed(2)}`);
  const r = await fetch(u, { headers: { 'user-agent': UA, accept: 'application/json' } }).catch(() => null);
  if (!r?.ok) { console.error('search: nominatim', r?.status ?? 'network'); return null; }
  return ((await r.json()) as NominatimHit[]).map(placeFromNominatim);
}

async function route(req: Request, env: Env, url: URL, lang: Lang) {
  const from = lonLat(url.searchParams.get('from')), to = lonLat(url.searchParams.get('to'));
  if (!from || !to) return json({ ok: false, error: 'bad_points' }, 400);
  if (await limited(env, req, 'r')) return json({ ok: false, error: 'rate_limited' }, 429);
  const b = num(url.searchParams.get('bearing'), 0, 360);
  const viaRaw = url.searchParams.get('via');
  const via = viaRaw ? lonLat(viaRaw) : null;
  if (viaRaw && !via) return json({ ok: false, error: 'bad_points' }, 400);
  const avoid = new Set((url.searchParams.get('avoid') ?? '').split(','));
  // stretches of road the driver chose to avoid: "lon,lat;lon,lat" (up to 12)
  const xp = (url.searchParams.get('xp') ?? '').split(';').filter(Boolean).slice(0, 12).map(lonLat).filter((x): x is [number, number] => !!x);
  const o = { tolls: avoid.has('tolls'), areas: avoid.has('areas'), highways: avoid.has('highways'), unpaved: avoid.has('unpaved'), points: xp };
  // leaving later (epoch ms): times use typical traffic for that hour
  const epoch = (v: string | null) => (v && /^\d{13}$/.test(v) && Number(v) < Date.now() + 8 * 86400e3 ? Number(v) : null);
  const depart = epoch(url.searchParams.get('depart'));
  const arriveBy = epoch(url.searchParams.get('arrive'));
  let routes: RouteOut[] | null = null;
  let router = 'osrm';
  if (o.tolls || o.areas || o.highways || o.unpaved || xp.length) {
    routes = await valhallaRoutes(from, to, lang, o, UA, b, env.VALHALLA_BASE, via).catch((e) => { console.error('valhalla', String(e)); return null; });
    if (routes) router = 'valhalla';
  }
  if (!routes) {
    const osrm = await osrmRoutes(env, from, to, lang, b, via);
    if ('error' in osrm) return json({ ok: false, error: osrm.error }, osrm.status);
    routes = osrm.routes.map((r) => ({ ...r, areas: areasOnRoute(r.geometry, via ? [from, via, to] : [from, to]) }));
  }
  // the avoid options only work through Valhalla: when it failed, say which ones were not applied
  const asked = (['tolls', 'areas', 'highways', 'unpaved'] as const).filter((k) => o[k]);
  const ignored = router === 'valhalla' ? [] : [...asked, ...(xp.length ? ['points'] : [])];
  return await finish(env, routes, router, o, depart, arriveBy, ignored);
}

async function osrmRoutes(env: Env, from: [number, number], to: [number, number], lang: Lang, b: number | null, via: [number, number] | null = null): Promise<{ routes: RouteOut[] } | { error: string; status: number }> {
  const pts = via ? [from, via, to] : [from, to];
  const u = new URL(`${env.ROUTER_BASE ?? ROUTER}${pts.map((x) => `${x[0]},${x[1]}`).join(';')}`);
  u.searchParams.set('overview', 'false');
  u.searchParams.set('steps', 'true');
  u.searchParams.set('geometries', 'geojson');
  // When rerouting, start in the direction the car is already driving.
  if (b != null) u.searchParams.set('bearings', `${Math.round(b) % 360},60` + ';'.repeat(pts.length - 1));
  u.searchParams.set('alternatives', '3');
  const r = await fetch(u, { headers: { 'user-agent': UA, accept: 'application/json' } });
  const d = (await r.json().catch(() => null)) as { code?: string; routes?: OsrmRoute[] } | null;
  if (!d || d.code !== 'Ok' || !d.routes?.[0]) return { error: d?.code === 'NoRoute' ? 'no_route' : 'upstream', status: d?.code === 'NoRoute' ? 404 : 502 };
  return { routes: d.routes.slice(0, 3).map((x) => buildRoute(x, lang)) };
}

/** Times every candidate with traffic (when available), then ranks fastest / shortest. */
async function finish(env: Env, routes: RouteOut[], router: string, o: object, depart: number | null = null, arriveBy: number | null = null, ignored: string[] = []) {
  const key = env.TOMTOM_KEY;
  const later = depart != null || arriveBy != null;
  if (key) {
    const time = (x: RouteOut, at?: number) => timeRoute(key, x.geometry, env.TOMTOM_BASE, at).catch(() => null);
    let times = await Promise.all(routes.map((x) => time(x, depart ?? undefined)));
    // "arrive by": leave the trip's own time earlier, then time it again for that departure
    if (arriveBy != null) times = await Promise.all(routes.map((x, i) => time(x, arriveBy - 1000 * (times[i]?.seconds ?? x.duration))));
    // `live` is true only when the provider reports an actual delay right now; otherwise the
    // time reflects typical traffic for this hour (TomTom has no live feed for Israel).
    times.forEach((t, i) => {
      if (!t) return;
      routes[i]!.traffic = { seconds: Math.round(t.seconds), delay: Math.round(t.delay), live: !later && t.delay > 0 };
      attachLanes(routes[i]!, t.lanes);
      if (t.limits.length) routes[i]!.limits = t.limits;
      if (t.jams.length) routes[i]!.jams = t.jams;
    });
  }
  // what Highway 6 costs on each route that uses it
  for (const r of routes) { const c = road6Cost(r.geometry); if (c) r.road6 = c; }
  const { best, shortest } = rank(routes);
  return json({ ok: true, routes, best, shortest, router, avoid: o, ...(ignored.length ? { ignored } : {}), traffic: routes.some((x) => !!x.traffic), route: routes[best], depart, arrive: arriveBy });
}

/**
 * A business's logo (its website icon), for the badges on the map and the place card.
 * Fetched here so the driver's browser never contacts the icon service; cached a week.
 */
async function logo(req: Request, env: Env, url: URL, ctx: ExecutionContext) {
  const host = (url.searchParams.get('d') ?? '').toLowerCase().replace(/^www\./, '');
  if (!validHost(host)) return json({ ok: false, error: 'bad_host' }, 400);
  const cache = (globalThis as { caches?: { default: Cache } }).caches?.default;
  const key = new Request(`https://cache.heynav/logo/v4/${host}`);
  const hit = cache ? await cache.match(key) : undefined;
  if (hit) return hit;
  if (await limited(env, req, 'g')) return json({ ok: false, error: 'rate_limited' }, 429);
  const f = await findLogo(host, UA, env.LOGO_BASE);
  const res = f
    ? new Response(f.body, { headers: { ...BASE_HEADERS, 'content-type': f.type, 'cache-control': 'public, max-age=604800', 'cross-origin-resource-policy': 'same-origin',
      // an SVG is shown only as an image, but never let it run anything if opened directly
      'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox" } })
    : new Response(null, { status: 404, headers: { ...BASE_HEADERS, 'cache-control': 'public, max-age=86400' } });
  if (cache) ctx.waitUntil(cache.put(key, res.clone()));
  return res;
}

/** Posted speed limits along the road ahead (POST {line:[[lon,lat],…]}). */
async function limits(req: Request, env: Env) {
  if (await limited(env, req, 'l')) return json({ ok: false, error: 'rate_limited' }, 429);
  const txt = await req.text();
  if (txt.length > 400000) return json({ ok: false, error: 'too_big' }, 413);
  const body = (() => { try { return JSON.parse(txt) as { line?: unknown }; } catch { return null; } })();
  const raw = Array.isArray(body?.line) ? (body!.line as unknown[]) : [];
  const line: [number, number][] = [];
  for (const p of raw.slice(0, 8000)) {
    if (!Array.isArray(p)) continue;
    const lon = Number(p[0]), lat = Number(p[1]);
    if (Math.abs(lon) <= 180 && Math.abs(lat) <= 90) line.push([lon, lat]);
  }
  if (line.length < 2) return json({ ok: false, error: 'bad_line' }, 400);
  try {
    return json({ ok: true, limits: await speedLimits(line, UA, env.TRACE_BASE), source: 'OpenStreetMap' });
  } catch (e) {
    console.error('limits', e instanceof Error ? e.message : String(e));
    return json({ ok: false, error: 'upstream' }, 502);
  }
}

/** Places of one kind around a point (parking near the destination, fuel near me…). */
async function near(req: Request, env: Env, url: URL, lang: Lang) {
  const cat = url.searchParams.get('cat') as Cat;
  const at = lonLat(url.searchParams.get('at'));
  if (!CATS.includes(cat) || !at) return json({ ok: false, error: 'bad_query' }, 400);
  if (await limited(env, req, 'n')) return json({ ok: false, error: 'rate_limited' }, 429);
  const r = await nearby(cat, at, lang, UA, env.TOMTOM_KEY, env.SEARCH_BASE ? env.SEARCH_BASE.replace(/api\/?$/, '') : undefined, env.TOMTOM_BASE);
  if (r.failed) return json({ ok: false, error: 'upstream' }, 502);
  return json({ ok: true, places: r.places, source: r.source }, 200, 'private, max-age=120');
}

/** Share my drive: create (POST /api/trip), update (POST /api/trip/update), read (GET /api/trip?id=). */
async function trip(req: Request, env: Env, url: URL, p: string) {
  const kv = env.REPORTS;
  if (!kv) return json({ ok: false, error: 'unavailable' }, 404);
  if (req.method === 'GET') {
    const id = url.searchParams.get('id');
    if (!validId(id)) return json({ ok: false, error: 'bad_id' }, 400);
    const t = await readTrip(kv, id);
    return t ? json({ ok: true, trip: t, now: Date.now() }) : json({ ok: false, error: 'not_found' }, 404);
  }
  if (req.headers.get('origin') !== url.origin) return json({ ok: false, error: 'forbidden' }, 403);
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || JSON.stringify(body).length > 600) return json({ ok: false, error: 'bad_body' }, 400);
  if (p === '/api/trip') {
    if (env.RL_REPORT) {
      const { success } = await env.RL_REPORT.limit({ key: 'trip:' + (req.headers.get('cf-connecting-ip') ?? 'local') });
      if (!success) return json({ ok: false, error: 'rate_limited' }, 429);
    }
    const t = await createTrip(kv, body);
    return t ? json({ ok: true, ...t, url: `${url.origin}/t/${t.id}` }) : json({ ok: false, error: 'bad_body' }, 400);
  }
  if (!validId(body.id)) return json({ ok: false, error: 'bad_id' }, 400);
  if (await limited(env, req, 't')) return json({ ok: false, error: 'rate_limited' }, 429);
  return (await updateTrip(kv, body.id, body)) ? json({ ok: true }) : json({ ok: false, error: 'not_found' }, 404);
}

/** Fuel stations near the route the driver is on (OpenStreetMap, via Overpass). */
async function fuel(req: Request, env: Env, url: URL, lang: Lang) {
  const raw = (url.searchParams.get('line') ?? '').split(';');
  if (raw.length < 2 || raw.length > 160) return json({ ok: false, error: 'bad_line' }, 400);
  const line: [number, number][] = [];
  for (const x of raw) { const p = lonLat(x); if (!p) return json({ ok: false, error: 'bad_line' }, 400); line.push(p); }
  if (await limited(env, req, 'f')) return json({ ok: false, error: 'rate_limited' }, 429);
  try {
    let stations = env.TOMTOM_KEY ? await fuelTomTom(env.TOMTOM_KEY, line, lang, env.TOMTOM_BASE).catch((e) => { console.error('fuel tomtom', String(e)); return null; }) : null;
    const source = stations ? 'TomTom' : 'OpenStreetMap';
    stations ??= await fuelOnRoute(line, lang, UA, env.OVERPASS_BASE);
    return json({ ok: true, stations, source }, 200, 'private, max-age=600');
  } catch (e) {
    console.error('fuel', e instanceof Error ? e.message : String(e));
    return json({ ok: false, error: 'upstream' }, 502);
  }
}

/** Fuel prices: read for a few stations (GET), or a driver reports what the sign says (POST). */
async function prices(req: Request, env: Env, url: URL, p: string) {
  const kv = env.REPORTS;
  if (req.method === 'GET' && p === '/api/prices') {
    const raw = (url.searchParams.get('pts') ?? '').split(';').filter(Boolean);
    if (raw.length > 30) return json({ ok: false, error: 'too_many' }, 400);
    const pts: [number, number][] = [];
    for (const x of raw) { const q = lonLat(x); if (!q) return json({ ok: false, error: 'bad_points' }, 400); pts.push(q); }
    const list = kv && pts.length ? await pricesAt(kv, pts) : pts.map(() => null);
    if (!list) return json({ ok: false, error: 'too_many' }, 400);
    return json({ ok: true, prices: list, official: official(), now: Date.now() }, 200, 'private, max-age=30');
  }
  if (req.method !== 'POST' || p !== '/api/price' || !kv) return json({ ok: false, error: 'method' }, 405);
  if (req.headers.get('origin') !== url.origin) return json({ ok: false, error: 'forbidden' }, 403);
  if (env.RL_REPORT) {
    const { success } = await env.RL_REPORT.limit({ key: req.headers.get('cf-connecting-ip') ?? 'local' });
    if (!success) return json({ ok: false, error: 'rate_limited' }, 429);
  }
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || JSON.stringify(body).length > 300) return json({ ok: false, error: 'bad_body' }, 400);
  const lon = Number(body.lon), lat = Number(body.lat);
  if (!(Math.abs(lon) <= 180 && Math.abs(lat) <= 90)) return json({ ok: false, error: 'bad_point' }, 400);
  const got: Partial<Record<Fuel, number>> = {};
  for (const f of FUELS) {
    if (body[f] == null || body[f] === '') continue;
    if (!validPrice(f, body[f])) return json({ ok: false, error: 'bad_price', fuel: f }, 400);
    got[f] = body[f] as number;
  }
  if (!Object.keys(got).length) return json({ ok: false, error: 'no_price' }, 400);
  return json({ ok: true, station: await setPrice(kv, lon, lat, got) });
}

/** Card details for a tapped place (TomTom), cached a day at the edge. */
async function place(req: Request, env: Env, url: URL, lang: Lang, ctx: ExecutionContext) {
  const at = lonLat(url.searchParams.get('at'));
  const name = (url.searchParams.get('name') ?? '').slice(0, 80);
  if (!at) return json({ ok: false, error: 'bad_point' }, 400);
  if (!env.TOMTOM_KEY) return json({ ok: true, place: null });
  if (await limited(env, req, 'p')) return json({ ok: false, error: 'rate_limited' }, 429);
  const cache = (globalThis as { caches?: { default: Cache } }).caches?.default;
  const ck = new Request(`https://cache.heynav/place/v2/${lang}/${at[0].toFixed(5)},${at[1].toFixed(5)}/${encodeURIComponent(name)}`);
  const hit = cache ? await cache.match(ck) : undefined;
  if (hit) { const d = (await hit.json()) as unknown; return json(d, 200, 'private, max-age=600'); }
  try {
    const body = { ok: true, place: await placeInfo(env.TOMTOM_KEY, at, name, lang, env.TOMTOM_BASE) };
    // opening hours go stale: cache an hour
    if (cache) ctx.waitUntil(cache.put(ck, new Response(JSON.stringify(body), { headers: { 'cache-control': 'max-age=3600' } })));
    return json(body, 200, 'private, max-age=600');
  } catch (e) {
    console.error('place', e instanceof Error ? e.message : String(e));
    return json({ ok: true, place: null });
  }
}

async function photo(req: Request, env: Env, url: URL) {
  const id = url.searchParams.get('id') ?? '';
  if (!env.TOMTOM_KEY || !/^[\w-]{6,80}$/.test(id)) return new Response(null, { status: 404, headers: BASE_HEADERS });
  // only our own pages may embed these
  const site = req.headers.get('sec-fetch-site');
  if (site && site !== 'same-origin') return new Response(null, { status: 403, headers: BASE_HEADERS });
  if (await limited(env, req, 'ph')) return new Response(null, { status: 429, headers: BASE_HEADERS });
  const r = await placePhoto(env.TOMTOM_KEY, id, env.TOMTOM_BASE);
  const h = new Headers(r.headers);
  for (const [k, v] of Object.entries(BASE_HEADERS)) h.set(k, v);
  h.set('cross-origin-resource-policy', 'same-origin');
  return new Response(r.body, { status: r.status, headers: h });
}

// ---------------------------------------------------------------- driver reports
/** Optional accounts: username and password only (see accounts.ts). */
async function account(req: Request, env: Env, url: URL, p: string, lang: Lang) {
  const kv = env.REPORTS;
  if (!kv) return json({ ok: false, error: 'unavailable' }, 503);
  const secure = url.protocol === 'https:';
  const withCookie = (r: Response, token: string | null) => { r.headers.append('set-cookie', sessionCookie(token, secure)); return r; };
  if (p === '/api/me') return json({ ok: true, user: await me(kv, req) });
  if (req.headers.get('origin') !== url.origin) return json({ ok: false, error: 'forbidden' }, 403);
  if (await limited(env, req, 'a')) return json({ ok: false, error: 'rate_limited' }, 429);
  if (Number(req.headers.get('content-length') ?? 0) > 32768) return json({ ok: false, error: 'bad_body' }, 413);
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (p === '/api/auth/logout') { await logout(kv, req); return withCookie(json({ ok: true }), null); }
  if (!body || JSON.stringify(body).length > 20000) return json({ ok: false, error: 'bad_body' }, 400);
  const mail = (to: string, code: string, kind: 'verify' | 'reset') => sendCode(env, to, code, lang, kind);
  const fail = (e: string, extra: object = {}) => json({ ok: false, error: e, ...extra }, e === 'taken' || e === 'email_taken' ? 409 : e === 'locked' || e === 'wait' || e === 'mail_limit' ? 429 : e === 'mail_failed' || e === 'no_mail' ? 503 : 400);
  // sending email is limited per address, per network address and per day (see accounts.ts)
  const sends = p === '/api/auth/register' || p === '/api/auth/resend' || p === '/api/auth/forgot';
  if (sends && typeof body.email === 'string' && body.email.includes('@')
    && !(await mailAllowed(kv, body.email.trim(), req.headers.get('cf-connecting-ip') ?? 'local'))) return fail('mail_limit');
  if (p === '/api/auth/register') {
    if (!canMail(env)) return fail('no_mail');
    const r = await register(kv, mail, body.email, body.password);
    return 'error' in r ? fail(String(r.error)) : json({ ok: true, ...r });
  }
  if (p === '/api/auth/resend' || p === '/api/auth/forgot') {
    const r = await resendCode(kv, mail, body.email, p === '/api/auth/forgot' ? 'reset' : 'verify');
    return 'error' in r ? fail(r.error) : json(r);
  }
  if (p === '/api/auth/login' || p === '/api/auth/verify' || p === '/api/auth/reset') {
    const r = p === '/api/auth/login' ? await login(kv, body.email, body.password)
      : p === '/api/auth/verify' ? await verify(kv, body.email, body.code)
      : await resetPassword(kv, body.email, body.code, body.password);
    if ('error' in r) { const { error, ...extra } = r; return fail(String(error), extra); }
    return withCookie(json({ ok: true, user: r.user, fresh: 'fresh' in r }), r.token);
  }
  if (p === '/api/me/profile' || p === '/api/me/password' || p === '/api/me/delete') {
    const r = p === '/api/me/profile' ? await saveProfile(kv, req, body.nick, body.avatar)
      : p === '/api/me/password' ? await changePassword(kv, req, body.old, body.password)
      : await deleteAccount(kv, req, body.password);
    if ('error' in r) return r.error === 'signed_out' ? json({ ok: false, error: r.error }, 401) : fail(String(r.error));
    const { token, ...rest } = r as { token?: string };
    const res = json({ ok: true, ...rest });
    return p === '/api/me/delete' ? withCookie(res, null) : token ? withCookie(res, token) : res;
  }
  if (p === '/api/me/data') {
    const d = cleanData(body.data);
    if (!d) return json({ ok: false, error: 'bad_body' }, 400);
    const u = await saveData(kv, req, d);
    return u ? json({ ok: true, user: u }) : json({ ok: false, error: 'signed_out' }, 401);
  }
  return json({ ok: false, error: 'not_found' }, 404);
}

async function reports(req: Request, env: Env, url: URL, p: string) {
  const kv = env.REPORTS;
  if (!kv) return json({ ok: false, error: 'no_reports' }, 404);
  if (req.method === 'GET' && p === '/api/reports') {
    const bb = (url.searchParams.get('bbox') ?? '').split(',').map(Number);
    if (bb.length !== 4 || bb.some((v) => !Number.isFinite(v))) return json({ ok: false, error: 'bad_bbox' }, 400);
    const [w, s, e, n] = bb as [number, number, number, number];
    if (e < w || n < s) return json({ ok: false, error: 'bad_bbox' }, 400);
    const list = await listReports(kv, w, s, e, n);
    if (!list) return json({ ok: false, error: 'bbox_too_large' }, 400);
    return json({ ok: true, reports: list, now: Date.now() }, 200, 'private, max-age=20');
  }
  if (req.method !== 'POST') return json({ ok: false, error: 'method' }, 405);
  // Writes: same-origin only, and a tight per-IP limit.
  if (req.headers.get('origin') !== url.origin) return json({ ok: false, error: 'forbidden' }, 403);
  if (env.RL_REPORT) {
    const { success } = await env.RL_REPORT.limit({ key: req.headers.get('cf-connecting-ip') ?? 'local' });
    if (!success) return json({ ok: false, error: 'rate_limited' }, 429);
  }
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || JSON.stringify(body).length > 400) return json({ ok: false, error: 'bad_body' }, 400);
  const lon = Number(body.lon), lat = Number(body.lat);
  if (!(Math.abs(lon) <= 180 && Math.abs(lat) <= 90)) return json({ ok: false, error: 'bad_point' }, 400);
  if (p === '/api/report') {
    const kind = String(body.kind) as Kind;
    if (!KINDS.includes(kind)) return json({ ok: false, error: 'bad_kind' }, 400);
    const h = body.h == null ? null : Number(body.h);
    const r = await addReport(kv, kind, lon, lat, h != null && Number.isFinite(h) ? ((h % 360) + 360) % 360 : null);
    const points = await addPoints(kv, req, 1).catch(() => null); // signed-in drivers collect points
    return json({ ok: true, report: r, points });
  }
  if (p === '/api/report/vote') {
    const id = String(body.id ?? '');
    if (!/^[0-9a-f]{12}$/.test(id)) return json({ ok: false, error: 'bad_id' }, 400);
    const r = await vote(kv, id, lon, lat, body.up === true);
    return r ? json({ ok: true, report: r }) : json({ ok: false, error: 'not_found' }, 404);
  }
  return json({ ok: false, error: 'not_found' }, 404);
}

async function cameras(ctx: ExecutionContext, env: Env) {
  try {
    const d = await getCameras(ctx, env.CAMERAS_URL);
    return json({ ok: true, ...d }, 200, 'private, max-age=1800');
  } catch (e) {
    console.error('cameras', e instanceof Error ? e.message : String(e));
    return json({ ok: false, error: 'cameras_unavailable' }, 502);
  }
}

async function traffic(req: Request, env: Env, url: URL, parts: string[]) {
  if (!env.TOMTOM_KEY) return json({ ok: false, error: 'no_traffic' }, 404);
  const [z, x, yPng] = parts;
  const y = (yPng ?? '').replace(/\.png$/, '');
  if (![z, x, y].every((v) => /^\d{1,7}$/.test(v ?? '')) || Number(z) > 22) return json({ ok: false, error: 'bad_tile' }, 400);
  const r = await trafficTile(env.TOMTOM_KEY, Number(z), Number(x), Number(y), url.searchParams.get('dark') === '1', env.TOMTOM_BASE);
  const h = new Headers(r.headers);
  for (const [k, v] of Object.entries(BASE_HEADERS)) h.set(k, v);
  void req;
  return new Response(r.body, { status: r.status, headers: h });
}

async function incidentList(req: Request, env: Env, url: URL) {
  if (!env.TOMTOM_KEY) return json({ ok: true, incidents: [] });
  const b = (url.searchParams.get('bbox') ?? '').split(',').map(Number);
  if (b.length !== 4 || b.some((v) => !Number.isFinite(v))) return json({ ok: false, error: 'bad_bbox' }, 400);
  const [w, s, e, n] = b as [number, number, number, number];
  // TomTom caps the area; also keeps one request from asking for half a country.
  if (e <= w || n <= s || (e - w) * (n - s) > 0.8) return json({ ok: false, error: 'bbox_too_large' }, 400);
  if (await limited(env, req, 'i')) return json({ ok: false, error: 'rate_limited' }, 429);
  try {
    return json({ ok: true, incidents: await incidents(env.TOMTOM_KEY, [w, s, e, n], env.TOMTOM_BASE) }, 200, 'private, max-age=60');
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error('incidents', msg);
    return json({ ok: false, error: 'upstream', detail: msg.replace(/key=[^&\s]+/g, 'key=…') }, 502);
  }
}

function asset(path: string): Response | null {
  const a = Object.prototype.hasOwnProperty.call(ASSETS, path) ? ASSETS[path] : undefined;
  if (!a) return null;
  const body = a.b64 != null ? Uint8Array.from(atob(a.b64), (c) => c.charCodeAt(0)) : a.text!;
  return new Response(body, {
    headers: { ...BASE_HEADERS, 'content-type': a.type, 'cache-control': 'public, max-age=604800', 'cross-origin-resource-policy': 'same-origin' },
  });
}

export default {
  async fetch(req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(req.url);
    const lang = pickLang(req, url);
    try {
      const p = url.pathname;
      const isReportWrite = req.method === 'POST' && ['/api/report', '/api/report/vote', '/api/price', '/api/limits', '/api/trip', '/api/trip/update', '/api/auth/register', '/api/auth/verify', '/api/auth/resend', '/api/auth/forgot', '/api/auth/reset', '/api/auth/login', '/api/auth/logout', '/api/me/data', '/api/me/profile', '/api/me/password', '/api/me/delete'].includes(p);
      if (req.method !== 'GET' && req.method !== 'HEAD' && !isReportWrite) return json({ ok: false, error: 'method' }, 405);
      if (p === '/') return page(appPage(lang, url.origin));
      if (p === '/terms' || p === '/privacy') return page(legalPage(p === '/terms' ? 'terms' : 'privacy', lang));
      if (p === '/icon.svg') return new Response(iconSvg(), { headers: { ...BASE_HEADERS, 'content-type': 'image/svg+xml', 'cache-control': 'public, max-age=86400' } });
      if (p === '/manifest.webmanifest') return new Response(JSON.stringify(manifest(lang)), { headers: { ...BASE_HEADERS, 'content-type': 'application/manifest+json' } });
      if (p.startsWith('/vendor/') || p.startsWith('/fonts/')) return asset(p.slice(1)) ?? json({ ok: false, error: 'not_found' }, 404);
      // the Android app: the latest build, and its version for the app's update check
      if (p === '/app/HeyNav.apk') { const a = asset('app/HeyNav.apk'); if (!a) return json({ ok: false, error: 'not_found' }, 404); const h = new Headers(a.headers); h.set('content-disposition', 'attachment; filename="HeyNav.apk"'); h.set('cache-control', 'no-cache'); return new Response(a.body, { headers: h }); }
      if (p === '/api/app') return json({ ok: true, ...APP_VERSION, url: `${url.origin}/app/HeyNav.apk` });
      if (p === '/api/place/photo') return await photo(req, env, url);
      if (p === '/api/logo') return await logo(req, env, url, ctx);
      if (p.startsWith('/t/')) return validId(p.slice(3)) ? page(tripPage(lang, p.slice(3))) : json({ ok: false, error: 'not_found' }, 404);
      if (p.startsWith('/api/')) {
        // A custom header makes any cross-site call need a CORS preflight, which is never granted.
        if (req.headers.get('x-hn') !== '1') return json({ ok: false, error: 'forbidden' }, 403);
        if (p === '/api/search') return await search(req, env, url, lang, ctx);
        if (p === '/api/route') return await route(req, env, url, lang);
        // trafficLayer: TomTom's flow tiles come back empty for Israel, so the layer is off.
        if (p === '/api/config') return json({ ok: true, now: Date.now(), build: BUILD, traffic: !!env.TOMTOM_KEY, trafficLayer: false, reports: !!env.REPORTS });
        if (p === '/api/reports' || p === '/api/report' || p === '/api/report/vote') return await reports(req, env, url, p);
        if (p === '/api/cameras') return await cameras(ctx, env);
        if (p === '/api/fuel') return await fuel(req, env, url, lang);
        if (p === '/api/signals') {
          const tiles = [...new Set((url.searchParams.get('tiles') ?? '').split(';').filter(Boolean))];
          if (!tiles.length || tiles.length > 12 || !tiles.every(validTile)) return json({ ok: false, error: 'bad_tiles' }, 400);
          if (await limited(env, req, 'g')) return json({ ok: false, error: 'rate_limited' }, 429);
          const got = await signalsFor(env.REPORTS, tiles, UA, env.OVERPASS_BASE, (job) => ctx.waitUntil(job));
          return json({ ok: true, tiles: got }, 200, Object.values(got).every(Boolean) ? 'private, max-age=86400' : 'no-store');
        }
        if (p === '/api/prices' || p === '/api/price') return await prices(req, env, url, p);
        if (p === '/api/fuelco') return json({ ok: true, lists: await companyLists(env.REPORTS, UA, (x) => ctx.waitUntil(x)) }, 200, 'public, max-age=3600');
        if (p === '/api/place') return await place(req, env, url, lang, ctx);
        if (p === '/api/incidents') return await incidentList(req, env, url);
        if (p.startsWith('/api/traffic/')) return await traffic(req, env, url, p.slice(13).split('/'));
        if (p === '/api/limits' && req.method === 'POST') return await limits(req, env);
        if (p === '/api/near') return await near(req, env, url, lang);
        if (p === '/api/trip' || p === '/api/trip/update') return await trip(req, env, url, p);
        if (p === '/api/me' || p.startsWith('/api/auth/') || p.startsWith('/api/me/')) return await account(req, env, url, p, lang);
      }
      return json({ ok: false, error: 'not_found' }, 404);
    } catch (e) {
      console.error('heynav error', p0(url), e instanceof Error ? e.message : String(e));
      return json({ ok: false, error: 'server' }, 500);
    }
  },
  /** Once a day: the fuel companies' published price lists (4 pages, one request each). */
  async scheduled(_ev: ScheduledController, env: Env, ctx: ExecutionContext) {
    if (env.REPORTS) ctx.waitUntil(refreshLists(env.REPORTS, UA).then((l) => console.log('fuelco', l.map((x) => `${x.id}:${x.updated}`).join(' '))));
  },
};

const p0 = (u: URL) => u.pathname;
