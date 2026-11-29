/**
 * A tiny SMTP client for the Worker (TCP sockets, implicit TLS on port 465): enough to send one
 * plain message through Gmail with an app password. Used for the account codes (mail.ts).
 */
import { connect } from 'cloudflare:sockets';

export interface SmtpMsg { host: string; port: number; user: string; pass: string; fromName: string; to: string; subject: string; text: string; html: string }

const b64 = (s: string) => { const b = new TextEncoder().encode(s); let o = ''; for (const x of b) o += String.fromCharCode(x); return btoa(o); };
const wrap = (s: string) => s.replace(/.{1,76}/g, '$&\r\n');
const encWord = (s: string) => `=?UTF-8?B?${b64(s)}?=`;

/** The message as SMTP DATA (UTF-8, text and HTML, dot-stuffed). */
export function buildMessage(m: Pick<SmtpMsg, 'user' | 'fromName' | 'to' | 'subject' | 'text' | 'html'>, now = new Date()) {
  const boundary = 'hn' + crypto.getRandomValues(new Uint32Array(2)).join('');
  const domain = m.user.split('@')[1] ?? 'localhost';
  const lines = [
    `From: ${encWord(m.fromName)} <${m.user}>`, `To: <${m.to}>`, `Subject: ${encWord(m.subject)}`,
    `Date: ${now.toUTCString().replace('GMT', '+0000')}`, `Message-ID: <${crypto.randomUUID()}@${domain}>`,
    'MIME-Version: 1.0', `Content-Type: multipart/alternative; boundary="${boundary}"`, '',
    `--${boundary}`, 'Content-Type: text/plain; charset=UTF-8', 'Content-Transfer-Encoding: base64', '', wrap(b64(m.text)),
    `--${boundary}`, 'Content-Type: text/html; charset=UTF-8', 'Content-Transfer-Encoding: base64', '', wrap(b64(m.html)),
    `--${boundary}--`, '',
  ];
  return lines.join('\r\n').replace(/\r\n\./g, '\r\n..');
}

export async function smtpSend(m: SmtpMsg): Promise<void> {
  const sock = connect({ hostname: m.host, port: m.port }, { secureTransport: 'on', allowHalfOpen: false });
  const w = sock.writable.getWriter(), r = sock.readable.getReader();
  const dec = new TextDecoder();
  let buf = '';
  const reply = async (): Promise<[number, string]> => {
    for (;;) {
      const lines = buf.split('\r\n');
      for (let i = 0; i < lines.length - 1; i++) {
        if (/^\d{3} /.test(lines[i]!)) { const all = lines.slice(0, i + 1).join('\n'); buf = lines.slice(i + 1).join('\r\n'); return [Number(lines[i]!.slice(0, 3)), all]; }
      }
      const { value, done } = await r.read();
      if (done) throw new Error('smtp: closed');
      buf += dec.decode(value, { stream: true });
    }
  };
  const send = (s: string) => w.write(new TextEncoder().encode(s + '\r\n'));
  const expect = async (want: number, step: string) => { const [c, t] = await reply(); if (c !== want) throw new Error(`smtp ${step}: ${c} ${t.slice(0, 120)}`); };
  try {
    await expect(220, 'greeting');
    await send('EHLO heynav'); await expect(250, 'ehlo');
    await send('AUTH LOGIN'); await expect(334, 'auth');
    await send(b64(m.user)); await expect(334, 'user');
    await send(b64(m.pass)); await expect(235, 'password');
    await send(`MAIL FROM:<${m.user}>`); await expect(250, 'from');
    await send(`RCPT TO:<${m.to}>`); await expect(250, 'to');
    await send('DATA'); await expect(354, 'data');
    await w.write(new TextEncoder().encode(buildMessage(m) + '\r\n.\r\n')); await expect(250, 'sent');
    await send('QUIT');
  } finally {
    try { await sock.close(); } catch { /* already closed */ }
  }
}
