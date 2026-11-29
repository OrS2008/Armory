/**
 * Finding a business's logo: a known logo address for the chain (recorded by hand from its
 * site), the icon services, and finally the logo the website itself declares on its homepage
 * (apple-touch-icon, its largest icon, or an image marked "logo"). Only images come back.
 */
import { BRANDS } from './brands';

const RASTER = /^image\/(png|jpeg|webp|x-icon|vnd\.microsoft\.icon|gif)$/;
const SVG = /^image\/svg\+xml$/;

export interface Found { body: ArrayBuffer; type: string }

/** PNG width from its header (null for other formats). */
export function pngWidth(buf: ArrayBuffer): number | null {
  const b = new Uint8Array(buf, 0, Math.min(24, buf.byteLength));
  if (b.length < 24 || b[0] !== 0x89 || b[1] !== 0x50) return null;
  return ((b[16]! << 24) | (b[17]! << 16) | (b[18]! << 8) | b[19]!) >>> 0;
}

/** Logo candidates a homepage declares, best first, as absolute URLs. */
export function siteIcons(html: string, page: string): string[] {
  const head = html.slice(0, 400000);
  const out: { u: string; score: number }[] = [];
  const attr = (tag: string, name: string) => new RegExp(`\\b${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i').exec(tag)?.slice(2).find((x) => x != null) ?? '';
  const abs = (h: string) => { try { return new URL(h.replace(/&amp;/g, '&'), page).toString(); } catch { return ''; } };
  for (const tag of head.match(/<link\b[^>]*>/gi) ?? []) {
    const rel = attr(tag, 'rel').toLowerCase(), href = attr(tag, 'href');
    if (!href || !/icon/.test(rel) || /mask-icon/.test(rel)) continue;
    const size = Math.max(0, ...(attr(tag, 'sizes').match(/\d+/g) ?? ['0']).map(Number));
    const svg = /\.svg(\?|$)/i.test(href) || /svg/.test(attr(tag, 'type'));
    let score = /apple-touch-icon/.test(rel) ? 500 + (size || 180) : size >= 64 ? 300 + size : svg ? 250 : 50 + size;
    if (/^data:/.test(href)) score = 0;
    const u = abs(href);
    if (u && score) out.push({ u, score });
  }
  // an <img> that says it is the logo (header logos are often SVG or a wide PNG)
  for (const tag of head.match(/<img\b[^>]*>/gi) ?? []) {
    const src = attr(tag, 'src') || attr(tag, 'data-src');
    if (!src || /^data:/.test(src)) continue;
    const said = `${src} ${attr(tag, 'alt')} ${attr(tag, 'class')} ${attr(tag, 'id')}`.toLowerCase();
    if (!/logo|לוגו/.test(said)) continue;
    const u = abs(src);
    if (u) out.push({ u, score: /\.svg(\?|$)/i.test(src) ? 200 : 150 });
    if (out.length > 30) break;
  }
  const seen = new Set<string>();
  return out.sort((a, b) => b.score - a.score).map((x) => x.u).filter((u) => /^https:\/\//.test(u) && !seen.has(u) && !!seen.add(u)).slice(0, 5);
}

async function image(u: string, ua: string, svgOk: boolean): Promise<Found | null> {
  const r = await fetch(u, { headers: { 'user-agent': ua, accept: 'image/*' }, redirect: 'follow', signal: AbortSignal.timeout(6000) }).catch(() => null);
  const type = (r?.headers.get('content-type') ?? '').split(';')[0]!.trim().toLowerCase();
  if (!r?.ok || !(RASTER.test(type) || (svgOk && SVG.test(type)))) return null;
  const body = await r.arrayBuffer();
  if (body.byteLength <= 300 || body.byteLength > 400000) return null; // blank placeholders, or far too big
  const w = pngWidth(body);
  if (w != null && w < 32) return null; // a 16 px favicon is no logo
  return { body, type };
}

async function fromHomepage(host: string, ua: string): Promise<Found | null> {
  for (const page of [`https://www.${host}/`, `https://${host}/`]) {
    const r = await fetch(page, { headers: { 'user-agent': ua, accept: 'text/html' }, redirect: 'follow', signal: AbortSignal.timeout(7000) }).catch(() => null);
    if (!r?.ok || !/html/.test(r.headers.get('content-type') ?? '')) continue;
    const html = (await r.text()).slice(0, 400000);
    for (const u of siteIcons(html, r.url || page)) {
      const f = await image(u, ua, true);
      if (f) return f;
    }
    return null;
  }
  return null;
}

export async function findLogo(host: string, ua: string, base = 'https://t1.gstatic.com/faviconV2'): Promise<Found | null> {
  const known = BRANDS.find((b) => b.d === host && b.logo)?.logo;
  if (known) { const f = await image(known, ua, true); if (f) return f; }
  const g = await image(`${base}?client=SOCIAL&type=FAVICON&url=${encodeURIComponent('https://' + host)}&size=128`, ua, false);
  if (g) return g;
  const h = await fromHomepage(host, ua).catch(() => null);
  if (h) return h;
  return (await image(`${base}?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE&url=${encodeURIComponent('https://www.' + host)}&size=128`, ua, false))
    ?? (await image(`https://icons.duckduckgo.com/ip3/${host}.ico`, ua, false));
}
