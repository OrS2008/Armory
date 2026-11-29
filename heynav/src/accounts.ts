/**
 * Optional user accounts: a username and a password, nothing else (no email, no phone).
 * The app works fully without one; an account keeps home, work and favourites across
 * devices and collects points for reports.
 *
 * Passwords are stored only as PBKDF2-SHA256 (100k iterations, per-user salt). Sessions
 * are random tokens in an HttpOnly cookie. Repeated wrong passwords lock the name for a while.
 * No location history is kept with the account.
 */

export interface SavedPlace { name: string; detail?: string; lon: number; lat: number }
export interface UserData { home?: SavedPlace | null; work?: SavedPlace | null; favs?: SavedPlace[] }
interface UserRec { name: string; salt: string; hash: string; created: number; points: number; data?: UserData }
export interface PublicUser { name: string; points: number; created: number; data: UserData }

export const SESSION_COOKIE = 'hn_s';
const SESSION_TTL = 90 * 864e2; // seconds: 90 days
const LOCK_AFTER = 8, LOCK_TTL = 15 * 60;
const enc = new TextEncoder();

export const NAME_RE = /^[\p{L}\p{N}_.-]{3,20}$/u;
const nameKey = (name: string) => 'user:' + name.normalize('NFC').toLowerCase();
const hex = (b: ArrayBuffer | Uint8Array) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const unhex = (s: string) => new Uint8Array((s.match(/../g) ?? []).map((h) => parseInt(h, 16)));

export function checkName(name: unknown): name is string { return typeof name === 'string' && NAME_RE.test(name.normalize('NFC')); }
export function checkPassword(pw: unknown): pw is string { return typeof pw === 'string' && pw.length >= 8 && pw.length <= 128; }

async function hashPw(pw: string, salt: Uint8Array): Promise<string> {
  const key = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 100000 }, key, 256));
}
function sameHex(a: string, b: string) { let d = a.length ^ b.length; for (let i = 0; i < Math.max(a.length, b.length); i++) d |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0); return d === 0; }
const pub = (u: UserRec): PublicUser => ({ name: u.name, points: u.points, created: u.created, data: u.data ?? {} });

async function newSession(kv: KVNamespace, name: string) {
  const token = hex(crypto.getRandomValues(new Uint8Array(32)));
  await kv.put('sess:' + token, nameKey(name), { expirationTtl: SESSION_TTL });
  return token;
}
export function sessionCookie(token: string | null, secure = true) {
  return `${SESSION_COOKIE}=${token ?? ''}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${token ? SESSION_TTL : 0}${secure ? '; Secure' : ''}`;
}
export function tokenOf(req: Request): string | null {
  const m = (req.headers.get('cookie') ?? '').match(new RegExp(`(?:^|;\\s*)${SESSION_COOKIE}=([0-9a-f]{64})`));
  return m ? m[1]! : null;
}

export async function register(kv: KVNamespace, name: unknown, pw: unknown, now = Date.now()) {
  if (!checkName(name)) return { error: 'bad_name' as const };
  if (!checkPassword(pw)) return { error: 'bad_password' as const };
  const k = nameKey(name);
  if (await kv.get(k)) return { error: 'taken' as const };
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const u: UserRec = { name: name.normalize('NFC'), salt: hex(salt), hash: await hashPw(pw, salt), created: now, points: 0, data: {} };
  await kv.put(k, JSON.stringify(u));
  return { user: pub(u), token: await newSession(kv, u.name) };
}

export async function login(kv: KVNamespace, name: unknown, pw: unknown) {
  if (typeof name !== 'string' || typeof pw !== 'string' || name.length > 40 || pw.length > 128) return { error: 'wrong' as const };
  const k = nameKey(name), lk = 'lock:' + k;
  const fails = Number((await kv.get(lk)) ?? 0);
  if (fails >= LOCK_AFTER) return { error: 'locked' as const };
  const u = (await kv.get(k, 'json')) as UserRec | null;
  // hash even when the name is unknown, so timing doesn't tell which names exist
  const h = await hashPw(pw, u ? unhex(u.salt) : new Uint8Array(16));
  if (!u || !sameHex(h, u.hash)) { await kv.put(lk, String(fails + 1), { expirationTtl: LOCK_TTL }); return { error: 'wrong' as const }; }
  if (fails) await kv.delete(lk);
  return { user: pub(u), token: await newSession(kv, u.name) };
}

async function recOf(kv: KVNamespace, req: Request): Promise<[string, UserRec] | null> {
  const t = tokenOf(req);
  if (!t) return null;
  const k = await kv.get('sess:' + t);
  if (!k) return null;
  const u = (await kv.get(k, 'json')) as UserRec | null;
  return u ? [k, u] : null;
}
export async function me(kv: KVNamespace, req: Request): Promise<PublicUser | null> { const r = await recOf(kv, req); return r ? pub(r[1]) : null; }
export async function logout(kv: KVNamespace, req: Request) { const t = tokenOf(req); if (t) await kv.delete('sess:' + t); }

const place = (p: unknown): SavedPlace | null => {
  if (!p || typeof p !== 'object') return null;
  const o = p as Record<string, unknown>, lon = Number(o.lon), lat = Number(o.lat);
  if (typeof o.name !== 'string' || !(Math.abs(lon) <= 180 && Math.abs(lat) <= 90)) return null;
  return { name: o.name.slice(0, 120), detail: typeof o.detail === 'string' ? o.detail.slice(0, 160) : '', lon, lat };
};
/** Home, work and favourites, cleaned (anything else in the body is dropped). */
export function cleanData(d: unknown): UserData | null {
  if (!d || typeof d !== 'object') return null;
  const o = d as Record<string, unknown>;
  return {
    home: o.home == null ? null : place(o.home), work: o.work == null ? null : place(o.work),
    favs: Array.isArray(o.favs) ? o.favs.slice(0, 50).map(place).filter((x): x is SavedPlace => !!x) : [],
  };
}
export async function saveData(kv: KVNamespace, req: Request, data: UserData) {
  const r = await recOf(kv, req);
  if (!r) return null;
  r[1].data = data;
  await kv.put(r[0], JSON.stringify(r[1]));
  return pub(r[1]);
}
/** A point for a report (only for a signed-in driver; nothing about where is kept). */
export async function addPoints(kv: KVNamespace, req: Request, n: number) {
  const r = await recOf(kv, req);
  if (!r) return null;
  r[1].points += n;
  await kv.put(r[0], JSON.stringify(r[1]));
  return r[1].points;
}
