/**
 * Optional user accounts: username, email and password. A new account must be confirmed with
 * a 6-digit code sent by email; the same email gives a code to reset a forgotten password.
 * The app works fully without an account; an account keeps home, work and favourites across
 * devices and collects points for reports.
 *
 * Passwords are stored only as PBKDF2-SHA256 (100k iterations, per-user salt); codes only as
 * hashes, valid 15 minutes, 5 tries. Sessions are random tokens in an HttpOnly cookie. Repeated
 * wrong passwords lock the name for a while. No location history is kept with the account.
 */

export interface SavedPlace { name: string; detail?: string; lon: number; lat: number }
export interface UserData { home?: SavedPlace | null; work?: SavedPlace | null; favs?: SavedPlace[] }
interface UserRec { name: string; email: string; verified: boolean; salt: string; hash: string; created: number; points: number; data?: UserData }
export interface PublicUser { name: string; email: string; points: number; created: number; data: UserData }
interface CodeRec { h: string; exp: number; tries: number; sent: number }

export const SESSION_COOKIE = 'hn_s';
const SESSION_TTL = 90 * 864e2; // seconds: 90 days
const PENDING_TTL = 2 * 864e2;  // an unconfirmed sign-up is forgotten after 2 days
const CODE_TTL = 15 * 60, CODE_TRIES = 5, RESEND_AFTER = 60e3;
const LOCK_AFTER = 8, LOCK_TTL = 15 * 60;
const enc = new TextEncoder();

export const NAME_RE = /^[\p{L}\p{N}_.-]{3,20}$/u;
const EMAIL_RE = /^[^\s@<>"]{1,64}@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$/;
const nameKey = (name: string) => 'user:' + name.normalize('NFC').toLowerCase();
const emailKey = (email: string) => 'email:' + email.trim().toLowerCase();
const hex = (b: ArrayBuffer | Uint8Array) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const unhex = (s: string) => new Uint8Array((s.match(/../g) ?? []).map((h) => parseInt(h, 16)));

export function checkName(name: unknown): name is string { return typeof name === 'string' && NAME_RE.test(name.normalize('NFC')); }
export function checkEmail(email: unknown): email is string { return typeof email === 'string' && email.length <= 120 && EMAIL_RE.test(email.trim()); }
export function checkPassword(pw: unknown): pw is string { return typeof pw === 'string' && pw.length >= 8 && pw.length <= 128; }

async function hashPw(pw: string, salt: Uint8Array): Promise<string> {
  const key = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 100000 }, key, 256));
}
const sha = async (s: string) => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
function sameHex(a: string, b: string) { let d = a.length ^ b.length; for (let i = 0; i < Math.max(a.length, b.length); i++) d |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0); return d === 0; }
const pub = (u: UserRec): PublicUser => ({ name: u.name, email: u.email, points: u.points, created: u.created, data: u.data ?? {} });
/** "or***@gmail.com": enough to recognise, not to read. */
export const maskEmail = (e: string) => e.replace(/^(.{1,2})[^@]*(@.*)$/, '$1***$2');

async function newSession(kv: KVNamespace, k: string) {
  const token = hex(crypto.getRandomValues(new Uint8Array(32)));
  await kv.put('sess:' + token, k, { expirationTtl: SESSION_TTL });
  return token;
}
export function sessionCookie(token: string | null, secure = true) {
  return `${SESSION_COOKIE}=${token ?? ''}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${token ? SESSION_TTL : 0}${secure ? '; Secure' : ''}`;
}
export function tokenOf(req: Request): string | null {
  const m = (req.headers.get('cookie') ?? '').match(new RegExp(`(?:^|;\\s*)${SESSION_COOKIE}=([0-9a-f]{64})`));
  return m ? m[1]! : null;
}

/** A username or an email → the account's key. */
async function findKey(kv: KVNamespace, who: string): Promise<string | null> {
  if (who.includes('@')) return checkEmail(who) ? await kv.get(emailKey(who)) : null;
  return checkName(who) ? nameKey(who) : null;
}
const getRec = async (kv: KVNamespace, k: string | null) => (k ? ((await kv.get(k, 'json')) as UserRec | null) : null);
const putRec = (kv: KVNamespace, k: string, u: UserRec) => kv.put(k, JSON.stringify(u), u.verified ? undefined : { expirationTtl: PENDING_TTL });

/** A fresh code for this account (or null while the last one is under a minute old). */
async function newCode(kv: KVNamespace, k: string, kind: 'verify' | 'reset', now: number): Promise<string | null> {
  const ck = `code:${kind}:${k}`;
  const old = (await kv.get(ck, 'json')) as CodeRec | null;
  if (old && now - old.sent < RESEND_AFTER) return null;
  const n = crypto.getRandomValues(new Uint32Array(1))[0]! % 1000000;
  const code = String(n).padStart(6, '0');
  await kv.put(ck, JSON.stringify({ h: await sha(k + ':' + code), exp: now + CODE_TTL * 1000, tries: 0, sent: now } satisfies CodeRec), { expirationTtl: CODE_TTL });
  return code;
}
async function useCode(kv: KVNamespace, k: string, kind: 'verify' | 'reset', code: unknown, now: number): Promise<'ok' | 'wrong_code' | 'expired'> {
  const ck = `code:${kind}:${k}`;
  const c = (await kv.get(ck, 'json')) as CodeRec | null;
  if (!c || now > c.exp || c.tries >= CODE_TRIES) return 'expired';
  if (typeof code !== 'string' || !/^\d{6}$/.test(code.trim()) || !sameHex(await sha(k + ':' + code.trim()), c.h)) {
    c.tries++;
    await kv.put(ck, JSON.stringify(c), { expirationTtl: CODE_TTL });
    return 'wrong_code';
  }
  await kv.delete(ck);
  return 'ok';
}

export type Mailer = (to: string, code: string, kind: 'verify' | 'reset') => Promise<boolean>;

/** Sign-up: the account waits for the code sent to the email. */
export async function register(kv: KVNamespace, mail: Mailer, name: unknown, email: unknown, pw: unknown, now = Date.now()) {
  if (!checkName(name)) return { error: 'bad_name' as const };
  if (!checkEmail(email)) return { error: 'bad_email' as const };
  if (!checkPassword(pw)) return { error: 'bad_password' as const };
  const k = nameKey(name), em = email.trim().toLowerCase();
  if (await kv.get(k)) return { error: 'taken' as const };
  if (await kv.get(emailKey(em))) return { error: 'email_taken' as const };
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const u: UserRec = { name: name.normalize('NFC'), email: em, verified: false, salt: hex(salt), hash: await hashPw(pw, salt), created: now, points: 0, data: {} };
  const code = await newCode(kv, k, 'verify', now);
  if (!code || !(await mail(em, code, 'verify'))) return { error: 'mail_failed' as const };
  await putRec(kv, k, u);
  return { pending: true as const, name: u.name, email: maskEmail(em) };
}

/** The code from the email confirms the account and signs in. */
export async function verify(kv: KVNamespace, name: unknown, code: unknown, now = Date.now()) {
  if (typeof name !== 'string') return { error: 'expired' as const };
  const k = await findKey(kv, name);
  const u = await getRec(kv, k);
  if (!k || !u) return { error: 'expired' as const };
  if (u.verified) return { error: 'already' as const };
  const r = await useCode(kv, k, 'verify', code, now);
  if (r !== 'ok') return { error: r };
  if (await kv.get(emailKey(u.email))) return { error: 'email_taken' as const };
  u.verified = true;
  await putRec(kv, k, u);
  await kv.put(emailKey(u.email), k);
  return { user: pub(u), token: await newSession(kv, k) };
}

/** Another code (a minute apart) for confirming the account or resetting the password. */
export async function resendCode(kv: KVNamespace, mail: Mailer, who: unknown, kind: 'verify' | 'reset', now = Date.now()) {
  if (typeof who !== 'string' || who.length > 120) return { error: 'bad_name' as const };
  const k = await findKey(kv, who.trim());
  const u = await getRec(kv, k);
  // the answer is the same whether or not the account exists, so names and emails can't be probed
  const done = { ok: true as const, email: u ? maskEmail(u.email) : '' };
  if (!k || !u || (kind === 'verify' && u.verified) || (kind === 'reset' && !u.verified)) return done;
  const code = await newCode(kv, k, kind, now);
  if (!code) return { error: 'wait' as const };
  return (await mail(u.email, code, kind)) ? done : { error: 'mail_failed' as const };
}

/** A new password with the code from the email (signs in; other sessions stay until they expire). */
export async function resetPassword(kv: KVNamespace, who: unknown, code: unknown, pw: unknown, now = Date.now()) {
  if (!checkPassword(pw)) return { error: 'bad_password' as const };
  if (typeof who !== 'string') return { error: 'expired' as const };
  const k = await findKey(kv, who.trim());
  const u = await getRec(kv, k);
  if (!k || !u || !u.verified) return { error: 'expired' as const };
  const r = await useCode(kv, k, 'reset', code, now);
  if (r !== 'ok') return { error: r };
  const salt = crypto.getRandomValues(new Uint8Array(16));
  u.salt = hex(salt); u.hash = await hashPw(pw, salt);
  await putRec(kv, k, u);
  await kv.delete('lock:' + k);
  return { user: pub(u), token: await newSession(kv, k) };
}

export async function login(kv: KVNamespace, who: unknown, pw: unknown) {
  if (typeof who !== 'string' || typeof pw !== 'string' || who.length > 120 || pw.length > 128) return { error: 'wrong' as const };
  const k = await findKey(kv, who.trim());
  const lk = 'lock:' + (k ?? who.trim().toLowerCase());
  const fails = Number((await kv.get(lk)) ?? 0);
  if (fails >= LOCK_AFTER) return { error: 'locked' as const };
  const u = await getRec(kv, k);
  // hash even when the account is unknown, so timing doesn't tell which names exist
  const h = await hashPw(pw, u ? unhex(u.salt) : new Uint8Array(16));
  if (!u || !sameHex(h, u.hash)) { await kv.put(lk, String(fails + 1), { expirationTtl: LOCK_TTL }); return { error: 'wrong' as const }; }
  if (fails) await kv.delete(lk);
  if (!u.verified) return { error: 'unverified' as const, name: u.name, email: maskEmail(u.email) };
  return { user: pub(u), token: await newSession(kv, k!) };
}

async function recOf(kv: KVNamespace, req: Request): Promise<[string, UserRec] | null> {
  const t = tokenOf(req);
  if (!t) return null;
  const k = await kv.get('sess:' + t);
  if (!k) return null;
  const u = await getRec(kv, k);
  return u && u.verified ? [k, u] : null;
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
  await putRec(kv, r[0], r[1]);
  return pub(r[1]);
}
/** A point for a report (only for a signed-in driver; nothing about where is kept). */
export async function addPoints(kv: KVNamespace, req: Request, n: number) {
  const r = await recOf(kv, req);
  if (!r) return null;
  r[1].points += n;
  await putRec(kv, r[0], r[1]);
  return r[1].points;
}
