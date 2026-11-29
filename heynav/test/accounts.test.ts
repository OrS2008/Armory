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

describe('accounts: username and password', () => {
  it('sign up, keep places, sign out, sign in on another device', async () => {
    const kv = memKV(), env = { REPORTS: kv };
    const a = client(env);
    const reg = await a.call('/api/auth/register', { name: 'אור_נהג', password: 'secret-pass-1' });
    expect(reg.d.ok).toBe(true);
    expect(reg.sc).toMatch(/HttpOnly/);
    expect(reg.sc).toMatch(/Secure/);
    const stored = [...kv.m.entries()].find(([k]) => k.startsWith('user:'))![1];
    expect(stored).not.toContain('secret-pass-1'); // only a hash
    expect((await a.call('/api/me')).d.user.name).toBe('אור_נהג');
    const home = { name: 'בית', lon: 34.79, lat: 32.07 };
    expect((await a.call('/api/me/data', { data: { home, favs: [{ name: 'עזריאלי', lon: 34.79, lat: 32.07, evil: 'x' }] } })).d.ok).toBe(true);
    await a.call('/api/auth/logout', {});
    expect((await a.call('/api/me')).d.user).toBeNull();
    const b = client(env);
    expect((await b.call('/api/auth/login', { name: 'אור_נהג', password: 'wrong-password' })).status).toBe(400);
    const ok = await b.call('/api/auth/login', { name: 'אור_נהג', password: 'secret-pass-1' });
    expect(ok.d.user.data.home).toMatchObject(home);
    expect(ok.d.user.data.favs[0]).not.toHaveProperty('evil');
  });
  it('rules: taken names, short passwords, bad names', async () => {
    const env = { REPORTS: memKV() };
    const a = client(env);
    expect((await a.call('/api/auth/register', { name: 'driver', password: 'longenough' })).d.ok).toBe(true);
    expect((await a.call('/api/auth/register', { name: 'DRIVER', password: 'longenough' })).d.error).toBe('taken');
    expect((await a.call('/api/auth/register', { name: 'new1', password: 'short' })).d.error).toBe('bad_password');
    expect((await a.call('/api/auth/register', { name: 'a b<script>', password: 'longenough' })).d.error).toBe('bad_name');
  });
  it('locks a name after repeated wrong passwords; other sites cannot sign in', async () => {
    const env = { REPORTS: memKV() };
    const a = client(env);
    await a.call('/api/auth/register', { name: 'driver2', password: 'longenough' });
    const b = client(env);
    for (let i = 0; i < 8; i++) await b.call('/api/auth/login', { name: 'driver2', password: 'nope-nope' });
    expect((await b.call('/api/auth/login', { name: 'driver2', password: 'longenough' })).d.error).toBe('locked');
    expect((await client(env).call('/api/auth/login', { name: 'driver2', password: 'longenough' }, 'https://evil.test')).status).toBe(403);
  });
  it('a signed-in driver gets a point for a report', async () => {
    const env = { REPORTS: memKV() };
    const a = client(env);
    await a.call('/api/auth/register', { name: 'reporter', password: 'longenough' });
    const r = await a.call('/api/report', { kind: 'police', lon: 34.8, lat: 32.07 });
    expect(r.d.points).toBe(1);
    expect((await client(env).call('/api/report', { kind: 'hazard', lon: 34.8, lat: 32.07 })).d.points).toBeNull();
  });
});
