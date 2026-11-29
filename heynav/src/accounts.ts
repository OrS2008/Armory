/**
 * Optional user accounts: sign-up is an email and a password, confirmed with a 6-digit code
 * sent by email (the same email gives a code to reset a forgotten password). After signing in,
 * the profile adds a nickname and an avatar (an emoji on a colour: nothing is uploaded).
 * The app works fully without an account; an account keeps home, work and favourites across
 * devices and collects points for reports.
 *
 * Passwords are stored only as PBKDF2-SHA256 (100k iterations, per-user salt); codes only as
 * hashes, valid 15 minutes, 5 tries. Sessions are random tokens in an HttpOnly cookie. Repeated
 * wrong passwords lock the name for a while. No location history is kept with the account.
 */

export interface SavedPlace { name: string; detail?: string; lon: number; lat: number }
export interface UserData { home?: SavedPlace | null; work?: SavedPlace | null; favs?: SavedPlace[] }
export interface Avatar { e: string; c: string }
interface UserRec { email: string; sv?: number; nick?: string; avatar?: Avatar; verified: boolean; salt: string; hash: string; created: number; points: number; data?: UserData }
export interface PublicUser { email: string; nick: string; avatar: Avatar | null; points: number; created: number; data: UserData }
interface CodeRec { h: string; exp: number; tries: number; sent: number }

export const SESSION_COOKIE = 'hn_s';
const SESSION_TTL = 90 * 864e2; // seconds: 90 days
const PENDING_TTL = 2 * 864e2;  // an unconfirmed sign-up is forgotten after 2 days
const CODE_TTL = 15 * 60, CODE_TRIES = 5, RESEND_AFTER = 60e3;
const LOCK_AFTER = 8, LOCK_TTL = 15 * 60;
const enc = new TextEncoder();

export const NICK_RE = /^[\p{L}\p{N}_. -]{2,20}$/u;
export const AVATAR_EMOJI = ['🚗', '🚙', '🏎️', '🏍️', '🚕', '🚐', '🚚', '🚲', '🦊', '🐱', '🐶', '🦁', '🐼', '🐸', '🦉', '🐬', '⭐', '🔥', '🌊', '🌵', '🍀', '⚡', '🎧', '😎'];
export const AVATAR_COLORS = ['#14b8a6', '#3b82f6', '#8b5cf6', '#ec4899', '#f97316', '#eab308', '#22c55e', '#64748b'];
const EMAIL_RE = /^[^\s@<>"]{1,64}@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$/;
const userKey = (email: string) => 'user:' + email.trim().toLowerCase();
const hex = (b: ArrayBuffer | Uint8Array) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const unhex = (s: string) => new Uint8Array((s.match(/../g) ?? []).map((h) => parseInt(h, 16)));

export function checkNick(n: unknown): n is string { return typeof n === 'string' && NICK_RE.test(n.normalize('NFC').trim()) && n.trim().length >= 2; }
export function checkAvatar(a: unknown): a is Avatar { const o = a as Avatar | null; return !!o && AVATAR_EMOJI.includes(o.e) && AVATAR_COLORS.includes(o.c); }
export function checkEmail(email: unknown): email is string { return typeof email === 'string' && email.length <= 120 && EMAIL_RE.test(email.trim()); }
const COMMON = new Set(['12345678', '123456789', '1234567890', '87654321', '11111111', '00000000', 'password', 'password1', 'qwertyui', 'qwerty123', 'abcd1234', '1q2w3e4r', 'iloveyou', 'heynav123', 'asdfghjk', 'zxcvbnm1', '12341234', '11223344', 'aa123456', 'q1w2e3r4']);
export function checkPassword(pw: unknown): pw is string { return typeof pw === 'string' && pw.length >= 8 && pw.length <= 128; }
/** Too easy to guess: a well-known password, one repeated character, or the email itself. */
export function weakPassword(pw: string, email = ''): boolean {
  const p = pw.toLowerCase();
  return COMMON.has(p) || /^(.)\1+$/.test(pw) || (!!email && (p === email.toLowerCase() || p === email.toLowerCase().split('@')[0]));
}

async function hashPw(pw: string, salt: Uint8Array): Promise<string> {
  const key = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 100000 }, key, 256));
}
const sha = async (s: string) => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
function sameHex(a: string, b: string) { let d = a.length ^ b.length; for (let i = 0; i < Math.max(a.length, b.length); i++) d |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0); return d === 0; }
const pub = (u: UserRec): PublicUser => ({ email: u.email, nick: u.nick ?? '', avatar: u.avatar ?? null, points: u.points, created: u.created, data: u.data ?? {} });
/** "or***@gmail.com": enough to recognise, not to read. */
export const maskEmail = (e: string) => e.replace(/^(.{1,2})[^@]*(@.*)$/, '$1***$2');

/** Sessions are stored under a hash of the token (a leaked store gives no usable cookies), with the
 * account's session version: changing or resetting the password bumps it and signs out every device. */
async function newSession(kv: KVNamespace, k: string, u: UserRec) {
  const token = hex(crypto.getRandomValues(new Uint8Array(32)));
  await kv.put('sess:' + (await sha(token)), JSON.stringify({ k, v: u.sv ?? 0 }), { expirationTtl: SESSION_TTL });
  return token;
}
export function sessionCookie(token: string | null, secure = true) {
  return `${SESSION_COOKIE}=${token ?? ''}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${token ? SESSION_TTL : 0}${secure ? '; Secure' : ''}`;
}
export function tokenOf(req: Request): string | null {
  const m = (req.headers.get('cookie') ?? '').match(new RegExp(`(?:^|;\\s*)${SESSION_COOKIE}=([0-9a-f]{64})`));
  return m ? m[1]! : null;
}

/** The email → the account's key (null if it isn't an email). */
async function findKey(_kv: KVNamespace, who: string): Promise<string | null> {
  return checkEmail(who) ? userKey(who) : null;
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

/** Limits on sending email, so the sign-up can't be used to flood an inbox or burn the daily Gmail
 * allowance: per address (5 a day), per network address (10 an hour), and in all (400 a day). */
export const MAIL_LIMITS = { perEmailDay: 5, perIpHour: 10, perDay: 400 };
export async function mailAllowed(kv: KVNamespace, email: string, ip: string, now = Date.now()): Promise<boolean> {
  const day = new Date(now).toISOString().slice(0, 10), hour = Math.floor(now / 3600e3);
  const keys: [string, number, number][] = [
    [`mail:e:${await sha(email.toLowerCase())}:${day}`, MAIL_LIMITS.perEmailDay, 864e2],
    [`mail:ip:${await sha(ip)}:${hour}`, MAIL_LIMITS.perIpHour, 3600],
    [`mail:all:${day}`, MAIL_LIMITS.perDay, 864e2],
  ];
  const counts = await Promise.all(keys.map(([k]) => kv.get(k).then((v) => Number(v ?? 0))));
  if (keys.some(([, max], i) => counts[i]! >= max)) return false;
  await Promise.all(keys.map(([k, , ttl], i) => kv.put(k, String(counts[i]! + 1), { expirationTtl: ttl })));
  return true;
}

/** Sign-up: the account waits for the code sent to the email. An unconfirmed sign-up can be redone. */
export async function register(kv: KVNamespace, mail: Mailer, email: unknown, pw: unknown, now = Date.now()) {
  if (!checkEmail(email)) return { error: 'bad_email' as const };
  if (!checkPassword(pw)) return { error: 'bad_password' as const };
  if (weakPassword(pw, email.trim())) return { error: 'weak_password' as const };
  const em = email.trim().toLowerCase(), k = userKey(em);
  const old = await getRec(kv, k);
  if (old?.verified) return { error: 'email_taken' as const };
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const u: UserRec = { email: em, verified: false, salt: hex(salt), hash: await hashPw(pw, salt), created: now, points: 0, data: {} };
  const code = await newCode(kv, k, 'verify', now);
  if (!code) return { error: 'wait' as const };
  if (!(await mail(em, code, 'verify'))) return { error: 'mail_failed' as const };
  await putRec(kv, k, u);
  return { pending: true as const, email: maskEmail(em) };
}

/** The code from the email confirms the account and signs in. */
export async function verify(kv: KVNamespace, email: unknown, code: unknown, now = Date.now()) {
  if (typeof email !== 'string') return { error: 'expired' as const };
  const k = await findKey(kv, email.trim());
  const u = await getRec(kv, k);
  if (!k || !u) return { error: 'expired' as const };
  if (u.verified) return { error: 'already' as const };
  const r = await useCode(kv, k, 'verify', code, now);
  if (r !== 'ok') return { error: r };
  u.verified = true;
  await putRec(kv, k, u);
  return { user: pub(u), token: await newSession(kv, k, u), fresh: true };
}

/** Another code (a minute apart) for confirming the account or resetting the password. */
export async function resendCode(kv: KVNamespace, mail: Mailer, who: unknown, kind: 'verify' | 'reset', now = Date.now()) {
  if (typeof who !== 'string' || who.length > 120) return { error: 'bad_email' as const };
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
  if (weakPassword(pw, typeof who === 'string' ? who : '')) return { error: 'weak_password' as const };
  if (typeof who !== 'string') return { error: 'expired' as const };
  const k = await findKey(kv, who.trim());
  const u = await getRec(kv, k);
  if (!k || !u || !u.verified) return { error: 'expired' as const };
  const r = await useCode(kv, k, 'reset', code, now);
  if (r !== 'ok') return { error: r };
  const salt = crypto.getRandomValues(new Uint8Array(16));
  u.salt = hex(salt); u.hash = await hashPw(pw, salt); u.sv = (u.sv ?? 0) + 1;
  await putRec(kv, k, u);
  await kv.delete('lock:' + k);
  return { user: pub(u), token: await newSession(kv, k, u) };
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
  if (!u.verified) return { error: 'unverified' as const, email: maskEmail(u.email) };
  return { user: pub(u), token: await newSession(kv, k!, u) };
}

async function recOf(kv: KVNamespace, req: Request): Promise<[string, UserRec] | null> {
  const t = tokenOf(req);
  if (!t) return null;
  const sk = 'sess:' + (await sha(t));
  const se = (await kv.get(sk, 'json')) as { k: string; v: number } | null;
  if (!se || typeof se.k !== 'string') return null;
  const u = await getRec(kv, se.k);
  if (!u || !u.verified || (u.sv ?? 0) !== se.v) return null;
  return [se.k, u];
}
export async function me(kv: KVNamespace, req: Request): Promise<PublicUser | null> { const r = await recOf(kv, req); return r ? pub(r[1]) : null; }
export async function logout(kv: KVNamespace, req: Request) { const t = tokenOf(req); if (t) await kv.delete('sess:' + (await sha(t))); }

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
/** Nickname and avatar. */
export async function saveProfile(kv: KVNamespace, req: Request, nick: unknown, avatar: unknown) {
  const r = await recOf(kv, req);
  if (!r) return { error: 'signed_out' as const };
  if (!checkNick(nick)) return { error: 'bad_nick' as const };
  if (avatar != null && !checkAvatar(avatar)) return { error: 'bad_avatar' as const };
  r[1].nick = nick.normalize('NFC').trim().replace(/\s+/g, ' ');
  r[1].avatar = avatar ? { e: (avatar as Avatar).e, c: (avatar as Avatar).c } : undefined;
  await putRec(kv, r[0], r[1]);
  return { user: pub(r[1]) };
}
/** A new password, with the current one. */
export async function changePassword(kv: KVNamespace, req: Request, old: unknown, pw: unknown) {
  const r = await recOf(kv, req);
  if (!r) return { error: 'signed_out' as const };
  if (!checkPassword(pw)) return { error: 'bad_password' as const };
  if (weakPassword(pw, r[1].email)) return { error: 'weak_password' as const };
  if (typeof old !== 'string' || !sameHex(await hashPw(old, unhex(r[1].salt)), r[1].hash)) return { error: 'wrong' as const };
  const salt = crypto.getRandomValues(new Uint8Array(16));
  r[1].salt = hex(salt); r[1].hash = await hashPw(pw, salt); r[1].sv = (r[1].sv ?? 0) + 1;
  await putRec(kv, r[0], r[1]);
  await logout(kv, req);
  return { ok: true as const, token: await newSession(kv, r[0], r[1]) };
}
/** Deletes the account and everything kept with it (asks for the password). */
export async function deleteAccount(kv: KVNamespace, req: Request, pw: unknown) {
  const r = await recOf(kv, req);
  if (!r) return { error: 'signed_out' as const };
  if (typeof pw !== 'string' || !sameHex(await hashPw(pw, unhex(r[1].salt)), r[1].hash)) return { error: 'wrong' as const };
  await kv.delete(r[0]);
  await Promise.all([kv.delete('code:verify:' + r[0]), kv.delete('code:reset:' + r[0]), kv.delete('lock:' + r[0])]);
  await logout(kv, req);
  return { ok: true as const };
}

/** A point for a report (only for a signed-in driver; nothing about where is kept). */
export async function addPoints(kv: KVNamespace, req: Request, n: number) {
  const r = await recOf(kv, req);
  if (!r) return null;
  r[1].points += n;
  await putRec(kv, r[0], r[1]);
  return r[1].points;
}
