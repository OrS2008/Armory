/**
 * Account emails: a 6-digit code to confirm a new account or to reset a password.
 *
 * Sent from a Gmail address (GMAIL_USER, with the secret GMAIL_APP_PASSWORD: a Google app
 * password, never the account's own password), or through Resend (RESEND_KEY + MAIL_FROM on a
 * verified domain) once there is one. Without either no email can be sent, and sign-up says so. MAIL_DEV=1 (local dev and tests
 * only, never in production) keeps the last code in KV instead of sending it.
 */
import type { Lang } from './i18n';
import { smtpSend } from './smtp';

export interface MailEnv { GMAIL_USER?: string; GMAIL_APP_PASSWORD?: string; SMTP_HOST?: string; SMTP_PORT?: string; RESEND_KEY?: string; MAIL_FROM?: string; MAIL_DEV?: string; RESEND_BASE?: string; REPORTS?: KVNamespace }
export type MailKind = 'verify' | 'reset';

const gmail = (env: MailEnv) => !!(env.GMAIL_USER && env.GMAIL_APP_PASSWORD);
export const canMail = (env: MailEnv) => gmail(env) || !!(env.RESEND_KEY && env.MAIL_FROM) || env.MAIL_DEV === '1';

const TEXT: Record<Lang, Record<MailKind, { subject: string; line: string }>> = {
  he: {
    verify: { subject: 'קוד האישור שלך ל-HeyNav', line: 'זה קוד האישור לחשבון HeyNav שלך:' },
    reset: { subject: 'איפוס הסיסמה ב-HeyNav', line: 'זה הקוד לאיפוס הסיסמה בחשבון HeyNav שלך:' },
  },
  en: {
    verify: { subject: 'Your HeyNav confirmation code', line: 'Here is the confirmation code for your HeyNav account:' },
    reset: { subject: 'Reset your HeyNav password', line: 'Here is the code to reset your HeyNav password:' },
  },
};
const FOOT: Record<Lang, string> = {
  he: 'הקוד בתוקף ל-15 דקות. אם לא ביקשת אותו, אפשר להתעלם מהמייל.',
  en: 'The code is valid for 15 minutes. If you did not ask for it, ignore this email.',
};

export async function sendCode(env: MailEnv, to: string, code: string, lang: Lang, kind: MailKind): Promise<boolean> {
  if (env.MAIL_DEV === '1' && !env.RESEND_KEY && !gmail(env)) {
    await env.REPORTS?.put('devmail:' + to, JSON.stringify({ code, kind }), { expirationTtl: 900 });
    return true;
  }
  const t = TEXT[lang][kind], dir = lang === 'he' ? 'rtl' : 'ltr';
  const html = `<div dir="${dir}" style="font-family:Arial,sans-serif;font-size:16px;color:#111">`
    + `<p>${t.line}</p><p style="font-size:32px;font-weight:700;letter-spacing:6px">${code}</p>`
    + `<p style="color:#666;font-size:13px">${FOOT[lang]}</p></div>`;
  const text = `${t.line}\n\n${code}\n\n${FOOT[lang]}`;
  if (gmail(env)) {
    try {
      await smtpSend({ host: env.SMTP_HOST ?? 'smtp.gmail.com', port: Number(env.SMTP_PORT ?? 465), user: env.GMAIL_USER!, pass: env.GMAIL_APP_PASSWORD!.replace(/\s+/g, ''), fromName: 'HeyNav', to, subject: t.subject, text, html });
      return true;
    } catch (e) { console.error('mail: gmail', String(e).replace(/[^\s]+@[^\s]+/g, '…')); return false; }
  }
  if (!env.RESEND_KEY || !env.MAIL_FROM) return false;
  const r = await fetch((env.RESEND_BASE ?? 'https://api.resend.com') + '/emails', {
    method: 'POST',
    headers: { authorization: `Bearer ${env.RESEND_KEY}`, 'content-type': 'application/json' },
    body: JSON.stringify({ from: env.MAIL_FROM, to: [to], subject: t.subject, html, text }),
    signal: AbortSignal.timeout(10000),
  }).catch(() => null);
  if (!r?.ok) console.error('mail: send failed', r?.status ?? 'network');
  return !!r?.ok;
}
