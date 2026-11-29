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
async function signUp(a: ReturnType<typeof client>, kv: any, name: string, email: string, password = 'longenough') {
  const r = await a.call('/api/auth/register', { name, email, password });
  if (!r.d.ok) return r;
  return a.call('/api/auth/verify', { name, code: await codeFor(kv, email.toLowerCase()) });
}

describe('accounts: username, email and password, confirmed by a code', () => {
  it('sign up waits for the emailed code; then places follow to another device', async () => {
    const kv = memKV(), env = { REPORTS: kv, MAIL_DEV: '1' };
    const a = client(env);
    const reg = await a.call('/api/auth/register', { name: 'אור_נהג', email: 'Or@Example.com', password: 'secret-pass-1' });
    expect(reg.d).toMatchObject({ ok: true, pending: true, email: 'or***@example.com' });
    expect(reg.sc).toBeNull(); // not signed in yet
    expect((await a.call('/api/auth/login', { name: 'אור_נהג', password: 'secret-pass-1' })).d.error).toBe('unverified');
    expect((await a.call('/api/auth/verify', { name: 'אור_נהג', code: '000000' === (await codeFor(kv, 'or@example.com')) ? '111111' : '000000' })).d.error).toBe('wrong_code');
    const ok = await a.call('/api/auth/verify', { name: 'אור_נהג', code: await codeFor(kv, 'or@example.com') });
    expect(ok.d.ok).toBe(true);
    expect(ok.sc).toMatch(/HttpOnly/);
    expect(ok.sc).toMatch(/Secure/);
    const stored = [...kv.m.entries()].find(([k]) => k.startsWith('user:'))![1];
    expect(stored).not.toContain('secret-pass-1');
    const home = { name: 'בית', lon: 34.79, lat: 32.07 };
    expect((await a.call('/api/me/data', { data: { home, favs: [{ name: 'עזריאלי', lon: 34.79, lat: 32.07, evil: 'x' }] } })).d.ok).toBe(true);
    await a.call('/api/auth/logout', {});
    expect((await a.call('/api/me')).d.user).toBeNull();
    const b = client(env);
    expect((await b.call('/api/auth/login', { name: 'or@example.com', password: 'wrong-password' })).status).toBe(400);
    const back = await b.call('/api/auth/login', { name: 'OR@example.com', password: 'secret-pass-1' }); // by email too
    expect(back.d.user.data.home).toMatchObject(home);
    expect(back.d.user.data.favs[0]).not.toHaveProperty('evil');
  });
  it('no email service: sign-up is closed, clearly', async () => {
    const r = await client({ REPORTS: memKV() }).call('/api/auth/register', { name: 'driver', email: 'd@x.co', password: 'longenough' });
    expect(r.status).toBe(503);
    expect(r.d.error).toBe('no_mail');
  });
  it('rules: taken names and emails, bad email, short password, bad names', async () => {
    const kv = memKV(), env = { REPORTS: kv, MAIL_DEV: '1' };
    const a = client(env);
    expect((await signUp(a, kv, 'driver', 'd@x.co')).d.ok).toBe(true);
    expect((await a.call('/api/auth/register', { name: 'DRIVER', email: 'e@x.co', password: 'longenough' })).d.error).toBe('taken');
    expect((await a.call('/api/auth/register', { name: 'other', email: 'D@X.co', password: 'longenough' })).d.error).toBe('email_taken');
    expect((await a.call('/api/auth/register', { name: 'new1', email: 'not-an-email', password: 'longenough' })).d.error).toBe('bad_email');
    expect((await a.call('/api/auth/register', { name: 'new1', email: 'n@x.co', password: 'short' })).d.error).toBe('bad_password');
    expect((await a.call('/api/auth/register', { name: 'a b<script>', email: 'n@x.co', password: 'longenough' })).d.error).toBe('bad_name');
  });
  it('codes: five tries, then a new one; a new code at most once a minute', async () => {
    const kv = memKV(), env = { REPORTS: kv, MAIL_DEV: '1' };
    const a = client(env);
    await a.call('/api/auth/register', { name: 'slow', email: 's@x.co', password: 'longenough' });
    expect((await a.call('/api/auth/resend', { name: 'slow' })).d.error).toBe('wait');
    const good = await codeFor(kv, 's@x.co'), bad = good === '123456' ? '654321' : '123456';
    for (let i = 0; i < 5; i++) await a.call('/api/auth/verify', { name: 'slow', code: bad });
    expect((await a.call('/api/auth/verify', { name: 'slow', code: good })).d.error).toBe('expired');
  });
  it('forgot password: a code by email, a new password, the old one stops working', async () => {
    const kv = memKV(), env = { REPORTS: kv, MAIL_DEV: '1' };
    const a = client(env);
    await signUp(a, kv, 'forgetful', 'f@x.co', 'old-password');
    const b = client(env);
    expect((await b.call('/api/auth/forgot', { name: 'nobody@x.co' })).d).toEqual({ ok: true, email: '' }); // no probing
    const f = await b.call('/api/auth/forgot', { name: 'f@x.co' });
    expect(f.d.email).toBe('f***@x.co');
    expect((await b.call('/api/auth/reset', { name: 'f@x.co', code: await codeFor(kv, 'f@x.co'), password: 'new-password' })).d.ok).toBe(true);
    expect((await client(env).call('/api/auth/login', { name: 'forgetful', password: 'old-password' })).d.error).toBe('wrong');
    expect((await client(env).call('/api/auth/login', { name: 'forgetful', password: 'new-password' })).d.ok).toBe(true);
  });
  it('locks a name after repeated wrong passwords; other sites cannot sign in', async () => {
    const kv = memKV(), env = { REPORTS: kv, MAIL_DEV: '1' };
    await signUp(client(env), kv, 'driver2', 'd2@x.co');
    const b = client(env);
    for (let i = 0; i < 8; i++) await b.call('/api/auth/login', { name: 'driver2', password: 'nope-nope' });
    expect((await b.call('/api/auth/login', { name: 'driver2', password: 'longenough' })).d.error).toBe('locked');
    expect((await client(env).call('/api/auth/login', { name: 'driver2', password: 'longenough' }, 'https://evil.test')).status).toBe(403);
  });
  it('a signed-in driver gets a point for a report', async () => {
    const kv = memKV(), env = { REPORTS: kv, MAIL_DEV: '1' };
    const a = client(env);
    await signUp(a, kv, 'reporter', 'r@x.co');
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
});
