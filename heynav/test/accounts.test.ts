import { describe, expect, it } from 'vitest';
import worker from '../src/index';

const ctx = { waitUntil() {}, passThroughOnException() {} } as unknown as ExecutionContext;
function memKV() {
  const m = new Map<string, string>();
  return {
    m,
    async get(k: string, t?: string) { const v = m.get(k); return v == null ? null : t === 'json' ? JSON.parse(v) : v; },
    async put(k: string, v: string) { m.set(k, v); },
    async delete(k: string) { m.delete(k); },
  } as unknown as KVNamespace & { m: Map<string, string> };
}
const O = 'https://x.test';
function client(env: object) {
  let cookie = '';
  const call = async (path: string, body?: unknown, origin = O) => {
    const h: Record<string, string> = { 'x-hn': '1' };
    if (cookie) h.cookie = cookie;
    if (body !== undefined) { h.origin = origin; h['content-type'] = 'application/json'; }
    const r = await worker.fetch(new Request(O + path, body === undefined ? { headers: h } : { method: 'POST', headers: h, body: JSON.stringify(body) }), env as never, ctx);
    const sc = r.headers.get('set-cookie');
    if (sc) cookie = /hn_s=([0-9a-f]*)/.exec(sc)![1] ? 'hn_s=' + /hn_s=([0-9a-f]*)/.exec(sc)![1] : '';
    return { status: r.status, sc, d: (await r.json()) as any };
  };
  return { call, get cookie() { return cookie; } };
}

const codeFor = async (kv: any, email: string) => JSON.parse(kv.m.get('devmail:' + email)).code as string;
async function signUp(a: ReturnType<typeof client>, kv: any, email: string, password = 'longenough') {
  const r = await a.call('/api/auth/register', { email, password });
  if (!r.d.ok) return r;
  return a.call('/api/auth/verify', { email, code: await codeFor(kv, email.toLowerCase()) });
}

describe('accounts: email and password, confirmed by a code; then a profile', () => {
  it('sign up waits for the emailed code; then places follow to another device', async () => {
    const kv = memKV(), env = { REPORTS: kv, MAIL_DEV: '1' };
    const a = client(env);
    const reg = await a.call('/api/auth/register', { email: 'Or@Example.com', password: 'secret-pass-1' });
    expect(reg.d).toMatchObject({ ok: true, pending: true, email: 'or***@example.com' });
    expect(reg.sc).toBeNull(); // not signed in yet
    expect((await a.call('/api/auth/login', { email: 'or@example.com', password: 'secret-pass-1' })).d.error).toBe('unverified');
    const good = await codeFor(kv, 'or@example.com');
    expect((await a.call('/api/auth/verify', { email: 'or@example.com', code: good === '000000' ? '111111' : '000000' })).d.error).toBe('wrong_code');
    const ok = await a.call('/api/auth/verify', { email: 'OR@example.com', code: good });
    expect(ok.d).toMatchObject({ ok: true, fresh: true });
    expect(ok.sc).toMatch(/HttpOnly/);
    expect(ok.sc).toMatch(/Secure/);
    const stored = [...kv.m.entries()].find(([k]) => k.startsWith('user:'))![1];
    expect(stored).not.toContain('secret-pass-1');
    const home = { name: 'בית', lon: 34.79, lat: 32.07 };
    expect((await a.call('/api/me/data', { data: { home, favs: [{ name: 'עזריאלי', lon: 34.79, lat: 32.07, evil: 'x' }] } })).d.ok).toBe(true);
    await a.call('/api/auth/logout', {});
    expect((await a.call('/api/me')).d.user).toBeNull();
    const b = client(env);
    expect((await b.call('/api/auth/login', { email: 'or@example.com', password: 'wrong-password' })).status).toBe(400);
    const back = await b.call('/api/auth/login', { email: 'or@example.com', password: 'secret-pass-1' });
    expect(back.d.fresh).toBe(false);
    expect(back.d.user.data.home).toMatchObject(home);
    expect(back.d.user.data.favs[0]).not.toHaveProperty('evil');
  });
  it('profile: nickname and avatar from the lists, password change, delete', async () => {
    const kv = memKV(), env = { REPORTS: kv, MAIL_DEV: '1' };
    const a = client(env);
    await signUp(a, kv, 'p@x.co', 'first-pass');
    expect((await a.call('/api/me/profile', { nick: 'x', avatar: null })).d.error).toBe('bad_nick');
    expect((await a.call('/api/me/profile', { nick: 'אור', avatar: { e: '<img>', c: '#14b8a6' } })).d.error).toBe('bad_avatar');
    const p = await a.call('/api/me/profile', { nick: '  אור  הנהג ', avatar: { e: '🦊', c: '#14b8a6' } });
    expect(p.d.user).toMatchObject({ nick: 'אור הנהג', avatar: { e: '🦊', c: '#14b8a6' } });
    expect((await a.call('/api/me')).d.user.nick).toBe('אור הנהג');
    expect((await a.call('/api/me/password', { old: 'nope-nope', password: 'second-pass' })).d.error).toBe('wrong');
    expect((await a.call('/api/me/password', { old: 'first-pass', password: 'second-pass' })).d.ok).toBe(true);
    expect((await client(env).call('/api/auth/login', { email: 'p@x.co', password: 'second-pass' })).d.ok).toBe(true);
    expect((await a.call('/api/me/delete', { password: 'first-pass' })).d.error).toBe('wrong');
    const del = await a.call('/api/me/delete', { password: 'second-pass' });
    expect(del.d.ok).toBe(true);
    expect(del.sc).toMatch(/Max-Age=0/);
    expect([...kv.m.keys()].some((k) => k.startsWith('user:'))).toBe(false);
    expect((await client(env).call('/api/auth/login', { email: 'p@x.co', password: 'second-pass' })).d.error).toBe('wrong');
    expect((await client(env).call('/api/me/profile', { nick: 'אור' })).status).toBe(401);
  });
  it('no email service: sign-up is closed, clearly', async () => {
    const r = await client({ REPORTS: memKV() }).call('/api/auth/register', { email: 'd@x.co', password: 'longenough' });
    expect(r.status).toBe(503);
    expect(r.d.error).toBe('no_mail');
  });
  it('rules: a confirmed email is taken, bad email, short password; an unconfirmed one can be redone', async () => {
    const kv = memKV(), env = { REPORTS: kv, MAIL_DEV: '1' };
    const a = client(env);
    expect((await signUp(a, kv, 'd@x.co')).d.ok).toBe(true);
    expect((await a.call('/api/auth/register', { email: 'D@X.co', password: 'longenough' })).d.error).toBe('email_taken');
    expect((await a.call('/api/auth/register', { email: 'not-an-email', password: 'longenough' })).d.error).toBe('bad_email');
    expect((await a.call('/api/auth/register', { email: 'n@x.co', password: 'short' })).d.error).toBe('bad_password');
    expect((await a.call('/api/auth/register', { email: 'u@x.co', password: 'someone-else' })).d.ok).toBe(true);
    kv.m.delete('code:verify:user:u@x.co'); // a minute later
    expect((await signUp(a, kv, 'u@x.co', 'the-real-owner')).d.ok).toBe(true);
    expect((await client(env).call('/api/auth/login', { email: 'u@x.co', password: 'the-real-owner' })).d.ok).toBe(true);
  });
  it('codes: five tries, then a new one; a new code at most once a minute', async () => {
    const kv = memKV(), env = { REPORTS: kv, MAIL_DEV: '1' };
    const a = client(env);
    await a.call('/api/auth/register', { email: 's@x.co', password: 'longenough' });
    expect((await a.call('/api/auth/resend', { email: 's@x.co' })).d.error).toBe('wait');
    const good = await codeFor(kv, 's@x.co'), bad = good === '123456' ? '654321' : '123456';
    for (let i = 0; i < 5; i++) await a.call('/api/auth/verify', { email: 's@x.co', code: bad });
    expect((await a.call('/api/auth/verify', { email: 's@x.co', code: good })).d.error).toBe('expired');
  });
  it('forgot password: a code by email, a new password, the old one stops working', async () => {
    const kv = memKV(), env = { REPORTS: kv, MAIL_DEV: '1' };
    await signUp(client(env), kv, 'f@x.co', 'old-password');
    const b = client(env);
    expect((await b.call('/api/auth/forgot', { email: 'nobody@x.co' })).d).toEqual({ ok: true, email: '' }); // no probing
    expect((await b.call('/api/auth/forgot', { email: 'f@x.co' })).d.email).toBe('f***@x.co');
    expect((await b.call('/api/auth/reset', { email: 'f@x.co', code: await codeFor(kv, 'f@x.co'), password: 'new-password' })).d.ok).toBe(true);
    expect((await client(env).call('/api/auth/login', { email: 'f@x.co', password: 'old-password' })).d.error).toBe('wrong');
    expect((await client(env).call('/api/auth/login', { email: 'f@x.co', password: 'new-password' })).d.ok).toBe(true);
  });
  it('locks an email after repeated wrong passwords; other sites cannot sign in', async () => {
    const kv = memKV(), env = { REPORTS: kv, MAIL_DEV: '1' };
    await signUp(client(env), kv, 'd2@x.co');
    const b = client(env);
    for (let i = 0; i < 8; i++) await b.call('/api/auth/login', { email: 'd2@x.co', password: 'nope-nope' });
    expect((await b.call('/api/auth/login', { email: 'd2@x.co', password: 'longenough' })).d.error).toBe('locked');
    expect((await client(env).call('/api/auth/login', { email: 'd2@x.co', password: 'longenough' }, 'https://evil.test')).status).toBe(403);
  });
  it('a signed-in driver gets a point for a report', async () => {
    const kv = memKV(), env = { REPORTS: kv, MAIL_DEV: '1' };
    const a = client(env);
    await signUp(a, kv, 'r@x.co');
    expect((await a.call('/api/report', { kind: 'police', lon: 34.8, lat: 32.07 })).d.points).toBe(1);
    expect((await client(env).call('/api/report', { kind: 'hazard', lon: 34.8, lat: 32.07 })).d.points).toBeNull();
  });
  it('sends through Resend with the key kept on the server', async () => {
    const { sendCode } = await import('../src/mail');
    const calls: { url: string; init: RequestInit }[] = [];
    const orig = globalThis.fetch;
    globalThis.fetch = (async (url: string, init: RequestInit) => { calls.push({ url, init }); return new Response('{}'); }) as never;
    try {
      expect(await sendCode({ RESEND_KEY: 'k', MAIL_FROM: 'HeyNav <no-reply@ex.com>' }, 'a@b.co', '123456', 'he', 'verify')).toBe(true);
    } finally { globalThis.fetch = orig; }
    expect(calls[0]!.url).toBe('https://api.resend.com/emails');
    const body = JSON.parse(String(calls[0]!.init.body));
    expect(body).toMatchObject({ from: 'HeyNav <no-reply@ex.com>', to: ['a@b.co'] });
    expect(body.text).toContain('123456');
  });
  it('security: a password change or reset signs out every other device', async () => {
    const kv = memKV(), env = { REPORTS: kv, MAIL_DEV: '1' };
    const a = client(env);
    await signUp(a, kv, 'sec@x.co', 'first-pass');
    const b = client(env);
    await b.call('/api/auth/login', { email: 'sec@x.co', password: 'first-pass' });
    expect((await b.call('/api/me')).d.user).not.toBeNull();
    expect((await a.call('/api/me/password', { old: 'first-pass', password: 'second-pass' })).d.ok).toBe(true);
    expect((await a.call('/api/me')).d.user).not.toBeNull(); // this device stays in
    expect((await b.call('/api/me')).d.user).toBeNull();     // the other one is out
    kv.m.delete([...kv.m.keys()].find((k) => k.startsWith('code:'))!);
    await client(env).call('/api/auth/forgot', { email: 'sec@x.co' });
    await client(env).call('/api/auth/reset', { email: 'sec@x.co', code: await codeFor(kv, 'sec@x.co'), password: 'third-pass' });
    expect((await a.call('/api/me')).d.user).toBeNull();
  });
  it('security: the session store never holds a usable cookie', async () => {
    const kv = memKV(), env = { REPORTS: kv, MAIL_DEV: '1' };
    const a = client(env);
    await signUp(a, kv, 'tok@x.co');
    const token = a.cookie.split('=')[1]!;
    expect(token).toMatch(/^[0-9a-f]{64}$/);
    expect([...kv.m.keys()].some((k) => k.includes(token))).toBe(false);
    expect([...kv.m.values()].some((v) => v.includes(token))).toBe(false);
  });
  it('security: easy passwords are refused', async () => {
    const kv = memKV(), env = { REPORTS: kv, MAIL_DEV: '1' };
    const a = client(env);
    for (const pw of ['12345678', 'password', 'aaaaaaaa', 'weak.user@x.co', 'weak.user'])
      expect((await a.call('/api/auth/register', { email: 'weak.user@x.co', password: pw })).d.error).toBe('weak_password');
  });
  it('security: email sending is capped (per address, per network, per day)', async () => {
    const kv = memKV(), env = { REPORTS: kv, MAIL_DEV: '1' };
    const a = client(env);
    for (let i = 0; i < 5; i++) {
      expect((await a.call('/api/auth/register', { email: 'victim@x.co', password: 'longenough' })).d.ok).toBe(true);
      kv.m.delete('code:verify:user:victim@x.co'); // as if a minute passed
    }
    const sixth = await a.call('/api/auth/register', { email: 'victim@x.co', password: 'longenough' });
    expect(sixth.status).toBe(429);
    expect(sixth.d.error).toBe('mail_limit');
    for (let i = 0; i < 5; i++) await a.call('/api/auth/forgot', { email: `n${i}@x.co` });
    expect((await a.call('/api/auth/forgot', { email: 'n9@x.co' })).d.error).toBe('mail_limit'); // 10 an hour from one network
  });
  it('security: oversized requests are refused before reading them', async () => {
    const env = { REPORTS: memKV(), MAIL_DEV: '1' };
    const r = await worker.fetch(new Request(O + '/api/auth/login', { method: 'POST', headers: { 'x-hn': '1', origin: O, 'content-type': 'application/json', 'content-length': '999999' }, body: '{}' }), env as never, ctx);
    expect(r.status).toBe(413);
  });
});
