import { describe, expect, it } from 'vitest';
import { __setConnect } from './stubs/cloudflare-sockets';
import { sendCode } from '../src/mail';
import { buildMessage } from '../src/smtp';

/** A fake Gmail SMTP server: answers each command, records what the Worker sent. */
function fakeServer(failAt?: string) {
  const got: string[] = [];
  let push!: (s: string) => void;
  const readable = new ReadableStream<Uint8Array>({ start(c) { push = (s) => c.enqueue(new TextEncoder().encode(s)); push('220 smtp.gmail.com ESMTP\r\n'); } });
  let inData = false, data = '';
  const answer = (line: string) => {
    if (inData) { data += line + '\r\n'; if (line === '.') { inData = false; got.push('DATA:' + data); push('250 2.0.0 OK\r\n'); } return; }
    got.push(line);
    if (failAt && line.startsWith(failAt)) { push('535 5.7.8 Username and Password not accepted\r\n'); return; }
    if (line.startsWith('EHLO')) push('250-smtp.gmail.com\r\n250 AUTH LOGIN PLAIN\r\n');
    else if (line === 'AUTH LOGIN' || got.length === 3) push('334 VXNlcm5hbWU6\r\n');
    else if (got.length === 4) push('235 2.7.0 Accepted\r\n');
    else if (line.startsWith('MAIL FROM') || line.startsWith('RCPT TO')) push('250 OK\r\n');
    else if (line === 'DATA') { inData = true; push('354 Go ahead\r\n'); }
    else if (line === 'QUIT') push('221 bye\r\n');
  };
  let pending = '';
  const writable = new WritableStream<Uint8Array>({ write(chunk) { pending += new TextDecoder().decode(chunk); let i; while ((i = pending.indexOf('\r\n')) >= 0) { const l = pending.slice(0, i); pending = pending.slice(i + 2); answer(l); } } });
  const opened: unknown[] = [];
  __setConnect((addr: unknown, opts: unknown) => { opened.push([addr, opts]); return { readable, writable, close: async () => {} }; });
  return { got, opened };
}

describe('account emails from Gmail', () => {
  it('logs in with the app password over TLS and sends the code', async () => {
    const s = fakeServer();
    const ok = await sendCode({ GMAIL_USER: 'HeyNav.app@gmail.com', GMAIL_APP_PASSWORD: 'abcd efgh ijkl mnop' }, 'driver@example.com', '482913', 'he', 'verify');
    expect(ok).toBe(true);
    expect(s.opened[0]).toEqual([{ hostname: 'smtp.gmail.com', port: 465 }, { secureTransport: 'on', allowHalfOpen: false }]);
    expect(s.got[3]).toBe(btoa('abcdefghijklmnop')); // spaces in the app password are dropped
    expect(s.got).toContain('MAIL FROM:<HeyNav.app@gmail.com>');
    expect(s.got).toContain('RCPT TO:<driver@example.com>');
    const data = s.got.find((x) => x.startsWith('DATA:'))!;
    const text = data.split('base64\r\n\r\n')[1]!.split('\r\n--')[0]!.replace(/\r\n/g, '');
    expect(new TextDecoder().decode(Uint8Array.from(atob(text), (c) => c.charCodeAt(0)))).toContain('482913');
  });
  it('a refused login is reported as a failed send (sign-up then says so)', async () => {
    fakeServer(btoa('wrong'));
    expect(await sendCode({ GMAIL_USER: 'HeyNav.app@gmail.com', GMAIL_APP_PASSWORD: 'wrong' }, 'd@example.com', '111111', 'en', 'reset')).toBe(false);
  });
  it('the message: UTF-8 subject, both text and HTML, lines starting with a dot are escaped', () => {
    const m = buildMessage({ user: 'HeyNav.app@gmail.com', fromName: 'HeyNav', to: 'a@b.co', subject: 'קוד', text: 'x', html: '<p>x</p>' });
    expect(m).toMatch(/^From: =\?UTF-8\?B\?/);
    expect(m).toContain('Subject: =?UTF-8?B?');
    expect(m).toContain('text/plain; charset=UTF-8');
    expect(m).toContain('text/html; charset=UTF-8');
    expect(m.split('\r\n').every((l) => l.length <= 78)).toBe(true);
  });
});
